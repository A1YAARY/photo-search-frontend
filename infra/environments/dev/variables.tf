variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "environment" {
  type    = string
  default = "dev"
}

variable "project_name" {
  type    = string
  default = "photo-search"
}

variable "image_tag" {
  type        = string
  description = "Tag of the photo-processor/selfie-search images to deploy"
  default     = "latest"
}
