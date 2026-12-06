/**
 * @file uploadRoutes.ts
 * @description Express route definitions for `/api/uploads` handling authenticated image uploads to Amazon S3.
 */

import { Router, type Request, type Response, type NextFunction } from "express";
import { authenticateToken } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { isS3Configured } from "../config/s3.js";
import { uploadImageToS3, type UploadFolder } from "../services/s3Service.js";

const router = Router();
const ALLOWED_FOLDERS: UploadFolder[] = ["characters", "cards", "avatars", "uploads"];

/**
 * POST /api/uploads/image?folder=characters|cards|avatars|uploads
 * Expects multipart/form-data with field name "image".
 */
router.post(
    "/image",
    authenticateToken,
    uploadImage,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            if (!isS3Configured()) {
                res.status(503).json({
                    message: "Amazon S3 storage is not configured on the server.",
                });
                return;
            }

            if (!req.file) {
                res.status(400).json({ message: 'Image file is required (field name: "image").' });
                return;
            }

            const rawFolder = typeof req.query.folder === "string" ? req.query.folder : "uploads";
            const folder: UploadFolder = (ALLOWED_FOLDERS as string[]).includes(rawFolder)
                ? (rawFolder as UploadFolder)
                : "uploads";

            const result = await uploadImageToS3({
                buffer: req.file.buffer,
                mimetype: req.file.mimetype,
                originalname: req.file.originalname,
                folder,
            });

            res.status(201).json(result);
        } catch (error) {
            next(error);
        }
    }
);

export default router;
