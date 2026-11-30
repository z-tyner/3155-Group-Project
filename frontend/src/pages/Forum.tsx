/**
 * @file Forum.tsx
 * @description Displays forum posts and allows users to browse discussions.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../services/api.js";
import * as postApi from "../services/postApi.js";
import type { Post } from "../types/post.js";
import type { User } from "../types/user.js";

export const Forum: React.FC = () => {
    const { isAuthenticated } = useAuth();

    const [posts, setPosts] = useState<Post[]>([]);
    const [usernames, setUsernames] = useState<Record<number, string>>({});
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [sortOrder, setSortOrder] = useState<string>("newest");
    const [selectedAuthor, setSelectedAuthor] = useState<string>("all");
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;

        const loadPosts = async () => {
            try {
                setLoading(true);
                setError(null);

                const fetchedPosts = await postApi.getAllPosts();

                if (!isActive) return;

                setPosts(fetchedPosts);

                // Get the unique user IDs from the posts.
                const userIds = [...new Set(
                    fetchedPosts.map((post) => post.user_id)
                )];

                // Retrieve each author's public profile.
                const profiles = await Promise.all(
                    userIds.map(async (userId) => {
                        try {
                            const response = await apiRequest<{ user: User }>(
                                `/users/${userId}`
                            );

                            return {
                                id: userId,
                                username: response.user.username
                            };
                        } catch {
                            return {
                                id: userId,
                                username: `User #${userId}`
                            };
                        }
                    })
                );

                if (!isActive) return;

                const usernameMap: Record<number, string> = {};

                profiles.forEach((profile) => {
                    usernameMap[profile.id] = profile.username;
                });

                setUsernames(usernameMap);
            } catch (err) {
                if (!isActive) return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Failed to load forum posts."
                );
            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        loadPosts();

        return () => {
            isActive = false;
        };
    }, []);

    // Filter posts based on the search term.
    const filteredPosts = posts.filter((post) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            post.title.toLowerCase().includes(search) ||
            post.content.toLowerCase().includes(search);

        const matchesAuthor =
            selectedAuthor === "all" ||
            post.user_id.toString() === selectedAuthor;

        return matchesSearch && matchesAuthor;
    })
    .sort((a, b) => {
        if (sortOrder === "oldest") {
            return new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime();
        }

        return new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime();
    });

    return (
        <div className="min-h-screen bg-black text-white p-10 font-mono">
            <Link
                to="/"
                className="text-ratGreen hover:underline mb-6 inline-block"
            >
                ← BACK TO MAIN MENU
            </Link>

            <h1 className="text-3xl font-bold text-ratGreen mb-2">
                SEWER FORUMS
            </h1>

            <p className="text-slate-400 mb-8">
                Discuss strategies, trade tips, and read burrow announcements.
            </p>

            <div className="max-w-3xl">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">
                        RECENT DISCUSSIONS
                    </h2>

                    {isAuthenticated && (
                        <Link
                            to="/forum/create"
                            className="bg-ratGreen text-black px-4 py-2 font-bold hover:bg-green-400"
                        >
                            + CREATE POST
                        </Link>
                    )}
                </div>

                <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search posts by title or content..."
                    className="w-full bg-slate-900 border border-slate-700 p-3 text-white mb-6 focus:border-ratGreen outline-none"
                />

                <select
                    value={selectedAuthor}
                    onChange={(event) => setSelectedAuthor(event.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 p-3 text-white mb-6 focus:border-ratGreen outline-none"
                >
                    <option value="all">All Authors</option>

                    {Object.entries(usernames).map(([userId, username]) => (
                        <option key={userId} value={userId}>
                            {username}
                        </option>
                    ))}
                </select>

                <select
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 p-3 text-white mb-6 focus:border-ratGreen outline-none"
                >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                </select>

                {loading && (
                    <p className="text-slate-400">
                        Loading forum posts...
                    </p>
                )}

                {error && (
                    <p className="text-red-400">
                        Error: {error}
                    </p>
                )}

                {!loading && !error && filteredPosts.length === 0 && (
                    <div className="p-6 bg-slate-900 border border-slate-700 text-center">
                        <p className="text-slate-400">
                            {posts.length === 0
                                ? "No posts found. Start the discussion!"
                                : "No posts match your search or filters."}
                        </p>
                    </div>
                )}

                {!loading && !error && filteredPosts.length > 0 && (
                    <div className="space-y-4">
                        {filteredPosts.map((post) => (
                            <div
                                key={post.id}
                                className="p-5 bg-slate-900 border border-slate-700 hover:border-ratGreen"
                            >
                                <Link
                                    to={`/forum/${post.id}`}
                                    className="text-lg font-bold text-ratGreen hover:underline"
                                >
                                    {post.title}
                                </Link>

                                <p className="text-sm text-slate-400 mt-2">
                                    Posted by{" "}
                                    {usernames[post.user_id] ??
                                        `User #${post.user_id}`}
                                </p>

                                <p className="text-xs text-slate-500 mt-1">
                                    {new Date(post.created_at).toLocaleString()}
                                </p>

                                <p className="text-sm text-slate-300 mt-3 whitespace-pre-wrap">
                                    {post.content.length > 200
                                        ? `${post.content.substring(0, 200)}...`
                                        : post.content}
                                </p>

                                <Link
                                    to={`/forum/${post.id}`}
                                    className="inline-block text-sm text-ratGreen hover:underline mt-4"
                                >
                                    VIEW DISCUSSION →
                                </Link>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Forum;
