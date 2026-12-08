/**
 * @file CharacterCustomizer.tsx
 * @description Interactive character customizer allowing players to name, describe, select a preset sprite,
 * and allocate bounded starting stats within a mutation point budget.
 */

import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.js";
import * as characterApi from "../../services/characterApi.js";
import * as uploadApi from "../../services/uploadApi.js";
import type { Character } from "../../types/character.js";

export interface PresetSpriteOption {
    id: string;
    label: string;
    sprite_url: string;
    fallbackIcon: string;
}

export const PRESET_SPRITE_OPTIONS: PresetSpriteOption[] = [
    { id: "skreech", label: "Sewer Rat", sprite_url: "/assets/characters/idle/skreech.png", fallbackIcon: "🐀" },
    { id: "pipsqueak", label: "Dagger Rat", sprite_url: "/assets/characters/idle/pipsqueak.png", fallbackIcon: "🗡️" },
    { id: "bandicoot", label: "Bulwark Rat", sprite_url: "/assets/characters/idle/bandicoot.png", fallbackIcon: "🛡️" },
    { id: "knight", label: "Traitorous Guard", sprite_url: "/assets/characters/idle/knight.png", fallbackIcon: "⚔️" },
    { id: "rogue", label: "Assassin", sprite_url: "/assets/characters/idle/rogue.png", fallbackIcon: "🥷" },
    { id: "mage", label: "Plague Caster", sprite_url: "/assets/characters/idle/mage.png", fallbackIcon: "🔮" },
    { id: "warrior", label: "Berserker", sprite_url: "/assets/characters/idle/warrior.png", fallbackIcon: "🪓" },
];

const STAT_BOUNDS = {
    hp: { min: 60, max: 180, step: 5, defaultVal: 110 },
    attack: { min: 8, max: 26, step: 1, defaultVal: 15 },
    defense: { min: 0, max: 24, step: 1, defaultVal: 10 },
    crit_chance: { min: 0, max: 40, step: 5, defaultVal: 10 },
};

const MAX_MUTATION_POINTS = 70;
const ARMOR_PIERCE_COST = 12;

function calculateUsedPoints(
    hp: number,
    attack: number,
    defense: number,
    critChance: number,
    armorPiercing: boolean
): number {
    const hpCost = (hp - STAT_BOUNDS.hp.min) / 5;
    const atkCost = (attack - STAT_BOUNDS.attack.min) * 2;
    const defCost = defense * 2;
    const critCost = (critChance / 5) * 2;
    const apCost = armorPiercing ? ARMOR_PIERCE_COST : 0;
    return hpCost + atkCost + defCost + critCost + apCost;
}

export function getSpriteFallbackIcon(spriteUrl: string): string {
    const match = PRESET_SPRITE_OPTIONS.find((opt) => opt.sprite_url === spriteUrl);
    return match?.fallbackIcon ?? "🐀";
}

