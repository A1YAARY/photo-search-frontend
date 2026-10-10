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

# 2. S3 Vector Storage Bucket (for face embeddings / vector index files)
resource "aws_s3_bucket" "vector_store" {
  bucket        = var.vector_bucket_name
  force_destroy = var.environment == "dev" ? true : false

  tags = {
    Name        = var.vector_bucket_name
    Environment = var.environment
    Project     = var.project_name
    Purpose     = "s3-vector-storage"
  }
}

resource "aws_s3_bucket_public_access_block" "vector_store" {
  bucket = aws_s3_bucket.vector_store.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
