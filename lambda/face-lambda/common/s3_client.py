import tempfile
from urllib.parse import quote
import boto3
from botocore.exceptions import ClientError

s3 = boto3.client("s3")


def download_image(bucket, key):
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
    s3.download_fileobj(bucket, key, tmp)
    tmp.close()
    return tmp.name


def object_exists(bucket, key):
    """False only when S3 says the object is gone (e.g. expired by the lifecycle rule)."""
    try:
        s3.head_object(Bucket=bucket, Key=key)
        return True
    except ClientError as err:
        if err.response.get("Error", {}).get("Code") in ("404", "NoSuchKey", "NotFound"):
            return False
        raise


def delete_object(bucket, key):
    s3.delete_object(Bucket=bucket, Key=key)


def presigned_get_url(bucket, key, expires_in=7200, download_name=None):
    """download_name makes the browser save the file under that name instead of showing it.
    It doesn't change how the same URL renders inside an <img> tag."""
    params = {"Bucket": bucket, "Key": key}
    if download_name:
        ascii_name = download_name.encode("ascii", "ignore").decode().replace('"', "") or "photo.jpg"
        params["ResponseContentDisposition"] = (
            f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(download_name)}"
        )
    return s3.generate_presigned_url("get_object", Params=params, ExpiresIn=expires_in)
