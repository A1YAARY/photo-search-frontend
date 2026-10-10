output "users_table_arn" {
  value = aws_dynamodb_table.users.arn
}

output "users_table_name" {
  value = aws_dynamodb_table.users.name
}

output "events_table_arn" {
  value = aws_dynamodb_table.events.arn
}

output "events_table_name" {
  value = aws_dynamodb_table.events.name
}

output "photos_table_arn" {
  value = aws_dynamodb_table.photos.arn
}

output "photos_table_name" {
  value = aws_dynamodb_table.photos.name
}

output "face_embeddings_table_arn" {
  value = aws_dynamodb_table.face_embeddings.arn
}

output "face_embeddings_table_name" {
  value = aws_dynamodb_table.face_embeddings.name
}
