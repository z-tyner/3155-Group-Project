/**
 * @file 0008-run-leaderboard-eligible.ts
 * @description Adds leaderboard_eligible boolean column to runs so runs using custom cards, dev console, or cheats are excluded from leaderboards.
 */

import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
    await sql`ALTER TABLE runs ADD COLUMN IF NOT EXISTS leaderboard_eligible BOOLEAN NOT NULL DEFAULT true`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
    await sql`ALTER TABLE runs DROP COLUMN IF EXISTS leaderboard_eligible`.execute(db);
}
