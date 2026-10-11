# 1. Main Photos Storage S3 Bucket
resource "aws_s3_bucket" "photos" {
  bucket        = var.photos_bucket_name
  force_destroy = var.environment == "dev" ? true : false

  tags = {
    Name        = var.photos_bucket_name
    Environment = var.environment
    Project     = var.project_name
  }
}

resource "aws_s3_bucket_public_access_block" "photos" {
  bucket = aws_s3_bucket.photos.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_cors_configuration" "photos" {
  bucket = aws_s3_bucket.photos.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
    allowed_origins = ["*"]
    max_age_seconds = 3000
  }
}


# Uploaded photos, selfies and delivered copies are temporary. Only these prefixes expire:
# the bucket also holds profile-photos/ (user avatars) and insightface/ (model weights
# baked into the Lambda image at build time), which must never be deleted.
locals {
  expiring_prefixes = ["events/", "screenshots/", "delivered/"]
}

resource "aws_s3_bucket_lifecycle_configuration" "photos" {
  bucket = aws_s3_bucket.photos.id
  dynamic "rule" {
    for_each = toset(local.expiring_prefixes)

    content {
      id     = "expire-${trim(rule.value, "/")}-after-${var.object_expiration_days}-days"
      status = "Enabled"

      filter {
        prefix = rule.value
      }

      expiration {
        days = var.object_expiration_days
      }
    }
  }

  rule {
    id     = "abort-incomplete-multipart-uploads"
    status = "Enabled"

    filter {}

    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }
}
