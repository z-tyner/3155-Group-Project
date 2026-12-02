/**
 * @file seed.ts
 * @description Database seeding utility script to populate initial users, characters, and power-up cards for development and testing.
 */

import { db } from "../config/db.js";

export async function seedPresets(): Promise<void> {
    const presets = [
        {
            user_id: null,
            title: "Skreech",
            hp: 120,
            attack: 16,
            defense: 12,
            crit_chance: 15,
            armor_piercing: false,
            is_preset: true,
            sprite_url: "/assets/characters/idle/skreech.png",
        },
        {
            user_id: null,
            title: "Pipsqueak",
            hp: 85,
            attack: 22,
            defense: 4,
            crit_chance: 35,
            armor_piercing: true,
            is_preset: true,
            sprite_url: "/assets/characters/idle/pipsqueak.png",
        },
        {
            user_id: null,
            title: "Bandicoot",
            hp: 160,
            attack: 12,
            defense: 20,
            crit_chance: 5,
            armor_piercing: false,
            is_preset: true,
            sprite_url: "/assets/characters/idle/bandicoot.png",
        },
        {
            user_id: null,
            title: "Iron Knight",
            hp: 150,
            attack: 14,
            defense: 18,
            crit_chance: 5,
            armor_piercing: false,
            is_preset: true,
            sprite_url: "/assets/characters/idle/knight.png",
        },
        {
            user_id: null,
            title: "Shadow Rogue",
            hp: 85,
            attack: 18,
            defense: 4,
            crit_chance: 30,
            armor_piercing: true,
            is_preset: true,
            sprite_url: "/assets/characters/idle/rogue.png",
        },
        {
            user_id: null,
            title: "Battle Mage",
            hp: 95,
            attack: 22,
            defense: 6,
            crit_chance: 15,
            armor_piercing: true,
            is_preset: true,
            sprite_url: "/assets/characters/idle/mage.png",
        },
        {
            user_id: null,
            title: "Berserker",
            hp: 120,
            attack: 20,
            defense: 10,
            crit_chance: 10,
            armor_piercing: false,
            is_preset: true,
            sprite_url: "/assets/characters/idle/warrior.png",
        },
    ];

    for (const preset of presets) {
        const existing = await db
            .selectFrom("characters")
            .select("id")
            .where("title", "=", preset.title)
            .where("is_preset", "=", true)
            .executeTakeFirst();

        if (!existing) {
            await db.insertInto("characters").values(preset).execute();
            console.log(`Seeded preset character: ${preset.title}`);
        }
    }

    const presetCards = [
        {
            user_id: null,
            title: "Rusty Shiv",
            description: "A jagged pipe shard. Grants +4 Attack and unlocks a quick strike.",
            effect_type: "damage",
            value: 4,
            rarity: "common",
            image_url: "",
        },
        {
            user_id: null,
            title: "Tin Lid Buckler",
            description: "Dented garbage-can armor. Grants +3 Defense.",
            effect_type: "shield",
            value: 3,
            rarity: "common",
            image_url: "",
        },
        {
            user_id: null,
            title: "Sewer Ration",
            description: "Questionable cheese crust. Grants +15 Max HP and restores 15 HP.",
            effect_type: "heal",
            value: 15,
            rarity: "common",
            image_url: "",
        },
        {
            user_id: null,
            title: "Alley Reflexes",
            description: "Twitchy whiskers. Grants +5% Crit Chance and first-turn initiative.",
            effect_type: "speed",
            value: 1,
            rarity: "common",
            image_url: "",
        },
        {
            user_id: null,
            title: "Venomous Fang",
            description: "Coated in toxic runoff. Grants +7 Attack.",
            effect_type: "damage",
            value: 7,
            rarity: "uncommon",
            image_url: "",
        },
        {
            user_id: null,
            title: "Scrap Plating",
            description: "Bolted boiler plates. Grants +5 Defense.",
            effect_type: "shield",
            value: 5,
            rarity: "uncommon",
            image_url: "",
        },
        {
            user_id: null,
            title: "Herbal Poultice",
            description: "Moss-wrapped bandage. Grants +25 Max HP and restores 25 HP.",
            effect_type: "heal",
            value: 25,
            rarity: "uncommon",
            image_url: "",
        },
        {
            user_id: null,
            title: "Gutter Surge",
            description: "Adrenaline spike. Grants +10% Crit Chance and first-turn initiative.",
            effect_type: "speed",
            value: 2,
            rarity: "uncommon",
            image_url: "",
        },
        {
            user_id: null,
            title: "Blighted Cleaver",
            description: "Heavy mutant blade. Grants +12 Attack.",
            effect_type: "damage",
            value: 12,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Bunker Carapace",
            description: "Reinforced sewer shell. Grants +8 Defense.",
            effect_type: "shield",
            value: 8,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Mutagenic Elixir",
            description: "Glowing green vial. Grants +40 Max HP and restores 40 HP.",
            effect_type: "heal",
            value: 40,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Rat King's Wrath",
            description: "Apex sewer fury. Grants +18 Attack.",
            effect_type: "damage",
            value: 18,
            rarity: "epic",
            image_url: "",
        },
    ];

    for (const card of presetCards) {
        const existingCard = await db
            .selectFrom("cards")
            .select("id")
            .where("title", "=", card.title)
            .where("user_id", "is", null)
            .executeTakeFirst();

        if (!existingCard) {
            await db.insertInto("cards").values(card).execute();
            console.log(`Seeded preset card: ${card.title}`);
        }
    }
}

async function main() {
    try {
        await seedPresets();
        console.log("Seeding completed successfully.");
    } catch (error) {
        console.error("Seeding failed:", error);
        process.exit(1);
    } finally {
        await db.destroy();
    }
}

// Run directly if invoked via CLI
if (process.argv[1]?.endsWith("seed.ts") || process.argv[1]?.endsWith("seed.js")) {
    main();
}
