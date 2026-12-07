/**
 * @file CardForm.tsx
 * @description Form component for creating and updating power-up cards, selecting effect types, inputting values, and uploading card artwork.
 */


import { useState } from "react";
import type { FormEvent } from "react";

import FileUpload from "../common/FileUpload";

import {
    EFFECT_TYPES,
    CARD_RARITIES,
} from "../../types/card";

import type {
    Card,
    CreateCardData,
    EffectType,
    CardRarity,
} from "../../types/card";

interface CardFormProps {
    card?: Card;
    onSubmit: (data: CreateCardData) => Promise<void>;
    onCancel?: () => void;
}

export default function CardForm({
    card,
    onSubmit,
    onCancel,
}: CardFormProps) {
    const [title, setTitle] = useState(card?.title ?? "");
    const [description, setDescription] = useState(
        card?.description ?? ""
    );
    const [effectType, setEffectType] = useState<EffectType>(
        card?.effect_type ?? "damage"
    );
    const [value, setValue] = useState(card?.value ?? 10);
    const [rarity, setRarity] = useState<CardRarity>(
        card?.rarity ?? "common"
    );
    const [imageUrl, setImageUrl] = useState(
        card?.image_url ?? ""
    );

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isEditing = card !== undefined;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        if (!title.trim()) {
            setError("Card title is required.");
            return;
        }

        if (!description.trim()) {
            setError("Card description is required.");
            return;
        }

        if (value < 0 || !Number.isFinite(value)) {
            setError("Card value must be a valid non-negative number.");
            return;
        }

        if (!imageUrl) {
            setError("Please upload card artwork.");
            return;
        }

        const cardData: CreateCardData = {
            title: title.trim(),
            description: description.trim(),
            effect_type: effectType,
            value,
            rarity,
            image_url: imageUrl,
        };

        setIsSubmitting(true);

        try {
            await onSubmit(cardData);
        } catch (submitError) {
            const message =
                submitError instanceof Error
                    ? submitError.message
                    : "Unable to save card.";

            setError(message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Card title */}
            <div>
                <label
                    htmlFor="card-title"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Card Title
                </label>

                <input
                    id="card-title"
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={100}
                    required
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                    placeholder="Enter card title"
                />
            </div>

            {/* Card description */}
            <div>
                <label
                    htmlFor="card-description"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Description
                </label>

                <textarea
                    id="card-description"
                    value={description}
                    onChange={(event) =>
                        setDescription(event.target.value)
                    }
                    rows={3}
                    required
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                    placeholder="Describe what this card does"
                />
            </div>

            {/* Effect type */}
            <div>
                <label
                    htmlFor="card-effect"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Effect Type
                </label>

                <select
                    id="card-effect"
                    value={effectType}
                    onChange={(event) =>
                        setEffectType(event.target.value as EffectType)
                    }
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                >
                    {EFFECT_TYPES.map((effect) => (
                        <option key={effect} value={effect}>
                            {effect.charAt(0).toUpperCase() + effect.slice(1)}
                        </option>
                    ))}
                </select>
            </div>

            {/* Card value */}
            <div>
                <label
                    htmlFor="card-value"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Effect Value
                </label>

                <input
                    id="card-value"
                    type="number"
                    min={0}
                    value={value}
                    onChange={(event) =>
                        setValue(Number(event.target.value))
                    }
                    required
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                />
            </div>

            {/* Card rarity */}
            <div>
                <label
                    htmlFor="card-rarity"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Card Rarity
                </label>

                <select
                    id="card-rarity"
                    value={rarity}
                    onChange={(event) =>
                        setRarity(event.target.value as CardRarity)
                    }
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                >
                    {CARD_RARITIES.map((rarityOption) => (
                        <option key={rarityOption} value={rarityOption}>
                            {rarityOption.charAt(0).toUpperCase() +
                                rarityOption.slice(1)}
                        </option>
                    ))}
                </select>
            </div>

            {/* Card artwork */}
            <FileUpload
                folder="cards"
                label="Card Artwork"
                value={imageUrl}
                onChange={setImageUrl}
                disabled={isSubmitting}
            />

            {/* Error message */}
            {error && (
                <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">
                    {error}
                </p>
            )}

            {/* Form actions */}
            <div className="flex flex-wrap gap-3">
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-md bg-yellow-500 px-5 py-2 font-bold text-black transition hover:bg-yellow-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSubmitting
                        ? "Saving..."
                        : isEditing
                            ? "Update Card"
                            : "Create Card"}
                </button>

                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        className="rounded-md border border-slate-600 px-5 py-2 font-bold text-slate-300 transition hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}
