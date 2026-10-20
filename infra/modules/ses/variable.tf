variable "project_name" {
  type        = string
  description = "Name of the project"
}

variable "environment" {
  type        = string
  description = "Target environment (dev/prod)"
}

variable "from_email" {
  type        = string
  description = "Sender address for 2FA code emails. In the SES sandbox, recipients must be verified too until production access is granted."
}
