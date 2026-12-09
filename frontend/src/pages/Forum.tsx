/**
 * @file Forum.tsx
 * @description Displays forum posts and allows users to browse discussions.
 */

import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { useAudio } from "../context/AudioContext.js";
import { apiRequest } from "../services/api.js";
import * as postApi from "../services/postApi.js";
import * as leaderboardApi from "../services/leaderboardApi.js";
import type { LeaderboardRunEntry } from "../services/leaderboardApi.js";
import type { Post } from "../types/post.js";
import type { User } from "../types/user.js";

export const Forum: React.FC = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { playSfx } = useAudio();

    const [posts, setPosts] = useState<Post[]>([]);
    const [topRuns, setTopRuns] = useState<LeaderboardRunEntry[]>([]);
    const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(true);
    const [usernames, setUsernames] = useState<Record<number, string>>({});
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [sortOrder, setSortOrder] = useState<string>("newest");
    const [selectedAuthor, setSelectedAuthor] = useState<string>("all");
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const handleBack = useCallback(() => {
        playSfx("/assets/audio/sfx/menu_select.wav");
        navigate("/");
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
                        : "Failed to load forum posts."
                );
            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        loadPosts();

        leaderboardApi
            .getTopScores(5)
            .then((runs) => {
                if (isActive) setTopRuns(runs);
            })
            .catch(() => {
                if (isActive) setTopRuns([]);
            })
            .finally(() => {
                if (isActive) setLeaderboardLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, []);

    // Filter and sort posts
    const filteredPosts = posts
        .filter((post) => {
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
                return (
                    new Date(a.created_at).getTime() -
                    new Date(b.created_at).getTime()
                );
            }

            return (
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
        });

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
                    <span>BACK</span>
                </button>

                <div className="flex items-center gap-2 text-[#789077] bg-black/60 px-3 py-1.5 border border-[#2b3a2a]">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#b9f046] animate-pulse" />
                    <span>SOCIAL & FORUMS</span>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 flex-1 flex flex-col max-w-4xl mx-auto w-full my-6 space-y-6">
                {/* Page Header Titles */}
                <section className="text-center">
                    <h1 className="text-3xl md:text-5xl font-black tracking-wider text-[#b9f046] uppercase drop-shadow-[0_2px_10px_rgba(185,240,70,0.3)]">
                        Sewer Forums
                    </h1>
                    <p className="text-xs md:text-sm text-[#789077] mt-2 tracking-widest uppercase">
                        Discuss strategies, trade tips, and read burrow announcements.
                    </p>
                </section>

                {/* Top 5 Sewer Leaderboard */}
                <section className="bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)] p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#182620] pb-3">
                        <div className="flex items-center gap-2.5">
                            <span className="text-lg">🏆</span>
                            <div>
                                <h2 className="text-sm md:text-base font-black uppercase tracking-widest text-[#b9f046]">
                                    Top 5 Sewer Runs
                                </h2>
                                <p className="text-[10px] text-[#789077] uppercase tracking-wider">
                                    Standard &amp; custom-character runs without cheats or custom cards
                                </p>
                            </div>
                        </div>
                        <Link
                            to="/leaderboard"
                            className="px-3 py-1.5 bg-[#14201c] border border-[#293d33] text-[#9cb19e] hover:border-[#b9f046] hover:text-[#b9f046] text-[10px] font-bold uppercase tracking-wider transition-colors"
                        >
                            FULL LEADERBOARD →
                        </Link>
                    </div>

                    {leaderboardLoading ? (
                        <div className="py-4 text-center text-xs text-[#789077] uppercase tracking-widest animate-pulse">
                            Loading top runs...
                        </div>
                    ) : topRuns.length === 0 ? (
                        <div className="py-4 text-center text-xs text-[#789077]">
                            No eligible completed runs yet. Complete a run without cheats or custom cards to claim #1!
                        </div>
                    ) : (
                        <div className="divide-y divide-[#182620]">
                            <div className="grid grid-cols-12 text-[10px] uppercase tracking-widest text-[#789077] pb-2 font-bold">
                                <span className="col-span-2">Rank</span>
                                <span className="col-span-4">Username</span>
                                <span className="col-span-3 hidden sm:block">Depth / Rat</span>
                                <span className="col-span-6 sm:col-span-3 text-right">XP Accumulated</span>
                            </div>
                            {topRuns.map((entry, idx) => (
                                <div
                                    key={entry.run_id}
                                    className="grid grid-cols-12 items-center py-2 text-xs"
                                >
                                    <span
                                        className={`col-span-2 font-black ${
                                            idx === 0
                                                ? "text-yellow-300"
                                                : idx === 1
                                                ? "text-slate-300"
                                                : idx === 2
                                                ? "text-amber-500"
                                                : "text-[#789077]"
                                        }`}
                                    >
                                        #{idx + 1}
                                    </span>
                                    <Link
                                        to={`/profile/${entry.user_id}`}
                                        state={{ from: "/forum" }}
                                        className="col-span-4 font-bold text-white break-words pr-2 hover:text-[#b9f046] hover:underline transition-colors"
                                    >
                                        @{entry.username}
                                    </Link>
                                    <span className="col-span-3 hidden sm:block text-[11px] text-[#9cb19e] break-words pr-2">
                                        Depth {entry.level_reached}
                                        {entry.character_title ? ` · ${entry.character_title}` : ""}
                                    </span>
                                    <span className="col-span-6 sm:col-span-3 text-right font-black text-[#b9f046]">
                                        {Math.round(entry.score).toLocaleString()} XP
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Controls & Filter Bar */}
                <section className="bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)] p-5 space-y-4 relative">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#182620] pb-4">
                        <div className="flex items-center gap-3">
                            <h2 className="text-sm md:text-base font-bold uppercase tracking-widest text-white">
                                Recent Discussions
                            </h2>
                            <span className="px-2 py-0.5 bg-[#14201c] border border-[#293d33] text-[#b9f046] text-[10px] font-bold tracking-widest">
                                {filteredPosts.length} POSTS
                            </span>
                        </div>

                        {isAuthenticated ? (
                            <Link
                                to="/forum/create"
                                onClick={() => playSfx("/assets/audio/sfx/menu_select.wav")}
                                className="px-4 py-2 bg-[#b9f046] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#d2ff6b] shadow-[0_0_15px_rgba(185,240,70,0.25)] transition-colors"
                            >
                                + CREATE POST
                            </Link>
                        ) : (
                            <Link
                                to="/login"
                                className="px-4 py-2 bg-[#14201c] border border-[#293d33] text-[#9cb19e] hover:border-[#b9f046] hover:text-[#b9f046] text-xs font-bold uppercase tracking-wider transition-colors"
                            >
                                LOG IN TO POST
                            </Link>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search posts by title or content..."
                            className="md:col-span-6 bg-[#08100e] border border-[#22352d] px-3.5 py-2.5 text-xs text-white placeholder-[#556b5a] focus:border-[#b9f046] outline-none transition-colors"
                        />

                        <select
                            value={selectedAuthor}
                            onChange={(event) => setSelectedAuthor(event.target.value)}
                            className="md:col-span-3 bg-[#08100e] border border-[#22352d] px-3 py-2.5 text-xs text-[#b6c7b5] focus:border-[#b9f046] outline-none transition-colors uppercase tracking-wider"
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
                            className="md:col-span-3 bg-[#08100e] border border-[#22352d] px-3 py-2.5 text-xs text-[#b6c7b5] focus:border-[#b9f046] outline-none transition-colors uppercase tracking-wider"
                        >
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                        </select>
                    </div>
                </section>

                {/* Posts Feed */}
                {loading && (
                    <div className="text-center py-16 text-[#8ca872] tracking-widest text-xs uppercase animate-pulse">
                        [ TUNING INTO BURROW TRANSMISSIONS... ]
                    </div>
                )}

                {error && (
                    <div className="p-5 bg-red-950/70 border border-red-600 text-red-200 text-xs tracking-wider">
                        ERROR: {error}
                    </div>
                )}

                {!loading && !error && filteredPosts.length === 0 && (
                    <div className="p-10 bg-[#0c1613]/90 border-2 border-[#22352d] text-center space-y-3">
                        <div className="text-3xl">📜</div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-widest">
                            No Transmissions Found
                        </h3>
                        <p className="text-xs text-[#789077]">
                            {posts.length === 0
                                ? "No posts found. Start the discussion!"
                                : "No posts match your current search or author filter."}
                        </p>
                    </div>
                )}

                {!loading && !error && filteredPosts.length > 0 && (
                    <div className="space-y-4">
                        {filteredPosts.map((post) => (
                            <article
                                key={post.id}
                                className="p-5 bg-[#0c1613]/90 border-2 border-[#22352d] hover:border-[#b9f046] shadow-[0_0_20px_rgba(0,0,0,0.45)] transition-colors group"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <Link
                                        to={`/forum/${post.id}`}
                                        className="text-base md:text-lg font-black text-[#b9f046] group-hover:text-[#d2ff6b] tracking-wide uppercase hover:underline"
                                    >
                                        {post.title}
                                    </Link>

                                    <span className="text-[10px] text-[#789077] bg-[#08100e] border border-[#182620] px-2.5 py-1 uppercase tracking-widest">
                                        {new Date(post.created_at).toLocaleDateString()}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#789077] mt-2">
                                    <Link
                                        to={`/profile/${post.user_id}`}
                                        state={{ from: "/forum" }}
                                        className="text-[#9cb19e] font-bold hover:text-[#b9f046] hover:underline transition-colors"
                                    >
                                        @{usernames[post.user_id] ?? `User #${post.user_id}`}
                                    </Link>
                                    <span>•</span>
                                    <span>{new Date(post.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                </div>

                                <p className="text-xs md:text-sm text-[#b6c7b5] mt-3 leading-relaxed whitespace-pre-wrap select-text border-t border-[#182620] pt-3">
                                    {post.content.length > 220
                                        ? `${post.content.substring(0, 220)}...`
                                        : post.content}
                                </p>

                                <div className="mt-4 flex justify-end">
                                    <Link
                                        to={`/forum/${post.id}`}
                                        className="px-3.5 py-1.5 bg-[#14201c] border border-[#293d33] text-[#b9f046] group-hover:bg-[#b9f046] group-hover:text-black text-xs font-bold uppercase tracking-wider transition-colors"
                                    >
                                        VIEW DISCUSSION →
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </main>

            {/* Bottom Footer */}
            <footer className="relative z-10 flex justify-between items-center text-[10px] text-[#556b5a] tracking-widest uppercase">
                <span>[ BACKSPACE ] RETURN TO MENU</span>
                <span>ONE SEWER. ONE CROWN.</span>
            </footer>
        </div>
    );
};

export default Forum;
