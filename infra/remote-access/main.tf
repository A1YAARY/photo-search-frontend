module "s3" {
  source = "./modules/s3"

  project_name      = var.project_name
  environment       = var.environment
  state_bucket_name = var.state_bucket_name
}
