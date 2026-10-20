variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "environment" {
  type    = string
  default = "prod"
}

variable "project_name" {
  type    = string
  default = "photo-search"
}

variable "allowed_origins" {
  type    = list(string)
  default = ["https://yourdomain.com"]
}

variable "image_tag" {
  type        = string
  description = "Tag of the face-lambda image (processor + search) to deploy"
  default     = "latest"
}

variable "database_url" {
  type        = string
  sensitive   = true
  description = "Neon Postgres connection string (pooled endpoint) used by the Lambdas"
}

variable "jwt_secret" {
  type        = string
  sensitive   = true
  description = "Secret used to sign auth JWTs"
}

variable "ses_from_email" {
  type        = string
  description = "Verified SES sender for 2FA code emails"
}
