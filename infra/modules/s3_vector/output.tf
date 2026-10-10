output "photos_bucket_name" {
  value = aws_s3_bucket.photos.bucket
}

output "photos_bucket_arn" {
  value = aws_s3_bucket.photos.arn
}

output "vector_bucket_name" {
  value = aws_s3_bucket.vector_store.bucket
}

output "vector_bucket_arn" {
  value = aws_s3_bucket.vector_store.arn
}
