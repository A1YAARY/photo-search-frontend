variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "environment" {
  type    = string
  default = "prod"
}

variable "project_name" {
  type    = string
  default = "photo-search"
}

variable "allowed_origins" {
  type    = list(string)
  default = ["https://yourdomain.com"]
}

variable "image_tag" {
  type        = string
  description = "Tag of the face-lambda image (processor + search) to deploy"
  default     = "latest"
}

variable "database_url" {
  type        = string
  sensitive   = true
  description = "Neon Postgres connection string (pooled endpoint) used by the Lambdas"
}

variable "jwt_secret" {
  type        = string
  sensitive   = true
  description = "Secret used to sign auth JWTs"
}

variable "smtp_host" { type = string }
variable "smtp_port" {
  type    = number
  default = 465
}
variable "smtp_secure" {
  type    = bool
  default = true
}
variable "smtp_user" {
  type      = string
  sensitive = true
}
variable "smtp_pass" {
  type      = string
  sensitive = true
}
variable "email_from" { type = string }
