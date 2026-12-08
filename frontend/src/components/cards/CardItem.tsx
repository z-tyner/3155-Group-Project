/**
 * @file CardItem.tsx
 * @description Visual card UI component displaying card artwork, rarity tier, effect type icon,
 * stat modifier values, and card description.
 */

import React from "react";
import { getCardCategory, type Card, type CardCategory, type CardRarity, type EffectType } from "../../types/card.js";
import { isUniquePassiveCard } from "../../game/systems/DeckSystem.js";

const CATEGORY_STYLES: Record<CardCategory | "Passive", { label: string; badgeClass: string }> = {
    Stat: {
        label: "STAT",
        badgeClass: "bg-emerald-950/90 text-emerald-300 border-emerald-500/70",
    },
    Action: {
        label: "ACTION",
        badgeClass: "bg-amber-950/90 text-amber-300 border-amber-500/70",
    },
    Item: {
        label: "ITEM",
        badgeClass: "bg-purple-950/90 text-purple-200 border-purple-400/70",
    },
    Passive: {
        label: "PASSIVE",
        badgeClass: "bg-cyan-950/90 text-cyan-300 border-cyan-400/70",
    },
};

const EFFECT_STYLES: Record<EffectType, { label: string; icon: string; badgeClass: string }> = {
    damage: {
        label: "DAMAGE",
        icon: "⚔️",
        badgeClass: "bg-red-950/80 text-red-300 border-red-600/60",
    },
    shield: {
        label: "SHIELD",
        icon: "🛡️",
        badgeClass: "bg-blue-950/80 text-blue-300 border-blue-500/60",
    },
    heal: {
        label: "HEAL",
        icon: "💚",
        badgeClass: "bg-green-950/80 text-[#b9f046] border-green-500/60",
    },
    speed: {
        label: "SPEED",
        icon: "⚡",
        badgeClass: "bg-yellow-950/80 text-yellow-300 border-yellow-500/60",
    },
    item: {
        label: "ITEM",
        icon: "🎒",
        badgeClass: "bg-purple-950/80 text-purple-200 border-purple-500/60",
    },
};

const RARITY_STYLES: Record<CardRarity, { label: string; badgeClass: string; borderClass: string }> = {
    common: {
        label: "Safe to Consume",
        badgeClass: "bg-slate-800/90 text-slate-200 border-slate-500/70",
        borderClass: "border-[#2a3f35] hover:border-slate-300",
    },
    uncommon: {
        label: "Slightly Toxic",
        badgeClass: "bg-green-950/90 text-[#b9f046] border-[#b9f046]/70",
        borderClass: "border-[#2a4a33] hover:border-[#b9f046]",
    },
    rare: {
        label: "Industrial Waste",
        badgeClass: "bg-blue-950/90 text-blue-300 border-blue-400/70",
        borderClass: "border-blue-800/80 hover:border-blue-400",
    },
    epic: {
        label: "Highly Mutagenic",
        badgeClass: "bg-purple-950/90 text-purple-200 border-purple-400/80",
        borderClass: "border-purple-700/80 hover:border-purple-400",
    },
};

interface CardItemProps {
    card: Card;
    quantity?: number;
    hotkeyLabel?: string;
    onSelect?: (card: Card) => void;
    disabled?: boolean;
}

export const CardItem: React.FC<CardItemProps> = ({
    card,
    quantity,
    hotkeyLabel,
    onSelect,
    disabled = false,
}) => {
    const effect = EFFECT_STYLES[card.effect_type] ?? EFFECT_STYLES.damage;
    const category = isUniquePassiveCard(card.title) ? "Passive" : getCardCategory(card);
    const categoryStyle = CATEGORY_STYLES[category];
    const rarity = RARITY_STYLES[card.rarity ?? "common"] ?? RARITY_STYLES.common;
    const interactive = typeof onSelect === "function" && !disabled;

    return (
        <button
            type="button"
            data-sfx={interactive ? "custom" : undefined}
            disabled={!interactive}
            onClick={() => interactive && onSelect?.(card)}
            className={`group relative w-full text-left bg-[#0c1613] border-2 p-4 flex flex-col justify-between transition-all duration-150 font-mono ${
                rarity.borderClass
            } ${
                interactive
                    ? "cursor-pointer hover:-translate-y-1 hover:shadow-[0_0_24px_rgba(185,240,70,0.22)]"
                    : "cursor-default"
            }`}
        >
            {/* Top Badges */}
            <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-2 py-0.5 text-[9px] font-black uppercase border ${categoryStyle.badgeClass}`}>
                        {categoryStyle.label}
                    </span>
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase border ${rarity.badgeClass}`}>
                        {rarity.label}
                    </span>
                </div>
                {quantity && quantity > 1 ? (
                    <span className="px-2 py-0.5 bg-[#b9f046] text-black text-[10px] font-black">
                        x{quantity}
                    </span>
                ) : hotkeyLabel ? (
                    <span className="px-1.5 py-0.5 bg-black/70 border border-[#293d33] text-[9px] text-[#8ba28a]">
                        [{hotkeyLabel}]
                    </span>
                ) : null}
            </div>

            {/* Artwork + Title + Effect */}
            <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 bg-black/60 border border-[#22352d] flex items-center justify-center text-4xl mb-3 overflow-hidden">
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
                        <span className="select-none">{effect.icon}</span>
                    )}
                </div>

                <h3 className="text-sm md:text-base font-black uppercase tracking-wider text-white group-hover:text-[#b9f046] transition-colors">
                    {card.title}
                </h3>

                <span className={`mt-1.5 px-2 py-0.5 text-[10px] font-bold uppercase border ${effect.badgeClass}`}>
                    {effect.icon} {effect.label} +{card.value}
                </span>
            </div>

            {/* Description */}
            <p className="text-center text-[11px] text-[#9cb19e] leading-relaxed my-3 px-1 border-y border-[#182620] py-2.5">
                "{card.description}"
            </p>

            {/* Footer */}
            {interactive && (
                <div className="text-center text-[10px] font-bold uppercase tracking-widest text-[#789077] group-hover:text-[#b9f046]">
                    DRAFT CARD ▶
                </div>
            )}
        </button>
    );
};

export default CardItem;
