/**
 * @file cardService.ts
 * @description Manages business logic for creating, retrieving, updating, and deleting power-up cards.
 */

import { sql } from "kysely";
import { db } from "../config/db.js";
import type { CardRarity, EffectType } from "../types/card.js";

// Data required to create a card
export interface CreateCardData {
    user_id: number;
    title: string;
    description: string;
    effect_type: EffectType;
    value: number;
    rarity?: CardRarity;
    image_url: string;
}

// Data that can be changed when editing a card
export interface UpdateCardData {
    title?: string;
    description?: string;
    effect_type?: EffectType;
    value?: number;
    rarity?: CardRarity;
    image_url?: string;
}

// Create a new card
export async function createCard(data: CreateCardData) {
    const card = await db
        .insertInto("cards")
        .values({
            ...data,
            rarity: data.rarity ?? "common",
        })
        .returningAll()
        .executeTakeFirstOrThrow();

    return card;
}

// Retrieve all cards, optionally only the ones a specific user made
export async function getAllCards(userId?: number) {
    let query = db.selectFrom("cards").selectAll().orderBy("created_at", "desc");

    if (userId !== undefined) {
        query = query.where("user_id", "=", userId);
    }

    return await query.execute();
}

// Retrieve a single card by ID
export async function getCardById(cardId: number) {
    const card = await db
        .selectFrom("cards")
        .selectAll()
        .where("id", "=", cardId)
        .executeTakeFirst();

    return card ?? null;
}

// Pick random cards to offer the player after clearing a stage, weighted by rarity
export async function getDraftPool(
    count: number,
    includedCustomIds?: number[],
    excludedIds?: number[]
) {
    let query = db.selectFrom("cards").selectAll();

    if (includedCustomIds !== undefined) {
        if (includedCustomIds.length > 0) {
            query = query.where((eb) =>
                eb.or([
                    eb("user_id", "is", null),
                    eb("id", "in", includedCustomIds),
                ])
            );
        } else {
            query = query.where("user_id", "is", null);
        }
    }

    if (excludedIds !== undefined && excludedIds.length > 0) {
        query = query.where("id", "not in", excludedIds);
    }

    const cards = await query
        .orderBy(
            sql`-ln(greatest(random(), 1e-9)) / (CASE rarity WHEN 'common' THEN 1.0 WHEN 'uncommon' THEN 0.55 WHEN 'rare' THEN 0.25 WHEN 'epic' THEN 0.10 ELSE 1.0 END)`
        )
        .limit(count)
        .execute();

    return cards;
}

// Update an existing card (only the card's creator can do this)
export async function updateCard(cardId: number, userId: number, data: UpdateCardData) {
    const card = await db
        .updateTable("cards")
        .set(data)
        .where("id", "=", cardId)
        .where("user_id", "=", userId)
        .returningAll()
        .executeTakeFirst();

    return card ?? null;
}

// Delete an existing card (only the card's creator can do this).
// Throws a foreign key error (code 23503) if the card was drafted in a run.
export async function deleteCard(cardId: number, userId: number) {
    const deletedCard = await db
        .deleteFrom("cards")
        .where("id", "=", cardId)
        .where("user_id", "=", userId)
        .returning("id")
        .executeTakeFirst();

    return deletedCard !== undefined;
}
