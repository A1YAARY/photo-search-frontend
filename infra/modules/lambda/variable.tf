variable "project_name" {
  type        = string
  description = "Name of the project"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "photos_bucket_arn" {
  type = string
}

variable "photos_bucket_name" {
  type = string
}

variable "allowed_origins" {
  type    = list(string)
  default = ["*"]
}

variable "sqs_queue_arn" {
  type        = string
  description = "ARN of the SQS queue that triggers the photo-processor Lambda"
}

variable "database_url" {
  type        = string
  sensitive   = true
  description = "Neon Postgres connection string (use the pooled -pooler endpoint)"
}

variable "jwt_secret" {
  type        = string
  sensitive   = true
  description = "Secret used by auth-lambda to sign JWTs"
}

variable "face_lambda_image_uri" {
  type        = string
  description = "URI (repo:tag) of the face-lambda container image, already pushed. Used by both the photo-processor and selfie-search functions."
}

variable "event_retention_days" {
  type        = number
  description = "Events older than this many days (events.created_at) are hidden from every API"
  default     = 15
}

variable "ses_from_email" {
  type        = string
  description = "Verified SES sender address for 2FA emails (output of the ses module)"
}

variable "ses_send_policy_arn" {
  type        = string
  description = "ARN of the IAM policy that allows sending from the SES sender (output of the ses module)"
}
