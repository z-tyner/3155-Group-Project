/**
 * @file postService.ts
 * @description Manages business logic for creating, retrieving, updating, and deleting forum posts.
 */

import { db } from "../config/db.js";
import { sql } from "kysely";

// Data required to create a post
export interface CreatePostData {
    user_id: number;
    title: string;
    content: string;
}

// Data that can be changed when editing a post
export interface UpdatePostData {
    title?: string;
    content?: string;
}

// Create a new post
export async function createPost(data: CreatePostData) {
    const post = await db
        .insertInto("posts")
        .values({
            user_id: data.user_id,
            title: data.title,
            content: data.content,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

    return post;
}

// Retrieve all posts
export async function getAllPosts() {
    const posts = await db
        .selectFrom("posts")
        .selectAll()
        .orderBy("created_at", "desc")
        .execute();

    return posts;
}

// Retrieve a single post by ID
export async function getPostById(postId: number) {
    const post = await db
        .selectFrom("posts")
        .selectAll()
        .where("id", "=", postId)
        .executeTakeFirst();

    return post ?? null;
}

// Update an existing post
export async function updatePost(postId: number, userId: number, data: UpdatePostData) {
    const post = await db
        .updateTable("posts")
        .set({...data, updated_at: sql`now()`, })
        .where("id", "=", postId)
        .where("user_id", "=", userId)
        .returningAll()
        .executeTakeFirst();

    return post ?? null;
}

// Delete an existing post
export async function deletePost(postId: number, userId: number) {
    return await db.transaction().execute(async (trx) => {
        // Check that the post exists and belongs to the user
        const post = await trx
            .selectFrom("posts")
            .select("id")
            .where("id", "=", postId)
            .where("user_id", "=", userId)
            .executeTakeFirst();

        if (!post) {
            return false;
        }

        // Delete comments associated with the post
        await trx
            .deleteFrom("comments")
            .where("post_id", "=", postId)
            .execute();

        // Delete the post
        await trx
            .deleteFrom("posts")
            .where("id", "=", postId)
            .where("user_id", "=", userId)
            .execute();

        return true;
    });
}
