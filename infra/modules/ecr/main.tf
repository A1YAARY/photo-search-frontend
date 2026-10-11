# Container image for the face Lambdas (photo-processor and selfie-search share one image).
#
# One `terraform apply` owns the whole chain: repository -> lifecycle policy -> image
# build + push. The Lambda module then consumes `image_uri`, which only exists once the
# push has finished. Building needs a Docker daemon on the machine running terraform
# (GitHub's runners have one).
resource "aws_ecr_repository" "this" {
  name                 = "${var.project_name}-face-${var.environment}"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment == "dev" ? true : false

  tags = {
    Name        = "${var.project_name}-face-${var.environment}"
    Environment = var.environment
    Project     = var.project_name
  }
}

resource "aws_ecr_lifecycle_policy" "this" {
  repository = aws_ecr_repository.this.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Expire images pushed more than ${var.image_expiration_days} days ago"
        selection = {
          tagStatus   = "any"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = var.image_expiration_days
        }
        action = { type = "expire" }
      }
    ]
  })
}

resource "docker_image" "this" {
  name = "${aws_ecr_repository.this.repository_url}:${var.image_tag}"

  build {
    context    = var.source_dir
    dockerfile = "Dockerfile"
    platform   = "linux/amd64"
  }

  # Rebuild when the tag changes (CI passes the commit SHA).
  triggers = {
    image_tag = var.image_tag
  }
}

resource "docker_registry_image" "this" {
  name          = docker_image.this.name
  keep_remotely = true

  depends_on = [aws_ecr_lifecycle_policy.this]
}
