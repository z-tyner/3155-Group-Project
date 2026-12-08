/**
 * @file seed.ts
 * @description Database seeding utility script to populate initial users, characters, and power-up cards for development and testing.
 */

import { db } from "../config/db.js";

export async function seedPresets(): Promise<void> {
    const presets = [
        {
            user_id: null,
            title: "Traitorous Guard",
            description: "Once loyal to the Vermin King, this rat seeks his former master's throne",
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
            title: "Assassin",
            description: "Hired by a rival sewer to kill the Vermin King, this rat has no plans to return the crown to his employers",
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
            title: "Plague Caster",
            description: "Master of the arcane arts, this rat can spells using the power of the sewer",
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
            description: "Driven mad by constant consumption of toxic waste, this rat has an unnatural strength and ferosity",
            hp: 120,
            attack: 20,
            defense: 10,
            crit_chance: 10,
            armor_piercing: false,
            is_preset: true,
            sprite_url: "/assets/characters/idle/warrior.png",
        },
    ];

    // Rename legacy preset character titles if they already exist in DB
    const legacyRenames: Record<string, { title: string; description: string }> = {
        "Iron Knight": {
            title: "Traitorous Guard",
            description: "Once loyal to the Vermin King, this rat seeks his former master's throne",
        },
        "Shadow Rogue": {
            title: "Assassin",
            description: "Hired by a rival sewer to kill the Vermin King, this rat has no plans to return the crown to his employers",
        },
        "Battle Mage": {
            title: "Plague Caster",
            description: "Master of the arcane arts, this rat can spells using the power of the sewer",
        },
        Berserker: {
            title: "Berserker",
            description: "Driven mad by constant consumption of toxic waste, this rat has an unnatural strength and ferosity",
        },
    };
    for (const [oldTitle, next] of Object.entries(legacyRenames)) {
        await db
            .updateTable("characters")
            .set({ title: next.title, description: next.description })
            .where("title", "=", oldTitle)
            .where("is_preset", "=", true)
            .execute();
    }

    // Remove retired preset characters if they have no associated runs
    for (const retiredTitle of ["Skreech", "Pipsqueak", "Bandicoot"]) {
        try {
            await db
                .deleteFrom("characters")
                .where("title", "=", retiredTitle)
                .where("is_preset", "=", true)
                .execute();
        } catch {
            // Skip if referenced by existing runs
        }
    }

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
            title: "Sewer Spike",
            description: "Sharpened rebar pulled from concrete. Grants +5 Attack.",
            effect_type: "damage",
            value: 5,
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
            title: "Pipe Scrap Bracer",
            description: "Copper tubing strapped to the forearm. Grants +4 Defense.",
            effect_type: "shield",
            value: 4,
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
            title: "Moldy Bread",
            description: "Surprisingly filling tunnel loaf. Grants +18 Max HP and restores 18 HP.",
            effect_type: "heal",
            value: 18,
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
            title: "Skittering Paws",
            description: "Nimble footing on wet stone. Grants +5% Crit Chance and first-turn initiative.",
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
            title: "Corroded Cleaver",
            description: "Acid-etched butcher blade. Grants +9 Attack.",
            effect_type: "damage",
            value: 9,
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
            title: "Riot Grate Shield",
            description: "Heavy storm-drain grate. Grants +6 Defense.",
            effect_type: "shield",
            value: 6,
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
            title: "Glowing Moss Tea",
            description: "Warm bioluminescent brew. Grants +28 Max HP and restores 28 HP.",
            effect_type: "heal",
            value: 28,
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
            title: "Apothecary's Scalpel",
            description: "Surgical steel from the Grand Laboratory. Grants +14 Attack.",
            effect_type: "damage",
            value: 14,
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
            title: "Ironside Pauldrons",
            description: "Forged in Rattown's furnace. Grants +10 Defense.",
            effect_type: "shield",
            value: 10,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Alchemist's Tonic",
            description: "Distilled restorative serum. Grants +32 Max HP and restores 32 HP.",
            effect_type: "heal",
            value: 32,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Twitch-Step",
            description: "Blur-fast dash. Grants +15% Crit Chance and first-turn initiative.",
            effect_type: "speed",
            value: 3,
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
        {
            user_id: null,
            title: "Mutator's Sawblade",
            description: "Whirring bio-mechanical edge. Grants +20 Attack.",
            effect_type: "damage",
            value: 20,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Blight Tank Armor",
            description: "Salvaged siege plating. Grants +13 Defense.",
            effect_type: "shield",
            value: 13,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Phantom Whiskers",
            description: "Predatory sixth sense. Grants +20% Crit Chance and first-turn initiative.",
            effect_type: "speed",
            value: 4,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Acidic Hide",
            description: "Unique Passive: Every enemy that attacks you takes 15% of that damage back.",
            effect_type: "shield",
            value: 2,
            rarity: "uncommon",
            image_url: "",
        },
        {
            user_id: null,
            title: "Acidic Bile",
            description: "Unique Passive: Every other enemy takes 15% splash damage from your single-target attacks.",
            effect_type: "damage",
            value: 3,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Additional Limbs",
            description: "Unique Passive: Automatically deal 8 damage to the lowest-HP enemy at the end of your turn.",
            effect_type: "damage",
            value: 4,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Suspicious Growths",
            description: "Unique Passive: Gain +4 temporary Shield at the start of every enemy turn.",
            effect_type: "shield",
            value: 3,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "One with the Sludge",
            description: "Unique Passive: Restore 15% of your Max HP whenever any enemy is defeated.",
            effect_type: "heal",
            value: 15,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Radioactive Aura",
            description: "Unique Passive: Every enemy loses 5% of their current HP at the start of their turn.",
            effect_type: "damage",
            value: 5,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Exoskeleton",
            description: "Unique Passive: Once per run, a lethal blow is negated, restoring 25% Max HP.",
            effect_type: "shield",
            value: 5,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Nuclear Meltdown",
            description: "Unique Passive: Once per level, dropping below 25% HP deals 40 damage to all enemies and grants invulnerability for 1 turn.",
            effect_type: "damage",
            value: 8,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Rabbit Foot Charm",
            description: "Unique Passive: Grants 100% Crit rate for the first 3 turns of each level.",
            effect_type: "speed",
            value: 2,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Hydra Heads",
            description: "Unique Passive: Doubles every offensive combat action you perform (strikes twice!).",
            effect_type: "damage",
            value: 6,
            rarity: "epic",
            image_url: "",
        },
        {
            user_id: null,
            title: "Biohazard Crate",
            description: "Grants a unique tactical combat item (Flashbang Spores, Vampire Fang Vial, or Plague Flask).",
            effect_type: "item",
            value: 12,
            rarity: "rare",
            image_url: "",
        },
        {
            user_id: null,
            title: "Mutator's Toolbox",
            description: "Grants a legendary combat item (Mutant Adrenaline or Crown Shard).",
            effect_type: "item",
            value: 15,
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
