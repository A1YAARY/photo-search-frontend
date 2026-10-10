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
