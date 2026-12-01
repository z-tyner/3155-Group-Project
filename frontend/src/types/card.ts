/**
 * @file card.ts
 * @description Frontend TypeScript types for power-up Cards, effect categories (damage, shield, speed, heal), modifier values, and card art.
 */

export const EFFECT_TYPES = ["damage", "shield", "speed", "heal"] as const;
export type EffectType = (typeof EFFECT_TYPES)[number];

export const CARD_RARITIES = ["common", "uncommon", "rare", "epic"] as const;
export type CardRarity = (typeof CARD_RARITIES)[number];

export interface Card {
    id: number;
    user_id: number | null;
    title: string;
    description: string;
    effect_type: EffectType;
    value: number;
    rarity?: CardRarity;
    image_url: string;
    created_at: string;
}

export interface DraftedCard extends Card {
    quantity: number;
}

export interface CreateCardData {
    title: string;
    description: string;
    effect_type: EffectType;
    value: number;
    rarity?: CardRarity;
    image_url: string;
}
