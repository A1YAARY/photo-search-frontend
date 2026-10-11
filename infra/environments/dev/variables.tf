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
  description = "Tag of the face-lambda image (processor + search) to deploy"
  default     = "latest"
}
