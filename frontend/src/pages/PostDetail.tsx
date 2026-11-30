
/**
 * @file PostDetail.tsx
 * @description Displays a forum post and its associated comments.
 */

import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../services/api.js";
import * as postApi from "../services/postApi.js";
import * as commentApi from "../services/commentApi.js";
import type { Post, Comment } from "../types/post.js";
import type { User } from "../types/user.js";

const PostDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();

    const postId = Number(id);

    const [post, setPost] = useState<Post | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    
    // Post editing state
    const [isEditingPost, setIsEditingPost] = useState<boolean>(false);
    const [editTitle, setEditTitle] = useState<string>("");
    const [editContent, setEditContent] = useState<string>("");
    
    // Comment editing state
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [editCommentContent, setEditCommentContent] = useState<string>("");

    const [usernames, setUsernames] = useState<Record<number, string>>({});
    const [newComment, setNewComment] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(true);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [editing, setEditing] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;

        const loadPost = async () => {
            try {
                setLoading(true);
                setError(null);

                if (!Number.isInteger(postId) || postId <= 0) {
                    throw new Error("Invalid post ID.");
                }

                const fetchedPost = await postApi.getPostById(postId);
                const fetchedComments =
                    await commentApi.getCommentsByPostId(postId);

                if (!isActive) return;

                setPost(fetchedPost);
                setComments(fetchedComments);

                // Retrieve the unique authors of the post and comments.
                const userIds = [...new Set([
                    fetchedPost.user_id,
                    ...fetchedComments.map((comment) => comment.user_id)
                ])];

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
                        : "Failed to load discussion."
                );
            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        loadPost();

        return () => {
            isActive = false;
        };
    }, [postId]);

    const handleSubmitComment = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (newComment.trim() === "") {
            setError("Comment cannot be empty.");
            return;
        }
        if (!newComment.trim()) return;

        try {
            setSubmitting(true);
            setError(null);

            const createdComment = await commentApi.createComment(
                postId,
                { content: newComment.trim() }
            );

            setComments((previousComments) => [
                ...previousComments,
                createdComment
            ]);

            // The current user is the author of this new comment.
            if (user) {
                setUsernames((previous) => ({
                    ...previous,
                    [user.id]: user.username
                }));
            }

            setNewComment("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to submit comment."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditComment = async (
        event: React.FormEvent<HTMLFormElement>,
        commentId: number
    ) => {
        event.preventDefault();

        if (editCommentContent.trim() === "") {
            setError("Comment cannot be empty.");
            return;
        }

        try {
            setEditing(true);
            setError(null);

            const updatedComment = await commentApi.updateComment(
                commentId,
                { content: editCommentContent.trim() }
            );

            setComments((previousComments) =>
                previousComments.map((comment) =>
                    comment.id === commentId ? updatedComment : comment
                )
            );

            setEditingCommentId(null);
            setEditCommentContent("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update comment."
            );
        } finally {
            setEditing(false);
        }
    };
    
    const handleDeleteComment = async (commentId: number) => {
        if (!window.confirm("Are you sure you want to delete this comment?")) {
            return;
        }

        try {
            setDeleting(true);
            setError(null);

            await commentApi.deleteComment(commentId);

            setComments((previousComments) =>
                previousComments.filter(
                    (comment) => comment.id !== commentId
                )
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete comment."
            );
        } finally {
            setDeleting(false);
        }
    };

    const handleEditPost = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!post) return;

        // Prevent empty titles or content
        if (editTitle.trim() === "" || editContent.trim() === "") {
            setError("Post title and content cannot be empty.");
            return;
        }

        try {
            setEditing(true);
            setError(null);

            const updatedPost = await postApi.updatePost(post.id, {
                title: editTitle.trim(),
                content: editContent.trim()
            });

            setPost(updatedPost);
            setIsEditingPost(false);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update post."
            );
        } finally {
            setEditing(false);
        }
    };

    const handleDeletePost = async () => {
        if (!post) return;

        if (!window.confirm("Are you sure you want to delete this post?")) {
            return;
        }

        try {
            setDeleting(true);
            setError(null);

            await postApi.deletePost(post.id);
            navigate("/forum");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to delete post."
            );
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black text-white p-10">
                Loading discussion...
            </div>
        );
    }

    if (error && !post) {
        return (
            <div className="min-h-screen bg-black text-white p-10">
                <p className="text-red-400">{error}</p>
                <Link to="/forum" className="text-ratGreen hover:underline">
                    ← BACK TO FORUMS
                </Link>
            </div>
        );
    }

    if (!post) return null;

    return (
        <div className="min-h-screen bg-black text-white p-10 font-mono">
            <Link
                to="/forum"
                className="text-ratGreen hover:underline mb-6 inline-block"
            >
                ← BACK TO FORUMS
            </Link>

            <div className="max-w-3xl">
                <div className="bg-slate-900 border border-slate-700 p-6 mb-8">
                    {isEditingPost ? (
                        <form onSubmit={handleEditPost} className="space-y-4">
                            <div>
                                <label htmlFor="editTitle" className="block font-bold mb-2">
                                    POST TITLE
                                </label>

                                <input
                                    id="editTitle"
                                    type="text"
                                    value={editTitle}
                                    onChange={(event) => setEditTitle(event.target.value)}
                                    required
                                    className="w-full bg-black border border-slate-700 p-3 text-white"
                                />
                            </div>

                            <div>
                                <label htmlFor="editContent" className="block font-bold mb-2">
                                    POST CONTENT
                                </label>

                                <textarea
                                    id="editContent"
                                    value={editContent}
                                    onChange={(event) => setEditContent(event.target.value)}
                                    rows={8}
                                    required
                                    className="w-full bg-black border border-slate-700 p-3 text-white"
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="submit"
                                    disabled={editing}
                                    className="bg-ratGreen text-black px-4 py-2 font-bold disabled:opacity-50"
                                >
                                    {editing ? "SAVING..." : "SAVE CHANGES"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsEditingPost(false)}
                                    className="border border-slate-600 px-4 py-2"
                                >
                                    CANCEL
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <h1 className="text-3xl font-bold text-ratGreen mb-4">
                                {post.title}
                            </h1>

                            <p className="text-sm text-slate-400 mb-4">
                                Posted by {usernames[post.user_id] ?? `User #${post.user_id}`}
                                {" · "}
                                Posted {new Date(post.created_at).toLocaleString()}
                                {new Date(post.updated_at).getTime() !== new Date(post.created_at).getTime() && (
                                    <>
                                        {" · "}
                                        Edited {new Date(post.updated_at).toLocaleString()}
                                    </>
                                )}
                            </p>

                            <p className="text-slate-200 whitespace-pre-wrap">
                                {post.content}
                            </p>
                        </>
                    )}

                    {user && user.id === post.user_id && !isEditingPost && (
                        <div className="flex gap-4 mt-6">
                            <button
                                onClick={() => {
                                    setEditTitle(post.title);
                                    setEditContent(post.content);
                                    setIsEditingPost(true);
                                }}
                                className="text-ratGreen hover:text-green-300"
                            >
                                EDIT POST
                            </button>

                            <button
                                onClick={handleDeletePost}
                                disabled={deleting}
                                className="text-red-400 hover:text-red-300 disabled:opacity-50"
                            >
                                {deleting ? "DELETING..." : "DELETE POST"}
                            </button>
                        </div>
                    )}
                </div>

                <h2 className="text-xl font-bold text-ratGreen mb-4">
                    COMMENTS ({comments.length})
                </h2>

                {error && (
                    <p className="text-red-400 mb-4">
                        {error}
                    </p>
                )}

                {comments.length === 0 ? (
                    <p className="text-slate-400 mb-6">
                        No comments yet. Start the conversation!
                    </p>
                ) : (
                    <div className="space-y-4 mb-8">
                        {comments.map((comment) => (
                            <div
                                key={comment.id}
                                className="bg-slate-900 border border-slate-700 p-4"
                            >
                                {editingCommentId === comment.id ? (
                                    <form
                                        onSubmit={(event) => handleEditComment(event, comment.id)}
                                        className="space-y-3"
                                    >
                                        <textarea
                                            value={editCommentContent}
                                            onChange={(event) => setEditCommentContent(event.target.value)}
                                            rows={4}
                                            required
                                            className="w-full bg-black border border-slate-700 p-3 text-white resize-y"
                                        />

                                        <div className="flex gap-3">
                                            <button
                                                type="submit"
                                                disabled={editing}
                                                className="bg-ratGreen text-black px-4 py-2 font-bold disabled:opacity-50"
                                            >
                                                {editing ? "SAVING..." : "SAVE CHANGES"}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingCommentId(null);
                                                    setEditCommentContent("");
                                                }}
                                                className="border border-slate-600 px-4 py-2"
                                            >
                                                CANCEL
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <>
                                        <p className="text-sm text-ratGreen font-bold">
                                            {usernames[comment.user_id] ?? `User #${comment.user_id}`}
                                        </p>

                                        <p className="text-xs text-slate-500 mt-1 mb-3">
                                            Posted {new Date(comment.created_at).toLocaleString()}
                                            {new Date(comment.updated_at).getTime() !==
                                                new Date(comment.created_at).getTime() && (
                                                <>
                                                    {" · "}
                                                    Edited {new Date(comment.updated_at).toLocaleString()}
                                                </>
                                            )}
                                        </p>

                                        <p className="text-slate-200 whitespace-pre-wrap">
                                            {comment.content}
                                        </p>

                                        {user && user.id === comment.user_id && (
                                            <div className="flex gap-4 mt-3">
                                                <button
                                                    onClick={() => {
                                                        setEditCommentContent(comment.content);
                                                        setEditingCommentId(comment.id);
                                                    }}
                                                    className="text-ratGreen text-sm hover:text-green-300"
                                                >
                                                    EDIT COMMENT
                                                </button>

                                                <button
                                                    onClick={() => handleDeleteComment(comment.id)}
                                                    disabled={deleting}
                                                    className="text-red-400 text-sm hover:text-red-300"
                                                >
                                                    {deleting ? "DELETING..." : "DELETE COMMENT"}
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {isAuthenticated ? (
                    <form
                        onSubmit={handleSubmitComment}
                        className="space-y-4"
                    >
                        <label
                            htmlFor="newComment"
                            className="block font-bold"
                        >
                            ADD A COMMENT
                        </label>

                        <textarea
                            id="newComment"
                            value={newComment}
                            onChange={(event) =>
                                setNewComment(event.target.value)
                            }
                            placeholder="Write your comment..."
                            rows={4}
                            required
                            className="w-full bg-slate-900 border border-slate-700 p-3 text-white resize-y focus:border-ratGreen outline-none"
                        />

                        <button
                            type="submit"
                            disabled={submitting || !newComment.trim()}
                            className="bg-ratGreen text-black px-6 py-3 font-bold hover:bg-green-400 disabled:opacity-50"
                        >
                            {submitting ? "SUBMITTING..." : "POST COMMENT"}
                        </button>
                    </form>
                ) : (
                    <p className="text-slate-400">
                        <Link
                            to="/login"
                            className="text-ratGreen hover:underline"
                        >
                            Log in
                        </Link>{" "}
                        to join the discussion.
                    </p>
                )}
            </div>
        </div>
    );
};



export default PostDetail;
