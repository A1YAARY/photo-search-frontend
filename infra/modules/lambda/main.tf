# ---------------------------------------------------------
# Lambda Code Archives
# ---------------------------------------------------------
data "archive_file" "auth_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../server/lambda/auth-lambda"
  output_path = "${path.root}/.terraform/archives/auth-lambda.zip"
}

data "archive_file" "events_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../server/lambda/events-lambda"
  output_path = "${path.root}/.terraform/archives/events-lambda.zip"
}

data "archive_file" "photos_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../server/lambda/photos-lambda"
  output_path = "${path.root}/.terraform/archives/photos-lambda.zip"
}

data "archive_file" "search_lambda_zip" {
  type        = "zip"
  source_dir  = "${path.root}/../../../server/lambda/search-lambda"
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
  runtime          = "nodejs20.x"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      USERS_TABLE      = var.users_table_name
      S3_BUCKET_NAME   = var.photos_bucket_name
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
  runtime          = "nodejs20.x"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      EVENTS_TABLE     = var.events_table_name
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
  runtime          = "nodejs20.x"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      PHOTOS_TABLE     = var.photos_table_name
      S3_BUCKET_NAME   = var.photos_bucket_name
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
  runtime          = "nodejs20.x"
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
