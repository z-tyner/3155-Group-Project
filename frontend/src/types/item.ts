/**
 * @file item.ts
 * @description Frontend TypeScript types, item catalog, and rare drop helpers for in-game consumable items.
 */

export interface Item {
    id: number;
    name: string;
    description: string;
    effect_type: "heal" | "buff" | "damage" | "shield" | "aoe_damage" | "stun" | "lifesteal";
    value: number;
    rarity: "common" | "uncommon" | "rare" | "legendary";
    icon_url?: string;
}

export interface InventoryItem {
    item: Item;
    quantity: number;
}

export const ITEM_CATALOG: Item[] = [
    {
        id: 101,
        name: "Bandages",
        description: "Restores 35 HP immediately.",
        effect_type: "heal",
        value: 35,
        rarity: "common",
    },
    {
        id: 102,
        name: "Scrap Buckler",
        description: "Grants +30 temporary Shield for the next enemy turn.",
        effect_type: "shield",
        value: 30,
        rarity: "common",
    },
    {
        id: 103,
        name: "Sewer Tonic",
        description: "Restores 65 HP immediately.",
        effect_type: "heal",
        value: 65,
        rarity: "uncommon",
    },
    {
        id: 104,
        name: "Alchemist Bomb",
        description: "Deals 45 true damage to the frontline enemy.",
        effect_type: "damage",
        value: 45,
        rarity: "uncommon",
    },
    {
        id: 105,
        name: "Reinforced Carapace",
        description: "Grants +60 temporary Shield for the next enemy turn.",
        effect_type: "shield",
        value: 60,
        rarity: "rare",
    },
    {
        id: 106,
        name: "Mutagen Vial",
        description: "Restores 110 HP immediately.",
        effect_type: "heal",
        value: 110,
        rarity: "rare",
    },
    {
        id: 107,
        name: "Toxic Grenade",
        description: "Deals 85 true damage to the frontline enemy.",
        effect_type: "damage",
        value: 85,
        rarity: "rare",
    },
    {
        id: 108,
        name: "Vermin Elixir",
        description: "Permanently grants +4 ATK and +8% CRIT for this run.",
        effect_type: "buff",
        value: 4,
        rarity: "rare",
    },
    {
        id: 109,
        name: "Crown Shard",
        description: "Permanently grants +8 ATK and +8 DEF for this run.",
        effect_type: "buff",
        value: 8,
        rarity: "legendary",
    },
    {
        id: 110,
        name: "Plague Flask",
        description: "Tosses a toxic flask dealing 30 true damage to ALL enemies.",
        effect_type: "aoe_damage",
        value: 30,
        rarity: "uncommon",
    },
    {
        id: 111,
        name: "Flashbang Spores",
        description: "Blinds and stuns ALL enemies for 2 turns.",
        effect_type: "stun",
        value: 2,
        rarity: "rare",
    },
    {
        id: 112,
        name: "Vampire Fang Vial",
        description: "Deals 45 true damage to the frontline enemy and heals you for the damage dealt.",
        effect_type: "lifesteal",
        value: 45,
        rarity: "rare",
    },
    {
        id: 113,
        name: "Mutant Adrenaline",
        description: "Permanently grants +6 ATK, +6 DEF, and +10% CRIT for this run.",
        effect_type: "buff",
        value: 6,
        rarity: "legendary",
    },
];

/**
 * Rolls for a rare item drop when an enemy is defeated.
 * Non-bosses have a low (~5%-12%) chance; bosses have a higher (~40%) chance.
 */
export function rollRareEnemyItemDrop(
    itemDropChance: number,
    level: number,
    isBoss: boolean
): Item | null {
    const chance = isBoss
        ? Math.min(0.55, Math.max(0.35, itemDropChance / 180))
        : Math.min(0.14, (itemDropChance / 100) * 0.22);

    if (Math.random() > chance) {
        return null;
    }

    const roll = Math.random();
    let targetRarities: Item["rarity"][];
    if (isBoss || (level >= 5 && roll > 0.75)) {
        targetRarities = roll > 0.85 ? ["legendary", "rare"] : ["rare", "uncommon"];
    } else if (level >= 3 || roll > 0.5) {
        targetRarities = ["uncommon", "rare"];
    } else {
        targetRarities = ["common", "uncommon"];
    }

    const pool = ITEM_CATALOG.filter((item) => targetRarities.includes(item.rarity));
    const chosenPool = pool.length > 0 ? pool : ITEM_CATALOG;
    return chosenPool[Math.floor(Math.random() * chosenPool.length)];
}

/**
 * Returns a powerful item granted by an Item-category power-up card.
 */
export function getPowerfulItemForCard(cardValue: number, rarity?: string): Item {
    if (rarity === "epic" || cardValue >= 14) {
        const legendaryItems = ITEM_CATALOG.filter((i) => i.rarity === "legendary");
        return legendaryItems[Math.floor(Math.random() * legendaryItems.length)] ?? ITEM_CATALOG[8];
    }
    if (rarity === "rare" || cardValue >= 10) {
        const rareItems = ITEM_CATALOG.filter((i) => i.rarity === "rare");
        return rareItems[Math.floor(Math.random() * rareItems.length)] ?? ITEM_CATALOG[6];
    }
    const uncommonItems = ITEM_CATALOG.filter(
        (i) => i.rarity === "uncommon" || i.rarity === "rare"
    );
    return uncommonItems[Math.floor(Math.random() * uncommonItems.length)] ?? ITEM_CATALOG[3];
}
