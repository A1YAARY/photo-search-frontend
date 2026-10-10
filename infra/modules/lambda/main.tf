# ---------------------------------------------------------
# Lambda Code Archives
# ---------------------------------------------------------
data "archive_file" "auth_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../lambda/auth-lambda"
  output_path = "${path.root}/.terraform/archives/auth-lambda.zip"
}

data "archive_file" "events_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../lambda/events-lambda"
  output_path = "${path.root}/.terraform/archives/events-lambda.zip"
}

data "archive_file" "photos_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../lambda/photos-lambda"
  output_path = "${path.root}/.terraform/archives/photos-lambda.zip"
}

data "archive_file" "search_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../lambda/search-lambda"
  output_path = "${path.root}/.terraform/archives/search-lambda.zip"
}

# ---------------------------------------------------------
# IAM Execution Role & Policies for Lambdas
# ---------------------------------------------------------
resource "aws_iam_role" "lambda_exec" {
  name = "${var.project_name}-lambda-exec-${var.environment}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name        = "${var.project_name}-lambda-exec-${var.environment}"
    Environment = var.environment
  }
}

resource "aws_iam_role_policy_attachment" "lambda_basic_logs" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "lambda_sqs_policy" {
  name = "${var.project_name}-lambda-sqs-policy-${var.environment}"
  role = aws_iam_role.lambda_exec.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "SQSConsume"
        Effect = "Allow"
        Action = [
          "sqs:ReceiveMessage",
          "sqs:DeleteMessage",
          "sqs:GetQueueAttributes"
        ]
        Resource = var.sqs_queue_arn
      }
    ]
  })
}

resource "aws_iam_role_policy" "lambda_app_policy" {
  name = "${var.project_name}-lambda-policy-${var.environment}"
  role = aws_iam_role.lambda_exec.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "DynamoDBAccess"
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:Scan"
        ]
        Resource = [
          var.users_table_arn,
          "${var.users_table_arn}/*",
          var.events_table_arn,
          "${var.events_table_arn}/*",
          var.photos_table_arn,
          "${var.photos_table_arn}/*",
          var.face_embeddings_table_arn,
          "${var.face_embeddings_table_arn}/*"
        ]
      },
      {
        Sid    = "S3BucketAccess"
        Effect = "Allow"
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject",
          "s3:ListBucket"
        ]
        Resource = [
          var.photos_bucket_arn,
          "${var.photos_bucket_arn}/*",
          var.vector_bucket_arn,
          "${var.vector_bucket_arn}/*"
        ]
      }
    ]
  })
}

# ---------------------------------------------------------
# Lambda Functions
# ---------------------------------------------------------

# 1. auth-lambda
resource "aws_lambda_function" "auth_lambda" {
  filename         = data.archive_file.auth_lambda_zip.output_path
  source_code_hash = data.archive_file.auth_lambda_zip.output_base64sha256
  function_name    = "${var.project_name}-auth-${var.environment}"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "index.handler"
  runtime          = "nodejs22.x"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      USERS_TABLE    = var.users_table_name
      S3_BUCKET_NAME = var.photos_bucket_name
    }
  }

  tags = {
    Name        = "${var.project_name}-auth-${var.environment}"
    Environment = var.environment
  }
}

# 2. events-lambda
resource "aws_lambda_function" "events_lambda" {
  filename         = data.archive_file.events_lambda_zip.output_path
  source_code_hash = data.archive_file.events_lambda_zip.output_base64sha256
  function_name    = "${var.project_name}-events-${var.environment}"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "index.handler"
  runtime          = "nodejs22.x"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      EVENTS_TABLE = var.events_table_name
    }
  }

  tags = {
    Name        = "${var.project_name}-events-${var.environment}"
    Environment = var.environment
  }
}

# 3. photos-lambda
resource "aws_lambda_function" "photos_lambda" {
  filename         = data.archive_file.photos_lambda_zip.output_path
  source_code_hash = data.archive_file.photos_lambda_zip.output_base64sha256
  function_name    = "${var.project_name}-photos-${var.environment}"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "index.handler"
  runtime          = "nodejs22.x"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      PHOTOS_TABLE   = var.photos_table_name
      S3_BUCKET_NAME = var.photos_bucket_name
    }
  }

  tags = {
    Name        = "${var.project_name}-photos-${var.environment}"
    Environment = var.environment
  }
}

# 4. search-lambda
resource "aws_lambda_function" "search_lambda" {
  filename         = data.archive_file.search_lambda_zip.output_path
  source_code_hash = data.archive_file.search_lambda_zip.output_base64sha256
  function_name    = "${var.project_name}-search-${var.environment}"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "index.handler"
  runtime          = "nodejs22.x"
  timeout          = 30
  memory_size      = 512

  environment {
    variables = {
      EVENTS_TABLE          = var.events_table_name
      FACE_EMBEDDINGS_TABLE = var.face_embeddings_table_name
      S3_BUCKET_NAME        = var.photos_bucket_name
      S3_VECTOR_BUCKET      = var.vector_bucket_name
    }
  }

  tags = {
    Name        = "${var.project_name}-search-${var.environment}"
    Environment = var.environment
  }
}

