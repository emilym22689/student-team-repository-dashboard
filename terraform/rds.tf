# Postgres on RDS in the default VPC. The Lambda is not in a VPC, so the
# instance is publicly reachable; access is protected by the password and TLS
# (rds.force_ssl is on by default for Postgres 15+).
data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

resource "aws_db_subnet_group" "main" {
  name       = "${var.project_name}-db"
  subnet_ids = data.aws_subnets.default.ids
}

resource "aws_security_group" "db" {
  name        = "${var.project_name}-db"
  description = "Postgres access for the Lambda backend"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "Postgres (TLS enforced, password protected)"
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "main" {
  identifier     = "${var.project_name}-db"
  engine         = "postgres"
  engine_version = "16"
  instance_class = var.db_instance_class

  allocated_storage = 20
  storage_type      = "gp3"
  storage_encrypted = true

  db_name  = var.db_name
  username = var.db_user
  password = var.db_password
  port     = 5432

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.db.id]
  publicly_accessible    = true

  backup_retention_period    = 1
  skip_final_snapshot        = true
  auto_minor_version_upgrade = true
  apply_immediately          = true
}
