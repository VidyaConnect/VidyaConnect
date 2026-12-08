import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export const s3Client = new S3Client({
  region: process.env.AWS_REGION || "ap-southeast-1",
  endpoint: process.env.AWS_ENDPOINT, // e.g. http://localstack:4566 inside docker network
  forcePathStyle: true, // required for LocalStack
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test",
  },
});

export const S3_BUCKET = process.env.S3_BUCKET_NAME || "vidyaconnect-files-local";

export async function uploadFile(key, buffer, contentType, metadata = {}) {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      Metadata: metadata,
    })
  );
}

export async function downloadFile(key) {
  const result = await s3Client.send(
    new GetObjectCommand({ Bucket: S3_BUCKET, Key: key })
  );
  return {
    stream: result.Body,
    contentType: result.ContentType,
    metadata: result.Metadata ?? {},
  };
}