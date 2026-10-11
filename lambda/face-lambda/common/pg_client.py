import os

import numpy as np
import psycopg
from pgvector.psycopg import register_vector

EVENT_RETENTION_DAYS = int(os.getenv("EVENT_RETENTION_DAYS", "15"))

_conn = None


def _connect():
    """One connection per Lambda container, reused across invocations.

    DATABASE_URL should be Neon's pooled (-pooler) endpoint. Server-side prepared
    statements are turned off because PgBouncer in transaction mode can't track them.
    """
    global _conn
    if _conn is None or _conn.closed:
        conn = psycopg.connect(
            os.environ["DATABASE_URL"],
            autocommit=True,
            prepare_threshold=None,
            connect_timeout=10,
        )
        register_vector(conn)
        _conn = conn
    return _conn


def _run(fn):
    """Run fn(conn). Neon suspends idle compute and drops connections, so reconnect once."""
    global _conn
    try:
        return fn(_connect())
    except (psycopg.OperationalError, psycopg.InterfaceError):
        try:
            if _conn is not None:
                _conn.close()
        finally:
            _conn = None
        return fn(_connect())


def _vec(embedding):
    return np.asarray(embedding, dtype=np.float32)


def put_face_embeddings(event_code, s3_key, embeddings):
    """Store every face found in one image.

    Idempotent: SQS delivers at least once, so re-processing an image overwrites its
    rows (unique on s3_key + face_index) and removes rows for faces that no longer exist.
    """

    def op(conn):
        with conn.transaction():
            with conn.cursor() as cur:
                cur.executemany(
                    """
                    INSERT INTO face_embeddings (event_code, s3_key, face_index, embedding)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (s3_key, face_index) DO UPDATE SET
                        event_code = EXCLUDED.event_code,
                        embedding  = EXCLUDED.embedding,
                        is_active  = TRUE,
                        is_deleted = FALSE,
                        updated_at = now()
                    """,
                    [(event_code, s3_key, i, _vec(e)) for i, e in enumerate(embeddings)],
                )
                cur.execute(
                    "DELETE FROM face_embeddings WHERE s3_key = %s AND face_index >= %s",
                    (s3_key, len(embeddings)),
                )

    _run(op)


def search_faces(event_code, embedding, limit=50):
    """Nearest faces within one event, best first, with cosine similarity (1 = identical)."""
    vec = _vec(embedding)

    def op(conn):
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT face_search_id, s3_key, 1 - (embedding <=> %s) AS similarity
                FROM face_embeddings
                WHERE event_code = %s AND is_active AND NOT is_deleted
                ORDER BY embedding <=> %s
                LIMIT %s
                """,
                (vec, event_code, vec, limit),
            )
            return [
                {"face_search_id": r[0], "s3_key": r[1], "similarity": float(r[2])}
                for r in cur.fetchall()
            ]

    return _run(op)


def delete_by_s3_keys(s3_keys):
    """Drop every face of the given images (their S3 objects are being removed)."""
    if not s3_keys:
        return

    def op(conn):
        with conn.cursor() as cur:
            cur.execute("DELETE FROM face_embeddings WHERE s3_key = ANY(%s)", (list(s3_keys),))

    _run(op)


def event_is_open(event_code):
    """True while the event exists and is younger than the retention window (events.created_at).
    Older events are treated as gone, exactly like the API does."""

    def op(conn):
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT 1 FROM events
                WHERE event_code = %s AND is_active AND NOT is_deleted
                  AND created_at > now() - make_interval(days => %s)
                """,
                (event_code, EVENT_RETENTION_DAYS),
            )
            return cur.fetchone() is not None

    return _run(op)
