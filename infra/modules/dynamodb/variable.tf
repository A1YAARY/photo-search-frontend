variable "project_name" {
  type        = string
  description = "Name of the project"
  default     = "photo-search"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "users_table_name" {
  type        = string
  description = "DynamoDB table name for Users"
}

variable "events_table_name" {
  type        = string
  description = "DynamoDB table name for Events"
}

variable "photos_table_name" {
  type        = string
  description = "DynamoDB table name for Photos"
}

variable "face_embeddings_table_name" {
  type        = string
  description = "DynamoDB table name for Face Embeddings"
}
