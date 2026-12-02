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
        title: "Tin Lid Buckler",
        description: "Dented garbage-can armor. Grants +3 Defense.",
        effect_type: "shield",
        value: 3,
        rarity: "common",
        image_url: "",
        created_at: "",
    },
    {
        id: -3,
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
        id: -4,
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
        id: -5,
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
        id: -6,
        user_id: null,
        title: "Scrap Plating",
        description: "Bolted boiler plates. Grants +5 Defense.",
        effect_type: "shield",
        value: 5,
        rarity: "uncommon",
        image_url: "",
        created_at: "",
    },
];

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
        crit_chance: basePlayer.crit_chance + bonuses.critBonus,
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
            nextPlayer.crit_chance += critGain;
            nextPlayer.speed = true;
            summary = `+${critGain}% CRIT`;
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
 * Picks `count` random fallback preset cards weighted by rarity for offline/unseeded mode.
 */
export function pickFallbackDraftCards(count: number = 3): Card[] {
    const pool = [...FALLBACK_PRESET_CARDS];
    const picked: Card[] = [];
    while (picked.length < count && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
}
