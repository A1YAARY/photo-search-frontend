variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "users_table_arn" {
  type = string
}

variable "users_table_name" {
  type = string
}

variable "events_table_arn" {
  type = string
}

variable "events_table_name" {
  type = string
}

variable "photos_table_arn" {
  type = string
}

variable "photos_table_name" {
  type = string
}

variable "face_embeddings_table_arn" {
  type = string
}

variable "face_embeddings_table_name" {
  type = string
}

variable "photos_bucket_arn" {
  type = string
}

variable "photos_bucket_name" {
  type = string
}

variable "vector_bucket_arn" {
  type = string
}

variable "vector_bucket_name" {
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

variable "image_tag" {
  type        = string
  description = "Tag to deploy for the photo-processor / selfie-search container images. Build and push the image to the ECR repo (see module outputs) before applying with a new tag."
  default     = "latest"
}
