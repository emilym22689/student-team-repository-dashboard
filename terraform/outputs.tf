output "backend_url" {
  description = "Public base URL of the backend (set as the frontend's API URL)."
  value       = aws_lambda_function_url.backend.function_url
}

output "lambda_function_name" {
  value = aws_lambda_function.backend.function_name
}

output "cloudfront_domain" {
  value = aws_cloudfront_distribution.frontend.domain_name
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.frontend.id
}

output "db_host" {
  value = aws_db_instance.main.address
}
