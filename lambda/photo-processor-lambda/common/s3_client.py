import tempfile
import boto3

s3 = boto3.client("s3")


def download_image(bucket, key):
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
    s3.download_fileobj(bucket, key, tmp)
    tmp.close()
    return tmp.name


def copy_object(bucket, source_key, dest_key):
    s3.copy_object(Bucket=bucket, CopySource={"Bucket": bucket, "Key": source_key}, Key=dest_key)


def delete_object(bucket, key):
    s3.delete_object(Bucket=bucket, Key=key)


def presigned_get_url(bucket, key, expires_in=7200):
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket, "Key": key},
        ExpiresIn=expires_in,
    )
