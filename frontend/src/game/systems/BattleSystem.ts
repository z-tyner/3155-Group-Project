/**
 * @file BattleSystem.ts
 * @description Turn-based combat system managing turn order based on Speed priority, player action choices (offensive attack with targeting or defensive shield), enemy turns, accuracy checks, critical strike calculations, armor-piercing verification, and damage reduction [Defence / (Defence + 10)].
 */

import { CombatAction } from "../../types/action.js";
import {
    PlayerBattleState,
    EnemyBattleState,
    CombatTurnResult,
    BattleSessionState
} from "../../types/game.js";

/**
 * Calculates mitigated damage using the formula:
 * Damage Reduction = Defence / (Defence + 10)
 * Mitigated Damage = Raw Damage * (1 - Damage Reduction)
 */
export function calculateDamage(
    rawDamage: number,
    targetDefense: number,
    armorPiercing: boolean = false
): number {
    if (armorPiercing) {
        return Math.max(1, Math.round(rawDamage));
    }

    const effectiveDefense = Math.max(0, targetDefense);
    const damageReduction = effectiveDefense / (effectiveDefense + 10);
    const mitigated = rawDamage * (1 - damageReduction);

    return Math.max(1, Math.round(mitigated));
}

/**
 * Executes a chosen CombatAction performed by the player against an optional target enemy.
 */
export function executePlayerAction(
    action: CombatAction,
    player: PlayerBattleState,
    targetEnemy?: EnemyBattleState
): CombatTurnResult {
    // 1. Defensive action (e.g. Shield for next turn)
    if (action.category === "defensive") {
        const shieldGranted = action.shieldAmount ?? 10;
        player.activeShield += shieldGranted;

        return {
            actorName: player.title,
            actionName: action.name,
            category: "defensive",
            hit: true,
            crit: false,
            damageDealt: 0,
            shieldApplied: shieldGranted,
            targetDefeated: false,
            logMessage: `${player.title} used ${action.name}, raising a shield for ${shieldGranted} damage mitigation!`
        };
    }

    // 2. Offensive action (requires enemy target)
    if (!targetEnemy) {
        throw new Error("Target enemy is required for offensive actions.");
    }

    // Accuracy check
    const hitRoll = Math.random() * 100;
    if (hitRoll > action.accuracy) {
        return {
            actorName: player.title,
            actionName: action.name,
            category: "offensive",
            targetName: targetEnemy.name,
            hit: false,
            crit: false,
            damageDealt: 0,
            shieldApplied: 0,
            targetDefeated: false,
            logMessage: `${player.title}'s ${action.name} missed ${targetEnemy.name}!`
        };
    }

    // Critical hit check
    const totalCritChance = player.crit_chance + (action.critChanceBonus ?? 0);
    const isCrit = Math.random() * 100 <= totalCritChance;
    const baseDamage = player.attack * (action.basePower ?? 1.0);
    const rawDamage = isCrit ? baseDamage * 2 : baseDamage;

    // Armor piercing check
    const isArmorPiercing = action.armorPiercing || player.armor_piercing;
    const finalDamage = calculateDamage(rawDamage, targetEnemy.defense, isArmorPiercing);

    // Apply damage to target
    targetEnemy.currentHp = Math.max(0, targetEnemy.currentHp - finalDamage);
    const isDefeated = targetEnemy.currentHp === 0;

    // Apply lingering damage-over-time effect if enemy survived
    let lingeringText = "";
    if (!isDefeated && action.lingeringTurns && action.lingeringTurns > 0) {
        const tickDmg = Math.max(3, Math.round(player.attack * (action.lingeringDamage ?? 0.35)));
        const existingEffects = targetEnemy.lingeringEffects ? [...targetEnemy.lingeringEffects] : [];
        const existingIdx = existingEffects.findIndex((eff) => eff.name === action.name);
        const newEffect = {
            name: action.name,
            damage: tickDmg,
            remainingTurns: action.lingeringTurns,
            armorPiercing: isArmorPiercing,
        };
        if (existingIdx >= 0) {
            existingEffects[existingIdx] = newEffect;
        } else {
            existingEffects.push(newEffect);
        }
        targetEnemy.lingeringEffects = existingEffects;
        lingeringText = ` +${action.name} (${tickDmg}/turn for ${action.lingeringTurns}t)`;
    }

    const critText = isCrit ? " Critical hit!" : "";
    const pierceText = isArmorPiercing ? " (Pierced Armor!)" : "";

    return {
        actorName: player.title,
        actionName: action.name,
        category: "offensive",
        targetName: targetEnemy.name,
        hit: true,
        crit: isCrit,
        damageDealt: finalDamage,
        shieldApplied: 0,
        targetDefeated: isDefeated,
        logMessage: `${player.title} used ${action.name} on ${targetEnemy.name} dealing ${finalDamage} damage!${critText}${pierceText}${lingeringText}`
    };
}

/**
 * Returns indices of enemies orthogonally adjacent to `targetIdx` in the column-major arena grid.
 */
export function getOrthogonallyAdjacentIndices(
    targetIdx: number,
    totalCount: number,
    rowsPerCol: number = 4
): number[] {
    if (targetIdx < 0 || targetIdx >= totalCount) return [];
    const col = Math.floor(targetIdx / rowsPerCol);
    const row = targetIdx % rowsPerCol;
    const candidates: number[] = [];

    // Up & Down in the same column
    if (row > 0) candidates.push(col * rowsPerCol + (row - 1));
    if (row + 1 < rowsPerCol && col * rowsPerCol + (row + 1) < totalCount) {
        candidates.push(col * rowsPerCol + (row + 1));
    }
    // Left & Right in adjacent columns at the same row
    if (col > 0) candidates.push((col - 1) * rowsPerCol + row);
    if ((col + 1) * rowsPerCol + row < totalCount) {
        candidates.push((col + 1) * rowsPerCol + row);
    }

    return candidates;
}

