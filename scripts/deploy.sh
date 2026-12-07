#!/usr/bin/env bash
# Build, upload dist/ to the site bucket and invalidate CloudFront.
# Usage: AWS_PROFILE=personal npm run deploy   (after `terraform apply` in infra/)
set -euo pipefail
cd "$(dirname "$0")/.."

: "${AWS_PROFILE:?Set AWS_PROFILE to the personal account profile}"

bucket=$(terraform -chdir=infra output -raw bucket_name)
distribution=$(terraform -chdir=infra output -raw distribution_id)

npm run check

# Hashed assets never change: cache for a year. Everything else (index.html, favicon):
# always revalidate, so a new deploy shows up right away.
aws s3 sync dist/assets "s3://$bucket/assets" \
  --cache-control "public, max-age=31536000, immutable"
aws s3 sync dist "s3://$bucket" --exclude "assets/*" \
  --cache-control "no-cache"
# Remove files that are no longer in dist/ (old hashed assets).
aws s3 sync dist "s3://$bucket" --delete

aws cloudfront create-invalidation --distribution-id "$distribution" --paths "/*" \
  --query 'Invalidation.Id' --output text

echo "Deployed: $(terraform -chdir=infra output -raw url)"
