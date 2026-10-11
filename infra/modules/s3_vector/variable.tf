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

variable "object_expiration_days" {
  type        = number
  description = "Days after which uploaded photos, selfies and delivered copies are deleted"
  default     = 15
}
