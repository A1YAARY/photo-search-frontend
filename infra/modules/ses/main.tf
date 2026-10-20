# Sender identity for the 2FA code emails. AWS emails a verification link to this address
# on first apply; the identity stays "pending" until it is clicked.
resource "aws_ses_email_identity" "sender" {
  email = var.from_email
}

# Attach this to the auth Lambda's execution role. Restricted to the verified sender address.
resource "aws_iam_policy" "send_email" {
  name        = "${var.project_name}-ses-send-${var.environment}"
  description = "Allow sending 2FA emails from ${var.from_email}"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "SESSendOtp"
        Effect   = "Allow"
        Action   = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = "*"
        Condition = {
          StringEquals = {
            "ses:FromAddress" = var.from_email
          }
        }
      }
    ]
  })

  tags = {
    Environment = var.environment
  }
}
