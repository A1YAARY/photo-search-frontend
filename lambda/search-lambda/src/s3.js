import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";
import { config } from "./config.js";

const s3 = new S3Client({
  region: config.aws.region,
  credentials: {
    accessKeyId: config.aws.accessKeyId,
    secretAccessKey: config.aws.secretAccessKey,
  },
});

/**
 * Upload a base64 data-URL image to S3.
 * Returns the S3 object key, or null on failure.
 */
export async function uploadBase64Image(dataUrl, userId) {
  try {
    const match = dataUrl.match(
      /^data:(?<mime>image\/[a-zA-Z+]+);base64,(?<data>.+)$/
    );
    if (!match) return null;

    const { mime, data } = match.groups;
    const buffer = Buffer.from(data, "base64");
    const ext = mime.split("/")[1].replace("jpeg", "jpg");
    const key = `profile-photos/${userId}/${uuidv4()}.${ext}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: config.aws.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mime,
      })
    );

    return key;
  } catch (err) {
    console.error("S3 upload error:", err.message);
    return null;
  }
}

/**
 * Upload a base64 data-URL to a specific S3 key.
 */
export async function uploadToS3(dataUrl, key) {
  const match = dataUrl.match(/^data:(?<mime>image\/[a-zA-Z+]+);base64,(?<data>.+)$/);
  if (!match) throw new Error("Invalid base64 data URL");

  const { mime, data } = match.groups;
  const buffer = Buffer.from(data, "base64");

  await s3.send(
    new PutObjectCommand({
      Bucket: config.aws.bucketName,
      Key: key,
      Body: buffer,
      ContentType: mime,
    })
  );
  return key;
}

/**
 * Generate a presigned GET URL valid for 1 hour.
 * Returns null on failure.
 */
export async function getPresignedUrl(key, expiresIn = 3600) {
  try {
    return await getSignedUrl(
      s3,
      new GetObjectCommand({ Bucket: config.aws.bucketName, Key: key }),
      { expiresIn }
    );
  } catch (err) {
    console.error("Presigned URL error:", err.message);
    return null;
  }
}



/** Best-effort delete — never throws */
export async function deleteObject(key) {
  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: config.aws.bucketName, Key: key })
    );
  } catch (err) {
    console.warn("S3 delete warning:", err.message);
  }
}


export async function getUploadPresignedUrl(key, contentType, expiresIn = 300) {
  try {
    const command = new PutObjectCommand({
      Bucket: config.aws.bucketName,
      Key: key,
      ContentType: contentType,
    });

    return await getSignedUrl(s3, command, { expiresIn });
  } catch (err) {
    console.error("Upload presigned URL error:", err.message);
    return null;
  }
}