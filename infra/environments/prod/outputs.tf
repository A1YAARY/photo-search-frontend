output "api_endpoint" {
  value       = module.lambda.api_endpoint
  description = "Production API Gateway endpoint URL"
}

output "frontend_cloudfront_domain" {
  value       = module.cloudfront.cloudfront_domain_name
  description = "Production CloudFront URL for static frontend"
}

output "frontend_s3_bucket" {
  value       = module.cloudfront.frontend_bucket_name
  description = "Production S3 bucket name for static frontend uploads"
}

output "frontend_cloudfront_distribution_id" {
  value       = module.cloudfront.cloudfront_distribution_id
  description = "Production CloudFront distribution ID (for cache invalidation)"
}

output "photos_bucket_name" {
  value = module.s3_vector.photos_bucket_name
}

output "face_lambda_ecr_repository_url" {
  value = module.lambda.face_lambda_ecr_repository_url
}
