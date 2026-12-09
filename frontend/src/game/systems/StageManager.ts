/**
 * @file StageManager.ts
 * @description System controlling stage progression, enemy wave spawning, difficulty scaling per level, awarding level-completion combat actions, and triggering card drafts upon level clear.
 */

import { CombatAction, getActionsUnlockedAtLevel } from "../../types/action.js";
import type { EnemyBattleState, EnemySpawnRate, PlayerBattleState } from "../../types/game.js";

export const WAVES_PER_LEVEL = 3;

export const BOSS_ENTRANCE_SFX = "/assets/audio/sfx/boss_entrance.wav";
export const MONSTER_ENTRANCE_SFX = "/assets/audio/sfx/monster_entrance.wav";

export type BossKey =
    | "ractopus"
    | "mold_lord"
    | "blight_tank"
    | "grand_mutator"
    | "verminking";

export interface LevelDefinition {
    level: number;
    location: string;
    musicPath: string;
    bossKey: BossKey | null;
}

export const LEVEL_DEFINITIONS: LevelDefinition[] = [
    {
        level: 1,
        location: "Sewer Entrance",
        musicPath: "/assets/audio/music/levels/level_1_sewer_entrance.wav",
        bossKey: null,
    },
    {
        level: 2,
        location: "Toxic Lake",
        musicPath: "/assets/audio/music/levels/level_2_toxic_lake.wav",
        bossKey: "ractopus",
    },
    {
        level: 3,
        location: "Spawning Grounds",
        musicPath: "/assets/audio/music/levels/level_3_spawning_grounds.wav",
        bossKey: "mold_lord",
    },
    {
        level: 4,
        location: "Rattown",
        musicPath: "/assets/audio/music/levels/level_4_rattown.wav",
        bossKey: null,
    },
    {
        level: 5,
        location: "Castle Entrance",
        musicPath: "/assets/audio/music/levels/level_5_castle_entrance.wav",
        bossKey: "blight_tank",
    },
    {
        level: 6,
        location: "Grand Laboratory",
        musicPath: "/assets/audio/music/levels/level_6_grand_laboratory.wav",
        bossKey: "grand_mutator",
    },
    {
        level: 7,
        location: "Castle Halls",
        musicPath: "/assets/audio/music/levels/level_7_castle_halls.wav",
        bossKey: null,
    },
    {
        level: 8,
        location: "Throne Room",
        musicPath: "/assets/audio/music/levels/level_8_throne_room.wav",
        bossKey: "verminking",
    },
];

export const MAX_DEPTH = LEVEL_DEFINITIONS.length;

export interface LevelCompletionResult {
    completedLevel: number;
    unlockedActions: CombatAction[];
    triggerCardDraft: boolean;
    isBossLevel: boolean;
    draftOptionCount: number; // 3 standard, +3 bonus if boss defeated per context.txt
}

type EnemyDifficulty = "easy" | "medium" | "hard";

interface EnemyPoolEntry {
    key: string;
    category: "conventional" | "monster";
    difficulty: EnemyDifficulty;
    weight: number;
    minLevel: number;
    template: Omit<EnemyBattleState, "id">;
}

