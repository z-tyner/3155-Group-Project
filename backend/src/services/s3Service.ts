/**
 * @file s3Service.ts
 * @description Service wrapper for AWS S3 operations including image uploads, unique key generation, and object deletion.
 */

import { randomUUID } from "node:crypto";
import path from "node:path";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import { getS3Client, isS3Configured } from "../config/s3.js";

export type UploadFolder = "characters" | "cards" | "avatars" | "uploads";

export interface UploadImageInput {
    buffer: Buffer;
    mimetype: string;
    originalname: string;
    folder?: UploadFolder;
}

export interface UploadImageResult {
    key: string;
    url: string;
}

const MIME_TO_EXT: Record<string, string> = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
};

function buildPublicUrl(key: string): string {
    if (env.S3_PUBLIC_BASE_URL) {
        return `${env.S3_PUBLIC_BASE_URL.replace(/\/+$/, "")}/${key}`;
    }
    return `https://${env.S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
}

/**
 * Uploads an image buffer to Amazon S3 and returns its object key and public URL.
 */
export async function uploadImageToS3({
    buffer,
    mimetype,
    originalname,
    folder = "uploads",
}: UploadImageInput): Promise<UploadImageResult> {
    if (!isS3Configured()) {
        throw new Error(
            "Amazon S3 is not configured. Add AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and S3_BUCKET_NAME to backend/.env.local."
        );
    }

    const ext = MIME_TO_EXT[mimetype] || path.extname(originalname) || ".png";
    const key = `${folder}/${Date.now()}-${randomUUID()}${ext}`;

    const client = getS3Client();
    await client.send(
        new PutObjectCommand({
            Bucket: env.S3_BUCKET_NAME,
            Key: key,
            Body: buffer,
            ContentType: mimetype,
        })
    );

    return {
        key,
        url: buildPublicUrl(key),
    };
}

/**
 * Extracts an S3 object key from a full S3/CDN URL, or returns the string if already a key.
 */
export function extractS3Key(keyOrUrl: string): string | null {
    if (!keyOrUrl) return null;
    if (!keyOrUrl.startsWith("http://") && !keyOrUrl.startsWith("https://")) {
        return keyOrUrl.replace(/^\/+/, "");
    }
    try {
        const parsed = new URL(keyOrUrl);
        return parsed.pathname.replace(/^\/+/, "") || null;
    } catch {
        return null;
    }
}

/**
 * Deletes an object from Amazon S3 by key or public URL.
 */
export async function deleteObjectFromS3(keyOrUrl: string): Promise<void> {
    if (!isS3Configured()) return;

    const key = extractS3Key(keyOrUrl);
    if (!key) return;

    const client = getS3Client();
    await client.send(
        new DeleteObjectCommand({
            Bucket: env.S3_BUCKET_NAME,
            Key: key,
        })
    );
}

/**
 * Uploads a JSON save-game snapshot for a run to Amazon S3 as an archive/backup.
 * No-ops safely when S3 is not configured.
 */
export async function saveRunSnapshotToS3(
    userId: number,
    runId: number,
    snapshot: Record<string, unknown>
): Promise<string | null> {
    if (!isS3Configured()) return null;

    const key = `saves/user-${userId}/run-${runId}.json`;
    const client = getS3Client();
    await client.send(
        new PutObjectCommand({
            Bucket: env.S3_BUCKET_NAME,
            Key: key,
            Body: JSON.stringify({ ...snapshot, backed_up_at: new Date().toISOString() }, null, 2),
            ContentType: "application/json",
        })
    );
    return key;
}
