import { randomUUID } from "node:crypto";
import { downloadFile, uploadFile } from "../config/s3.js";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function upload(req, res, next) {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ success: false, message: "A file is required." });
  }
  if (!ALLOWED_TYPES.has(file.mimetype)) {
    return res.status(400).json({ success: false, message: "File type is not allowed." });
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return res.status(400).json({ success: false, message: "File must be 10 MB or smaller." });
  }

  const fileId = randomUUID();
  try {
    await uploadFile(`communication/${fileId}`, file.buffer, file.mimetype, {
      fileNameBase64: Buffer.from(file.originalname).toString("base64"),
    });
    return res.status(201).json({
      success: true,
      data: {
        fileId,
        fileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function download(req, res, next) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid file ID." });
  }
  try {
    const file = await downloadFile(`communication/${req.params.id}`);
    const fileName = Buffer.from(file.metadata.fileNameBase64 ?? "", "base64")
      .toString("utf8")
      .replace(/[\r\n"]/g, "");
    res.setHeader("Content-Type", file.contentType || "application/octet-stream");
    if (fileName) {
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    }
    file.stream.on("error", next);
    file.stream.pipe(res);
  } catch (error) {
    return next(error);
  }
}

export function uploadError(error, _req, res, next) {
  if (error?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ success: false, message: "File must be 10 MB or smaller." });
  }
  if (error) return next(error);
  return undefined;
}
