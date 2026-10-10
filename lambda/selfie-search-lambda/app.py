import json
import os
import uuid
import cv2

from common.face_engine import get_face_embeddings, cosine_similarity
from common.dynamo_client import query_embeddings_by_event, delete_face_embedding
from common.s3_client import download_image, copy_object, delete_object, presigned_get_url

PHOTOS_BUCKET = os.getenv("PHOTOS_BUCKET")
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.40"))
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


def deliver_and_remove(candidate):
    """Copy the matched photo to a delivered/ prefix, hand back a presigned
    URL to that copy, then delete the original object and its embedding row
    so it can't be matched again by a later selfie search."""
    source_key = candidate["s3_key"]
    filename = source_key.rsplit("/", 1)[-1]
    delivered_key = f"{DELIVERED_PREFIX}/{candidate['event_code']}/{uuid.uuid4()}_{filename}"

    copy_object(PHOTOS_BUCKET, source_key, delivered_key)
    url = presigned_get_url(PHOTOS_BUCKET, delivered_key)

    delete_object(PHOTOS_BUCKET, source_key)
    delete_face_embedding(candidate["face_search_id"])

    return url


def lambda_handler(event, context):
    try:
        body = event.get("body") if isinstance(event, dict) else event
        if isinstance(body, str):
            body = json.loads(body)

        event_code = body.get("eventCode")
        selfie_bucket = body.get("bucket")
        selfie_key = body.get("key")

        if not event_code or not selfie_bucket or not selfie_key:
            return build_response(400, {"detail": "eventCode, bucket and key are required."})

        selfie_path = download_image(selfie_bucket, selfie_key)
        try:
            img = cv2.imread(selfie_path)
            if img is None:
                return build_response(400, {"detail": "Invalid selfie image."})

            query_faces = get_face_embeddings(img)
            if not query_faces:
                return build_response(422, {"detail": "No face detected in selfie."})

            candidates = query_embeddings_by_event(event_code)

            matched_s3_keys = set()
            results = []

            for _, query_embedding in query_faces:
                best = None
                best_score = SIMILARITY_THRESHOLD

                for candidate in candidates:
                    if candidate["s3_key"] in matched_s3_keys:
                        continue

                    score = cosine_similarity(query_embedding, candidate["embedding"])
                    if score > best_score:
                        best = candidate
                        best_score = score

                if best:
                    matched_s3_keys.add(best["s3_key"])
                    url = deliver_and_remove(best)
                    results.append({"url": url, "similarity": best_score})

            return build_response(200, {"matches": results})

        finally:
            if os.path.exists(selfie_path):
                os.remove(selfie_path)
            delete_object(selfie_bucket, selfie_key)

    except Exception as e:
        print(f"[ERROR] {e}")
        return build_response(500, {"detail": str(e)})
