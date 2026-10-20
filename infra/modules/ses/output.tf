output "from_email" {
  value       = aws_ses_email_identity.sender.email
  description = "Verified sender address (passed to auth-lambda as SES_FROM_EMAIL)"
}

output "send_email_policy_arn" {
  value       = aws_iam_policy.send_email.arn
  description = "IAM policy allowing ses:SendEmail from the sender address"
}
