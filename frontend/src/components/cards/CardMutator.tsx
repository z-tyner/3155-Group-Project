/**
 * @file CardMutator.tsx
 * @description Custom card creation and editing studio matching the Character Customizer aesthetic.
 * Lets players prompt the Grand Mutator AI to generate a card, manually edit its name and description,
 * preview it live, save it to their roster, and edit or delete existing custom cards.
 */

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.js";
import { apiRequest } from "../../services/api.js";
import * as cardApi from "../../services/cardApi.js";
import { CARD_RARITIES, type Card, type CardRarity, type EffectType } from "../../types/card.js";

interface GeneratedCardPreview {
    title: string;
    description: string;
    effect_type: EffectType;
    value: number;
    image_url: string;
}

const EFFECT_META: Record<
    EffectType,
    { label: string; icon: string; badgeClass: string; unit: string }
> = {
    damage: {
        label: "DAMAGE",
        icon: "⚔️",
        badgeClass: "bg-red-950/80 text-red-300 border-red-600/60",
        unit: "DMG",
    },
    shield: {
        label: "SHIELD",
        icon: "🛡️",
        badgeClass: "bg-blue-950/80 text-blue-300 border-blue-500/60",
        unit: "SHIELD",
    },
    heal: {
        label: "HEAL",
        icon: "💚",
        badgeClass: "bg-green-950/80 text-[#b9f046] border-green-500/60",
        unit: "HP",
    },
    speed: {
        label: "SPEED",
        icon: "⚡",
        badgeClass: "bg-yellow-950/80 text-yellow-300 border-yellow-500/60",
        unit: "SPD",
    },
    item: {
        label: "ITEM",
        icon: "🎒",
        badgeClass: "bg-purple-950/80 text-purple-200 border-purple-500/60",
        unit: "QTY",
    },
};

const RARITY_META: Record<
    CardRarity,
    { label: string; tierLabel: string; spawnHint: string; badgeClass: string; activeBtnClass: string }
> = {
    common: {
        label: "Safe to Consume",
        tierLabel: "COMMON",
        spawnHint: "High spawn rate",
        badgeClass: "bg-slate-800/90 text-slate-200 border-slate-500/70",
        activeBtnClass: "bg-slate-800/90 border-slate-300 text-white shadow-[0_0_10px_rgba(203,213,225,0.2)]",
    },
    uncommon: {
        label: "Slightly Toxic",
        tierLabel: "UNCOMMON",
        spawnHint: "Moderate spawn rate",
        badgeClass: "bg-green-950/90 text-[#b9f046] border-[#b9f046]/70",
        activeBtnClass: "bg-[#152820] border-[#b9f046] text-[#b9f046] shadow-[0_0_10px_rgba(185,240,70,0.2)]",
    },
    rare: {
        label: "Industrial Waste",
        tierLabel: "RARE",
        spawnHint: "Low spawn rate",
        badgeClass: "bg-blue-950/90 text-blue-300 border-blue-400/70",
        activeBtnClass: "bg-blue-950/80 border-blue-400 text-blue-200 shadow-[0_0_10px_rgba(96,165,250,0.25)]",
    },
    epic: {
        label: "Highly Mutagenic",
        tierLabel: "EPIC",
        spawnHint: "Very rare spawn",
        badgeClass: "bg-purple-950/90 text-purple-200 border-purple-400/80",
        activeBtnClass: "bg-purple-950/80 border-purple-400 text-purple-200 shadow-[0_0_12px_rgba(192,132,252,0.3)]",
    },
};

