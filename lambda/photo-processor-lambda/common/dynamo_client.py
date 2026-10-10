import os
import uuid
from decimal import Decimal
import boto3
from boto3.dynamodb.conditions import Key

FACE_EMBEDDINGS_TABLE = os.getenv("FACE_EMBEDDINGS_TABLE")
EVENT_CODE_INDEX = os.getenv("FACE_EMBEDDINGS_EVENT_CODE_INDEX", "EventCodeEmbeddingsIndex")

_dynamodb = boto3.resource("dynamodb")


def _table():
    return _dynamodb.Table(FACE_EMBEDDINGS_TABLE)


def put_face_embedding(event_code, s3_key, face_index, embedding):
    face_search_id = str(uuid.uuid4())
    _table().put_item(
        Item={
            "face_search_id": face_search_id,
            "event_code": event_code,
            "s3_key": s3_key,
            "face_index": face_index,
            "embedding": [Decimal(str(x)) for x in embedding],
            "is_active": True,
        }
    )
    return face_search_id


def query_embeddings_by_event(event_code):
    items = []
    kwargs = {
        "IndexName": EVENT_CODE_INDEX,
        "KeyConditionExpression": Key("event_code").eq(event_code),
    }
    while True:
        response = _table().query(**kwargs)
        items.extend(response.get("Items", []))
        last_key = response.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key

    for item in items:
        item["embedding"] = [float(x) for x in item["embedding"]]

    return [item for item in items if item.get("is_active", True)]


def delete_face_embedding(face_search_id):
    _table().delete_item(Key={"face_search_id": face_search_id})
