/**
 * @file CharacterCard.tsx
 * @description UI card component displaying character sprite preview, stat badges (HP, Speed, Attack), creator name, and selection/edit buttons.
 */


import type { Character } from "../../types/character";

interface CharacterCardProps {
    character: Character;
    onSelect?: (character: Character) => void;
    onEdit?: (character: Character) => void;
    selected?: boolean;
}

export default function CharacterCard({
    character,
    onSelect,
    onEdit,
    selected = false,
}: CharacterCardProps) {
    const creatorLabel = character.is_preset
        ? "Preset Character"
        : character.user_id !== null
            ? `Creator ID: ${character.user_id}`
            : "Unknown Creator";

    return (
        <div
            className={`flex flex-col overflow-hidden rounded-lg border bg-slate-900 transition ${
                selected
                    ? "border-yellow-400 shadow-lg shadow-yellow-400/10"
                    : "border-slate-700 hover:border-slate-500"
            }`}
        >
            {/* Character sprite */}
            <div className="flex h-48 items-center justify-center bg-black p-4">
                <img
                    src={character.sprite_url}
                    alt={`${character.title} sprite`}
                    className="max-h-full max-w-full object-contain"
                />
            </div>

            {/* Character information */}
            <div className="flex flex-1 flex-col gap-3 p-4">
                <div>
                    <h3 className="text-lg font-bold text-yellow-400">
                        {character.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                        {creatorLabel}
                    </p>
                </div>

                {character.description && (
                    <p className="text-sm text-slate-300">
                        {character.description}
                    </p>
                )}

                {/* Character stats */}
                <div className="grid grid-cols-2 gap-2">
                    <StatBadge label="HP" value={character.hp} />
                    <StatBadge label="Attack" value={character.attack} />
                    <StatBadge label="Defense" value={character.defense} />
                    <StatBadge
                        label="Crit Chance"
                        value={`${character.crit_chance}%`}
                    />
                </div>

                <div className="rounded-md border border-slate-700 px-3 py-2 text-sm">
                    <span className="text-slate-400">
                        Armor Piercing:
                    </span>{" "}
                    <span
                        className={
                            character.armor_piercing
                                ? "font-bold text-green-400"
                                : "text-slate-500"
                        }
                    >
                        {character.armor_piercing ? "Yes" : "No"}
                    </span>
                </div>

                {/* Character actions */}
                <div className="mt-auto flex gap-2 pt-2">
                    {onSelect && (
                        <button
                            type="button"
                            onClick={() => onSelect(character)}
                            className={`flex-1 rounded-md px-3 py-2 text-sm font-bold transition ${
                                selected
                                    ? "bg-yellow-500 text-black"
                                    : "bg-slate-700 text-white hover:bg-slate-600"
                            }`}
                        >
                            {selected ? "Selected" : "Select"}
                        </button>
                    )}

                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(character)}
                            className="flex-1 rounded-md border border-blue-500 px-3 py-2 text-sm font-bold text-blue-400 transition hover:bg-blue-500 hover:text-white"
                        >
                            Edit
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

interface StatBadgeProps {
    label: string;
    value: string | number;
}

function StatBadge({ label, value }: StatBadgeProps) {
    return (
        <div className="rounded-md border border-slate-700 bg-slate-800 p-2">
            <p className="text-xs text-slate-400">{label}</p>
            <p className="font-bold text-slate-100">{value}</p>
        </div>
    );
}
