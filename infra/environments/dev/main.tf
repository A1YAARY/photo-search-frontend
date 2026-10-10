module "dynamodb" {
  source = "../../modules/dynamodb"

  project_name               = var.project_name
  environment                = var.environment
  users_table_name           = "${var.project_name}-users-${var.environment}"
  events_table_name          = "${var.project_name}-events-${var.environment}"
  photos_table_name          = "${var.project_name}-photos-${var.environment}"
  face_embeddings_table_name = "${var.project_name}-face-embeddings-${var.environment}"
}

module "s3_vector" {
  source = "../../modules/s3_vector"

  project_name       = var.project_name
  environment        = var.environment
  photos_bucket_name = "${var.project_name}-photos-${var.environment}"
  vector_bucket_name = "${var.project_name}-vectors-${var.environment}"
}



module "cloudfront" {
  source = "../../modules/cloudfront"

  project_name = var.project_name
  environment  = var.environment
  bucket_name  = "${var.project_name}-frontend-${var.environment}"
}

module "sqs" {
  source = "../../modules/sqs"

  project_name      = var.project_name
  environment       = var.environment
  photos_bucket_arn = module.s3_vector.photos_bucket_arn
}

module "lambda" {
  source = "../../modules/lambda"

  project_name               = var.project_name
  environment                = var.environment
  users_table_arn            = module.dynamodb.users_table_arn
  users_table_name           = module.dynamodb.users_table_name
  events_table_arn           = module.dynamodb.events_table_arn
  events_table_name          = module.dynamodb.events_table_name
  photos_table_arn           = module.dynamodb.photos_table_arn
  photos_table_name          = module.dynamodb.photos_table_name
  face_embeddings_table_arn  = module.dynamodb.face_embeddings_table_arn
  face_embeddings_table_name = module.dynamodb.face_embeddings_table_name
  photos_bucket_arn          = module.s3_vector.photos_bucket_arn
  photos_bucket_name         = module.s3_vector.photos_bucket_name
  vector_bucket_arn          = module.s3_vector.vector_bucket_arn
  vector_bucket_name         = module.s3_vector.vector_bucket_name
  sqs_queue_arn              = module.sqs.queue_arn
  image_tag                  = var.image_tag
  allowed_origins            = ["http://localhost:3000", "https://${module.cloudfront.cloudfront_domain_name}"]
}

# Wire S3 ObjectCreated notifications (new photo uploads) to the SQS queue
# that triggers the photo-processor Lambda. Lives at root level, not inside
# the s3_vector module, to avoid a circular module dependency with sqs.
resource "aws_s3_bucket_notification" "photos_created" {
  bucket = module.s3_vector.photos_bucket_name

  queue {
    queue_arn     = module.sqs.queue_arn
    events        = ["s3:ObjectCreated:*"]
    filter_prefix = "events/"
  }

  depends_on = [module.sqs]
}
