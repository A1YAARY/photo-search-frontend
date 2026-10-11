output "repository_url" {
  value = aws_ecr_repository.this.repository_url
}

output "repository_arn" {
  value = aws_ecr_repository.this.arn
}

# Name of the pushed image (repo:tag). Referencing it makes dependents wait for the push.
output "image_uri" {
  value = docker_registry_image.this.name
}
