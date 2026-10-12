import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";
import { config } from "./constants/default_values.js";

const s3 = new S3Client({ region: config.awsRegion });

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
        Bucket: config.s3BucketName,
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
      Bucket: config.s3BucketName,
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
      new GetObjectCommand({ Bucket: config.s3BucketName, Key: key }),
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
      new DeleteObjectCommand({ Bucket: config.s3BucketName, Key: key })
    );
  } catch (err) {
    console.warn("S3 delete warning:", err.message);
  }
}


export async function getUploadPresignedUrl(key, contentType, expiresIn = 300) {
  try {
    const command = new PutObjectCommand({
      Bucket: config.s3BucketName,
      Key: key,
      ContentType: contentType,
    });

    return await getSignedUrl(s3, command, { expiresIn });
  } catch (err) {
    console.error("Upload presigned URL error:", err.message);
    return null;
  }
}

/**
 * Presigned POST for a browser upload. Unlike a presigned PUT, S3 itself enforces the
 * `content-length-range`, so a client can't upload more than the size it declared.
 * Returns { url, fields }.
 */
export async function getUploadPost(key, contentType, maxBytes, expiresIn = 600) {
  return createPresignedPost(s3, {
    Bucket: config.s3BucketName,
    Key: key,
    Fields: { "Content-Type": contentType },
    Conditions: [
      ["content-length-range", 1, maxBytes],
      ["eq", "$Content-Type", contentType],
    ],
    Expires: expiresIn,
  });
}

/** Every object under a prefix as { key, size, lastModified }. */
export async function listPrefixObjects(prefix) {
  const objects = [];
  let token;
  do {
    const out = await s3.send(
      new ListObjectsV2Command({
        Bucket: config.s3BucketName,
        Prefix: prefix,
        ContinuationToken: token,
      })
    );
    for (const obj of out.Contents ?? []) {
      objects.push({ key: obj.Key, size: obj.Size ?? 0, lastModified: obj.LastModified });
    }
    token = out.IsTruncated ? out.NextContinuationToken : undefined;
  } while (token);
  return objects;
}

/** Total size in bytes of every object under a prefix. */
export async function getPrefixUsageBytes(prefix) {
  const objects = await listPrefixObjects(prefix);
  return objects.reduce((sum, obj) => sum + obj.size, 0);
}
