variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "project_name" {
  type    = string
  default = "photo-search"
}

variable "environment" {
  type    = string
  default = "shared"
}

variable "state_bucket_name" {
  type        = string
  description = "Name of the S3 bucket that stores Terraform state and locks for all environments"
  default     = "photo-search-terraform-state"
}
