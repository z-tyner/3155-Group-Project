/**
 * @file uploadApi.ts
 * @description API service helper for uploading image files to Amazon S3 via `/api/uploads/image`.
 */

import { apiRequest } from "./api.js";

export type UploadFolder = "characters" | "cards" | "avatars" | "uploads";

export interface UploadImageResponse {
    key: string;
    url: string;
}

export async function uploadImage(
    file: File,
    folder: UploadFolder = "uploads"
): Promise<UploadImageResponse> {
    const formData = new FormData();
    formData.append("image", file);

    return await apiRequest<UploadImageResponse>("/uploads/image", {
        method: "POST",
        params: { folder },
        body: formData,
    });
}
