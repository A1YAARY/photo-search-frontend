output "api_endpoint" {
  value       = module.lambda.api_endpoint
  description = "Dev API Gateway endpoint URL"
}

output "photos_bucket_name" {
  value = module.s3_vector.photos_bucket_name
}

output "vector_bucket_name" {
  value = module.s3_vector.vector_bucket_name
}

output "photo_processor_ecr_repository_url" {
  value = module.lambda.photo_processor_ecr_repository_url
}

output "selfie_search_ecr_repository_url" {
  value = module.lambda.selfie_search_ecr_repository_url
}
