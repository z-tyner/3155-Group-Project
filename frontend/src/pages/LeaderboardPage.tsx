/**
 * @file LeaderboardPage.tsx
 * @description Displays the top eligible completed runs ranked by accumulated XP.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as leaderboardApi from "../services/leaderboardApi.js";
import type { LeaderboardRunEntry } from "../services/leaderboardApi.js";

export const LeaderboardPage: React.FC = () => {
    const [runs, setRuns] = useState<LeaderboardRunEntry[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        leaderboardApi
            .getTopScores(25)
            .then((data) => {
                if (active) setRuns(data);
            })
            .catch((err) => {
                if (active) setError(err instanceof Error ? err.message : "Failed to load leaderboard.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    return (
        <div
            className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex flex-col justify-between p-6 md:p-10 select-none overflow-x-hidden font-mono"
            style={{ fontFamily: `'Courier New', Courier, monospace, 'Press Start 2P'` }}
        >
            <div className="max-w-4xl mx-auto w-full space-y-6">
                <header className="flex justify-between items-center text-xs tracking-widest uppercase">
                    <Link
                        to="/"
                        className="px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors"
                    >
                        ← MAIN MENU
                    </Link>
                    <Link
                        to="/forum"
                        className="px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors"
                    >
                        SOCIAL &amp; FORUMS →
                    </Link>
                </header>

                <section className="text-center">
                    <h1 className="text-3xl md:text-5xl font-black tracking-wider text-[#b9f046] uppercase">
                        Sewer Leaderboard
                    </h1>
                    <p className="text-xs md:text-sm text-[#789077] mt-2 tracking-widest uppercase">
                        Top runs ranked by accumulated XP (cheats &amp; custom cards excluded).
                    </p>
                </section>

                <section className="p-5 bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)]">
                    <div className="grid grid-cols-12 text-xs uppercase text-[#789077] border-b border-[#182620] pb-2 mb-2 font-bold">
                        <span className="col-span-2">Rank</span>
                        <span className="col-span-4">Username</span>
                        <span className="col-span-2">Depth</span>
                        <span className="col-span-2 hidden sm:block">Rat</span>
                        <span className="col-span-4 sm:col-span-2 text-right">XP</span>
                    </div>

                    {loading ? (
                        <div className="text-xs text-[#789077] py-6 text-center uppercase tracking-widest animate-pulse">
                            Loading leaderboard...
                        </div>
                    ) : error ? (
                        <div className="text-xs text-red-400 py-6 text-center">{error}</div>
                    ) : runs.length === 0 ? (
                        <div className="text-sm text-[#789077] py-6 text-center">
                            No runs to show.
                        </div>
                    ) : (
                        <div className="divide-y divide-[#182620]">
                            {runs.map((entry, idx) => (
                                <div key={entry.run_id} className="grid grid-cols-12 items-center py-2.5 text-xs">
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
                                        state={{ from: "/leaderboard" }}
                                        className="col-span-4 font-bold text-white break-words pr-2 hover:text-[#b9f046] hover:underline transition-colors"
                                    >
                                        @{entry.username}
                                    </Link>
                                    <span className="col-span-2 text-[#9cb19e]">
                                        Depth {entry.level_reached}
                                    </span>
                                    <span className="col-span-2 hidden sm:block text-[#789077] break-words pr-2">
                                        {entry.character_title ?? "Rat"}
                                    </span>
                                    <span className="col-span-4 sm:col-span-2 text-right font-black text-[#b9f046]">
                                        {Math.round(entry.score).toLocaleString()} XP
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default LeaderboardPage;
