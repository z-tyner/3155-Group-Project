import { Kysely } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
    await db.schema
        .alterTable('cards')
        .alterColumn('user_id', (col) => col.dropNotNull())
        .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
    await db.schema
        .alterTable('cards')
        .alterColumn('user_id', (col) => col.setNotNull())
        .execute();
}