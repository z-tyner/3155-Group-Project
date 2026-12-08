/**
 * @file CreatePost.tsx
 * @description Allows authenticated users to create forum posts with styling matching the Sewer Forums.
 */

import React, { useState, useEffect, useCallback } from "react";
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

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (title.trim() === "" || content.trim() === "") {
            setError("Post title and content cannot be empty.");
            return;
        }

        setError(null);
        setIsSubmitting(true);

        try {
            const newPost = await postApi.createPost({
                title: title.trim(),
                content: content.trim(),
            });

            playSfx("/assets/audio/sfx/ForumsPost.wav");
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

    if (authLoading) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#8ca872] flex items-center justify-center font-mono text-xs uppercase tracking-widest animate-pulse">
                [ LOADING BURROW CREDENTIALS... ]
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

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

            {/* Header */}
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
                    <span>NEW TRANSMISSION</span>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 flex-1 flex flex-col max-w-3xl mx-auto w-full my-6 space-y-6">
                <section className="text-center">
                    <h1 className="text-3xl md:text-5xl font-black tracking-wider text-[#b9f046] uppercase drop-shadow-[0_2px_10px_rgba(185,240,70,0.3)]">
                        Create a Post
                    </h1>
                    <p className="text-xs md:text-sm text-[#789077] mt-2 tracking-widest uppercase">
                        Broadcast a new discussion to the burrow community.
                    </p>
                </section>

                <form
                    onSubmit={handleSubmit}
                    className="bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)] p-6 md:p-8 space-y-6"
                >
                    <div>
                        <label
                            htmlFor="postTitle"
                            className="block text-xs font-bold uppercase tracking-widest text-[#b9f046] mb-2"
                        >
                            Post Title
                        </label>
                        <input
                            id="postTitle"
                            type="text"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            placeholder="Enter your post title..."
                            required
                            className="w-full bg-[#08100e] border border-[#22352d] px-3.5 py-3 text-sm text-white placeholder-[#556b5a] focus:border-[#b9f046] outline-none transition-colors"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="postContent"
                            className="block text-xs font-bold uppercase tracking-widest text-[#b9f046] mb-2"
                        >
                            Transmission Body
                        </label>
                        <textarea
                            id="postContent"
                            value={content}
                            onChange={(event) => setContent(event.target.value)}
                            placeholder="Share your strategy, bug report, or burrow tale..."
                            rows={9}
                            required
                            className="w-full bg-[#08100e] border border-[#22352d] p-3.5 text-xs md:text-sm text-white placeholder-[#556b5a] resize-y focus:border-[#b9f046] outline-none transition-colors leading-relaxed"
                        />
                    </div>

                    {error && (
                        <div className="p-3.5 bg-red-950/70 border border-red-600 text-red-200 text-xs tracking-wider">
                            ERROR: {error}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#182620]">
                        <Link
                            to="/forum"
                            className="px-5 py-2.5 bg-[#14201c] border border-[#293d33] text-[#9cb19e] hover:border-[#b9f046] hover:text-[#b9f046] text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                            CANCEL
                        </Link>
                        <button
                            type="submit"
                            data-sfx="custom"
                            disabled={isSubmitting || !title.trim() || !content.trim()}
                            className="px-6 py-2.5 bg-[#b9f046] text-black text-xs font-black uppercase tracking-wider hover:bg-[#d2ff6b] shadow-[0_0_15px_rgba(185,240,70,0.25)] disabled:opacity-50 transition-colors"
                        >
                            {isSubmitting ? "TRANSMITTING..." : "PUBLISH POST ▶"}
                        </button>
                    </div>
                </form>
            </main>

            {/* Footer */}
            <footer className="relative z-10 flex justify-between items-center text-[10px] text-[#556b5a] tracking-widest uppercase">
                <span>[ BACKSPACE ] RETURN TO FORUMS</span>
                <span>ONE SEWER. ONE CROWN.</span>
            </footer>
        </div>
    );
};

export default CreatePost;
