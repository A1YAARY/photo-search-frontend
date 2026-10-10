output "api_endpoint" {
  value       = aws_apigatewayv2_api.http_api.api_endpoint
  description = "HTTP API Gateway endpoint URL"
}

output "auth_lambda_arn" {
  value = aws_lambda_function.auth_lambda.arn
}

output "events_lambda_arn" {
  value = aws_lambda_function.events_lambda.arn
}

output "photos_lambda_arn" {
  value = aws_lambda_function.photos_lambda.arn
}

output "search_lambda_arn" {
  value = aws_lambda_function.search_lambda.arn
}