const ENEMY_POOL: EnemyPoolEntry[] = [
    {
        key: "sewer_rat",
        category: "conventional",
        difficulty: "easy",
        weight: 45,
        minLevel: 1,
        template: {
            name: "Sewer Rat",
            currentHp: 40,
            maxHp: 40,
            attack: 10,
            defense: 4,
            crit_chance: 5,
            armor_piercing: false,
            accuracy: 90,
            itemDropChance: 25,
            xpDropAmount: 30,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/sewer_rat.png",
        },
    },
    {
        key: "gutter_runner",
        category: "conventional",
        difficulty: "easy",
        weight: 35,
        minLevel: 1,
        template: {
            name: "Gutter Runner",
            currentHp: 35,
            maxHp: 35,
            attack: 13,
            defense: 2,
            crit_chance: 20,
            armor_piercing: false,
            accuracy: 95,
            itemDropChance: 25,
            xpDropAmount: 35,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/gutter_runner.png",
        },
    },
    {
        key: "skitterers",
        category: "conventional",
        difficulty: "easy",
        weight: 30,
        minLevel: 1,
        template: {
            name: "Skitterers",
            currentHp: 30,
            maxHp: 30,
            attack: 11,
            defense: 2,
            crit_chance: 15,
            armor_piercing: false,
            accuracy: 92,
            itemDropChance: 20,
            xpDropAmount: 30,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/skitterers.png",
        },
    },
    {
        key: "ironside",
        category: "conventional",
        difficulty: "medium",
        weight: 20,
        minLevel: 2,
        template: {
            name: "Ironside",
            currentHp: 75,
            maxHp: 75,
            attack: 14,
            defense: 14,
            crit_chance: 5,
            armor_piercing: false,
            accuracy: 85,
            itemDropChance: 35,
            xpDropAmount: 55,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/ironside.png",
        },
    },
    {
        key: "apothecary",
        category: "conventional",
        difficulty: "easy",
        weight: 22,
        minLevel: 2,
        template: {
            name: "Apothecary",
            currentHp: 55,
            maxHp: 55,
            attack: 16,
            defense: 6,
            crit_chance: 10,
            armor_piercing: true,
            accuracy: 90,
            itemDropChance: 45,
            xpDropAmount: 60,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/apothecary.png",
        },
    },
    {
        key: "monstrosity",
        category: "monster",
        difficulty: "hard",
        weight: 18,
        minLevel: 2,
        template: {
            name: "Monstrosity",
            currentHp: 95,
            maxHp: 95,
            attack: 18,
            defense: 10,
            crit_chance: 10,
            armor_piercing: false,
            accuracy: 82,
            itemDropChance: 40,
            xpDropAmount: 80,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/monstrosity.png",
        },
    },
    {
        key: "vermin_gator",
        category: "monster",
        difficulty: "hard",
        weight: 16,
        minLevel: 4,
        template: {
            name: "Vermin Gator",
            currentHp: 110,
            maxHp: 110,
            attack: 20,
            defense: 12,
            crit_chance: 12,
            armor_piercing: true,
            accuracy: 85,
            itemDropChance: 45,
            xpDropAmount: 95,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/vermin_gator.png",
        },
    },
    {
        key: "royal_guard",
        category: "monster",
        difficulty: "hard",
        weight: 22,
        minLevel: 6,
        template: {
            name: "Royal Guard",
            currentHp: 130,
            maxHp: 130,
            attack: 22,
            defense: 16,
            crit_chance: 15,
            armor_piercing: true,
            accuracy: 88,
            itemDropChance: 50,
            xpDropAmount: 115,
            isBoss: false,
            spriteUrl: "/assets/enemies/idle/royal_guard.png",
        },
    },
];

const BOSS_TEMPLATES: Record<BossKey, { template: Omit<EnemyBattleState, "id">; musicPath: string }> = {
    ractopus: {
        musicPath: "/assets/audio/music/bosses/ractopus_theme.wav",
        template: {
            name: "Ractopus",
            currentHp: 160,
            maxHp: 160,
            attack: 18,
            defense: 10,
            crit_chance: 10,
            armor_piercing: false,
            accuracy: 85,
            itemDropChance: 60,
            xpDropAmount: 180,
            isBoss: true,
            spriteUrl: "/assets/enemies/idle/ractopus.png",
        },
    },
    mold_lord: {
        musicPath: "/assets/audio/music/bosses/mold_lord_theme.wav",
        template: {
            name: "Mold Lord",
            currentHp: 200,
            maxHp: 200,
            attack: 20,
            defense: 12,
            crit_chance: 10,
            armor_piercing: true,
            accuracy: 85,
            itemDropChance: 65,
            xpDropAmount: 240,
            isBoss: true,
            spriteUrl: "/assets/enemies/idle/mold_lord.png",
        },
    },
    blight_tank: {
        musicPath: "/assets/audio/music/bosses/blight_tank_theme.wav",
        template: {
            name: "Blight Tank",
            currentHp: 260,
            maxHp: 260,
            attack: 24,
            defense: 18,
            crit_chance: 10,
            armor_piercing: false,
            accuracy: 85,
            itemDropChance: 75,
            xpDropAmount: 320,
            isBoss: true,
            spriteUrl: "/assets/enemies/idle/blight_tank.png",
        },
    },
    grand_mutator: {
        musicPath: "/assets/audio/music/bosses/grand_mutator_theme.wav",
        template: {
            name: "Grand Mutator",
            currentHp: 280,
            maxHp: 280,
            attack: 26,
            defense: 14,
            crit_chance: 15,
            armor_piercing: true,
            accuracy: 90,
            itemDropChance: 85,
            xpDropAmount: 400,
            isBoss: true,
            spriteUrl: "/assets/enemies/idle/grand_mutator.png",
        },
    },
    verminking: {
        musicPath: "/assets/audio/music/bosses/verminking_theme.wav",
        template: {
            name: "Verminking",
            currentHp: 360,
            maxHp: 360,
            attack: 30,
            defense: 20,
            crit_chance: 20,
            armor_piercing: true,
            accuracy: 92,
            itemDropChance: 100,
            xpDropAmount: 600,
            isBoss: true,
            spriteUrl: "/assets/enemies/idle/verminking.png",
        },
    },
};

export function getLevelDefinition(level: number): LevelDefinition {
    const safeIndex = Math.max(0, Math.min(LEVEL_DEFINITIONS.length - 1, level - 1));
    return LEVEL_DEFINITIONS[safeIndex];
}

