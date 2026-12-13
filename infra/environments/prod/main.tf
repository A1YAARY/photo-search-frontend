module "s3_vector" {
  source             = "../../modules/s3_vector"
  project_name       = "${var.project_name}-${var.environment}"
  environment        = var.environment
  photos_bucket_name = "${var.project_name}-photos-${var.environment}"
}

module "cloudfront" {
  source       = "../../modules/cloudfront"
  project_name = "${var.project_name}-${var.environment}"
  environment  = var.environment
  bucket_name  = "${var.project_name}-frontend-${var.environment}"
}

module "sqs" {
  source = "../../modules/sqs"

  project_name      = "${var.project_name}-${var.environment}"
  environment       = var.environment
  photos_bucket_arn = module.s3_vector.photos_bucket_arn
}

module "ecr" {
  source = "../../modules/ecr"

  project_name = "${var.project_name}-${var.environment}"
  environment  = var.environment
  image_tag    = var.image_tag
  source_dir   = "${path.root}/../../../lambda/face-lambda"
}

module "lambda" {
  source                = "../../modules/lambda"
  project_name          = "${var.project_name}-${var.environment}"
  environment           = var.environment
  photos_bucket_arn     = module.s3_vector.photos_bucket_arn
  photos_bucket_name    = module.s3_vector.photos_bucket_name
  sqs_queue_arn         = module.sqs.queue_arn
  database_url          = var.database_url
  jwt_secret            = var.jwt_secret
  smtp_host             = var.smtp_host
  smtp_port             = var.smtp_port
  smtp_secure           = var.smtp_secure
  smtp_user             = var.smtp_user
  smtp_pass             = var.smtp_pass
  email_from            = var.email_from
  face_lambda_image_uri = module.ecr.image_uri
  allowed_origins       = concat(var.allowed_origins, ["https://${module.cloudfront.cloudfront_domain_name}"])
}

resource "aws_s3_bucket_notification" "photos_created" {
  bucket = module.s3_vector.photos_bucket_name

  queue {
    queue_arn     = module.sqs.queue_arn
    events        = ["s3:ObjectCreated:*"]
    filter_prefix = "events/"
  }

  depends_on = [module.sqs]
}
