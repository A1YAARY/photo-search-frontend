output "queue_arn" {
  value = aws_sqs_queue.photo_processing.arn
}

output "queue_url" {
  value = aws_sqs_queue.photo_processing.id
}
