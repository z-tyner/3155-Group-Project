/**
 * @file FileUpload.tsx
 * @description Reusable drag-and-drop file upload input component with image preview for character sprites and card artwork.
 */

import { useEffect, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { uploadImage, type UploadFolder } from "../../services/uploadApi";

interface FileUploadProps {
    folder: UploadFolder;
    value?: string;
    onChange: (imageUrl: string) => void;
    label?: string;
    disabled?: boolean;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
];

export default function FileUpload({
    folder,
    value,
    onChange,
    label = "Upload Image",
    disabled = false,
}: FileUploadProps) {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    // Create a temporary preview URL for the selected file.
    useEffect(() => {
        if (!selectedFile) {
            setPreviewUrl(null);
            return;
        }

        const objectUrl = URL.createObjectURL(selectedFile);
        setPreviewUrl(objectUrl);

        // Release the temporary URL when the file changes or component unmounts.
        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [selectedFile]);

    // Validate and upload the selected image.
    async function handleFile(file: File) {
        setError(null);

        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            setError("Only PNG, JPEG, WebP, and GIF images are allowed.");
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setError("The image must be 5 MB or smaller.");
            return;
        }

        setSelectedFile(file);
        setIsUploading(true);

        try {
            const response = await uploadImage(file, folder);

            onChange(response.url);
            setSelectedFile(null);
        } catch (uploadError) {
            const message =
                uploadError instanceof Error
                    ? uploadError.message
                    : "Image upload failed. Please try again.";

            setError(message);
        } finally {
            setIsUploading(false);
        }
    }

    // Handle image selection through the file picker.
    function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];

        if (file) {
            void handleFile(file);
        }

        // Allow selecting the same file again.
        event.target.value = "";
    }

    // Handle files dropped into the upload area.
    function handleDrop(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        setIsDragging(false);

        if (disabled || isUploading) {
            return;
        }

        const file = event.dataTransfer.files[0];

        if (file) {
            void handleFile(file);
        }
    }

    function handleDragOver(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();

        if (!disabled && !isUploading) {
            setIsDragging(true);
        }
    }

    function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        setIsDragging(false);
    }

    // Remove the current image.
    function handleRemove() {
        if (disabled || isUploading) {
            return;
        }

        setSelectedFile(null);
        setError(null);
        onChange("");
    }

    const displayedImage = previewUrl || value;

    return (
        <div className="w-full space-y-3">
            <p className="text-sm font-bold text-slate-200">
                {label}
            </p>

            {displayedImage ? (
                <div className="relative overflow-hidden rounded-lg border border-slate-600 bg-slate-900 p-3">
                    <img
                        src={displayedImage}
                        alt="Selected upload preview"
                        className="mx-auto max-h-64 max-w-full object-contain"
                    />

                    {isUploading && (
                        <div className="mt-3 text-center text-sm text-yellow-400">
                            Uploading image...
                        </div>
                    )}

                    {!isUploading && !disabled && (
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="mt-3 w-full rounded-md border border-red-500 px-3 py-2 text-sm font-bold text-red-400 transition hover:bg-red-500 hover:text-white"
                        >
                            Remove Image
                        </button>
                    )}
                </div>
            ) : (
                <label
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    className={`flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition ${
                        isDragging
                            ? "border-yellow-400 bg-yellow-400/10"
                            : "border-slate-600 bg-slate-900 hover:border-slate-400"
                    } ${
                        disabled || isUploading
                            ? "cursor-not-allowed opacity-50"
                            : ""
                    }`}
                >
                    <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleFileChange}
                        disabled={disabled || isUploading}
                        className="hidden"
                    />

                    <span className="text-3xl text-slate-400">
                        +
                    </span>

                    <span className="mt-2 font-bold text-slate-200">
                        {isUploading
                            ? "Uploading..."
                            : "Click or drag an image here"}
                    </span>

                    <span className="mt-2 text-xs text-slate-400">
                        PNG, JPEG, WebP, or GIF (Maximum 5 MB)
                    </span>
                </label>
            )}

            {error && (
                <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}
