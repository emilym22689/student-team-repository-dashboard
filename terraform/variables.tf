variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "portfolio-backend"
}

variable "lambda_memory_mb" {
  type    = number
  default = 512
}

variable "lambda_timeout_seconds" {
  type    = number
  default = 15
}

variable "log_retention_days" {
  type    = number
  default = 14
}

# --- Database (RDS Postgres, see rds.tf; credentials set via TF_VAR_* in the workflow) ---

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "db_user" {
  type    = string
  default = "postgres"
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "db_name" {
  type    = string
  default = "portfolio"
}

variable "db_ssl" {
  type    = string
  default = "true"
}

variable "github_token" {
  description = "Optional GitHub API token (raises the API rate limit)."
  type        = string
  default     = ""
  sensitive   = true
}

# --- Frontend hosting (existing S3 bucket + CloudFront distribution) ---

variable "frontend_bucket_name" {
  description = "Existing S3 bucket holding the built frontend."
  type        = string
}

variable "cloudfront_distribution_id" {
  description = "Existing CloudFront distribution ID to adopt."
  type        = string
}

variable "domain_aliases" {
  description = "Custom domain names on the distribution (must match the existing ones)."
  type        = list(string)
  default     = []
}

variable "acm_certificate_arn" {
  description = "ACM cert (us-east-1) for domain_aliases; empty uses the default CloudFront cert."
  type        = string
  default     = ""
}

# --- Authentication Use ---

variable "github_client_id" { type = string }
variable "frontend_url"     { type = string }

variable "github_client_secret" {
  type      = string
  sensitive = true
}
variable "session_secret" {
  type      = string
  sensitive = true
}