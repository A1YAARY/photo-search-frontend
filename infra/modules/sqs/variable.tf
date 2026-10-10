variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "photos_bucket_arn" {
  type        = string
  description = "ARN of the S3 bucket allowed to send ObjectCreated notifications to this queue"
}

variable "visibility_timeout_seconds" {
  type        = number
  description = "Must be >= the photo-processor Lambda timeout (recommended 6x the Lambda timeout)"
  default     = 180
}
