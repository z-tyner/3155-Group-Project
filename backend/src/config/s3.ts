/**
 * @file s3.ts
 * @description AWS S3 client configuration using AWS SDK v3 for object storage operations.
 */

import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env.js";

let cachedClient: S3Client | null = null;

/**
 * Returns true if all required Amazon S3 credentials and bucket config are present.
 */
export function isS3Configured(): boolean {
    return Boolean(
        env.AWS_REGION &&
        env.AWS_ACCESS_KEY_ID &&
        env.AWS_SECRET_ACCESS_KEY &&
        env.S3_BUCKET_NAME
    );
}

/**
 * Returns a lazy-initialized AWS SDK v3 S3Client instance.
 */
export function getS3Client(): S3Client {
    if (!isS3Configured()) {
        throw new Error(
            "Amazon S3 is not configured. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and S3_BUCKET_NAME in backend/.env.local."
        );
    }

    if (!cachedClient) {
        cachedClient = new S3Client({
            region: env.AWS_REGION,
            credentials: {
                accessKeyId: env.AWS_ACCESS_KEY_ID,
                secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
            },
        });
    }

    return cachedClient;
}
