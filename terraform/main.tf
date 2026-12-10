# Zip the Express backend. The workflow runs `npm ci --omit=dev` in ../backend
# first so node_modules is included.
data "archive_file" "backend" {
  type        = "zip"
  source_dir  = "${path.module}/../backend"
  output_path = "${path.module}/backend.zip"
  excludes    = ["test-connection.js", "database", ".env"]
}

resource "aws_iam_role" "lambda" {
  name = "${var.project_name}-lambda"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "logs" {
  role       = aws_iam_role.lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.project_name}"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "backend" {
  function_name    = var.project_name
  role             = aws_iam_role.lambda.arn
  runtime          = "nodejs22.x"
  handler          = "lambda.handler"
  filename         = data.archive_file.backend.output_path
  source_code_hash = data.archive_file.backend.output_base64sha256
  memory_size      = var.lambda_memory_mb
  timeout          = var.lambda_timeout_seconds

  environment {
    variables = {
      NODE_ENV     = "production"
      DB_HOST      = aws_db_instance.main.address
      DB_PORT      = tostring(aws_db_instance.main.port)
      DB_USER      = var.db_user
      DB_PASSWORD  = var.db_password
      DB_NAME      = var.db_name
      DB_SSL       = var.db_ssl
      GITHUB_TOKEN = var.github_token
      GH_CLIENT_ID     = Ov23ligF4xFyc6ZssqgK
      GH_CLIENT_SECRET = 5fe7051365b38ab5013bf083a404a526ce304930
      SESSION_SECRET   = e7b5884404d654f881a5d4b856eb90ef09871bbecba184fed35167b63e85c2de
      FRONTEND_URL     = https://d2qe55m16igkqi.cloudfront.net
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.logs,
    aws_cloudwatch_log_group.lambda,
  ]
}

# Public HTTPS endpoint (no API Gateway needed). CORS is handled by Express.
resource "aws_lambda_function_url" "backend" {
  function_name      = aws_lambda_function.backend.function_name
  authorization_type = "NONE"
}

# Since Oct 2025 new function URLs need both permissions to be publicly invokable.
resource "aws_lambda_permission" "url_invoke" {
  statement_id           = "AllowPublicFunctionUrl"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = aws_lambda_function.backend.function_name
  principal              = "*"
  function_url_auth_type = "NONE"
}

resource "aws_lambda_permission" "url_invoke_function" {
  statement_id  = "AllowPublicInvokeFunction"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.backend.function_name
  principal     = "*"
}
