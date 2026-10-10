variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "bucket_name" {
  type        = string
  description = "S3 bucket name for frontend static hosting"
}

variable "price_class" {
  type        = string
  description = "CloudFront distribution price class"
  default     = "PriceClass_100"
}

variable "custom_domain_name" {
  type        = string
  description = "Optional custom domain name (e.g. app.yourdomain.com)"
  default     = null
}

variable "acm_certificate_arn" {
  type        = string
  description = "Optional ACM SSL Certificate ARN for custom domain"
  default     = null
}
