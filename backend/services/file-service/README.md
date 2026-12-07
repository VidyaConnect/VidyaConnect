# File Service

The file service stores private attachments in the configured S3-compatible bucket.
The communication service records the returned `fileId` on a private-chat message.

## API

All routes require an authenticated `PARENT` or `TEACHER` account.

| Method | Path | Request | Description |
|---|---|---|---|
| POST | `/upload` | `multipart/form-data`, file field `file` | Upload one PDF, PNG, JPEG, DOC, or DOCX file (maximum 10 MB). Returns `fileId`, `fileName`, `mimeType`, and `sizeBytes`. |
| GET | `/download/:id` | UUID in path | Download an uploaded communication attachment. |

When routed through the local or production Nginx gateway, these endpoints are
available under `/api/files/`.

## Local Development

Install dependencies and start the service:

```powershell
cd backend/services/file-service
npm install
npm run dev
```

Set `AWS_ENDPOINT`, `AWS_REGION`, credentials, and `S3_BUCKET_NAME` for the
local S3-compatible storage. The local Docker setup creates the default bucket.
