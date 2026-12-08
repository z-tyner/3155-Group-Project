
/**
 * @file CreatePost.tsx
 * @description Allows authenticated users to create forum posts.
 */

import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { useAudio } from "../context/AudioContext.js";
import * as postApi from "../services/postApi.js";

const CreatePost: React.FC = () => {
    const { isAuthenticated, loading: authLoading } = useAuth();
    const { playSfx } = useAudio();
    const navigate = useNavigate();

    const [title, setTitle] = useState<string>("");
    const [content, setContent] = useState<string>("");
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        // Prevent empty or whitespace-only submissions.
        if (title.trim() === "" || content.trim() === "") {
            setError("Post title and content cannot be empty.");
            return;
        }

        setError(null);
        setIsSubmitting(true);

        try {
            const newPost = await postApi.createPost({
                title: title.trim(),
                content: content.trim()
            });

            playSfx("/assets/audio/sfx/ForumsPost.wav");

            // Navigate to the newly created post.
            navigate(`/forum/${newPost.id}`);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to create post."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Wait for authentication to finish loading.
    if (authLoading) {
        return <p className="p-10 text-white">Loading...</p>;
    }

    // Only authenticated users can create posts.
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen bg-black text-white p-10 font-mono">
            <Link
                to="/forum"
                className="text-ratGreen hover:underline mb-6 inline-block"
            >
                ← BACK TO FORUMS
            </Link>

            <h1 className="text-3xl font-bold text-ratGreen mb-2">
                CREATE A POST
            </h1>

            <p className="text-slate-400 mb-8">
                Start a new discussion with the burrow community.
            </p>

            <form
                onSubmit={handleSubmit}
                className="max-w-3xl space-y-6"
            >
                <div>
                    <label
                        htmlFor="postTitle"
                        className="block font-bold mb-2"
                    >
                        POST TITLE
                    </label>

                    <input
                        id="postTitle"
                        type="text"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Enter your post title..."
                        required
                        className="w-full bg-slate-900 border border-slate-700 p-3 text-white focus:border-ratGreen outline-none"
                    />
                </div>

                <div>
                    <label
                        htmlFor="postContent"
                        className="block font-bold mb-2"
                    >
                        POST CONTENT
                    </label>

                    <textarea
                        id="postContent"
                        value={content}
                        onChange={(event) => setContent(event.target.value)}
                        placeholder="What would you like to discuss?"
                        rows={10}
                        required
                        className="w-full bg-slate-900 border border-slate-700 p-3 text-white resize-y focus:border-ratGreen outline-none"
                    />
                </div>

                {error && (
                    <p className="text-red-400">
                        Error: {error}
                    </p>
                )}

                <div className="flex gap-4">
                    <button
                        type="submit"
                        data-sfx="custom"
                        disabled={isSubmitting}
                        className="bg-ratGreen text-black px-6 py-3 font-bold hover:bg-green-400 disabled:opacity-50"
                    >
                        {isSubmitting ? "SUBMITTING..." : "CREATE POST"}
                    </button>

                    <Link
                        to="/forum"
                        className="border border-slate-600 px-6 py-3 hover:border-ratGreen"
                    >
                        CANCEL
                    </Link>
                </div>
            </form>
        </div>
    );
};

export default CreatePost;
