variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod) this state bucket backs"
}

variable "state_bucket_name" {
  type        = string
  description = "Name of the S3 bucket used to store Terraform state and lock files"
}
