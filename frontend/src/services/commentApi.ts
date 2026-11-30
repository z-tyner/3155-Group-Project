
/**
 * @file commentApi.ts
 * @description API functions for managing forum comments.
 */

import { apiRequest } from "./api.js";
import type {
    Comment,
    CreateCommentData,
    UpdateCommentData
} from "../types/post.js";

export async function getCommentsByPostId(
    postId: number
): Promise<Comment[]> {
    return await apiRequest<Comment[]>(
        `/posts/${postId}/comments`,
        { method: "GET" }
    );
}

export async function getCommentById(
    commentId: number
): Promise<Comment> {
    return await apiRequest<Comment>(
        `/comments/${commentId}`,
        { method: "GET" }
    );
}

export async function createComment(
    postId: number,
    data: CreateCommentData
): Promise<Comment> {
    return await apiRequest<Comment>(
        `/posts/${postId}/comments`,
        {
            method: "POST",
            body: JSON.stringify(data)
        }
    );
}

export async function updateComment(
    commentId: number,
    data: UpdateCommentData
): Promise<Comment> {
    return await apiRequest<Comment>(
        `/comments/${commentId}`,
        {
            method: "PATCH",
            body: JSON.stringify(data)
        }
    );
}

export async function deleteComment(
    commentId: number
): Promise<void> {
    await apiRequest<void>(
        `/comments/${commentId}`,
        { method: "DELETE" }
    );
}
