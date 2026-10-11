variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "photos_bucket_name" {
  type        = string
  description = "S3 Bucket name for storing photo uploads"
}
