variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "image_tag" {
  type        = string
  description = "Tag to build and push (CI passes the commit SHA)"
  default     = "latest"
}

variable "source_dir" {
  type        = string
  description = "Docker build context: directory with the Dockerfile, code and model weights"
}

variable "images_to_keep" {
  type        = number
  description = "How many of the newest images to keep in the repository; older ones are expired"
  default     = 5
}
