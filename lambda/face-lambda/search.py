import json
import os
import cv2
from concurrent.futures import ThreadPoolExecutor

from common.face_engine import get_face_embeddings
from common.pg_client import event_is_open, search_faces, delete_by_s3_keys
from common.s3_client import download_image, delete_object, object_exists, presigned_get_url

PHOTOS_BUCKET = os.getenv("PHOTOS_BUCKET")
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.40"))
MAX_RESULTS = int(os.getenv("MAX_RESULTS", "50"))


def build_response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {
            "content-type": "application/json",
            "access-control-allow-origin": "*",
            "access-control-allow-credentials": "true",
        },
        "body": json.dumps(body),
    }


def photo_link(source_key):
    """Download link for a matched photo, or None if it no longer exists.

    Searching only reads: the photo and its face data stay in the event, so the same person
    can search again and everyone else in a group shot can find it too. The bucket lifecycle
    rule removes photos after 15 days."""
    if not object_exists(PHOTOS_BUCKET, source_key):
        print(f"[EXPIRED] {source_key}")
        return None
    filename = source_key.rsplit("/", 1)[-1]
    return presigned_get_url(PHOTOS_BUCKET, source_key, download_name=filename), filename


def lambda_handler(event, context):
    try:
        body = event.get("body") if isinstance(event, dict) else event
        if isinstance(body, str):
            body = json.loads(body)

        event_code = body.get("eventCode")
        selfie_bucket = body.get("bucket") or PHOTOS_BUCKET
        selfie_key = body.get("key")

        if not event_code or not selfie_key:
            return build_response(400, {"detail": "eventCode and key are required."})

        selfie_path = download_image(selfie_bucket, selfie_key)
        try:
            # Events older than the retention window (events.created_at) are not searchable.
            if not event_is_open(event_code):
                return build_response(404, {"detail": "Event not found."})

            img = cv2.imread(selfie_path)
            if img is None:
                return build_response(400, {"detail": "Invalid selfie image."})

            query_faces = get_face_embeddings(img)
            if not query_faces:
                return build_response(422, {"detail": "No face detected in selfie."})

            # pgvector does the ranking: nearest faces in this event, best first.
            best_by_photo = {}
            for _, query_embedding in query_faces:
                for row in search_faces(event_code, query_embedding, limit=MAX_RESULTS):
                    if row["similarity"] < SIMILARITY_THRESHOLD:
                        break
                    known = best_by_photo.get(row["s3_key"])
                    if known is None or row["similarity"] > known["similarity"]:
                        best_by_photo[row["s3_key"]] = row

            chosen = sorted(best_by_photo.values(), key=lambda r: -r["similarity"])[:MAX_RESULTS]

            def link(row):
                found = photo_link(row["s3_key"])
                if not found:
                    return None
                url, filename = found
                return {"url": url, "filename": filename, "similarity": row["similarity"]}

            with ThreadPoolExecutor(max_workers=8) as pool:
                links = list(pool.map(link, chosen))

            results = [item for item in links if item]

            # Face data for photos that already expired is stale: drop it so it stops matching.
            delete_by_s3_keys([row["s3_key"] for row, item in zip(chosen, links) if item is None])

            return build_response(200, {"matches": results})

        finally:
            if os.path.exists(selfie_path):
                os.remove(selfie_path)
            delete_object(selfie_bucket, selfie_key)

    except Exception as e:
        print(f"[ERROR] {e}")
        return build_response(500, {"detail": str(e)})
