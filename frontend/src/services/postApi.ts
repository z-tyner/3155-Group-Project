/**
 * @file postApi.ts
 * @description API client service methods for forum post CRUD operations (fetching all posts, fetching single post, creating, updating, and deleting posts).
 */

import { apiRequest } from "./api.js";
import type {
    Post,
    CreatePostData,
    UpdatePostData
} from "../types/post.js";

/**
 * Retrieve all forum posts.
 */
export async function getAllPosts(): Promise<Post[]> {
    return await apiRequest<Post[]>("/posts", {
        method: "GET"
    });
}

/**
 * Retrieve a single forum post by ID.
 */
export async function getPostById(id: number): Promise<Post> {
    return await apiRequest<Post>(`/posts/${id}`, {
        method: "GET"
    });
}

/**
 * Create a new forum post.
 */
export async function createPost(data: CreatePostData): Promise<Post> {
    return await apiRequest<Post>("/posts", {
        method: "POST",
        body: JSON.stringify(data)
    });
}

/**
 * Update an existing forum post.
 */
export async function updatePost(
    id: number,
    data: UpdatePostData
): Promise<Post> {
    return await apiRequest<Post>(`/posts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data)
    });
}

/**
 * Delete an existing forum post.
 */
export async function deletePost(id: number): Promise<void> {
    await apiRequest<void>(`/posts/${id}`, {
        method: "DELETE"
    });
}