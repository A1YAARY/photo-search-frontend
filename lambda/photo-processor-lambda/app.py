import json
import os
import re
import cv2
import numpy as np
from urllib.parse import unquote_plus

from common.face_engine import get_face_embeddings
from common.dynamo_client import put_face_embedding
from common.s3_client import download_image

IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp")


def is_image_file(key):
    return key.lower().endswith(IMAGE_EXTENSIONS)


def extract_event_code(s3_key):
    """Keys look like events/photosearch-m-<userEmail>-<eventCode>/<file>.
    NOTE: userEmail and eventCode are both free-form and hyphen-separated here,
    so this can only reliably recover the combined suffix, not the eventCode
    alone, if either value contains hyphens. Upload key format should be
    revisited (e.g. events/<eventCode>/<userEmail>/<file>) to remove this
    ambiguity; tracked as a known limitation."""
    parts = s3_key.split("/")
    if len(parts) < 2:
        raise ValueError(f"Invalid S3 key format: {s3_key}")

    match = re.match(r"photosearch-m-(.+)", parts[1])
    if not match:
        raise ValueError(f"Invalid event folder format: {parts[1]}")

    return match.group(1)


def process_s3_record(bucket, key):
    key = unquote_plus(key)

    if not is_image_file(key):
        print(f"[SKIP NON-IMAGE] {key}")
        return

    event_code = extract_event_code(key)
    image_path = download_image(bucket, key)

    try:
        img = cv2.imread(image_path)
        if img is None:
            raise RuntimeError(f"Invalid image: {key}")

        faces = get_face_embeddings(img)
        if not faces:
            print(f"[NO FACES] {key}")
            return

        for face_index, (_, embedding) in enumerate(faces):
            face_search_id = put_face_embedding(event_code, key, face_index, embedding)
            print(f"[STORED] {key} face={face_index} id={face_search_id}")

    finally:
        if os.path.exists(image_path):
            os.remove(image_path)


def lambda_handler(event, context):
    """Triggered by the SQS queue that receives S3 ObjectCreated notifications
    for the photos bucket. Each SQS message body is the raw S3 event
    notification JSON (one or more Records)."""
    batch_item_failures = []

    for sqs_record in event.get("Records", []):
        message_id = sqs_record.get("messageId")
        try:
            body = json.loads(sqs_record["body"])
            s3_records = body.get("Records", [])

            for s3_record in s3_records:
                s3_info = s3_record.get("s3", {})
                bucket = s3_info.get("bucket", {}).get("name")
                key = s3_info.get("object", {}).get("key")

                if not bucket or not key:
                    print(f"[SKIP] Invalid S3 record in message {message_id}")
                    continue

                process_s3_record(bucket, key)

        except Exception as e:
            print(f"[ERROR] message={message_id} error={e}")
            batch_item_failures.append({"itemIdentifier": message_id})

    return {"batchItemFailures": batch_item_failures}
