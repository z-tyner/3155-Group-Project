/**
 * @file PublicProfilePage.tsx
 * @description Displays a public view of a user's profile, including their custom characters, cards, and top runs.
 */

import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import * as userApi from "../services/userApi.js";
import type { User } from "../types/user.js";
import type { Card } from "../types/card.js";
import type { Character } from "../types/character.js";

interface UserRun {
    run_id: number;
    user_id: number;
    username: string;
    character_title: string | null;
    score: number;
    level_reached: number;
    completed_at: string;
}

export const PublicProfilePage: React.FC = () => {
    const { id } = useParams<{ id: string }>();

    const location = useLocation();
    const returnTo = location.state?.from || "/leaderboard";

    const [profile, setProfile] = useState<User | null>(null);
    const [cards, setCards] = useState<Card[]>([]);
    const [characters, setCharacters] = useState<Character[]>([]);
    const [runs, setRuns] = useState<UserRun[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>("");

    useEffect(() => {
        const loadProfile = async () => {
            const userId = Number(id);

            if (!Number.isSafeInteger(userId) || userId <= 0) {
                setError("Invalid player ID.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const [
                    user,
                    userCards,
                    userCharacters,
                    userRuns
                ] = await Promise.all([
                    userApi.getUserById(userId),
                    userApi.getUserCards(userId),
                    userApi.getUserCharacters(userId),
                    userApi.getUserRuns(userId)
                ]);

                setProfile(user);
                setCards(userCards);
                setCharacters(userCharacters);
                setRuns(userRuns);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load player profile."
                );
            } finally {
                setLoading(false);
            }
        };

        loadProfile();
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex items-center justify-center font-mono">
                LOADING PLAYER PROFILE...
            </div>
        );
    }

    if (error || !profile) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex flex-col items-center justify-center gap-4 font-mono">
                <p className="text-red-400">
                    {error || "PLAYER NOT FOUND."}
                </p>
                <Link to={returnTo} className="text-[#b9f046] hover:underline">
                    RETURN
                </Link>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen bg-[#070c0a] text-[#b6c7b5] p-6 md:p-10 font-mono"
            style={{ fontFamily: "'Courier New', Courier, monospace" }}
        >
            <div className="max-w-6xl mx-auto space-y-6">

                <header className="flex items-center justify-between border-b border-[#1b2b23] pb-4">
                    <Link
                        to={returnTo}
                        className="px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-xs text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046]"
                    >
                        ← BACK
                    </Link>
                    <span className="text-xs text-[#789077] uppercase tracking-widest">
                        PLAYER PROFILE
                    </span>
                </header>

                <section className="border border-[#22352d] bg-[#0c1613] p-6 space-y-3">
                    <h1 className="text-3xl font-black text-[#b9f046] uppercase">
                        {profile.username}
                    </h1>
                    <p className="text-xs text-[#789077] uppercase">
                        Member Since: {new Date(profile.created_at).toLocaleDateString()}
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-lg font-bold text-[#b9f046] uppercase">
                        Top Runs
                    </h2>

                    <div className="border border-[#22352d] bg-[#0c1613] p-5">
                        {runs.length === 0 ? (
                            <p className="text-xs text-[#789077]">
                                No leaderboard-eligible runs yet.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {runs.map((run, index) => (
                                    <div
                                        key={run.run_id}
                                        className="flex flex-wrap justify-between gap-3 border-b border-[#1b2b23] pb-3"
                                    >
                                        <div>
                                            <p className="text-sm text-white">
                                                #{index + 1} — {run.character_title || "Unknown Character"}
                                            </p>
                                            <p className="text-xs text-[#789077]">
                                                LEVEL {run.level_reached} | {new Date(run.completed_at).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <p className="text-sm text-[#b9f046]">
                                            SCORE: {run.score}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div className="border border-[#22352d] bg-[#0c1613] p-5 space-y-3">
                        <h2 className="text-sm font-bold text-[#b9f046] uppercase border-b border-[#1b2b23] pb-3">
                            Custom Characters ({characters.length})
                        </h2>

                        {characters.length === 0 ? (
                            <p className="text-xs text-[#789077]">
                                No custom characters created yet.
                            </p>
                        ) : (
                            characters.map((character) => (
                                <div key={character.id} className="flex items-center gap-3 border-b border-[#1b2b23] pb-2">
                                    {character.sprite_url && (
                                        <img
                                            src={character.sprite_url}
                                            alt={character.title}
                                            className="w-10 h-10 object-contain bg-black/40"
                                        />
                                    )}
                                    <div>
                                        <p className="text-sm text-white">{character.title}</p>
                                        <p className="text-xs text-[#789077]">
                                            HP: {character.hp} | ATK: {character.attack}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="border border-[#22352d] bg-[#0c1613] p-5 space-y-3">
                        <h2 className="text-sm font-bold text-[#b9f046] uppercase border-b border-[#1b2b23] pb-3">
                            Custom Cards ({cards.length})
                        </h2>

                        {cards.length === 0 ? (
                            <p className="text-xs text-[#789077]">
                                No custom cards created yet.
                            </p>
                        ) : (
                            cards.map((card) => (
                                <div key={card.id} className="flex items-center gap-3 border-b border-[#1b2b23] pb-2">
                                    {card.image_url && (
                                        <img
                                            src={card.image_url}
                                            alt={card.title}
                                            className="w-10 h-10 object-contain bg-black/40"
                                        />
                                    )}
                                    <div>
                                        <p className="text-sm text-white">{card.title}</p>
                                        <p className="text-xs text-[#789077]">
                                            {card.effect_type.toUpperCase()} | VALUE: {card.value}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                </section>
            </div>
        </div>
    );
};

export default PublicProfilePage;
