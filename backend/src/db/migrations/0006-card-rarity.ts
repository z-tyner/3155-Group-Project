/**
 * @file 0006-card-rarity.ts
 * @description Adds a rarity column to the cards table for spawn-chance weighting.
 */

import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
    await sql`ALTER TABLE cards ADD COLUMN IF NOT EXISTS rarity text NOT NULL DEFAULT 'common'`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
    await sql`ALTER TABLE cards DROP COLUMN IF EXISTS rarity`.execute(db);
}
