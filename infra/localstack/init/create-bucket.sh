#!/bin/bash

set -e

BUCKET="vidyaconnect-files-local"
REGION="ap-southeast-1"

echo "Checking S3 bucket: $BUCKET"

# Create the bucket only if it does not already exist
if awslocal s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
    echo "Bucket already exists: $BUCKET"
else
    echo "Creating S3 bucket..."
    awslocal s3 mb "s3://$BUCKET" --region "$REGION"
fi

# Create the CORS configuration
cat > /tmp/s3-cors.json <<'JSON'
{
  "CORSRules": [
    {
      "AllowedMethods": ["GET", "PUT", "POST"],
      "AllowedOrigins": ["*"],
      "AllowedHeaders": ["*"]
    }
  ]
}
JSON

# Apply CORS configuration
awslocal s3api put-bucket-cors \
    --bucket "$BUCKET" \
    --cors-configuration file:///tmp/s3-cors.json

echo "S3 bucket and CORS configuration are ready."
