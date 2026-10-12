terraform {
  
  backend "s3" {
    bucket       = "photo-search-terraform-state"
    key          = "photo-search-terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