export const CharacterCustomizer: React.FC = () => {
    const { user, isAuthenticated } = useAuth();

    const [title, setTitle] = useState<string>("");
    const [description, setDescription] = useState<string>("");
    const [selectedSprite, setSelectedSprite] = useState<PresetSpriteOption>(PRESET_SPRITE_OPTIONS[0]);
    const [customSpriteUrl, setCustomSpriteUrl] = useState<string | null>(null);
    const [isUploadingSprite, setIsUploadingSprite] = useState<boolean>(false);

    const [hp, setHp] = useState<number>(STAT_BOUNDS.hp.defaultVal);
    const [attack, setAttack] = useState<number>(STAT_BOUNDS.attack.defaultVal);
    const [defense, setDefense] = useState<number>(STAT_BOUNDS.defense.defaultVal);
    const [critChance, setCritChance] = useState<number>(STAT_BOUNDS.crit_chance.defaultVal);
    const [armorPiercing, setArmorPiercing] = useState<boolean>(false);

    const [customCharacters, setCustomCharacters] = useState<Character[]>([]);
    const [editingCharacterId, setEditingCharacterId] = useState<number | null>(null);
    const [loadingList, setLoadingList] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const usedPoints = useMemo(
        () => calculateUsedPoints(hp, attack, defense, critChance, armorPiercing),
        [hp, attack, defense, critChance, armorPiercing]
    );
    const remainingPoints = MAX_MUTATION_POINTS - usedPoints;

    // Fetch user's existing custom characters
    useEffect(() => {
        if (!isAuthenticated || !user) {
            setCustomCharacters([]);
            return;
        }
        let mounted = true;
        setLoadingList(true);
        characterApi
            .getAllCharacters({ user_id: user.id })
            .then((chars) => {
                if (mounted && Array.isArray(chars)) {
                    setCustomCharacters(chars.filter((c) => !c.is_preset));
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

    const handleStatChange = (
        stat: "hp" | "attack" | "defense" | "crit_chance",
        nextValue: number
    ) => {
        const nextHp = stat === "hp" ? nextValue : hp;
        const nextAtk = stat === "attack" ? nextValue : attack;
        const nextDef = stat === "defense" ? nextValue : defense;
        const nextCrit = stat === "crit_chance" ? nextValue : critChance;
        const nextCost = calculateUsedPoints(nextHp, nextAtk, nextDef, nextCrit, armorPiercing);

        if (nextCost > MAX_MUTATION_POINTS) {
            return;
        }

        if (stat === "hp") setHp(nextValue);
        if (stat === "attack") setAttack(nextValue);
        if (stat === "defense") setDefense(nextValue);
        if (stat === "crit_chance") setCritChance(nextValue);
    };

    const handleToggleArmorPiercing = () => {
        const nextAp = !armorPiercing;
        const nextCost = calculateUsedPoints(hp, attack, defense, critChance, nextAp);
        if (nextCost > MAX_MUTATION_POINTS) return;
        setArmorPiercing(nextAp);
    };

    const handleResetStats = () => {
        setHp(STAT_BOUNDS.hp.defaultVal);
        setAttack(STAT_BOUNDS.attack.defaultVal);
        setDefense(STAT_BOUNDS.defense.defaultVal);
        setCritChance(STAT_BOUNDS.crit_chance.defaultVal);
        setArmorPiercing(false);
    };

    const handleCancelEdit = () => {
        setEditingCharacterId(null);
        setTitle("");
        setDescription("");
        setSelectedSprite(PRESET_SPRITE_OPTIONS[0]);
        setCustomSpriteUrl(null);
        handleResetStats();
        setErrorMessage(null);
    };

    const handleStartEdit = (char: Character) => {
        setEditingCharacterId(char.id);
        setTitle(char.title);
        setDescription(char.description ?? "");
        const matchedSprite = PRESET_SPRITE_OPTIONS.find(
            (opt) => opt.sprite_url === char.sprite_url
        );
        if (matchedSprite) {
            setSelectedSprite(matchedSprite);
            setCustomSpriteUrl(null);
        } else {
            setSelectedSprite(PRESET_SPRITE_OPTIONS[0]);
            setCustomSpriteUrl(char.sprite_url || null);
        }
        setHp(char.hp);
        setAttack(char.attack);
        setDefense(char.defense);
        setCritChance(char.crit_chance);
        setArmorPiercing(char.armor_piercing);
        setErrorMessage(null);
        setSuccessMessage(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSpriteUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setErrorMessage(null);
        if (!isAuthenticated) {
            setErrorMessage("Please log in to upload a custom sprite.");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setErrorMessage("Sprite image must be 5 MB or smaller.");
            return;
        }

        setIsUploadingSprite(true);
        try {
            const uploaded = await uploadApi.uploadImage(file, "characters");
            setCustomSpriteUrl(uploaded.url);
        } catch (err: any) {
            setErrorMessage(err.message || "Failed to upload sprite image to S3.");
        } finally {
            setIsUploadingSprite(false);
        }
    };

    const activeSpriteUrl = customSpriteUrl ?? selectedSprite.sprite_url;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!isAuthenticated) {
            setErrorMessage("Please log in to save a custom character.");
            return;
        }

        const trimmedTitle = title.trim();
        if (trimmedTitle.length < 2 || trimmedTitle.length > 32) {
            setErrorMessage("Character name must be between 2 and 32 characters.");
            return;
        }

        if (usedPoints > MAX_MUTATION_POINTS) {
            setErrorMessage("Stat allocation exceeds the mutation point budget.");
            return;
        }

        setIsSaving(true);
        try {
            const payload = {
                title: trimmedTitle,
                description: description.trim(),
                hp,
                attack,
                defense,
                crit_chance: critChance,
                armor_piercing: armorPiercing,
                sprite_url: activeSpriteUrl,
            };

            if (editingCharacterId !== null) {
                const updated = await characterApi.updateCharacter(editingCharacterId, payload);
                setCustomCharacters((prev) =>
                    prev.map((c) => (c.id === editingCharacterId ? updated : c))
                );
                handleCancelEdit();
                setSuccessMessage(`"${updated.title}" updated!`);
            } else {
                const created = await characterApi.createCharacter(payload);
                setCustomCharacters((prev) => [created, ...prev]);
                setTitle("");
                setDescription("");
                setSuccessMessage(`"${created.title}" mutated and added to your New Journey roster!`);
            }
        } catch (err: any) {
            setErrorMessage(
                err.message ||
                    (editingCharacterId !== null
                        ? "Failed to update custom character."
                        : "Failed to create custom character.")
            );
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteCharacter = async (charId: number, charTitle: string) => {
        setErrorMessage(null);
        try {
            await characterApi.deleteCharacter(charId);
            setCustomCharacters((prev) => prev.filter((c) => c.id !== charId));
            if (editingCharacterId === charId) {
                handleCancelEdit();
            }
        } catch (err: any) {
            setErrorMessage(err.message || `Could not delete "${charTitle}".`);
        }
    };

    return (
        <div className="space-y-8">
            {!isAuthenticated && (
                <div className="p-4 bg-yellow-950/60 border border-yellow-600/60 text-yellow-200 text-xs flex flex-wrap items-center justify-between gap-3">
                    <span>You must be logged in to save custom characters to your roster.</span>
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
                {/* Left 2 Columns: Customization Form */}
                <form
                    onSubmit={handleSubmit}
                    className="lg:col-span-2 bg-[#0c1613] border border-[#22352d] p-5 md:p-6 space-y-6"
                >
                    {editingCharacterId !== null && (
                        <div className="p-3 bg-purple-950/60 border border-purple-400/60 text-purple-200 text-xs flex items-center justify-between gap-3">
                            <span>
                                ✎ Editing custom character: <strong className="text-white">{title || "Untitled"}</strong>
                            </span>
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="px-2.5 py-1 bg-black/60 border border-purple-400/60 text-[10px] font-bold uppercase hover:text-white"
                            >
                                Cancel Edit
                            </button>
                        </div>
                    )}
                    {/* Identity: Name & Description */}
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046] border-b border-[#1b2b23] pb-2">
                            1. Identity & Lore
                        </h2>
                        <div>
                            <label className="block text-[11px] uppercase tracking-widest text-[#8ba28a] mb-1.5">
                                Character Name *
                            </label>
                            <input
                                type="text"
                                value={title}
                                maxLength={32}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Ex: Plaguefang"
                                className="w-full bg-black/80 border border-[#293d33] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#b9f046]"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] uppercase tracking-widest text-[#8ba28a] mb-1.5">
                                Description / Backstory
                            </label>
                            <textarea
                                rows={2}
                                maxLength={160}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Ex: Forged in the toxic runoff, striking fast from the shadows."
                                className="w-full bg-black/80 border border-[#293d33] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#b9f046]"
                            />
                            <div className="text-right text-[10px] text-[#657a66] mt-0.5">
                                {description.length}/160
                            </div>
                        </div>
                    </div>

                    {/* Sprite Picker */}
                    <div className="space-y-3">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046] border-b border-[#1b2b23] pb-2">
                            2. Select Preset or Upload Sprite
                        </h2>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {PRESET_SPRITE_OPTIONS.map((option) => {
                                const isSelected = !customSpriteUrl && selectedSprite.id === option.id;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        onClick={() => {
                                            setCustomSpriteUrl(null);
                                            setSelectedSprite(option);
                                        }}
                                        className={`p-2.5 border flex flex-col items-center gap-1.5 transition-all ${
                                            isSelected
                                                ? "bg-[#152820] border-[#b9f046] text-[#b9f046] shadow-[0_0_12px_rgba(185,240,70,0.2)]"
                                                : "bg-black/50 border-[#20332c] text-[#8ba28a] hover:border-[#4d6b5e] hover:text-white"
                                        }`}
                                    >
                                        <div className="w-12 h-12 bg-black/60 border border-[#22352d] flex items-center justify-center text-2xl overflow-hidden">
                                            <img
                                                src={option.sprite_url}
                                                alt={option.label}
                                                className="w-full h-full object-contain pixelated"
                                                onError={(e) => {
                                                    (e.target as HTMLElement).style.display = "none";
                                                }}
                                            />
                                            <span className="select-none">{option.fallbackIcon}</span>
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-center">
                                            {option.label}
                                        </span>
                                    </button>
                                );
                            })}

                            {/* Custom S3 Sprite Upload Tile */}
                            <label
                                className={`p-2.5 border flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                    customSpriteUrl
                                        ? "bg-[#152820] border-[#b9f046] text-[#b9f046] shadow-[0_0_12px_rgba(185,240,70,0.2)]"
                                        : "bg-black/50 border-dashed border-[#293d33] text-[#8ba28a] hover:border-[#b9f046] hover:text-white"
                                } ${isUploadingSprite ? "opacity-60 pointer-events-none" : ""}`}
                            >
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={handleSpriteUpload}
                                    disabled={!isAuthenticated || isUploadingSprite}
                                    className="hidden"
                                />
                                <div className="w-12 h-12 bg-black/60 border border-[#22352d] flex items-center justify-center text-xl overflow-hidden">
                                    {customSpriteUrl ? (
                                        <img
                                            src={customSpriteUrl}
                                            alt="Uploaded sprite"
                                            className="w-full h-full object-contain pixelated"
                                        />
                                    ) : (
                                        <span>📤</span>
                                    )}
                                </div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-center">
                                    {isUploadingSprite
                                        ? "Uploading..."
                                        : customSpriteUrl
                                        ? "Custom S3 ✓"
                                        : "Upload Sprite"}
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* Stat Allocation */}
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b2b23] pb-2">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046]">
                                3. Initial Stats
                            </h2>
                            <div className="flex items-center gap-3">
                                <span
                                    className={`px-2.5 py-0.5 text-[11px] font-bold border ${
                                        remainingPoints > 0
                                            ? "bg-[#152820] border-[#b9f046] text-[#b9f046]"
                                            : "bg-black/60 border-[#293d33] text-[#8ba28a]"
                                    }`}
                                >
                                    {remainingPoints} / {MAX_MUTATION_POINTS} PTS LEFT
                                </span>
                                <button
                                    type="button"
                                    onClick={handleResetStats}
                                    className="text-[10px] uppercase tracking-wider text-[#789077] hover:text-white underline"
                                >
                                    Reset
                                </button>
                            </div>
                        </div>

                        {/* HP Slider */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                                <span className="text-[#9cb19e]">HP (1 pt / 5 HP)</span>
                                <span className="text-white font-bold">{hp}</span>
                            </div>
                            <input
                                type="range"
                                min={STAT_BOUNDS.hp.min}
                                max={STAT_BOUNDS.hp.max}
                                step={STAT_BOUNDS.hp.step}
                                value={hp}
                                onChange={(e) => handleStatChange("hp", Number(e.target.value))}
                                className="w-full accent-red-500 cursor-pointer"
                            />
                        </div>

                        {/* Attack Slider */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                                <span className="text-[#9cb19e]">ATTACK (2 pts / 1 ATK)</span>
                                <span className="text-white font-bold">{attack}</span>
                            </div>
                            <input
                                type="range"
                                min={STAT_BOUNDS.attack.min}
                                max={STAT_BOUNDS.attack.max}
                                step={STAT_BOUNDS.attack.step}
                                value={attack}
                                onChange={(e) => handleStatChange("attack", Number(e.target.value))}
                                className="w-full accent-[#b9f046] cursor-pointer"
                            />
                        </div>

                        {/* Defense Slider */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                                <span className="text-[#9cb19e]">DEFENSE (2 pts / 1 DEF)</span>
                                <span className="text-white font-bold">{defense}</span>
                            </div>
                            <input
                                type="range"
                                min={STAT_BOUNDS.defense.min}
                                max={STAT_BOUNDS.defense.max}
                                step={STAT_BOUNDS.defense.step}
                                value={defense}
                                onChange={(e) => handleStatChange("defense", Number(e.target.value))}
                                className="w-full accent-blue-400 cursor-pointer"
                            />
                        </div>

                        {/* Crit Chance Slider */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                                <span className="text-[#9cb19e]">CRIT CHANCE (2 pts / 5%)</span>
                                <span className="text-white font-bold">{critChance}%</span>
                            </div>
                            <input
                                type="range"
                                min={STAT_BOUNDS.crit_chance.min}
                                max={STAT_BOUNDS.crit_chance.max}
                                step={STAT_BOUNDS.crit_chance.step}
                                value={critChance}
                                onChange={(e) => handleStatChange("crit_chance", Number(e.target.value))}
                                className="w-full accent-yellow-400 cursor-pointer"
                            />
                        </div>

                        {/* Armor Piercing Toggle */}
                        <div className="pt-1 flex items-center justify-between p-3 bg-black/50 border border-[#20332c]">
                            <div>
                                <div className="text-xs font-bold text-yellow-300 uppercase">
                                    Armor Piercing Trait
                                </div>
                                <div className="text-[10px] text-[#789077]">
                                    Ignores enemy armor mitigation ({ARMOR_PIERCE_COST} pts)
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleToggleArmorPiercing}
                                disabled={!armorPiercing && remainingPoints < ARMOR_PIERCE_COST}
                                className={`px-3 py-1.5 text-[11px] font-bold uppercase border transition-colors disabled:opacity-40 ${
                                    armorPiercing
                                        ? "bg-yellow-500/20 border-yellow-400 text-yellow-300"
                                        : "bg-[#111917] border-[#293d33] text-[#8ba28a] hover:text-white"
                                }`}
                            >
                                {armorPiercing ? "ENABLED ✓" : "ENABLE"}
                            </button>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={isSaving || isUploadingSprite || !isAuthenticated}
                            className="flex-1 py-3 bg-[#b9f046] text-black font-black text-sm uppercase tracking-widest hover:bg-lime-300 transition-all disabled:opacity-50"
                        >
                            {isSaving
                                ? editingCharacterId !== null
                                    ? "SAVING CHANGES..."
                                    : "MUTATING CHARACTER..."
                                : editingCharacterId !== null
                                ? "SAVE CHANGES ▶"
                                : "CREATE CUSTOM CHARACTER ▶"}
                        </button>
                        {editingCharacterId !== null && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="px-5 py-3 bg-black/60 border border-[#293d33] text-xs font-bold uppercase tracking-wider text-[#9cb19e] hover:text-white hover:border-[#4d6b5e]"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                {/* Right Column: Live Carousel Card Preview */}
                <div className="space-y-3">
                    <div className="text-[11px] uppercase tracking-widest text-[#789077] text-center">
                        New Journey Card Preview
                    </div>
                    <div className="w-full max-w-[320px] mx-auto bg-[#0c1613] border-2 border-[#b9f046] shadow-[0_0_25px_rgba(185,240,70,0.2)] p-5 relative flex flex-col justify-between min-h-[430px]">
                        <div className="absolute -top-3 left-4 px-2.5 py-0.5 bg-purple-600 text-white font-bold text-[10px] tracking-widest uppercase border border-purple-300">
                            CUSTOM
                        </div>

                        <div className="flex flex-col items-center mt-2">
                            <div className="w-20 h-20 bg-black/60 border border-[#22352d] flex items-center justify-center text-4xl mb-3 overflow-hidden">
                                <img
                                    src={activeSpriteUrl}
                                    alt={customSpriteUrl ? "Custom Sprite" : selectedSprite.label}
                                    className="w-full h-full object-contain pixelated"
                                    onError={(e) => {
                                        (e.target as HTMLElement).style.display = "none";
                                    }}
                                />
                                {!customSpriteUrl && (
                                    <span className="select-none">{selectedSprite.fallbackIcon}</span>
                                )}
                            </div>
                            <h3 className="text-xl font-bold tracking-widest uppercase text-white text-center break-words max-w-full">
                                {title.trim() || "UNNAMED RAT"}
                            </h3>
                            <span className="text-[10px] text-[#718570] tracking-widest uppercase mt-0.5">
                                CUSTOM RAT MUTATION
                            </span>
                        </div>

                        <p className="text-center text-[11px] text-[#9cb19e] leading-relaxed my-3 px-2 border-y border-[#182620] py-2 break-words">
                            "{description.trim() || "A custom-forged survivor ready to claim the undercity."}"
                        </p>

                        <div className="space-y-2 text-[11px] font-mono">
                            <div className="flex justify-between items-center">
                                <span className="text-[#8ba28a]">HP</span>
                                <span className="text-white font-bold">{hp}</span>
                            </div>
                            <div className="w-full bg-[#14201c] h-2 border border-[#20332c]">
                                <div className="bg-red-500 h-full" style={{ width: `${Math.min(100, (hp / 180) * 100)}%` }} />
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-[#8ba28a]">ATTACK</span>
                                <span className="text-white font-bold">{attack}</span>
                            </div>
                            <div className="w-full bg-[#14201c] h-2 border border-[#20332c]">
                                <div className="bg-[#b9f046] h-full" style={{ width: `${Math.min(100, (attack / 30) * 100)}%` }} />
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-[#8ba28a]">DEFENSE</span>
                                <span className="text-white font-bold">{defense}</span>
                            </div>
                            <div className="w-full bg-[#14201c] h-2 border border-[#20332c]">
                                <div className="bg-blue-400 h-full" style={{ width: `${Math.min(100, (defense / 25) * 100)}%` }} />
                            </div>

                            <div className="flex justify-between items-center pt-1 text-[10px]">
                                <span className="text-[#657a66]">CRIT: {critChance}%</span>
                                {armorPiercing ? (
                                    <span className="px-1.5 py-0.5 bg-yellow-500/20 text-yellow-300 border border-yellow-500/40">
                                        ARMOR PIERCE
                                    </span>
                                ) : (
                                    <span className="text-[#495b4a]">STANDARD</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* User's Saved Custom Characters */}
            {isAuthenticated && (
                <section className="space-y-3 pt-4 border-t border-[#1b2b23]">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[#b9f046]">
                            Your Custom Characters ({customCharacters.length})
                        </h2>
                        <Link
                            to="/new-journey"
                            className="text-xs text-[#8ba28a] hover:text-[#b9f046] uppercase tracking-wider"
                        >
                            Select in New Journey ▶
                        </Link>
                    </div>

                    {loadingList ? (
                        <div className="text-xs text-[#789077] italic">Loading your custom characters...</div>
                    ) : customCharacters.length === 0 ? (
                        <div className="p-4 bg-[#0c1613]/60 border border-[#1b2b23] text-xs text-[#789077]">
                            No custom characters created yet. Use the form above to forge your first rat!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {customCharacters.map((char) => (
                                <div
                                    key={char.id}
                                    className={`bg-[#0c1613] border p-4 flex flex-col justify-between gap-3 ${
                                        editingCharacterId === char.id
                                            ? "border-[#b9f046] shadow-[0_0_12px_rgba(185,240,70,0.2)]"
                                            : "border-[#22352d]"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 bg-black/60 border border-[#22352d] flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                                                <img
                                                    src={char.sprite_url}
                                                    alt={char.title}
                                                    className="w-full h-full object-contain pixelated"
                                                    onError={(e) => {
                                                        (e.target as HTMLElement).style.display = "none";
                                                    }}
                                                />
                                                <span>{getSpriteFallbackIcon(char.sprite_url)}</span>
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-white uppercase text-sm">
                                                        {char.title}
                                                    </span>
                                                    <span className="px-1.5 py-0.5 bg-purple-600 text-white text-[9px] font-bold uppercase">
                                                        CUSTOM
                                                    </span>
                                                </div>
                                                <div className="text-[10px] text-[#8ba28a] mt-0.5">
                                                    HP {char.hp} • ATK {char.attack} • DEF {char.defense} • CRIT {char.crit_chance}%
                                                    {char.armor_piercing ? " • AP" : ""}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => handleStartEdit(char)}
                                                className="text-[10px] text-[#b9f046] hover:text-lime-200 border border-[#293d33] hover:border-[#b9f046] px-2 py-1 uppercase"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteCharacter(char.id, char.title)}
                                                className="text-[10px] text-red-400 hover:text-red-300 border border-red-900/60 px-2 py-1 uppercase"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                    {char.description && (
                                        <p className="text-[11px] text-[#9cb19e] border-t border-[#182620] pt-2">
                                            "{char.description}"
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};

export default CharacterCustomizer;