# ---------------------------------------------------------
# AI model Lambdas (container images)
# ---------------------------------------------------------
resource "aws_ecr_repository" "photo_processor" {
  name                 = "${var.project_name}-photo-processor-${var.environment}"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment == "dev" ? true : false
}

resource "aws_ecr_repository" "selfie_search" {
  name                 = "${var.project_name}-selfie-search-${var.environment}"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment == "dev" ? true : false
}

# 5. photo-processor-lambda (SQS-triggered: uploaded photo -> face embeddings -> DynamoDB)
resource "aws_lambda_function" "photo_processor_lambda" {
  function_name = "${var.project_name}-photo-processor-${var.environment}"
  role          = aws_iam_role.lambda_exec.arn
  package_type  = "Image"
  image_uri     = "${aws_ecr_repository.photo_processor.repository_url}:${var.image_tag}"
  timeout       = 60
  memory_size   = 2048

  ephemeral_storage {
    size = 1024
  }

  environment {
    variables = {
      FACE_EMBEDDINGS_TABLE = var.face_embeddings_table_name
      PHOTOS_BUCKET         = var.photos_bucket_name
    }
  }

  tags = {
    Name        = "${var.project_name}-photo-processor-${var.environment}"
    Environment = var.environment
  }
}

resource "aws_lambda_event_source_mapping" "photo_processor_sqs" {
  event_source_arn                   = var.sqs_queue_arn
  function_name                      = aws_lambda_function.photo_processor_lambda.arn
  batch_size                         = 5
  maximum_batching_window_in_seconds = 5
  function_response_types            = ["ReportBatchItemFailures"]
}

# 6. selfie-search-lambda (API-triggered: selfie -> embedding -> match -> deliver + delete)
resource "aws_lambda_function" "selfie_search_lambda" {
  function_name = "${var.project_name}-selfie-search-${var.environment}"
  role          = aws_iam_role.lambda_exec.arn
  package_type  = "Image"
  image_uri     = "${aws_ecr_repository.selfie_search.repository_url}:${var.image_tag}"
  timeout       = 30
  memory_size   = 2048

  ephemeral_storage {
    size = 1024
  }

  environment {
    variables = {
      FACE_EMBEDDINGS_TABLE = var.face_embeddings_table_name
      PHOTOS_BUCKET         = var.photos_bucket_name
    }
  }

  tags = {
    Name        = "${var.project_name}-selfie-search-${var.environment}"
    Environment = var.environment
  }
}

# ---------------------------------------------------------
# API Gateway HTTP API
# ---------------------------------------------------------
resource "aws_apigatewayv2_api" "http_api" {
  name          = "${var.project_name}-api-${var.environment}"
  protocol_type = "HTTP"

  cors_configuration {
    allow_credentials = true
    allow_headers     = ["content-type", "authorization", "x-user-id", "x-user-email"]
    allow_methods     = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_origins     = var.allowed_origins
    max_age           = 300
  }

  tags = {
    Name        = "${var.project_name}-api-${var.environment}"
    Environment = var.environment
  }
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.http_api.id
  name        = "$default"
  auto_deploy = true
}

# Integrations
resource "aws_apigatewayv2_integration" "auth" {
  api_id                 = aws_apigatewayv2_api.http_api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.auth_lambda.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "events" {
  api_id                 = aws_apigatewayv2_api.http_api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.events_lambda.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "photos" {
  api_id                 = aws_apigatewayv2_api.http_api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.photos_lambda.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "search" {
  api_id                 = aws_apigatewayv2_api.http_api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.search_lambda.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "selfie_search" {
  api_id                 = aws_apigatewayv2_api.http_api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.selfie_search_lambda.invoke_arn
  payload_format_version = "2.0"
}

# Routes
resource "aws_apigatewayv2_route" "auth" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "ANY /api/auth/{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.auth.id}"
}

resource "aws_apigatewayv2_route" "events" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "ANY /api/events/{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.events.id}"
}

# {proxy+} needs at least one segment, so the collection root needs its own routes
resource "aws_apigatewayv2_route" "events_root" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "ANY /api/events"
  target    = "integrations/${aws_apigatewayv2_integration.events.id}"
}

resource "aws_apigatewayv2_route" "events_root_slash" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "ANY /api/events/"
  target    = "integrations/${aws_apigatewayv2_integration.events.id}"
}

resource "aws_apigatewayv2_route" "photos" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "ANY /api/photos/{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.photos.id}"
}

resource "aws_apigatewayv2_route" "search" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "POST /api/search"
  target    = "integrations/${aws_apigatewayv2_integration.search.id}"
}

resource "aws_apigatewayv2_route" "selfie_search" {
  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = "POST /api/selfie-search"
  target    = "integrations/${aws_apigatewayv2_integration.selfie_search.id}"
}

# Permissions
resource "aws_lambda_permission" "apigw_auth" {
  statement_id  = "AllowAPIGatewayInvokeAuth"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.auth_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_events" {
  statement_id  = "AllowAPIGatewayInvokeEvents"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.events_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_photos" {
  statement_id  = "AllowAPIGatewayInvokePhotos"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.photos_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_search" {
  statement_id  = "AllowAPIGatewayInvokeSearch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.search_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_selfie_search" {
  statement_id  = "AllowAPIGatewayInvokeSelfieSearch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.selfie_search_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http_api.execution_arn}/*/*"
}
