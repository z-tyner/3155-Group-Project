/**
 * @file 0005-character-description.ts
 * @description Adds a description column to the characters table for custom character lore.
 */

import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
    await sql`ALTER TABLE characters ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT ''`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
    await sql`ALTER TABLE characters DROP COLUMN IF EXISTS description`.execute(db);
}
