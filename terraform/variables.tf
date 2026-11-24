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

# --- Database (external Postgres; set via TF_VAR_* in the workflow) ---

variable "db_host" {
  type = string
}

variable "db_port" {
  type    = string
  default = "5432"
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
