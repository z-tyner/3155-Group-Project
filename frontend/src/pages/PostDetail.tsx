/**
 * @file PostDetail.tsx
 * @description Displays a forum post and its associated comments.
 */

import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { useAudio } from "../context/AudioContext.js";
import { apiRequest } from "../services/api.js";
import * as postApi from "../services/postApi.js";
import * as commentApi from "../services/commentApi.js";
import type { Post, Comment } from "../types/post.js";
import type { User } from "../types/user.js";

const PostDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const { playSfx } = useAudio();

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

    const handleBack = useCallback(() => {
        playSfx("/assets/audio/sfx/menu_select.wav");
        navigate("/forum");
    }, [navigate, playSfx]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Backspace") {
                const activeTag = document.activeElement?.tagName;
                if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
                    return;
                }
                e.preventDefault();
                handleBack();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handleBack]);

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
                    ...fetchedComments.map((comment) => comment.user_id),
                ])];

                const profiles = await Promise.all(
                    userIds.map(async (userId) => {
                        try {
                            const response = await apiRequest<{ user: User }>(
                                `/users/${userId}`
                            );

                            return {
                                id: userId,
                                username: response.user.username,
                            };
                        } catch {
                            return {
                                id: userId,
                                username: `User #${userId}`,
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

        try {
            setSubmitting(true);
            setError(null);

            const createdComment = await commentApi.createComment(
                postId,
                { content: newComment.trim() }
            );

            playSfx("/assets/audio/sfx/ForumsPost.wav");

            setComments((previousComments) => [
                ...previousComments,
                createdComment,
            ]);

            if (user) {
                setUsernames((previous) => ({
                    ...previous,
                    [user.id]: user.username,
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

        if (editTitle.trim() === "" || editContent.trim() === "") {
            setError("Post title and content cannot be empty.");
            return;
        }

        try {
            setEditing(true);
            setError(null);

            const updatedPost = await postApi.updatePost(post.id, {
                title: editTitle.trim(),
                content: editContent.trim(),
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

    return (
        <div
            className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex flex-col justify-between p-6 md:p-10 select-none overflow-x-hidden"
            style={{ fontFamily: `'Courier New', Courier, monospace, 'Press Start 2P'` }}
        >
            {/* Background Atmosphere Layer */}
            <div
                className="fixed inset-0 pointer-events-none opacity-20 bg-cover bg-center"
                style={{
                    backgroundImage: `url("/assets/backgrounds/mainmenu_background.jpg")`,
                    backgroundColor: "#070c0a",
                }}
            />

            {/* CRT scanlines effect */}
            <div
                className="fixed inset-0 pointer-events-none opacity-25"
                style={{
                    background:
                        "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.4) 50%)",
                    backgroundSize: "100% 4px",
                }}
            />

            {/* Header: [ ESC ] Back & Tag */}
            <header className="relative z-10 flex justify-between items-center text-xs tracking-widest uppercase">
                <button
                    type="button"
                    onClick={handleBack}
                    className="flex items-center gap-2 px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors"
                >
                    <span>[ BACKSPACE ]</span>
                    <span>BACK TO FORUMS</span>
                </button>

                <div className="flex items-center gap-2 text-[#789077] bg-black/60 px-3 py-1.5 border border-[#2b3a2a]">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#b9f046] animate-pulse" />
                    <span>DISCUSSION</span>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 flex-1 flex flex-col max-w-4xl mx-auto w-full my-6 space-y-6">
                {loading ? (
                    <div className="text-center py-20 text-[#8ca872] tracking-widest text-xs uppercase animate-pulse">
                        [ LOADING TRANSMISSION... ]
                    </div>
                ) : error && !post ? (
                    <div className="p-8 bg-[#0c1613]/90 border-2 border-red-700 text-center space-y-4">
                        <p className="text-red-300 text-xs tracking-wider uppercase">
                            ERROR: {error}
                        </p>
                        <Link
                            to="/forum"
                            className="inline-block px-4 py-2 bg-[#b9f046] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#d2ff6b]"
                        >
                            ← RETURN TO FORUMS
                        </Link>
                    </div>
                ) : post ? (
                    <>
                        {/* Original Post Card */}
                        <article className="bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)] p-6 md:p-8 relative">
                            <div className="absolute -top-3 left-6 px-3 py-0.5 bg-[#b9f046] text-black font-bold text-[10px] tracking-widest uppercase">
                                ★ THREAD #{post.id}
                            </div>

                            {isEditingPost ? (
                                <form onSubmit={handleEditPost} className="space-y-4 mt-2">
                                    <div>
                                        <label
                                            htmlFor="editTitle"
                                            className="block text-xs font-bold uppercase tracking-widest text-[#9cb19e] mb-2"
                                        >
                                            Post Title
                                        </label>
                                        <input
                                            id="editTitle"
                                            type="text"
                                            value={editTitle}
                                            onChange={(event) => setEditTitle(event.target.value)}
                                            required
                                            className="w-full bg-[#08100e] border border-[#22352d] px-3.5 py-2.5 text-sm text-white focus:border-[#b9f046] outline-none"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="editContent"
                                            className="block text-xs font-bold uppercase tracking-widest text-[#9cb19e] mb-2"
                                        >
                                            Post Content
                                        </label>
                                        <textarea
                                            id="editContent"
                                            value={editContent}
                                            onChange={(event) => setEditContent(event.target.value)}
                                            rows={8}
                                            required
                                            className="w-full bg-[#08100e] border border-[#22352d] p-3.5 text-xs md:text-sm text-white focus:border-[#b9f046] outline-none resize-y"
                                        />
                                    </div>

                                    <div className="flex flex-wrap gap-3 pt-2">
                                        <button
                                            type="submit"
                                            disabled={editing}
                                            className="px-5 py-2 bg-[#b9f046] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#d2ff6b] disabled:opacity-50"
                                        >
                                            {editing ? "SAVING..." : "SAVE CHANGES"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setIsEditingPost(false)}
                                            className="px-4 py-2 bg-[#14201c] border border-[#293d33] text-[#9cb19e] hover:text-white text-xs font-bold uppercase tracking-wider"
                                        >
                                            CANCEL
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <h1 className="text-2xl md:text-3xl font-black text-[#b9f046] tracking-wide uppercase drop-shadow-[0_2px_10px_rgba(185,240,70,0.25)]">
                                        {post.title}
                                    </h1>

                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#789077] mt-3 pb-4 border-b border-[#182620]">
                                        <Link
                                            to={`/profile/${post.user_id}`}
                                            className="px-2 py-0.5 bg-[#14201c] border border-[#293d33] text-[#b9f046] font-bold hover:text-white hover:border-[#b9f046] transition-colors"
                                        >
                                            @{usernames[post.user_id] ?? `User #${post.user_id}`}
                                        </Link>
                                        <span>Posted {new Date(post.created_at).toLocaleString()}</span>
                                        {new Date(post.updated_at).getTime() !==
                                            new Date(post.created_at).getTime() && (
                                            <span className="text-[#556b5a]">
                                                • Edited {new Date(post.updated_at).toLocaleString()}
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-5 text-xs md:text-sm text-[#d3e5d5] leading-relaxed whitespace-pre-wrap select-text">
                                        {post.content}
                                    </div>

                                    {user && user.id === post.user_id && (
                                        <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t border-[#182620]">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditTitle(post.title);
                                                    setEditContent(post.content);
                                                    setIsEditingPost(true);
                                                }}
                                                className="px-3.5 py-1.5 bg-[#14201c] border border-[#293d33] text-[#b9f046] hover:border-[#b9f046] text-xs font-bold uppercase tracking-wider transition-colors"
                                            >
                                                EDIT POST
                                            </button>

                                            <button
                                                type="button"
                                                onClick={handleDeletePost}
                                                disabled={deleting}
                                                className="px-3.5 py-1.5 bg-red-950/60 border border-red-700 text-red-300 hover:bg-red-900/70 text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition-colors"
                                            >
                                                {deleting ? "DELETING..." : "DELETE POST"}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </article>

                        {/* Error Banner */}
                        {error && (
                            <div className="p-4 bg-red-950/70 border border-red-600 text-red-200 text-xs tracking-wider">
                                ERROR: {error}
                            </div>
                        )}

                        {/* Comments Section */}
                        <section className="space-y-4">
                            <div className="flex items-center justify-between border-b border-[#182620] pb-3">
                                <h2 className="text-sm md:text-base font-bold uppercase tracking-widest text-white">
                                    Comments
                                </h2>
                                <span className="px-2.5 py-0.5 bg-[#14201c] border border-[#293d33] text-[#b9f046] text-[10px] font-bold tracking-widest">
                                    {comments.length} REPLIES
                                </span>
                            </div>

                            {comments.length === 0 ? (
                                <div className="p-6 bg-[#0c1613]/80 border border-[#22352d] text-center text-xs text-[#789077]">
                                    No comments yet. Start the conversation below!
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {comments.map((comment) => (
                                        <div
                                            key={comment.id}
                                            className="bg-[#0c1613]/85 border border-[#22352d] p-4 md:p-5 space-y-2.5"
                                        >
                                            {editingCommentId === comment.id ? (
                                                <form
                                                    onSubmit={(event) => handleEditComment(event, comment.id)}
                                                    className="space-y-3"
                                                >
                                                    <textarea
                                                        value={editCommentContent}
                                                        onChange={(event) =>
                                                            setEditCommentContent(event.target.value)
                                                        }
                                                        rows={4}
                                                        required
                                                        className="w-full bg-[#08100e] border border-[#22352d] p-3 text-xs md:text-sm text-white focus:border-[#b9f046] outline-none resize-y"
                                                    />

                                                    <div className="flex gap-3">
                                                        <button
                                                            type="submit"
                                                            disabled={editing}
                                                            className="px-4 py-2 bg-[#b9f046] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#d2ff6b] disabled:opacity-50"
                                                        >
                                                            {editing ? "SAVING..." : "SAVE CHANGES"}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingCommentId(null);
                                                                setEditCommentContent("");
                                                            }}
                                                            className="px-4 py-2 bg-[#14201c] border border-[#293d33] text-[#9cb19e] hover:text-white text-xs font-bold uppercase tracking-wider"
                                                        >
                                                            CANCEL
                                                        </button>
                                                    </div>
                                                </form>
                                            ) : (
                                                <>
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                        <Link
                                                            to={`/profile/${comment.user_id}`}
                                                            className="text-[#b9f046] font-bold hover:text-white hover:underline transition-colors"
                                                        >
                                                            @{usernames[comment.user_id] ?? `User #${comment.user_id}`}
                                                        </Link>
                                                        <span className="text-[#789077]">
                                                            {new Date(comment.created_at).toLocaleString()}
                                                            {new Date(comment.updated_at).getTime() !==
                                                                new Date(comment.created_at).getTime() && (
                                                                <span className="text-[#556b5a]">
                                                                    {" · "}Edited {new Date(comment.updated_at).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </div>

                                                    <p className="text-xs md:text-sm text-[#d3e5d5] leading-relaxed whitespace-pre-wrap select-text">
                                                        {comment.content}
                                                    </p>

                                                    {user && user.id === comment.user_id && (
                                                        <div className="flex gap-3 pt-2 border-t border-[#182620]">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditCommentContent(comment.content);
                                                                    setEditingCommentId(comment.id);
                                                                }}
                                                                className="text-[#b9f046] hover:text-[#d2ff6b] text-[11px] font-bold uppercase tracking-wider"
                                                            >
                                                                EDIT COMMENT
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteComment(comment.id)}
                                                                disabled={deleting}
                                                                className="text-red-400 hover:text-red-300 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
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
                        </section>

                        {/* Add Comment Form */}
                        <section className="bg-[#0c1613]/90 border-2 border-[#22352d] p-5 md:p-6">
                            {isAuthenticated ? (
                                <form onSubmit={handleSubmitComment} className="space-y-4">
                                    <label
                                        htmlFor="newComment"
                                        className="block text-xs font-bold uppercase tracking-widest text-white"
                                    >
                                        Add a Comment
                                    </label>

                                    <textarea
                                        id="newComment"
                                        value={newComment}
                                        onChange={(event) => setNewComment(event.target.value)}
                                        placeholder="Write your reply..."
                                        rows={4}
                                        required
                                        className="w-full bg-[#08100e] border border-[#22352d] p-3.5 text-xs md:text-sm text-white placeholder-[#556b5a] resize-y focus:border-[#b9f046] outline-none transition-colors"
                                    />

                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            data-sfx="custom"
                                            disabled={submitting || !newComment.trim()}
                                            className="px-6 py-2.5 bg-[#b9f046] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#d2ff6b] shadow-[0_0_15px_rgba(185,240,70,0.25)] disabled:opacity-50 transition-colors"
                                        >
                                            {submitting ? "SUBMITTING..." : "POST COMMENT ▶"}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="text-center py-2 text-xs text-[#789077]">
                                    <Link
                                        to="/login"
                                        className="text-[#b9f046] font-bold hover:underline uppercase tracking-wider"
                                    >
                                        Log in
                                    </Link>{" "}
                                    to join the discussion.
                                </div>
                            )}
                        </section>
                    </>
                ) : null}
            </main>

            {/* Bottom Footer */}
            <footer className="relative z-10 flex justify-between items-center text-[10px] text-[#556b5a] tracking-widest uppercase">
                <span>[ BACKSPACE ] BACK TO FORUMS</span>
                <span>ONE SEWER. ONE CROWN.</span>
            </footer>
        </div>
    );
};

export default PostDetail;
