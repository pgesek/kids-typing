variable "aws_profile" {
  description = "Local AWS CLI profile for the personal account (the one with the gesek.org zone)"
  type        = string
}

variable "domain_name" {
  description = "Public hostname of the site"
  type        = string
  default     = "typing.gesek.org"
}

variable "zone_name" {
  description = "Existing Route 53 public hosted zone that domain_name belongs to"
  type        = string
  default     = "gesek.org"
}

variable "bucket_name" {
  description = "Globally unique name of the private S3 bucket holding the built site (no dots, so HTTPS to the S3 origin stays valid)"
  type        = string
  default     = "gesek-typing-site"

  validation {
    condition     = !strcontains(var.bucket_name, ".")
    error_message = "bucket_name must not contain dots."
  }
}

variable "price_class" {
  description = "CloudFront price class; PriceClass_100 = North America + Europe edges (cheapest)"
  type        = string
  default     = "PriceClass_100"
}
