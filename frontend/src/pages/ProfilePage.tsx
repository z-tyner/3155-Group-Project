/**
 * @file ProfilePage.tsx
 * @description Displays the authenticated user's profile, custom content, and account management options.
 */

import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import * as userApi from "../services/userApi.js";
import type { UserProfileUpdate } from "../types/user.js";
import type { Card } from "../types/card.js";
import type { Character } from "../types/character.js";

export const ProfilePage: React.FC = () => {
    const { user, updateUser, logout, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    const [cards, setCards] = useState<Card[]>([]);
    const [characters, setCharacters] = useState<Character[]>([]);
    const [loadingContent, setLoadingContent] = useState<boolean>(true);
    const [error, setError] = useState<string>("");

    const [editing, setEditing] = useState<boolean>(false);
    const [username, setUsername] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [saving, setSaving] = useState<boolean>(false);
    const [saveMessage, setSaveMessage] = useState<string>("");

    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);

    // Load the user's custom cards and characters
    useEffect(() => {
        if (!user) return;

        setUsername(user.username);
        setEmail(user.email);

        const loadContent = async () => {
            setLoadingContent(true);
            setError("");

            try {
                const [userCards, userCharacters] = await Promise.all([
                    userApi.getUserCards(user.id),
                    userApi.getUserCharacters(user.id),
                ]);

                setCards(userCards);
                setCharacters(userCharacters);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Unable to load profile content.");
            } finally {
                setLoadingContent(false);
            }
        };

        loadContent();
    }, [user]);

    // Save changes to the user's account information
    const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const updates: UserProfileUpdate = {};

        if (username.trim() !== user?.username) {
            updates.username = username.trim();
        }

        if (email.trim() !== user?.email) {
            updates.email = email.trim();
        }

        if (Object.keys(updates).length === 0) {
            setEditing(false);
            return;
        }

        setSaving(true);
        setSaveMessage("");

        try {
            await updateUser(updates);
            setEditing(false);
            setSaveMessage("PROFILE UPDATED SUCCESSFULLY.");
        } catch (err) {
            setSaveMessage(err instanceof Error ? err.message : "Unable to update profile.");
        } finally {
            setSaving(false);
        }
    };

    // Delete the authenticated user's account
    const handleDeleteAccount = async () => {
        setDeleting(true);
        setError("");

        try {
            await userApi.deleteCurrentUser();
            logout();
            navigate("/login");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to delete account.");
            setDeleting(false);
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex items-center justify-center font-mono">
                LOADING PROFILE...
            </div>
        );
    }

    if (!user) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex flex-col items-center justify-center gap-4 font-mono">
                <p>YOU MUST BE LOGGED IN TO VIEW YOUR PROFILE.</p>
                <Link to="/login" className="text-[#b9f046] hover:underline">
                    RETURN TO LOGIN
                </Link>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen bg-[#070c0a] text-[#b6c7b5] p-6 md:p-10 font-mono"
            style={{ fontFamily: `'Courier New', Courier, monospace, 'Press Start 2P'` }}
        >
            <div className="max-w-6xl mx-auto space-y-6">

                {/* Header */}
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1b2b23] pb-4">
                    <Link
                        to="/"
                        className="px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-xs text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors uppercase tracking-widest"
                    >
                        ← BACK TO MAIN MENU
                    </Link>

                    <div className="flex items-center gap-2 text-xs text-[#789077] bg-black/60 px-3 py-1.5 border border-[#2b3a2a] uppercase tracking-widest">
                        <span className="inline-block w-2 h-2 rounded-full bg-[#b9f046] animate-pulse" />
                        <span>USER PROFILE</span>
                    </div>
                </header>

                {/* Page Title */}
                <div>
                    <h1 className="text-3xl md:text-4xl font-black text-[#b9f046] tracking-wider uppercase">
                        PLAYER PROFILE
                    </h1>
                    <p className="text-xs text-[#789077] mt-2 tracking-widest uppercase">
                        Manage your account and view your custom creations.
                    </p>
                </div>

                {/* Error / Status Messages */}
                {error && (
                    <div className="border border-red-800 bg-red-950/30 text-red-400 p-3 text-sm">
                        {error}
                    </div>
                )}

                {saveMessage && (
                    <div className="border border-[#2b3a2a] bg-black/40 text-[#b9f046] p-3 text-sm">
                        {saveMessage}
                    </div>
                )}

                {/* Account Information */}
                <section className="border border-[#22352d] bg-[#0c1613] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b2b23] pb-3">
                        <h2 className="text-lg font-bold text-[#b9f046] uppercase tracking-wider">
                            Account Information
                        </h2>

                        {!editing && (
                            <button
                                type="button"
                                onClick={() => {
                                    setUsername(user.username);
                                    setEmail(user.email);
                                    setEditing(true);
                                    setSaveMessage("");
                                }}
                                className="border border-[#2b3a2a] px-3 py-1.5 text-xs text-[#8ba28a] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors"
                            >
                                EDIT PROFILE
                            </button>
                        )}
                    </div>

                    {editing ? (
                        <form onSubmit={handleSaveProfile} className="space-y-4">
                            <div>
                                <label className="block text-xs text-[#789077] uppercase mb-2">
                                    Username
                                </label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(event) => setUsername(event.target.value)}
                                    required
                                    className="w-full bg-black/60 border border-[#2b3a2a] p-3 text-sm text-white focus:border-[#b9f046] outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-[#789077] uppercase mb-2">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    required
                                    className="w-full bg-black/60 border border-[#2b3a2a] p-3 text-sm text-white focus:border-[#b9f046] outline-none"
                                />
                            </div>

                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="bg-[#b9f046] text-black px-4 py-2 text-xs font-bold uppercase hover:bg-[#a5dc35] disabled:opacity-50"
                                >
                                    {saving ? "SAVING..." : "SAVE CHANGES"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditing(false);
                                        setUsername(user.username);
                                        setEmail(user.email);
                                        setSaveMessage("");
                                    }}
                                    className="border border-[#2b3a2a] px-4 py-2 text-xs text-[#8ba28a] hover:text-white"
                                >
                                    CANCEL
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-[#789077] uppercase mb-1">Username</p>
                                <p className="text-white">{user.username}</p>
                            </div>

                            <div>
                                <p className="text-xs text-[#789077] uppercase mb-1">Email</p>
                                <p className="text-white break-all">{user.email}</p>
                            </div>

                            <div>
                                <p className="text-xs text-[#789077] uppercase mb-1">Member Since</p>
                                <p className="text-white">
                                    {new Date(user.created_at).toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                    )}
                </section>

                {/* Custom Content */}
                <section className="space-y-4">
                    <h2 className="text-lg font-bold text-[#b9f046] uppercase tracking-wider">
                        Custom Content
                    </h2>

                    {loadingContent ? (
                        <p className="text-sm text-[#789077]">LOADING CUSTOM CONTENT...</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                            {/* Custom Characters */}
                            <div className="border border-[#22352d] bg-[#0c1613] p-5 space-y-3">
                                <div className="flex justify-between items-center border-b border-[#1b2b23] pb-3">
                                    <h3 className="text-sm font-bold text-[#b9f046] uppercase">
                                        Custom Characters
                                    </h3>
                                    <span className="text-xs text-[#789077]">
                                        {characters.length} TOTAL
                                    </span>
                                </div>

                                {characters.length === 0 ? (
                                    <p className="text-xs text-[#789077]">
                                        No custom characters created yet.
                                    </p>
                                ) : (
                                    <ul className="space-y-2">
                                        {characters.map((character) => (
                                            <li
                                                key={character.id}
                                                className="flex items-center gap-3 border-b border-[#1b2b23] pb-2"
                                            >
                                                {character.sprite_url && (
                                                    <img
                                                        src={character.sprite_url}
                                                        alt={character.title}
                                                        className="w-10 h-10 object-contain bg-black/40"
                                                    />
                                                )}
                                                <div>
                                                    <p className="text-sm text-white">
                                                        {character.title}
                                                    </p>
                                                    <p className="text-xs text-[#789077]">
                                                        HP: {character.hp} | ATK: {character.attack}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {/* Custom Cards */}
                            <div className="border border-[#22352d] bg-[#0c1613] p-5 space-y-3">
                                <div className="flex justify-between items-center border-b border-[#1b2b23] pb-3">
                                    <h3 className="text-sm font-bold text-[#b9f046] uppercase">
                                        Custom Cards
                                    </h3>
                                    <span className="text-xs text-[#789077]">
                                        {cards.length} TOTAL
                                    </span>
                                </div>

                                {cards.length === 0 ? (
                                    <p className="text-xs text-[#789077]">
                                        No custom cards created yet.
                                    </p>
                                ) : (
                                    <ul className="space-y-2">
                                        {cards.map((card) => (
                                            <li
                                                key={card.id}
                                                className="flex items-center gap-3 border-b border-[#1b2b23] pb-2"
                                            >
                                                {card.image_url && (
                                                    <img
                                                        src={card.image_url}
                                                        alt={card.title}
                                                        className="w-10 h-10 object-contain bg-black/40"
                                                    />
                                                )}
                                                <div>
                                                    <p className="text-sm text-white">
                                                        {card.title}
                                                    </p>
                                                    <p className="text-xs text-[#789077]">
                                                        {card.effect_type.toUpperCase()} | VALUE: {card.value}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                {/* Account Management */}
                <section className="border border-red-900/60 bg-red-950/10 p-5 space-y-3">
                    <h2 className="text-lg font-bold text-red-400 uppercase tracking-wider">
                        Account Management
                    </h2>

                    <p className="text-xs text-[#b6c7b5]">
                        Permanently delete your account and associated content. This action cannot be undone.
                    </p>

                    {!showDeleteConfirmation ? (
                        <button
                            type="button"
                            onClick={() => setShowDeleteConfirmation(true)}
                            className="border border-red-700 text-red-400 px-4 py-2 text-xs font-bold uppercase hover:bg-red-950/50"
                        >
                            DELETE ACCOUNT
                        </button>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-sm text-red-300">
                                Are you sure? Your account and associated content will be permanently deleted.
                            </p>

                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={handleDeleteAccount}
                                    disabled={deleting}
                                    className="bg-red-700 text-white px-4 py-2 text-xs font-bold uppercase hover:bg-red-600 disabled:opacity-50"
                                >
                                    {deleting ? "DELETING..." : "CONFIRM DELETE"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowDeleteConfirmation(false)}
                                    disabled={deleting}
                                    className="border border-[#2b3a2a] px-4 py-2 text-xs text-[#8ba28a] hover:text-white"
                                >
                                    CANCEL
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default ProfilePage;
