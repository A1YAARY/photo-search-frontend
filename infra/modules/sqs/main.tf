resource "aws_sqs_queue" "photo_processing_dlq" {
  name                      = "${var.project_name}-photo-processing-dlq-${var.environment}"
  message_retention_seconds = 1209600 # 14 days

  tags = {
    Name        = "${var.project_name}-photo-processing-dlq-${var.environment}"
    Environment = var.environment
    Project     = var.project_name
  }
}

resource "aws_sqs_queue" "photo_processing" {
  name                       = "${var.project_name}-photo-processing-${var.environment}"
  visibility_timeout_seconds = var.visibility_timeout_seconds
  message_retention_seconds  = 345600 # 4 days

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.photo_processing_dlq.arn
    maxReceiveCount     = 5
  })

  tags = {
    Name        = "${var.project_name}-photo-processing-${var.environment}"
    Environment = var.environment
    Project     = var.project_name
  }
}

# Allow the photos S3 bucket to publish ObjectCreated notifications to this queue
resource "aws_sqs_queue_policy" "allow_s3_send" {
  queue_url = aws_sqs_queue.photo_processing.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AllowS3SendMessage"
        Effect    = "Allow"
        Principal = { Service = "s3.amazonaws.com" }
        Action    = "sqs:SendMessage"
        Resource  = aws_sqs_queue.photo_processing.arn
        Condition = {
          ArnEquals = {
            "aws:SourceArn" = var.photos_bucket_arn
          }
        }
      }
    ]
  })
}