export const CardMutator: React.FC = () => {
    const { user, isAuthenticated } = useAuth();

    const [prompt, setPrompt] = useState<string>("");
    const [title, setTitle] = useState<string>("");
    const [description, setDescription] = useState<string>("");
    const [effectType, setEffectType] = useState<EffectType>("damage");
    const [value, setValue] = useState<number>(0);
    const [rarity, setRarity] = useState<CardRarity>("common");
    const [imageUrl, setImageUrl] = useState<string>("");
    const [hasGeneratedOrLoaded, setHasGeneratedOrLoaded] = useState<boolean>(false);

    const [customCards, setCustomCards] = useState<Card[]>([]);
    const [editingCardId, setEditingCardId] = useState<number | null>(null);
    const [loadingList, setLoadingList] = useState<boolean>(false);
    const [isMutating, setIsMutating] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Fetch user's existing custom cards
    useEffect(() => {
        if (!isAuthenticated || !user) {
            setCustomCards([]);
            return;
        }
        let mounted = true;
        setLoadingList(true);
        cardApi
            .getAllCards({ user_id: user.id })
            .then((cards) => {
                if (mounted && Array.isArray(cards)) {
                    setCustomCards(cards);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (mounted) setLoadingList(false);
            });
        return () => {
            mounted = false;
        };
    }, [isAuthenticated, user]);

    const resetEditor = () => {
        setEditingCardId(null);
        setPrompt("");
        setTitle("");
        setDescription("");
        setEffectType("damage");
        setValue(0);
        setRarity("common");
        setImageUrl("");
        setHasGeneratedOrLoaded(false);
        setErrorMessage(null);
    };

    const handleMutate = async () => {
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!isAuthenticated) {
            setErrorMessage("Please log in to mutate custom cards.");
            return;
        }

        const cleanedPrompt = prompt.trim();
        if (!cleanedPrompt) {
            setErrorMessage("Describe your card idea first before mutating.");
            return;
        }

        setIsMutating(true);
        try {
            const generated = await apiRequest<GeneratedCardPreview>("/ai/generate-card", {
                method: "POST",
                body: JSON.stringify({ prompt: cleanedPrompt }),
            });
            setEditingCardId(null);
            setTitle(generated.title);
            setDescription(generated.description);
            setEffectType(generated.effect_type);
            setValue(generated.value);
            setImageUrl(generated.image_url);
            setHasGeneratedOrLoaded(true);
        } catch (err: any) {
            setErrorMessage(err.message || "Failed to mutate card.");
        } finally {
            setIsMutating(false);
        }
    };

    const handleStartEdit = (card: Card) => {
        setEditingCardId(card.id);
        setTitle(card.title);
        setDescription(card.description);
        setEffectType(card.effect_type);
        setValue(card.value);
        setRarity(card.rarity ?? "common");
        setImageUrl(card.image_url);
        setHasGeneratedOrLoaded(true);
        setErrorMessage(null);
        setSuccessMessage(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!isAuthenticated) {
            setErrorMessage("Please log in to save custom cards.");
            return;
        }

        if (!hasGeneratedOrLoaded) {
            setErrorMessage("Mutate a card with the Grand Mutator first (or select an existing card to edit).");
            return;
        }

        const trimmedTitle = title.trim();
        const trimmedDescription = description.trim();

        if (trimmedTitle.length < 2 || trimmedTitle.length > 40) {
            setErrorMessage("Card name must be between 2 and 40 characters.");
            return;
        }

        if (trimmedDescription.length === 0) {
            setErrorMessage("Card description is required.");
            return;
        }

        setIsSaving(true);
        try {
            if (editingCardId !== null) {
                const updated = await cardApi.updateCard(editingCardId, {
                    title: trimmedTitle,
                    description: trimmedDescription,
                    rarity,
                });
                setCustomCards((prev) =>
                    prev.map((c) => (c.id === editingCardId ? updated : c))
                );
                resetEditor();
                setSuccessMessage(`"${updated.title}" updated!`);
            } else {
                const created = await cardApi.createCard({
                    title: trimmedTitle,
                    description: trimmedDescription,
                    effect_type: effectType,
                    value,
                    rarity,
                    image_url: imageUrl,
                });
                setCustomCards((prev) => [created, ...prev]);
                resetEditor();
                setSuccessMessage(`"${created.title}" saved to your custom card pool!`);
            }
        } catch (err: any) {
            setErrorMessage(
                err.message ||
                    (editingCardId !== null
                        ? "Failed to update custom card."
                        : "Failed to save custom card.")
            );
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteCard = async (cardId: number, cardTitle: string) => {
        setErrorMessage(null);
        try {
            await cardApi.deleteCard(cardId);
            setCustomCards((prev) => prev.filter((c) => c.id !== cardId));
            if (editingCardId === cardId) {
                resetEditor();
            }
        } catch (err: any) {
            setErrorMessage(err.message || `Could not delete "${cardTitle}".`);
        }
    };

    const effectMeta = EFFECT_META[effectType] ?? EFFECT_META.damage;
    const rarityMeta = RARITY_META[rarity] ?? RARITY_META.common;

    return (
        <div className="space-y-8">
            {!isAuthenticated && (
                <div className="p-4 bg-yellow-950/60 border border-yellow-600/60 text-yellow-200 text-xs flex flex-wrap items-center justify-between gap-3">
                    <span>You must be logged in to mutate and save custom cards.</span>
                    <Link
                        to="/login"
                        className="px-3 py-1.5 bg-[#b9f046] text-black font-bold uppercase tracking-wider hover:bg-lime-300"
                    >
                        LOG IN ▶
                    </Link>
                </div>
            )}

            {errorMessage && (
                <div className="p-3 bg-red-950/80 border border-red-600 text-red-200 text-xs">
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div className="p-4 bg-green-950/80 border border-[#b9f046] text-[#b9f046] text-xs flex flex-wrap items-center justify-between gap-3">
                    <span>✓ {successMessage}</span>
                    <Link
                        to="/new-journey"
                        className="px-3 py-1.5 bg-[#b9f046] text-black font-bold uppercase tracking-wider hover:bg-lime-300"
                    >
                        GO TO NEW JOURNEY ▶
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Left 2 Columns: Mutator Prompt + Name/Description Editor */}
                <form
                    onSubmit={handleSubmit}
                    className="lg:col-span-2 bg-[#0c1613] border border-[#22352d] p-5 md:p-6 space-y-6"
                >
                    {editingCardId !== null && (
                        <div className="p-3 bg-purple-950/60 border border-purple-400/60 text-purple-200 text-xs flex items-center justify-between gap-3">
                            <span>
                                ✎ Editing custom card: <strong className="text-white">{title || "Untitled"}</strong>
                            </span>
                            <button
                                type="button"
                                onClick={resetEditor}
                                className="px-2.5 py-1 bg-black/60 border border-purple-400/60 text-[10px] font-bold uppercase hover:text-white"
                            >
                                Cancel Edit
                            </button>
                        </div>
                    )}

                    {/* Step 1: AI Prompt */}
                    {editingCardId === null && (
                        <div className="space-y-3">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046] border-b border-[#1b2b23] pb-2">
                                1. Speak With The Mutator
                            </h2>
                            <div>
                                <label className="block text-[11px] uppercase tracking-widest text-[#8ba28a] mb-1.5">
                                    Describe Your Card Idea
                                </label>
                                <textarea
                                    rows={3}
                                    maxLength={300}
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="Ex: A glowing rat fang that deals damage and steals defense"
                                    className="w-full bg-black/80 border border-[#293d33] p-3 text-xs text-white focus:outline-none focus:border-[#b9f046]"
                                />
                                <div className="flex items-center justify-between mt-2 gap-3">
                                    <span className="text-[10px] text-[#657a66]">
                                        {prompt.length}/300
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleMutate}
                                        disabled={isMutating || !isAuthenticated}
                                        className="px-5 py-2.5 bg-[#b9f046] text-black font-black uppercase hover:bg-lime-300 text-xs tracking-wider disabled:opacity-50"
                                    >
                                        {isMutating ? "MUTATING..." : "MUTATE CARD ▶"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Manual Name & Description Editor */}
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b2b23] pb-2">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046]">
                                {editingCardId === null ? "2. Refine Name & Description" : "Edit Card Name & Description"}
                            </h2>
                            {hasGeneratedOrLoaded && (
                                <span
                                    className={`px-2 py-0.5 text-[10px] font-bold uppercase border ${effectMeta.badgeClass}`}
                                >
                                    {effectMeta.icon} {effectMeta.label} +{value} {effectMeta.unit}
                                </span>
                            )}
                        </div>

                        {!hasGeneratedOrLoaded && (
                            <div className="p-3 bg-black/40 border border-[#1b2b23] text-[11px] text-[#789077]">
                                Generate a card above (or click <span className="text-[#b9f046]">Edit</span> on a saved card below) to customize its name and description before saving.
                            </div>
                        )}

                        <div>
                            <label className="block text-[11px] uppercase tracking-widest text-[#8ba28a] mb-1.5">
                                Card Name *
                            </label>
                            <input
                                type="text"
                                value={title}
                                maxLength={40}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Ex: Venomous Fang"
                                disabled={!hasGeneratedOrLoaded}
                                className="w-full bg-black/80 border border-[#293d33] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#b9f046] disabled:opacity-40"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] uppercase tracking-widest text-[#8ba28a] mb-1.5">
                                Card Description *
                            </label>
                            <textarea
                                rows={3}
                                maxLength={150}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Describe what this card does in battle..."
                                disabled={!hasGeneratedOrLoaded}
                                className="w-full bg-black/80 border border-[#293d33] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#b9f046] disabled:opacity-40"
                                required
                            />
                            <div className="text-right text-[10px] text-[#657a66] mt-0.5">
                                {description.length}/150
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] uppercase tracking-widest text-[#8ba28a] mb-1.5">
                                Rarity Level (Affects Spawn Chance)
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {CARD_RARITIES.map((tier) => {
                                    const meta = RARITY_META[tier];
                                    const isSelected = rarity === tier;
                                    return (
                                        <button
                                            key={tier}
                                            type="button"
                                            disabled={!hasGeneratedOrLoaded}
                                            onClick={() => setRarity(tier)}
                                            className={`p-2.5 border text-left transition-all disabled:opacity-40 ${
                                                isSelected
                                                    ? meta.activeBtnClass
                                                    : "bg-black/50 border-[#20332c] text-[#8ba28a] hover:border-[#4d6b5e] hover:text-white"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-bold uppercase tracking-wider">
                                                    {meta.label}
                                                </span>
                                                <span className="text-[9px] font-bold uppercase opacity-80">
                                                    {meta.tierLabel}
                                                </span>
                                            </div>
                                            <div className="text-[10px] opacity-75 mt-0.5">
                                                {meta.spawnHint}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={isSaving || !isAuthenticated || !hasGeneratedOrLoaded}
                            className="flex-1 py-3 bg-[#b9f046] text-black font-black text-sm uppercase tracking-widest hover:bg-lime-300 transition-all disabled:opacity-50"
                        >
                            {isSaving
                                ? editingCardId !== null
                                    ? "SAVING CHANGES..."
                                    : "SAVING CARD..."
                                : editingCardId !== null
                                ? "SAVE CHANGES ▶"
                                : "SAVE CUSTOM CARD ▶"}
                        </button>
                        {editingCardId !== null && (
                            <button
                                type="button"
                                onClick={resetEditor}
                                className="px-5 py-3 bg-black/60 border border-[#293d33] text-xs font-bold uppercase tracking-wider text-[#9cb19e] hover:text-white hover:border-[#4d6b5e]"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                {/* Right Column: Live Card Preview */}
                <div className="space-y-3">
                    <div className="text-[11px] uppercase tracking-widest text-[#789077] text-center">
                        Mutated Card Preview
                    </div>
                    <div className="w-full max-w-[320px] mx-auto bg-[#0c1613] border-2 border-[#b9f046] shadow-[0_0_25px_rgba(185,240,70,0.2)] p-5 relative flex flex-col justify-between min-h-[410px]">
                        <div className="absolute -top-3 left-4 px-2.5 py-0.5 bg-purple-600 text-white font-bold text-[10px] tracking-widest uppercase border border-purple-300">
                            CUSTOM CARD
                        </div>
                        <div
                            className={`absolute -top-3 right-4 px-2 py-0.5 font-bold text-[9px] tracking-widest uppercase border ${rarityMeta.badgeClass}`}
                        >
                            {rarityMeta.tierLabel}
                        </div>

                        <div className="flex flex-col items-center mt-2">
                            <div className="w-36 h-36 bg-black/60 border border-[#22352d] flex items-center justify-center text-5xl mb-3 overflow-hidden relative">
                                {imageUrl ? (
                                    <img
                                        src={imageUrl}
                                        alt={title || "Card Art"}
                                        className="w-full h-full object-cover pixelated"
                                        onError={(e) => {
                                            (e.target as HTMLElement).style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <span className="select-none text-[#43574c]">{effectMeta.icon}</span>
                                )}
                            </div>
                            <h3 className="text-lg font-bold tracking-widest uppercase text-white text-center break-words max-w-full">
                                {title.trim() || "UNMUTATED CARD"}
                            </h3>
                            <span
                                className={`mt-1.5 px-2.5 py-0.5 text-[10px] font-bold uppercase border ${effectMeta.badgeClass}`}
                            >
                                {hasGeneratedOrLoaded
                                    ? `${effectMeta.icon} ${effectMeta.label} +${value}`
                                    : "AWAITING MUTATION"}
                            </span>
                        </div>

                        <p className="text-center text-[11px] text-[#9cb19e] leading-relaxed my-3 px-2 border-y border-[#182620] py-3 break-words">
                            "{description.trim() || "Enter a prompt and click Mutate Card to forge a new power-up."}"
                        </p>

                        <div className="flex justify-between items-center text-[10px] text-[#657a66] uppercase tracking-wider">
                            <span>{rarityMeta.label}</span>
                            <span>POWER: {hasGeneratedOrLoaded ? value : "—"}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* User's Saved Custom Cards */}
            {isAuthenticated && (
                <section className="space-y-3 pt-4 border-t border-[#1b2b23]">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046]">
                            Your Custom Cards ({customCards.length})
                        </h2>
                        <Link
                            to="/new-journey"
                            className="text-xs text-[#8ba28a] hover:text-[#b9f046] uppercase tracking-wider"
                        >
                            Include in New Journey ▶
                        </Link>
                    </div>

                    {loadingList ? (
                        <div className="text-xs text-[#789077] italic">Loading your custom cards...</div>
                    ) : customCards.length === 0 ? (
                        <div className="p-4 bg-[#0c1613]/60 border border-[#1b2b23] text-xs text-[#789077]">
                            No custom cards saved yet. Mutate your first card above!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {customCards.map((card) => {
                                const meta = EFFECT_META[card.effect_type] ?? EFFECT_META.damage;
                                const rMeta = RARITY_META[card.rarity ?? "common"] ?? RARITY_META.common;
                                return (
                                    <div
                                        key={card.id}
                                        className={`bg-[#0c1613] border p-4 flex flex-col justify-between gap-3 ${
                                            editingCardId === card.id
                                                ? "border-[#b9f046] shadow-[0_0_12px_rgba(185,240,70,0.2)]"
                                                : "border-[#22352d]"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-3">
                                                <div className="w-11 h-11 bg-black/60 border border-[#22352d] flex items-center justify-center text-xl shrink-0 overflow-hidden">
                                                    {card.image_url ? (
                                                        <img
                                                            src={card.image_url}
                                                            alt={card.title}
                                                            className="w-full h-full object-cover pixelated"
                                                            onError={(e) => {
                                                                (e.target as HTMLElement).style.display = "none";
                                                            }}
                                                        />
                                                    ) : (
                                                        <span>{meta.icon}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-bold text-white uppercase text-sm">
                                                            {card.title}
                                                        </span>
                                                        <span
                                                            className={`px-1.5 py-0.5 text-[9px] font-bold uppercase border ${meta.badgeClass}`}
                                                        >
                                                            {meta.label} +{card.value}
                                                        </span>
                                                        <span
                                                            className={`px-1.5 py-0.5 text-[9px] font-bold uppercase border ${rMeta.badgeClass}`}
                                                        >
                                                            {rMeta.label}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => handleStartEdit(card)}
                                                    className="text-[10px] text-[#b9f046] hover:text-lime-200 border border-[#293d33] hover:border-[#b9f046] px-2 py-1 uppercase"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCard(card.id, card.title)}
                                                    className="text-[10px] text-red-400 hover:text-red-300 border border-red-900/60 px-2 py-1 uppercase"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-[#9cb19e] border-t border-[#182620] pt-2">
                                            "{card.description}"
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};

export default CardMutator;