export function getLocationName(level: number): string {
    if (level <= 0) return LEVEL_DEFINITIONS[0].location;
    return getLevelDefinition(level).location;
}

export function getLevelMusicPath(level: number): string {
    return getLevelDefinition(level).musicPath;
}

export function getLevelBackgroundPath(level: number): string {
    const safeLevel = Math.max(1, Math.min(LEVEL_DEFINITIONS.length, level));
    return `/assets/backgrounds/level_${safeLevel}background.jpg`;
}

export function getBossMusicPath(_level: number): string | null {
    return null;
}

export function getEnemyKeyFromName(name: string): string {
    return name.replace(/\s+#\d+$/, "").trim().toLowerCase().replace(/\s+/g, "_");
}

export function getEnemyAttackSfx(enemy: Pick<EnemyBattleState, "name">): string {
    return `/assets/audio/sfx/enemies/${getEnemyKeyFromName(enemy.name)}_attack.wav`;
}

export function getEnemyHurtSfx(enemy: Pick<EnemyBattleState, "name">): string {
    return `/assets/audio/sfx/enemies/${getEnemyKeyFromName(enemy.name)}_hurt.wav`;
}

export function getEnemyAttackSpriteUrl(enemy: Pick<EnemyBattleState, "name">): string {
    return `/assets/enemies/attack/${getEnemyKeyFromName(enemy.name)}.png`;
}

export function getEnemyHurtSpriteUrl(enemy: Pick<EnemyBattleState, "name">): string {
    return `/assets/enemies/hurt/${getEnemyKeyFromName(enemy.name)}.png`;
}

export function isMonsterEnemy(enemy: Pick<EnemyBattleState, "name" | "isBoss">): boolean {
    if (enemy.isBoss) return false;
    const key = getEnemyKeyFromName(enemy.name);
    const entry = ENEMY_POOL.find((e) => e.key === key);
    return entry?.category === "monster";
}

export function isApothecaryEnemy(enemy: Pick<EnemyBattleState, "name" | "isBoss">): boolean {
    if (enemy.isBoss) return false;
    return getEnemyKeyFromName(enemy.name) === "apothecary";
}

export function isConventionalEnemy(
    enemy: Pick<EnemyBattleState, "name" | "isBoss">
): boolean {
    if (enemy.isBoss) return false;

    const key = getEnemyKeyFromName(enemy.name);
    const entry = ENEMY_POOL.find((e) => e.key === key);

    return entry?.category === "conventional";
}

function getWaveEnemyCount(level: number, spawnRate: EnemySpawnRate): number {
    const safeLevel = Math.max(1, level);
    const formulaCount = safeLevel + Math.floor(Math.pow(safeLevel - 1, 2) / 6);

    switch (spawnRate) {
        case "low":
            return Math.max(1, Math.floor(formulaCount * 0.75));
        case "swarm":
            return Math.ceil(formulaCount * 1.25);
        case "horde":
            return Math.ceil(formulaCount * 1.5);
        case "normal":
        default:
            return Math.max(1, formulaCount);
    }
}

function getScaledEnemyWeight(entry: EnemyPoolEntry, level: number): number {
    const safeLevel = Math.max(1, level);
    if (entry.difficulty === "easy") {
        // Easy enemies gradually taper off as the player descends
        return Math.max(8, entry.weight - (safeLevel - 1) * 5);
    }
    if (entry.difficulty === "medium") {
        // Medium enemies become more common in mid/late levels
        const levelsAboveMin = Math.max(0, safeLevel - entry.minLevel);
        return entry.weight + levelsAboveMin * 14;
    }
    // Hard (monster) enemies scale up when a monster encounter triggers
    const levelsAboveMin = Math.max(0, safeLevel - entry.minLevel);
    return entry.weight + levelsAboveMin * 10;
}

function pickFromWeightedPool(pool: EnemyPoolEntry[], level: number): EnemyPoolEntry {
    const weightedPool = pool.map((entry) => ({
        entry,
        dynamicWeight: getScaledEnemyWeight(entry, level),
    }));
    const totalWeight = weightedPool.reduce((sum, item) => sum + item.dynamicWeight, 0);

    let roll = Math.random() * totalWeight;
    for (const item of weightedPool) {
        roll -= item.dynamicWeight;
        if (roll <= 0) return item.entry;
    }
    return weightedPool[0].entry;
}

function pickWeightedConventionalEnemy(level: number): EnemyPoolEntry {
    const eligible = ENEMY_POOL.filter(
        (entry) => entry.category === "conventional" && level >= entry.minLevel
    );
    const pool = eligible.length > 0 ? eligible : [ENEMY_POOL[0]];
    return pickFromWeightedPool(pool, level);
}

function pickWeightedMonsterEnemy(level: number): EnemyPoolEntry | null {
    const eligible = ENEMY_POOL.filter(
        (entry) => entry.category === "monster" && level >= entry.minLevel
    );
    if (eligible.length === 0) return null;
    return pickFromWeightedPool(eligible, level);
}

function getMonsterSpawnChance(level: number): number {
    if (level <= 1) return 0;
    if (level <= 3) return 0.2;
    if (level <= 5) return 0.3;
    return 0.4;
}

function scaleEnemyTemplate(
    template: Omit<EnemyBattleState, "id">,
    level: number,
    id: string,
    nameOverride?: string
): EnemyBattleState {
    const depthScale = 1 + Math.max(0, level - 1) * 0.08;
    const scaledHp = Math.round(template.maxHp * depthScale);

    return {
        ...template,
        id,
        name: nameOverride ?? template.name,
        maxHp: scaledHp,
        currentHp: scaledHp,
        attack: Math.round(template.attack * depthScale),
        defense: Math.round(template.defense * (1 + Math.max(0, level - 1) * 0.05)),
    };
}

/**
 * Returns true if the given dungeon depth has a boss encounter.
 */
export function isLevelBossDepth(level: number): boolean {
    return getLevelDefinition(level).bossKey !== null;
}

/**
 * Returns true if the specific level + wave is a boss encounter.
 */
export function isBossEncounter(level: number, wave: number): boolean {
    return isLevelBossDepth(level) && wave >= WAVES_PER_LEVEL;
}

/**
 * Spawns a wave of enemies scaled to the current dungeon level, wave number, and spawn density.
 */
export function spawnWaveEnemies(
    level: number,
    wave: number,
    spawnRate: EnemySpawnRate = "normal"
): EnemyBattleState[] {
    const safeLevel = Math.max(1, level);
    const safeWave = Math.max(1, wave);
    const timestamp = Date.now();
    const def = getLevelDefinition(safeLevel);

    if (def.bossKey && safeWave >= WAVES_PER_LEVEL) {
        const boss = scaleEnemyTemplate(
            BOSS_TEMPLATES[def.bossKey].template,
            safeLevel,
            `boss-${safeLevel}-${safeWave}-${timestamp}`
        );
        const minionsCount = spawnRate === "horde" ? 2 : spawnRate === "swarm" ? 1 : 0;
        const enemies: EnemyBattleState[] = [boss];

        for (let i = 0; i < minionsCount; i++) {
            const picked = pickWeightedConventionalEnemy(safeLevel);
            enemies.push(
                scaleEnemyTemplate(
                    picked.template,
                    safeLevel,
                    `wave-${safeLevel}-${safeWave}-minion-${i}-${timestamp}`,
                    `${picked.template.name} #${i + 1}`
                )
            );
        }
        return enemies;
    }

    const count = getWaveEnemyCount(safeLevel, spawnRate);
    const spawnMonsterThisWave = Math.random() < getMonsterSpawnChance(safeLevel);
    const monsterCount = spawnMonsterThisWave ? (safeLevel >= 7 && count >= 10 ? 2 : 1) : 0;

    const enemies: EnemyBattleState[] = [];
    for (let i = 0; i < count; i++) {
        const isMonsterSlot = i < monsterCount;
        const picked =
            (isMonsterSlot ? pickWeightedMonsterEnemy(safeLevel) : null) ??
            pickWeightedConventionalEnemy(safeLevel);
        enemies.push(
            scaleEnemyTemplate(
                picked.template,
                safeLevel,
                `wave-${safeLevel}-${safeWave}-${i}-${timestamp}-${Math.random().toString(36).slice(2, 6)}`,
                count > 1 ? `${picked.template.name} #${i + 1}` : picked.template.name
            )
        );
    }

    return enemies;
}

/**
 * Evaluates completion of a level, unlocking any level-specific attacks
 * configured for that level, and preparing the card draft presentation.
 *
 * @param completedLevel - The level number just beaten
 * @param player - Active player state to receive newly unlocked actions
 * @param isBoss - Whether the level completed was a boss encounter
 */
export function handleLevelCompletion(
    completedLevel: number,
    player: PlayerBattleState,
    isBoss: boolean = false
): LevelCompletionResult {
    const unlockedActions = getActionsUnlockedAtLevel(completedLevel);

    for (const action of unlockedActions) {
        const alreadyAcquired = player.acquiredActions.some((act) => act.id === action.id);
        if (!alreadyAcquired) {
            player.acquiredActions.push(action);
        }
    }

    const draftOptionCount = isBoss ? 6 : 3;

    return {
        completedLevel,
        unlockedActions,
        triggerCardDraft: true,
        isBossLevel: isBoss,
        draftOptionCount
    };
}
