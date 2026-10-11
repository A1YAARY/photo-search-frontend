output "api_endpoint" {
  value       = module.lambda.api_endpoint
  description = "Dev API Gateway endpoint URL"
}

output "photos_bucket_name" {
  value = module.s3_vector.photos_bucket_name
}

output "face_lambda_ecr_repository_url" {
  value = module.lambda.face_lambda_ecr_repository_url
}
