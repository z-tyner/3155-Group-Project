/**
 * @file DeckSystem.ts
 * @description System computing total stat modifier bonuses and active combat abilities
 * from all drafted cards in the player's active deck during a game run.
 */

import type { Card, DraftedCard } from "../../types/card.js";
import type { CombatAction } from "../../types/action.js";
import type { PlayerBattleState } from "../../types/game.js";

export interface DeckStatBonuses {
    attackBonus: number;
    defenseBonus: number;
    maxHpBonus: number;
    critBonus: number;
    grantsFirstTurn: boolean;
}

export const FALLBACK_PRESET_CARDS: Card[] = [
    {
        id: -1,
        user_id: null,
        title: "Rusty Shiv",
        description: "A jagged pipe shard. Grants +4 Attack and unlocks a quick strike.",
        effect_type: "damage",
        value: 4,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -2,
        user_id: null,
        title: "Sewer Spike",
        description: "Sharpened rebar pulled from concrete. Grants +5 Attack.",
        effect_type: "damage",
        value: 5,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -3,
        user_id: null,
        title: "Tin Lid Buckler",
        description: "Dented garbage-can armor. Grants +3 Defense.",
        effect_type: "shield",
        value: 3,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -4,
        user_id: null,
        title: "Pipe Scrap Bracer",
        description: "Copper tubing strapped to the forearm. Grants +4 Defense.",
        effect_type: "shield",
        value: 4,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -5,
        user_id: null,
        title: "Sewer Ration",
        description: "Questionable cheese crust. Grants +15 Max HP and restores 15 HP.",
        effect_type: "heal",
        value: 15,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -6,
        user_id: null,
        title: "Moldy Bread",
        description: "Surprisingly filling tunnel loaf. Grants +18 Max HP and restores 18 HP.",
        effect_type: "heal",
        value: 18,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -7,
        user_id: null,
        title: "Alley Reflexes",
        description: "Twitchy whiskers. Grants +5% Crit Chance and first-turn initiative.",
        effect_type: "speed",
        value: 1,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -8,
        user_id: null,
        title: "Skittering Paws",
        description: "Nimble footing on wet stone. Grants +5% Crit Chance and first-turn initiative.",
        effect_type: "speed",
        value: 1,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -9,
        user_id: null,
        title: "Venomous Fang",
        description: "Coated in toxic runoff. Grants +7 Attack.",
        effect_type: "damage",
        value: 7,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -10,
        user_id: null,
        title: "Corroded Cleaver",
        description: "Acid-etched butcher blade. Grants +9 Attack.",
        effect_type: "damage",
        value: 9,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -11,
        user_id: null,
        title: "Scrap Plating",
        description: "Bolted boiler plates. Grants +5 Defense.",
        effect_type: "shield",
        value: 5,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -12,
        user_id: null,
        title: "Riot Grate Shield",
        description: "Heavy storm-drain grate. Grants +6 Defense.",
        effect_type: "shield",
        value: 6,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -13,
        user_id: null,
        title: "Herbal Poultice",
        description: "Moss-wrapped bandage. Grants +25 Max HP and restores 25 HP.",
        effect_type: "heal",
        value: 25,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -14,
        user_id: null,
        title: "Glowing Moss Tea",
        description: "Warm bioluminescent brew. Grants +28 Max HP and restores 28 HP.",
        effect_type: "heal",
        value: 28,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -15,
        user_id: null,
        title: "Gutter Surge",
        description: "Adrenaline spike. Grants +10% Crit Chance and first-turn initiative.",
        effect_type: "speed",
        value: 2,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -16,
        user_id: null,
        title: "Blighted Cleaver",
        description: "Heavy mutant blade. Grants +12 Attack.",
        effect_type: "damage",
        value: 12,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -17,
        user_id: null,
        title: "Apothecary's Scalpel",
        description: "Surgical steel from the Grand Laboratory. Grants +14 Attack.",
        effect_type: "damage",
        value: 14,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -18,
        user_id: null,
        title: "Bunker Carapace",
        description: "Reinforced sewer shell. Grants +8 Defense.",
        effect_type: "shield",
        value: 8,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -19,
        user_id: null,
        title: "Ironside Pauldrons",
        description: "Forged in Rattown's furnace. Grants +10 Defense.",
        effect_type: "shield",
        value: 10,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -20,
        user_id: null,
        title: "Alchemist's Tonic",
        description: "Distilled restorative serum. Grants +32 Max HP and restores 32 HP.",
        effect_type: "heal",
        value: 32,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -21,
        user_id: null,
        title: "Twitch-Step",
        description: "Blur-fast dash. Grants +15% Crit Chance and first-turn initiative.",
        effect_type: "speed",
        value: 3,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -22,
        user_id: null,
        title: "Mutagenic Elixir",
        description: "Glowing green vial. Grants +40 Max HP and restores 40 HP.",
        effect_type: "heal",
        value: 40,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -23,
        user_id: null,
        title: "Rat King's Wrath",
        description: "Apex sewer fury. Grants +18 Attack.",
        effect_type: "damage",
        value: 18,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -24,
        user_id: null,
        title: "Mutator's Sawblade",
        description: "Whirring bio-mechanical edge. Grants +20 Attack.",
        effect_type: "damage",
        value: 20,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -25,
        user_id: null,
        title: "Blight Tank Armor",
        description: "Salvaged siege plating. Grants +13 Defense.",
        effect_type: "shield",
        value: 13,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -26,
        user_id: null,
        title: "Phantom Whiskers",
        description: "Predatory sixth sense. Grants +20% Crit Chance and first-turn initiative.",
        effect_type: "speed",
        value: 4,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -27,
        user_id: null,
        title: "Smuggler's Stash",
        description: "Grants a powerful uncommon or rare consumable item for combat.",
        effect_type: "item",
        value: 8,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -28,
        user_id: null,
        title: "Alchemist's Satchel",
        description: "Grants a rare mutagen vial, carapace, or toxic grenade.",
        effect_type: "item",
        value: 11,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -29,
        user_id: null,
        title: "Royal Vault Cache",
        description: "Grants a legendary Crown Shard (+8 ATK & +8 DEF).",
        effect_type: "item",
        value: 16,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -30,
        user_id: null,
        title: "Acidic Hide",
        description: "Unique Passive: Every enemy that attacks you takes 15% of that damage back.",
        effect_type: "shield",
        value: 2,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
    {
        id: -31,
        user_id: null,
        title: "Acidic Bile",
        description: "Unique Passive: Every other enemy takes 15% splash damage from your single-target attacks.",
        effect_type: "damage",
        value: 3,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -32,
        user_id: null,
        title: "Additional Limbs",
        description: "Unique Passive: Automatically deal 8 damage to the lowest-HP enemy at the end of your turn.",
        effect_type: "damage",
        value: 4,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -33,
        user_id: null,
        title: "Suspicious Growths",
        description: "Unique Passive: Gain +4 temporary Shield at the start of every enemy turn.",
        effect_type: "shield",
        value: 3,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -34,
        user_id: null,
        title: "One with the Sludge",
        description: "Unique Passive: Restore 15% of your Max HP whenever any enemy is defeated.",
        effect_type: "heal",
        value: 15,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -35,
        user_id: null,
        title: "Radioactive Aura",
        description: "Unique Passive: Every enemy loses 5% of their current HP at the start of their turn.",
        effect_type: "damage",
        value: 5,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -36,
        user_id: null,
        title: "Exoskeleton",
        description: "Unique Passive: Once per run, a lethal blow is negated, restoring 25% Max HP.",
        effect_type: "shield",
        value: 5,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -37,
        user_id: null,
        title: "Nuclear Meltdown",
        description: "Unique Passive: Once per level, dropping below 25% HP deals 40 damage to all enemies and grants invulnerability for 1 turn.",
        effect_type: "damage",
        value: 8,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -38,
        user_id: null,
        title: "Rabbit Foot Charm",
        description: "Unique Passive: Grants 100% Crit rate for the first 3 turns of each level.",
        effect_type: "speed",
        value: 2,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -39,
        user_id: null,
        title: "Hydra Heads",
        description: "Unique Passive: Doubles every offensive combat action you perform (strikes twice!).",
        effect_type: "damage",
        value: 6,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
    {
        id: -40,
        user_id: null,
        title: "Biohazard Crate",
        description: "Grants a unique tactical combat item (Flashbang Spores, Vampire Fang Vial, or Plague Flask).",
        effect_type: "item",
        value: 12,
        rarity: "rare",
        image_url: "",
        created_at: "",
    },
    {
        id: -41,
        user_id: null,
        title: "Mutator's Toolbox",
        description: "Grants a legendary combat item (Mutant Adrenaline or Crown Shard).",
        effect_type: "item",
        value: 15,
        rarity: "epic",
        image_url: "",
        created_at: "",
    },
];

export const UNIQUE_PASSIVE_CARD_TITLES = new Set<string>([
    "Acidic Hide",
    "Acidic Bile",
    "Additional Limbs",
    "Suspicious Growths",
    "One with the Sludge",
    "Radioactive Aura",
    "Exoskeleton",
    "Nuclear Meltdown",
    "Rabbit Foot Charm",
    "Hydra Heads",
]);

export function isUniquePassiveCard(title: string): boolean {
    return UNIQUE_PASSIVE_CARD_TITLES.has(title);
}

export function hasDeckCard(deck: DraftedCard[], title: string): boolean {
    return deck.some((c) => c.title === title && c.quantity > 0);
}

/**
 * Adds a drafted card to the player's deck, incrementing quantity if already present.
 */
export function addCardToDeck(deck: DraftedCard[], card: Card): DraftedCard[] {
    const existingIndex = deck.findIndex((c) => c.id === card.id);
    if (existingIndex >= 0) {
        return deck.map((c, idx) =>
            idx === existingIndex ? { ...c, quantity: c.quantity + 1 } : c
        );
    }
    return [...deck, { ...card, quantity: 1 }];
}

/**
 * Computes total passive stat modifier bonuses across all drafted cards in the deck.
 */
export function computeDeckBonuses(deck: DraftedCard[]): DeckStatBonuses {
    const bonuses: DeckStatBonuses = {
        attackBonus: 0,
        defenseBonus: 0,
        maxHpBonus: 0,
        critBonus: 0,
        grantsFirstTurn: false,
    };

    for (const card of deck) {
        const qty = Math.max(1, card.quantity);
        const totalVal = card.value * qty;

        switch (card.effect_type) {
            case "damage":
                bonuses.attackBonus += Math.round(totalVal);
                break;
            case "shield":
                bonuses.defenseBonus += Math.round(totalVal);
                break;
            case "heal":
                bonuses.maxHpBonus += Math.round(totalVal);
                break;
            case "speed":
                bonuses.critBonus += Math.round(5 * totalVal);
                bonuses.grantsFirstTurn = true;
                break;
        }
    }

    return bonuses;
}

/**
 * Converts a drafted offensive or defensive card into an active CombatAction ability.
 */
export function cardToCombatAction(card: Card, quantity: number = 1): CombatAction | null {
    if (isUniquePassiveCard(card.title)) {
        return null;
    }

    const qty = Math.max(1, quantity);

    if (card.effect_type === "damage") {
        const power = Number((1.15 + Math.min(1.35, (card.value * qty) / 25)).toFixed(2));
        return {
            id: `card_action_${card.id}`,
            name: card.title,
            description: `${card.description} (${power}x Attack)`,
            category: "offensive",
            targetType: "single_enemy",
            basePower: power,
            accuracy: 95,
            critChanceBonus: Math.min(20, Math.round(card.value / 2)),
            source: "card",
        };
    }

    if (card.effect_type === "shield") {
        const shieldAmount = Math.max(12, Math.round(card.value * 2.5 * qty));
        return {
            id: `card_action_${card.id}`,
            name: card.title,
            description: `${card.description} (+${shieldAmount} Shield)`,
            category: "defensive",
            targetType: "self",
            shieldAmount,
            accuracy: 100,
            source: "card",
        };
    }

    return null;
}

/**
 * Applies all drafted cards in a saved deck onto an initial PlayerBattleState (e.g. on run resume).
 */
export function applyDeckToPlayer(
    basePlayer: PlayerBattleState,
    deck: DraftedCard[]
): PlayerBattleState {
    if (deck.length === 0) return basePlayer;

    const bonuses = computeDeckBonuses(deck);
    const nextActions = [...basePlayer.acquiredActions];

    for (const card of deck) {
        const cardAction = cardToCombatAction(card, card.quantity);
        if (cardAction) {
            const existingIdx = nextActions.findIndex((a) => a.id === cardAction.id);
            if (existingIdx >= 0) {
                nextActions[existingIdx] = cardAction;
            } else {
                nextActions.push(cardAction);
            }
        }
    }

    const nextMaxHp = basePlayer.maxHp + bonuses.maxHpBonus;
    return {
        ...basePlayer,
        maxHp: nextMaxHp,
        currentHp: Math.min(nextMaxHp, basePlayer.currentHp + bonuses.maxHpBonus),
        attack: basePlayer.attack + bonuses.attackBonus,
        defense: basePlayer.defense + bonuses.defenseBonus,
        crit_chance: Math.min(100, basePlayer.crit_chance + bonuses.critBonus),
        speed: basePlayer.speed || bonuses.grantsFirstTurn,
        acquiredActions: nextActions,
    };
}

/**
 * Applies a single newly drafted card onto the active PlayerBattleState.
 */
export function applyDraftedCardToPlayer(
    player: PlayerBattleState,
    card: Card,
    updatedDeck: DraftedCard[]
): { nextPlayer: PlayerBattleState; summary: string } {
    const nextPlayer: PlayerBattleState = {
        ...player,
        acquiredActions: [...player.acquiredActions],
    };

    let summary = "";
    switch (card.effect_type) {
        case "damage":
            nextPlayer.attack += Math.round(card.value);
            summary = `+${Math.round(card.value)} ATK`;
            break;
        case "shield":
            nextPlayer.defense += Math.round(card.value);
            summary = `+${Math.round(card.value)} DEF`;
            break;
        case "heal": {
            const hpGain = Math.round(card.value);
            nextPlayer.maxHp += hpGain;
            nextPlayer.currentHp = Math.min(nextPlayer.maxHp, nextPlayer.currentHp + hpGain);
            summary = `+${hpGain} Max HP & Healed`;
            break;
        }
        case "speed": {
            const critGain = Math.round(5 * card.value);
            nextPlayer.crit_chance = Math.min(100, nextPlayer.crit_chance + critGain);
            nextPlayer.speed = true;
            summary = `+${critGain}% CRIT`;
            break;
        }
        case "item": {
            summary = "Grants Powerful Item";
            break;
        }
    }

    const deckEntry = updatedDeck.find((c) => c.id === card.id);
    const cardAction = cardToCombatAction(card, deckEntry?.quantity ?? 1);
    if (cardAction) {
        const existingIdx = nextPlayer.acquiredActions.findIndex((a) => a.id === cardAction.id);
        if (existingIdx >= 0) {
            nextPlayer.acquiredActions[existingIdx] = cardAction;
        } else {
            nextPlayer.acquiredActions.push(cardAction);
        }
        summary += ` & "${cardAction.name}" action`;
    }

    return { nextPlayer, summary };
}

/**
 * Picks `count` random fallback preset cards weighted by rarity for offline/unseeded mode,
 * excluding any card IDs in `excludeIds`.
 */
export function pickFallbackDraftCards(count: number = 3, excludeIds: number[] = []): Card[] {
    const excludeSet = new Set(excludeIds);
    const pool = FALLBACK_PRESET_CARDS.filter((c) => !excludeSet.has(c.id));
    const picked: Card[] = [];
    while (picked.length < count && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
}

export function pickItemDraftCard(): Card {
    const itemCards = FALLBACK_PRESET_CARDS.filter((c) => c.effect_type === "item");
    return itemCards[Math.floor(Math.random() * itemCards.length)] ?? FALLBACK_PRESET_CARDS[FALLBACK_PRESET_CARDS.length - 1];
}