export interface AoeSplashHit {
    enemyId: string;
    enemyName: string;
    damageDealt: number;
    defeated: boolean;
}

/**
 * Applies minor AoE splash damage to enemies orthogonally adjacent to the primary target.
 */
export function executeAoeSplash(
    action: CombatAction,
    player: PlayerBattleState,
    mainDamage: number,
    targetIdx: number,
    enemies: EnemyBattleState[],
    rowsPerCol: number = 4
): AoeSplashHit[] {
    if (action.targetType !== "adjacent_aoe" && action.targetType !== "all_enemies") {
        return [];
    }

    const indices =
        action.targetType === "all_enemies"
            ? enemies.map((_, i) => i).filter((i) => i !== targetIdx)
            : getOrthogonallyAdjacentIndices(targetIdx, enemies.length, rowsPerCol);

    const splashRatio = action.aoeSplashRatio ?? 0.45;
    const isArmorPiercing = Boolean(action.armorPiercing || player.armor_piercing);
    const hits: AoeSplashHit[] = [];

    for (const idx of indices) {
        const adj = enemies[idx];
        if (!adj || adj.currentHp <= 0) continue;

        const rawSplash = Math.max(1, Math.round(mainDamage * splashRatio));
        const finalSplash = calculateDamage(rawSplash, adj.defense, isArmorPiercing);
        adj.currentHp = Math.max(0, adj.currentHp - finalSplash);

        if (adj.currentHp > 0 && action.lingeringTurns && action.lingeringTurns > 0) {
            const tickDmg = Math.max(2, Math.round(player.attack * (action.lingeringDamage ?? 0.35) * splashRatio));
            const existing = adj.lingeringEffects ? [...adj.lingeringEffects] : [];
            const existingIdx = existing.findIndex((eff) => eff.name === action.name);
            const eff = {
                name: action.name,
                damage: tickDmg,
                remainingTurns: action.lingeringTurns,
                armorPiercing: isArmorPiercing,
            };
            if (existingIdx >= 0) existing[existingIdx] = eff;
            else existing.push(eff);
            adj.lingeringEffects = existing;
        }

        hits.push({
            enemyId: adj.id,
            enemyName: adj.name,
            damageDealt: finalSplash,
            defeated: adj.currentHp === 0,
        });
    }

    return hits;
}

/**
 * Ticks all active lingering damage-over-time effects on an enemy for one turn.
 */
export function tickEnemyLingeringEffects(enemy: EnemyBattleState): {
    totalDamage: number;
    defeated: boolean;
    effectNames: string[];
} {
    if (!enemy.lingeringEffects || enemy.lingeringEffects.length === 0 || enemy.currentHp <= 0) {
        return { totalDamage: 0, defeated: false, effectNames: [] };
    }

    let totalDamage = 0;
    const effectNames: string[] = [];
    const nextEffects = [];

    for (const eff of enemy.lingeringEffects) {
        const dmg = calculateDamage(eff.damage, enemy.defense, Boolean(eff.armorPiercing));
        totalDamage += dmg;
        effectNames.push(eff.name);
        if (eff.remainingTurns > 1) {
            nextEffects.push({
                ...eff,
                remainingTurns: eff.remainingTurns - 1,
            });
        }
    }

    enemy.currentHp = Math.max(0, enemy.currentHp - totalDamage);
    enemy.lingeringEffects = nextEffects;

    return {
        totalDamage,
        defeated: enemy.currentHp === 0,
        effectNames,
    };
}

/**
 * Determines which side acts first at the start of a round based on player Speed.
 */
export function resolveTurnInitiative(player: PlayerBattleState): "player" | "enemy" {
    return player.speed ? "player" : "enemy";
}

/**
 * Executes an enemy's basic attack against the player, factoring in accuracy,
 * critical hits, armor piercing, defense mitigation, and active shield absorption.
 */
export function executeEnemyAction(
    enemy: EnemyBattleState,
    player: PlayerBattleState
): CombatTurnResult {
    const hitRoll = Math.random() * 100;
    if (hitRoll > enemy.accuracy) {
        return {
            actorName: enemy.name,
            actionName: "Attack",
            category: "offensive",
            targetName: player.title,
            hit: false,
            crit: false,
            damageDealt: 0,
            shieldApplied: 0,
            targetDefeated: false,
            logMessage: `${enemy.name}'s attack missed ${player.title}!`
        };
    }

    const isCrit = Math.random() * 100 <= enemy.crit_chance;
    const rawDamage = isCrit ? enemy.attack * 2 : enemy.attack;
    const mitigatedDamage = calculateDamage(rawDamage, player.defense, enemy.armor_piercing);

    const absorbed = Math.min(player.activeShield, mitigatedDamage);
    player.activeShield = Math.max(0, player.activeShield - absorbed);
    const finalDamage = Math.max(0, mitigatedDamage - absorbed);

    player.currentHp = Math.max(0, player.currentHp - finalDamage);
    const isDefeated = player.currentHp === 0;

    const critText = isCrit ? " Critical hit!" : "";
    const shieldText = absorbed > 0 ? ` (${absorbed} blocked by shield)` : "";

    return {
        actorName: enemy.name,
        actionName: "Attack",
        category: "offensive",
        targetName: player.title,
        hit: true,
        crit: isCrit,
        damageDealt: finalDamage,
        shieldApplied: 0,
        targetDefeated: isDefeated,
        logMessage: `${enemy.name} attacked ${player.title} for ${finalDamage} damage!${critText}${shieldText}`
    };
}
