import json
import os
import uuid
import cv2
from botocore.exceptions import ClientError
from concurrent.futures import ThreadPoolExecutor

from common.face_engine import get_face_embeddings
from common.pg_client import search_faces, delete_by_s3_keys
from common.s3_client import download_image, copy_object, delete_object, presigned_get_url

PHOTOS_BUCKET = os.getenv("PHOTOS_BUCKET")
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.40"))
MAX_RESULTS = int(os.getenv("MAX_RESULTS", "50"))
DELIVERED_PREFIX = os.getenv("DELIVERED_PREFIX", "delivered")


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


def deliver_and_remove(event_code, source_key):
    """Copy the matched photo to a delivered/ prefix, hand back a presigned URL to that
    copy, then delete the original object so it can't be matched again by a later search."""
    filename = source_key.rsplit("/", 1)[-1]
    delivered_key = f"{DELIVERED_PREFIX}/{event_code}/{uuid.uuid4()}_{filename}"

    try:
        copy_object(PHOTOS_BUCKET, source_key, delivered_key)
    except ClientError as err:
        # The bucket lifecycle rule deletes photos after 15 days but their embeddings stay.
        if err.response.get("Error", {}).get("Code") in ("NoSuchKey", "404", "NotFound"):
            print(f"[EXPIRED] {source_key}")
            return None
        raise

    url = presigned_get_url(PHOTOS_BUCKET, delivered_key, download_name=filename)
    delete_object(PHOTOS_BUCKET, source_key)

    return url, filename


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

            def deliver(row):
                delivered_photo = deliver_and_remove(event_code, row["s3_key"])
                if not delivered_photo:
                    return None
                url, filename = delivered_photo
                return {"url": url, "filename": filename, "similarity": row["similarity"]}

            with ThreadPoolExecutor(max_workers=8) as pool:
                delivered = list(pool.map(deliver, chosen))

            results = [d for d in delivered if d]

            # Every face in a delivered photo goes with it, not just the one that matched.
            # Rows whose photo had already expired are dropped too.
            delete_by_s3_keys([row["s3_key"] for row in chosen])

            return build_response(200, {"matches": results})

        finally:
            if os.path.exists(selfie_path):
                os.remove(selfie_path)
            delete_object(selfie_bucket, selfie_key)

    except Exception as e:
        print(f"[ERROR] {e}")
        return build_response(500, {"detail": str(e)})
