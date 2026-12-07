/**
 * @file CharacterForm.tsx
 * @description Form component for creating and updating playable character templates, setting numerical stats, and uploading sprite assets.
 */


import { useState } from "react";
import type { FormEvent } from "react";
import FileUpload from "../common/FileUpload";
import type {
    Character,
    CreateCharacterData,
    UpdateCharacterData,
} from "../../types/character";

interface CharacterFormProps {
    character?: Character;
    onSubmit: (
        data: CreateCharacterData | UpdateCharacterData
    ) => Promise<void>;
    onCancel?: () => void;
}

export default function CharacterForm({
    character,
    onSubmit,
    onCancel,
}: CharacterFormProps) {
    const [title, setTitle] = useState(character?.title ?? "");
    const [description, setDescription] = useState(
        character?.description ?? ""
    );
    const [hp, setHp] = useState(character?.hp ?? 100);
    const [attack, setAttack] = useState(character?.attack ?? 10);
    const [defense, setDefense] = useState(character?.defense ?? 5);
    const [critChance, setCritChance] = useState(
        character?.crit_chance ?? 5
    );
    const [armorPiercing, setArmorPiercing] = useState(
        character?.armor_piercing ?? false
    );
    const [spriteUrl, setSpriteUrl] = useState(
        character?.sprite_url ?? ""
    );

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isEditing = character !== undefined;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        if (!title.trim()) {
            setError("Character name is required.");
            return;
        }

        if (!spriteUrl) {
            setError("Please upload a character sprite.");
            return;
        }

        if (hp <= 0 || attack < 0 || defense < 0) {
            setError("HP must be positive, and attack and defense cannot be negative.");
            return;
        }

        if (critChance < 0 || critChance > 100) {
            setError("Critical chance must be between 0 and 100.");
            return;
        }

        const characterData: CreateCharacterData = {
            title: title.trim(),
            description: description.trim(),
            hp,
            attack,
            defense,
            crit_chance: critChance,
            armor_piercing: armorPiercing,
            sprite_url: spriteUrl,
        };

        setIsSubmitting(true);

        try {
            await onSubmit(characterData);
        } catch (submitError) {
            const message =
                submitError instanceof Error
                    ? submitError.message
                    : "Unable to save character.";

            setError(message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Character name */}
            <div>
                <label
                    htmlFor="character-title"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Character Name
                </label>

                <input
                    id="character-title"
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={100}
                    required
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                    placeholder="Enter character name"
                />
            </div>

            {/* Character description */}
            <div>
                <label
                    htmlFor="character-description"
                    className="mb-2 block text-sm font-bold text-slate-200"
                >
                    Description
                </label>

                <textarea
                    id="character-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={3}
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
                    placeholder="Describe your character"
                />
            </div>

            {/* Character stats */}
            <div>
                <h3 className="mb-3 font-bold text-yellow-400">
                    Character Stats
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <StatInput
                        label="HP"
                        value={hp}
                        onChange={setHp}
                        min={1}
                        disabled={isSubmitting}
                    />

                    <StatInput
                        label="Attack"
                        value={attack}
                        onChange={setAttack}
                        min={0}
                        disabled={isSubmitting}
                    />

                    <StatInput
                        label="Defense"
                        value={defense}
                        onChange={setDefense}
                        min={0}
                        disabled={isSubmitting}
                    />

                    <StatInput
                        label="Critical Chance (%)"
                        value={critChance}
                        onChange={setCritChance}
                        min={0}
                        max={100}
                        disabled={isSubmitting}
                    />
                </div>
            </div>

            {/* Armor piercing */}
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-200">
                <input
                    type="checkbox"
                    checked={armorPiercing}
                    onChange={(event) =>
                        setArmorPiercing(event.target.checked)
                    }
                    disabled={isSubmitting}
                    className="h-4 w-4 accent-yellow-400"
                />

                Armor Piercing
            </label>

            {/* Character sprite upload */}
            <FileUpload
                folder="characters"
                label="Character Sprite"
                value={spriteUrl}
                onChange={setSpriteUrl}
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
                            ? "Update Character"
                            : "Create Character"}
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

interface StatInputProps {
    label: string;
    value: number;
    onChange: (value: number) => void;
    min: number;
    max?: number;
    disabled: boolean;
}

function StatInput({
    label,
    value,
    onChange,
    min,
    max,
    disabled,
}: StatInputProps) {
    return (
        <div>
            <label className="mb-2 block text-sm font-bold text-slate-200">
                {label}
            </label>

            <input
                type="number"
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
                min={min}
                max={max}
                required
                disabled={disabled}
                className="w-full rounded-md border border-slate-600 bg-slate-900 p-3 text-white outline-none focus:border-yellow-400"
            />
        </div>
    );
}
