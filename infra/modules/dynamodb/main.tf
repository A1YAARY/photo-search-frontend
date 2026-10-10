# 1. Users Table
resource "aws_dynamodb_table" "users" {
  name         = var.users_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  attribute {
    name = "email"
    type = "S"
  }

  global_secondary_index {
    name            = "EmailIndex"
    hash_key        = "email"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = var.users_table_name
    Environment = var.environment
    Project     = var.project_name
  }
}

# 2. Events Table
resource "aws_dynamodb_table" "events" {
  name         = var.events_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "event_code"

  attribute {
    name = "event_code"
    type = "S"
  }

  attribute {
    name = "created_by"
    type = "S"
  }

  global_secondary_index {
    name            = "CreatedByIndex"
    hash_key        = "created_by"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = var.events_table_name
    Environment = var.environment
    Project     = var.project_name
  }
}

# 3. Photos Table
resource "aws_dynamodb_table" "photos" {
  name         = var.photos_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "photo_id"

  attribute {
    name = "photo_id"
    type = "S"
  }

  attribute {
    name = "event_code"
    type = "S"
  }

  global_secondary_index {
    name            = "EventCodeIndex"
    hash_key        = "event_code"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = var.photos_table_name
    Environment = var.environment
    Project     = var.project_name
  }
}

# 4. Face Embeddings Table
resource "aws_dynamodb_table" "face_embeddings" {
  name         = var.face_embeddings_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "face_search_id"

  attribute {
    name = "face_search_id"
    type = "S"
  }

  attribute {
    name = "event_code"
    type = "S"
  }

  global_secondary_index {
    name            = "EventCodeEmbeddingsIndex"
    hash_key        = "event_code"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = var.face_embeddings_table_name
    Environment = var.environment
    Project     = var.project_name
  }
}
