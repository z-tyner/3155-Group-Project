/**
 * @file PlayGamePage.tsx
 * @description In-game 2D combat arena screen showing the player on the left, enemies in a zig-zag formation on the right,
 * top-left HUD (health, level/wave progress, XP bar & level), top-center boss health bar, turn-based combat,
 * floating combat text, battle log, and automatic progress saving on level completion.
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useGame } from "../context/GameContext.js";
import { useAudio } from "../context/AudioContext.js";
import { DevConsole } from "../components/game/DevConsole.js";
import { CombatActionMenu } from "../components/game/CombatActionMenu.js";
import { CardDraftModal } from "../components/cards/CardDraftModal.js";
import { CardItem } from "../components/cards/CardItem.js";
import * as runApi from "../services/runApi.js";
import {
    addCardToDeck,
    applyDeckToPlayer,
    applyDraftedCardToPlayer,
    hasDeckCard,
    isUniquePassiveCard,
} from "../game/systems/DeckSystem.js";
import type { Card, DraftedCard } from "../types/card.js";
import {
    executePlayerAction,
    executeEnemyAction,
    executeEnemyHealAction,
    executeAoeSplash,
    tickEnemyLingeringEffects,
    evaluateVerminkingPhase,
} from "../game/systems/BattleSystem.js";
import {
    WAVES_PER_LEVEL,
    MAX_DEPTH,
    BOSS_ENTRANCE_SFX,
    MONSTER_ENTRANCE_SFX,
    spawnWaveEnemies,
    isBossEncounter,
    handleLevelCompletion,
    getLocationName,
    getLevelMusicPath,
    getLevelBackgroundPath,
    getEnemyAttackSfx,
    getEnemyHurtSfx,
    getEnemyAttackSpriteUrl,
    getEnemyHurtSpriteUrl,
    isMonsterEnemy,
    isConventionalEnemy,
    isApothecaryEnemy,
} from "../game/systems/StageManager.js";
import {
    calculateLevelProgress,
    calculateEnemyXpReward,
    getStatPointsForLevelUp,
    applyStatAllocation,
    type AllocatableStat,
} from "../game/systems/ProgressionSystem.js";
import type { PlayerBattleState, EnemyBattleState, RunWithCards } from "../types/game.js";
import { DEFAULT_COMBAT_ACTIONS, type CombatAction } from "../types/action.js";
import {
    rollRareEnemyItemDrop,
    getPowerfulItemForCard,
    type InventoryItem,
    type Item,
} from "../types/item.js";

interface FloatingText {
    id: string;
    targetId: "player" | string;
    text: string;
    tone: "damage" | "crit" | "miss" | "heal" | "shield";
}

interface BattleLogEntry {
    id: string;
    text: string;
    tone: "player" | "enemy" | "system" | "reward";
}

const MAX_ROWS_PER_COLUMN = 3;

export const PlayGamePage: React.FC = () => {
    const navigate = useNavigate();
    const {
        activeRun,
        selectedCharacter,
        journeyConfig,
        updateProgress,
        completeActiveRun,
    } = useGame();
    const { playMusic, stopMusic, playSfx } = useAudio();

    const playerSpriteUrl =
        selectedCharacter?.sprite_url || activeRun?.character_sprite || null;
    const [playerSpriteError, setPlayerSpriteError] = useState<boolean>(false);

    useEffect(() => {
        setPlayerSpriteError(false);
    }, [playerSpriteUrl]);

    const initialDepth = Math.min(MAX_DEPTH, Math.max(1, activeRun?.level_reached || 1));
    const initialXp = activeRun?.score ?? 0;
    const initialDeck: DraftedCard[] = (activeRun as RunWithCards | null)?.cards ?? [];

    const [draftedCards, setDraftedCards] = useState<DraftedCard[]>(initialDeck);

    // Player battle state
    const [player, setPlayer] = useState<PlayerBattleState>(() => {
        const baseHp = selectedCharacter?.hp ?? 100;
        const bonusHp = journeyConfig.statBonuses?.hpBonus ?? 0;
        const totalHp = baseHp + bonusHp;

        const baseAtk = selectedCharacter?.attack ?? 16;
        const bonusAtk = journeyConfig.statBonuses?.attackBonus ?? 0;
        const totalAtk = Math.round(
            (baseAtk + bonusAtk) * (journeyConfig.multipliers?.damageMultiplier ?? 1.0)
        );

        const baseDef = selectedCharacter?.defense ?? 10;
        const bonusDef = journeyConfig.statBonuses?.defenseBonus ?? 0;
        const totalDef = baseDef + bonusDef;

        const baseCrit = selectedCharacter?.crit_chance ?? 10;
        const bonusCrit = journeyConfig.statBonuses?.critBonus ?? 0;
        const totalCrit = Math.min(100, baseCrit + bonusCrit);

        const basePlayer: PlayerBattleState = {
            characterId: selectedCharacter?.id ?? 1,
            title: selectedCharacter?.title ?? "Traitorous Guard",
            currentHp: totalHp,
            maxHp: totalHp,
            attack: totalAtk,
            defense: totalDef,
            crit_chance: totalCrit,
            armor_piercing: selectedCharacter?.armor_piercing ?? false,
            luck: 10,
            speed: false,
            acquiredActions: [...DEFAULT_COMBAT_ACTIONS],
            activeShield: 0,
        };

        return applyDeckToPlayer(basePlayer, initialDeck);
    });

    const [currentDepth, setCurrentDepth] = useState<number>(initialDepth);
    const [currentWave, setCurrentWave] = useState<number>(1);
    const [totalXp, setTotalXp] = useState<number>(initialXp);
    const [currentLevel, setCurrentLevel] = useState<number>(
        () => calculateLevelProgress(initialXp).level
    );
    const [pendingStatPoints, setPendingStatPoints] = useState<number>(0);

    // Enemies in arena
    const [enemies, setEnemies] = useState<EnemyBattleState[]>(() =>
        spawnWaveEnemies(initialDepth, 1, journeyConfig.enemySpawnRate)
    );

    // Player inventory
    const [inventory, setInventory] = useState<InventoryItem[]>([
        {
            item: {
                id: 101,
                name: "Bandages",
                description: "Restores 35 HP immediately.",
                effect_type: "heal",
                value: 35,
                rarity: "common",
            },
            quantity: 2,
        },
    ]);

    const [isPlayerTurn, setIsPlayerTurn] = useState<boolean>(true);
    const [isTransitioningWave, setIsTransitioningWave] = useState<boolean>(false);
    const [isVictory, setIsVictory] = useState<boolean>(false);
    const [turnsInLevel, setTurnsInLevel] = useState<number>(1);
    const exoskeletonUsedRef = useRef<boolean>(false);
    const meltdownUsedLevelRef = useRef<number | null>(null);
    const [waveBanner, setWaveBanner] = useState<string | null>(null);
    const [pendingDraft, setPendingDraft] = useState<{
        completedLevel: number;
        nextDepth: number;
        currentDraft: number;
        totalDrafts: number;
    } | null>(null);
    const [isDeckOpen, setIsDeckOpen] = useState<boolean>(false);
    const [isConsoleOpen, setIsConsoleOpen] = useState<boolean>(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
    const [enemyPoseOverrides, setEnemyPoseOverrides] = useState<Record<string, "attack" | "hurt">>({});
    const enemyPoseTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const [playerPose, setPlayerPose] = useState<"idle" | "attack" | "hurt">("idle");
    const playerPoseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [battleLogs, setBattleLogs] = useState<BattleLogEntry[]>([
        {
            id: "init-log",
            text: `Entered Depth ${initialDepth} — Wave 1/${WAVES_PER_LEVEL}.`,
            tone: "system",
        },
    ]);

    const excludedDraftCardIds = useMemo(
        () =>
            draftedCards
                .filter(
                    (c) =>
                        c.effect_type === "damage" ||
                        c.effect_type === "shield" ||
                        isUniquePassiveCard(c.title)
                )
                .map((c) => c.id),
        [draftedCards]
    );

    const includedCustomCardIds = useMemo(
        () => journeyConfig.includedCustomCardIds ?? [],
        [journeyConfig.includedCustomCardIds]
    );

    const battleLogContainerRef = useRef<HTMLDivElement>(null);

    // Auto-scroll only the battle log container
    useEffect(() => {
        const container = battleLogContainerRef.current;

        if (container) {
            container.scrollTo({
                top: container.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [battleLogs]);

    // Play level background music for the active encounter
    useEffect(() => {
        if (isVictory || player.currentHp <= 0) {
            stopMusic();
            return;
        }
        playMusic(getLevelMusicPath(currentDepth));
    }, [currentDepth, isVictory, player.currentHp, playMusic, stopMusic]);

    // Stop music when leaving combat screen
    useEffect(() => {
        return () => stopMusic();
    }, [stopMusic]);

    // Play entrance SFX for initial wave if boss or monster is present
    useEffect(() => {
        if (enemies.some((e) => e.isBoss)) {
            playSfx(BOSS_ENTRANCE_SFX);
        } else if (enemies.some((e) => isMonsterEnemy(e))) {
            playSfx(MONSTER_ENTRANCE_SFX);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Toggle dev console with backtick (`) only when cheats are enabled
    useEffect(() => {
        if (!journeyConfig.cheatsEnabled) {
            setIsConsoleOpen(false);
            return;
        }

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "`") {
                e.preventDefault();
                setIsConsoleOpen((prev) => !prev);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [journeyConfig.cheatsEnabled]);

    const appendLogs = useCallback(
        (entries: { text: string; tone: BattleLogEntry["tone"] }[]) => {
            if (entries.length === 0) return;
            const now = Date.now();
            setBattleLogs((prev) => [
                ...prev.slice(-40),
                ...entries.map((e, idx) => ({
                    id: `${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
                    text: e.text,
                    tone: e.tone,
                })),
            ]);
        },
        []
    );

    const appendLog = useCallback(
        (text: string, tone: BattleLogEntry["tone"]) => {
            appendLogs([{ text, tone }]);
        },
        [appendLogs]
    );

    const spawnFloatingText = useCallback(
        (targetId: string, text: string, tone: FloatingText["tone"]) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            setFloatingTexts((prev) => [...prev.slice(-14), { id, targetId, text, tone }]);
            setTimeout(() => {
                setFloatingTexts((prev) => prev.filter((ft) => ft.id !== id));
            }, 1450);
        },
        []
    );

    const triggerEnemyPose = useCallback(
        (enemyId: string, pose: "attack" | "hurt", durationMs: number = 450) => {
            const existing = enemyPoseTimersRef.current[enemyId];
            if (existing) clearTimeout(existing);

            setEnemyPoseOverrides((prev) => ({ ...prev, [enemyId]: pose }));
            enemyPoseTimersRef.current[enemyId] = setTimeout(() => {
                setEnemyPoseOverrides((prev) => {
                    const next = { ...prev };
                    delete next[enemyId];
                    return next;
                });
                delete enemyPoseTimersRef.current[enemyId];
            }, durationMs);
        },
        []
    );

    const checkBossPhaseTransition = useCallback(
        (
            enemy: EnemyBattleState,
            logsBatch: { text: string; tone: BattleLogEntry["tone"] }[]
        ) => {
            const phaseRes = evaluateVerminkingPhase(enemy);
            if (phaseRes.transitionedTo && phaseRes.logMessage) {
                logsBatch.push({ text: phaseRes.logMessage, tone: "enemy" });
                spawnFloatingText(
                    enemy.id,
                    phaseRes.transitionedTo === 2 ? "PHASE 2: +DEF" : "PHASE 3: +ATK",
                    phaseRes.transitionedTo === 2 ? "shield" : "crit"
                );
            }
        },
        [spawnFloatingText]
    );

    const triggerPlayerPose = useCallback(
        (pose: "attack" | "hurt", durationMs: number = 450) => {
            if (playerPoseTimerRef.current) clearTimeout(playerPoseTimerRef.current);
            setPlayerPose(pose);
            playerPoseTimerRef.current = setTimeout(() => {
                setPlayerPose("idle");
                playerPoseTimerRef.current = null;
            }, durationMs);
        },
        []
    );

    const grantItemToInventory = useCallback((item: Item) => {
        setInventory((prev) => {
            const existingIdx = prev.findIndex((entry) => entry.item.id === item.id);
            if (existingIdx >= 0) {
                return prev.map((entry, idx) =>
                    idx === existingIdx
                        ? { ...entry, quantity: entry.quantity + 1 }
                        : entry
                );
            }
            return [...prev, { item, quantity: 1 }];
        });
    }, []);

    const showNotification = useCallback((msg: string) => {
        setFeedback(msg);
        setTimeout(() => setFeedback(null), 3500);
    }, []);

    // Award XP and check for level-up stat points
    const awardXp = useCallback(
        (xpGain: number): number => {
            const nextXp = totalXp + xpGain;
            setTotalXp(nextXp);

            const nextLevel = calculateLevelProgress(nextXp).level;
            if (nextLevel > currentLevel) {
                let gainedPoints = 0;
                for (let lvl = currentLevel + 1; lvl <= nextLevel; lvl++) {
                    gainedPoints += getStatPointsForLevelUp(lvl);
                }
                setCurrentLevel(nextLevel);
                setPendingStatPoints((prev) => prev + gainedPoints);
                playSfx("/assets/audio/sfx/level_up.wav");
                appendLog(
                    `LEVEL UP! Reached Level ${nextLevel} (+${gainedPoints} stat point${gainedPoints > 1 ? "s" : ""})!`,
                    "reward"
                );
            }

            return nextXp;
        },
        [appendLog, currentLevel, playSfx, totalXp]
    );

    const handleAllocateStat = (stat: AllocatableStat) => {
        if (pendingStatPoints <= 0) return;
        if (stat === "crit_chance" && player.crit_chance >= 100) return;
        setPlayer((prev) => applyStatAllocation(prev, stat, 1));
        setPendingStatPoints((prev) => Math.max(0, prev - 1));
        playSfx("/assets/audio/sfx/talent_point.wav");
        const label =
            stat === "hp"
                ? "+10 Max HP"
                : stat === "attack"
                ? "+2 ATK"
                : stat === "defense"
                ? "+2 DEF"
                : "+3% CRIT";
        appendLog(`Allocated stat point: ${label}.`, "reward");
    };

    // Ref to break circular dependency between runEnemyTurn (lingering kills) and handleWaveCleared
    const handleWaveClearedRef = useRef<
        ((updatedXp: number, currentPlayerState: PlayerBattleState) => void) | null
    >(null);

    // Helper to award XP + roll rare item drop when an enemy is defeated
    const processEnemyDefeat = useCallback(
        (
            defeatedEnemy: EnemyBattleState,
            runningXp: number,
            logsBatch: { text: string; tone: BattleLogEntry["tone"] }[],
            playerTarget?: PlayerBattleState
        ): number => {
            const xpGain = calculateEnemyXpReward(
                defeatedEnemy,
                currentDepth,
                journeyConfig.multipliers?.xpMultiplier ?? 1.0
            );
            awardXp(xpGain);
            playSfx("/assets/audio/sfx/enemies/enemy_death.wav");
            logsBatch.push({
                text: `${defeatedEnemy.name} defeated! +${xpGain} XP`,
                tone: "reward",
            });

            if (playerTarget && hasDeckCard(draftedCards, "One with the Sludge")) {
                const healAmt = Math.max(1, Math.round(playerTarget.maxHp * 0.15));
                const beforeHp = playerTarget.currentHp;
                playerTarget.currentHp = Math.min(playerTarget.maxHp, playerTarget.currentHp + healAmt);
                const actualHeal = playerTarget.currentHp - beforeHp;
                if (actualHeal > 0) {
                    spawnFloatingText("player", `+${actualHeal} HP`, "heal");
                    logsBatch.push({
                        text: `One with the Sludge restored ${actualHeal} HP!`,
                        tone: "reward",
                    });
                }
            }

            const dropMultiplier = journeyConfig.multipliers?.lootMultiplier ?? 1.0;
            const droppedItem = rollRareEnemyItemDrop(
                defeatedEnemy.itemDropChance * dropMultiplier,
                currentDepth,
                defeatedEnemy.isBoss
            );
            if (droppedItem) {
                grantItemToInventory(droppedItem);
                logsBatch.push({
                    text: `🎁 Rare drop! ${defeatedEnemy.name} dropped ${droppedItem.name}!`,
                    tone: "reward",
                });
            }

            return runningXp + xpGain;
        },
        [
            awardXp,
            currentDepth,
            draftedCards,
            grantItemToInventory,
            journeyConfig.multipliers?.lootMultiplier,
            journeyConfig.multipliers?.xpMultiplier,
            spawnFloatingText,
        ]
    );

    const runEnemyTurnRef = useRef<
        ((currentEnemies: EnemyBattleState[], currentPlayer: PlayerBattleState) => void) | null
    >(null);

    // Trigger enemy turn sequence after player acts
    const runEnemyTurn = useCallback(
        (currentEnemies: EnemyBattleState[], currentPlayer: PlayerBattleState) => {
            const living = currentEnemies.filter((e) => e.currentHp > 0);
            if (living.length === 0 || currentPlayer.currentHp <= 0) {
                setIsPlayerTurn(true);
                return;
            }

            setIsPlayerTurn(false);

            setTimeout(() => {
                const nextPlayer: PlayerBattleState = { ...currentPlayer };
                const enemiesCopy: EnemyBattleState[] = living.map((e) => ({
                    ...e,
                    lingeringEffects: e.lingeringEffects ? [...e.lingeringEffects] : undefined,
                }));
                const turnLogs: { text: string; tone: BattleLogEntry["tone"] }[] = [];
                let runningXp = totalXp;

                // Passive: Suspicious Growths (+4 Shield per enemy turn)
                if (hasDeckCard(draftedCards, "Suspicious Growths")) {
                    nextPlayer.activeShield += 4;
                    spawnFloatingText("player", "+4 SHIELD", "shield");
                    turnLogs.push({
                        text: "Suspicious Growths granted +4 Shield.",
                        tone: "player",
                    });
                }

                // Passive: Radioactive Aura (5% current HP damage to all enemies at start of their turn)
                if (hasDeckCard(draftedCards, "Radioactive Aura")) {
                    let auraTriggered = false;
                    for (const enemy of enemiesCopy) {
                        if (enemy.currentHp <= 0) continue;
                        auraTriggered = true;
                        const auraDmg = Math.max(1, Math.round(enemy.currentHp * 0.05));
                        enemy.currentHp = Math.max(0, enemy.currentHp - auraDmg);
                        spawnFloatingText(enemy.id, `☢ -${auraDmg}`, "damage");
                        turnLogs.push({
                            text: `Radioactive Aura burned ${enemy.name} for ${auraDmg} HP!`,
                            tone: "player",
                        });
                        if (enemy.currentHp === 0) {
                            runningXp = processEnemyDefeat(enemy, runningXp, turnLogs, nextPlayer);
                        } else {
                            checkBossPhaseTransition(enemy, turnLogs);
                        }
                    }
                    if (auraTriggered) {
                        playSfx("/assets/audio/sfx/combat/player_poison.wav");
                    }
                }

                // 1. Tick lingering damage-over-time effects
                let dotTicked = false;
                for (const enemy of enemiesCopy) {
                    if (enemy.currentHp <= 0) continue;
                    const tick = tickEnemyLingeringEffects(enemy);
                    if (tick.totalDamage > 0) {
                        dotTicked = true;
                        spawnFloatingText(enemy.id, `☣ -${tick.totalDamage}`, "damage");
                        turnLogs.push({
                            text: `${enemy.name} took ${tick.totalDamage} lingering damage (${tick.effectNames.join(", ")}).`,
                            tone: "player",
                        });
                        if (tick.defeated) {
                            runningXp = processEnemyDefeat(enemy, runningXp, turnLogs, nextPlayer);
                        } else {
                            checkBossPhaseTransition(enemy, turnLogs);
                        }
                    }
                }
                if (dotTicked) {
                    playSfx("/assets/audio/sfx/combat/player_poison.wav");
                }

                const survivors = enemiesCopy.filter((e) => e.currentHp > 0);
                setEnemies(survivors);

                if (survivors.length === 0) {
                    appendLogs(turnLogs);
                    nextPlayer.activeShield = 0;
                    setPlayer(nextPlayer);
                    handleWaveClearedRef.current?.(runningXp, nextPlayer);
                    return;
                }

                // 2. Surviving enemies act
                for (const enemy of survivors) {
                    if (nextPlayer.currentHp <= 0) break;
                    if (enemy.currentHp <= 0) continue;

                    // Skip the enemy's action if it is stunned
                    if (enemy.stunTurns && enemy.stunTurns > 0) {
                        enemy.stunTurns--;

                        turnLogs.push({
                            text: `${enemy.name} is stunned and cannot attack!`,
                            tone: "enemy"
                        });

                        continue;
                    }

                    // Apothecary enemies heal 1 other enemy per turn instead of attacking
                    if (isApothecaryEnemy(enemy)) {
                        const healResult = executeEnemyHealAction(enemy, survivors);
                        if (healResult) {
                            triggerEnemyPose(enemy.id, "attack", 450);
                            playSfx("/assets/audio/sfx/combat/item_use.wav");
                            turnLogs.push({ text: healResult.logMessage, tone: "enemy" });
                            if (healResult.healedTargetId && (healResult.healedAmount ?? 0) > 0) {
                                spawnFloatingText(
                                    healResult.healedTargetId,
                                    `+${healResult.healedAmount} HP`,
                                    "heal"
                                );
                            }
                            continue;
                        }
                    }

                    triggerEnemyPose(enemy.id, "attack", 450);
                    playSfx(getEnemyAttackSfx(enemy));

                    const shieldBefore = nextPlayer.activeShield;
                    const result = executeEnemyAction(enemy, nextPlayer, {
                        isMonster: isMonsterEnemy(enemy),
                    });
                    const shieldAbsorbed = shieldBefore - nextPlayer.activeShield;

                    // Shielding stuns conventional enemies when it absorbs damage
                    if (
                        result.hit &&
                        shieldAbsorbed > 0 &&
                        isConventionalEnemy(enemy)
                    ) {
                        enemy.stunTurns = 1;
                    }

                    turnLogs.push({ text: result.logMessage, tone: "enemy" });

                    if (!result.hit) {
                        playSfx("/assets/audio/sfx/combat/miss.wav");
                        spawnFloatingText("player", "MISS!", "miss");
                    } else {
                        if (shieldAbsorbed > 0) {
                            playSfx("/assets/audio/sfx/combat/attack_blocked.wav");
                        }
                        if (result.damageDealt > 0) {
                            playSfx("/assets/audio/sfx/combat/player_hurt.wav");
                            triggerPlayerPose("hurt", 450);
                        }
                        spawnFloatingText(
                            "player",
                            result.crit ? `CRIT! -${result.damageDealt}` : `-${result.damageDealt}`,
                            result.crit ? "crit" : "damage"
                        );
                        if (result.stunApplied) {
                            spawnFloatingText("player", "STUNNED!", "miss");
                        }

                        // Passive: Acidic Hide (reflect 15% of damage taken back to attacker)
                        if (result.damageDealt > 0 && hasDeckCard(draftedCards, "Acidic Hide")) {
                            const reflectDmg = Math.max(1, Math.round(result.damageDealt * 0.15));
                            enemy.currentHp = Math.max(0, enemy.currentHp - reflectDmg);
                            spawnFloatingText(enemy.id, `-${reflectDmg} ACID`, "damage");
                            turnLogs.push({
                                text: `Acidic Hide reflected ${reflectDmg} damage back to ${enemy.name}!`,
                                tone: "player",
                            });
                            if (enemy.currentHp === 0) {
                                runningXp = processEnemyDefeat(enemy, runningXp, turnLogs, nextPlayer);
                            } else {
                                checkBossPhaseTransition(enemy, turnLogs);
                            }
                        }

                        // Passive: Exoskeleton (negate killing blow once per run, restore 25% HP)
                        if (
                            nextPlayer.currentHp <= 0 &&
                            !exoskeletonUsedRef.current &&
                            hasDeckCard(draftedCards, "Exoskeleton")
                        ) {
                            exoskeletonUsedRef.current = true;
                            const exoHeal = Math.max(1, Math.round(nextPlayer.maxHp * 0.25));
                            nextPlayer.currentHp = exoHeal;
                            spawnFloatingText("player", `EXOSKELETON +${exoHeal}`, "heal");
                            turnLogs.push({
                                text: `🛡 Exoskeleton shattered to negate the lethal blow and restored ${exoHeal} HP!`,
                                tone: "reward",
                            });
                        }

                        // Passive: Nuclear Meltdown (once per level when dropping below 25% HP)
                        if (
                            nextPlayer.currentHp > 0 &&
                            nextPlayer.currentHp < nextPlayer.maxHp * 0.25 &&
                            meltdownUsedLevelRef.current !== currentDepth &&
                            hasDeckCard(draftedCards, "Nuclear Meltdown")
                        ) {
                            meltdownUsedLevelRef.current = currentDepth;
                            nextPlayer.activeShield += 999;
                            spawnFloatingText("player", "☢ MELTDOWN!", "shield");
                            turnLogs.push({
                                text: "☢ Nuclear Meltdown triggered! 40 toxic damage to all enemies + Invulnerable this turn!",
                                tone: "reward",
                            });
                            for (const target of survivors) {
                                if (target.currentHp <= 0) continue;
                                target.currentHp = Math.max(0, target.currentHp - 40);
                                spawnFloatingText(target.id, "-40 ☢", "damage");
                                if (target.currentHp === 0) {
                                    runningXp = processEnemyDefeat(target, runningXp, turnLogs, nextPlayer);
                                } else {
                                    checkBossPhaseTransition(target, turnLogs);
                                }
                            }
                        }
                    }
                }

                const survivorsAfter = survivors.filter((e) => e.currentHp > 0);
                setEnemies(survivorsAfter);
                appendLogs(turnLogs);

                if (nextPlayer.currentHp > 0 && survivorsAfter.length === 0) {
                    nextPlayer.activeShield = 0;
                    setPlayer(nextPlayer);
                    handleWaveClearedRef.current?.(runningXp, nextPlayer);
                    return;
                }

                // Shield only lasts through the enemy turn
                nextPlayer.activeShield = 0;
                setPlayer(nextPlayer);

                if (nextPlayer.currentHp <= 0) {
                    playSfx("/assets/audio/sfx/GameOver.wav");
                    appendLog(`${nextPlayer.title} was defeated in the sewer!`, "system");
                } else if (nextPlayer.stunTurns && nextPlayer.stunTurns > 0) {
                    const unstunnedPlayer: PlayerBattleState = {
                        ...nextPlayer,
                        stunTurns: Math.max(0, nextPlayer.stunTurns - 1),
                    };
                    setTimeout(() => {
                        setPlayer(unstunnedPlayer);
                        appendLog(
                            `⚡ ${unstunnedPlayer.title} is stunned and skips their turn!`,
                            "enemy"
                        );
                        runEnemyTurnRef.current?.(survivorsAfter, unstunnedPlayer);
                    }, 900);
                } else {
                    setIsPlayerTurn(true);
                }
            }, 850);
        },
        [appendLog, appendLogs, checkBossPhaseTransition, currentDepth, draftedCards, playSfx, processEnemyDefeat, spawnFloatingText, totalXp, triggerEnemyPose, triggerPlayerPose]
    );

    runEnemyTurnRef.current = runEnemyTurn;

    // Transition into the next depth after level completion & card drafting
    const advanceToDepth = useCallback(
        (nextDepth: number) => {
            setWaveBanner(`DESCENDING TO DEPTH ${nextDepth}...`);
            setTimeout(() => {
                const nextEnemies = spawnWaveEnemies(
                    nextDepth,
                    1,
                    journeyConfig.enemySpawnRate
                );
                setCurrentDepth(nextDepth);
                setCurrentWave(1);
                setTurnsInLevel(1);
                setEnemies(nextEnemies);
                const hasBoss = nextEnemies.some((e) => e.isBoss);
                if (hasBoss) {
                    playSfx(BOSS_ENTRANCE_SFX);
                } else if (nextEnemies.some((e) => isMonsterEnemy(e))) {
                    playSfx(MONSTER_ENTRANCE_SFX);
                }
                setWaveBanner(null);
                setIsTransitioningWave(false);
                appendLog(
                    `Entered ${getLocationName(nextDepth)} (Depth ${nextDepth}) — Wave 1/${WAVES_PER_LEVEL}.`,
                    "system"
                );
                if (hasBoss && !player.speed) {
                    const bossName = nextEnemies.find((e) => e.isBoss)?.name ?? "The Boss";
                    appendLog(`⚠ ${bossName} has first-turn advantage!`, "enemy");
                    runEnemyTurn(nextEnemies, player);
                } else {
                    setIsPlayerTurn(true);
                }
            }, 900);
        },
        [appendLog, journeyConfig.enemySpawnRate, playSfx, player, runEnemyTurn]
    );

    const handlePickDraftCard = useCallback(
        async (card: Card) => {
            if (!pendingDraft) return;
            playSfx("/assets/audio/sfx/card_draw.wav");

            const nextDeck = addCardToDeck(draftedCards, card);
            setDraftedCards(nextDeck);

            const { nextPlayer, summary } = applyDraftedCardToPlayer(player, card, nextDeck);
            setPlayer(nextPlayer);

            let grantedItemName: string | null = null;
            if (card.effect_type === "item") {
                const grantedItem = getPowerfulItemForCard(card.value, card.rarity);
                grantItemToInventory(grantedItem);
                grantedItemName = grantedItem.name;
            }

            if (activeRun && card.id > 0) {
                try {
                    await runApi.draftCard(activeRun.id, card.id);
                } catch (err) {
                    console.error("Failed to record drafted card:", err);
                }
            }

            appendLog(
                grantedItemName
                    ? `Drafted "${card.title}" — gained ${grantedItemName}!`
                    : `Drafted "${card.title}" (${summary})!`,
                "reward"
            );

            if (pendingDraft.currentDraft < pendingDraft.totalDrafts) {
                setPendingDraft({
                    ...pendingDraft,
                    currentDraft: pendingDraft.currentDraft + 1,
                });
            } else {
                const targetDepth = pendingDraft.nextDepth;
                setPendingDraft(null);
                advanceToDepth(targetDepth);
            }
        },
        [activeRun, advanceToDepth, appendLog, draftedCards, grantItemToInventory, pendingDraft, playSfx, player]
    );

    const handleSkipDraft = useCallback(() => {
        if (!pendingDraft) return;
        const targetDepth = pendingDraft.nextDepth;
        setPendingDraft(null);
        appendLog("Skipped remaining card draft.", "system");
        advanceToDepth(targetDepth);
    }, [advanceToDepth, appendLog, pendingDraft]);

    // Advance wave or complete level when all enemies are defeated
    const handleWaveCleared = useCallback(
        async (updatedXp: number, currentPlayerState: PlayerBattleState) => {
            setIsTransitioningWave(true);
            setIsPlayerTurn(false);

            if (currentWave < WAVES_PER_LEVEL) {
                const nextWave = currentWave + 1;
                const bossIncoming = isBossEncounter(currentDepth, nextWave);
                setWaveBanner(
                    bossIncoming ? `⚠ BOSS WAVE ${nextWave}/${WAVES_PER_LEVEL} INCOMING!` : `WAVE ${nextWave}/${WAVES_PER_LEVEL} INCOMING...`
                );
                appendLog(`Wave ${currentWave} cleared! Preparing Wave ${nextWave}...`, "system");

                setTimeout(() => {
                    const nextEnemies = spawnWaveEnemies(
                        currentDepth,
                        nextWave,
                        journeyConfig.enemySpawnRate
                    );
                    setCurrentWave(nextWave);
                    setEnemies(nextEnemies);
                    const hasBoss = nextEnemies.some((e) => e.isBoss);
                    if (hasBoss) {
                        playSfx(BOSS_ENTRANCE_SFX);
                    } else if (nextEnemies.some((e) => isMonsterEnemy(e))) {
                        playSfx(MONSTER_ENTRANCE_SFX);
                    }
                    setWaveBanner(null);
                    setIsTransitioningWave(false);
                    appendLog(
                        `${getLocationName(currentDepth)} — Wave ${nextWave}/${WAVES_PER_LEVEL} engaged!`,
                        "system"
                    );
                    if (hasBoss && !currentPlayerState.speed) {
                        const bossName = nextEnemies.find((e) => e.isBoss)?.name ?? "The Boss";
                        appendLog(`⚠ ${bossName} has first-turn advantage!`, "enemy");
                        runEnemyTurn(nextEnemies, currentPlayerState);
                    } else {
                        if (hasBoss && currentPlayerState.speed) {
                            appendLog("⚡ First-turn initiative! You strike before the boss!", "reward");
                        }
                        setIsPlayerTurn(true);
                    }
                }, 1100);
                return;
            }

            // Final wave of the level cleared -> check for final boss victory or level completion
            const wasBoss = isBossEncounter(currentDepth, currentWave);

            if (currentDepth >= MAX_DEPTH) {
                playSfx("/assets/audio/sfx/run_victory.wav");
                setIsVictory(true);
                setIsPlayerTurn(false);
                setIsTransitioningWave(false);
                appendLog(
                    "👑 VICTORY! You defeated the Verminking and claimed the Sewer Crown!",
                    "reward"
                );
                if (activeRun) {
                    await completeActiveRun(updatedXp, MAX_DEPTH);
                    showNotification("👑 VICTORY! Run completed & recorded!");
                } else {
                    showNotification("👑 VICTORY! The Verminking has fallen!");
                }
                return;
            }

            playSfx("/assets/audio/sfx/stage_clear.wav");
            const playerCopy: PlayerBattleState = {
                ...currentPlayerState,
                currentHp: wasBoss ? currentPlayerState.maxHp : currentPlayerState.currentHp,
                acquiredActions: [...currentPlayerState.acquiredActions],
            };
            const completion = handleLevelCompletion(currentDepth, playerCopy, wasBoss);
            setPlayer(playerCopy);

            if (wasBoss) {
                spawnFloatingText("player", "FULL HP!", "heal");
                appendLog(
                    `💖 Boss defeated! ${playerCopy.title}'s HP has been fully restored!`,
                    "reward"
                );
            }

            if (completion.unlockedActions.length > 0) {
                const names = completion.unlockedActions.map((a) => a.name).join(", ");
                appendLog(`Unlocked new combat action(s): ${names}!`, "reward");
            }

            const nextDepth = currentDepth + 1;
            if (activeRun) {
                await updateProgress(updatedXp, nextDepth);
                showNotification(`✓ Progress Saved! Reached Depth ${nextDepth} (${updatedXp} XP)`);
                appendLog(`Progress saved! Choose your power-up card before Depth ${nextDepth}.`, "reward");
            } else {
                showNotification(`Depth ${currentDepth} Cleared!`);
                appendLog(`Depth ${currentDepth} cleared (offline mode — not saved).`, "system");
            }

            setPendingDraft({
                completedLevel: currentDepth,
                nextDepth,
                currentDraft: 1,
                totalDrafts: wasBoss ? 2 : 1,
            });
        },
        [
            activeRun,
            appendLog,
            completeActiveRun,
            currentDepth,
            currentWave,
            journeyConfig.enemySpawnRate,
            playSfx,
            runEnemyTurn,
            showNotification,
            updateProgress,
        ]
    );

    handleWaveClearedRef.current = handleWaveCleared;

    // Handle player combat action selection
    const handleSelectAction = (action: CombatAction, targetEnemyId?: string) => {
        if (!isPlayerTurn || isTransitioningWave || isVictory || player.currentHp <= 0) return;

        const playerCopy: PlayerBattleState = { ...player };
        const enemiesCopy: EnemyBattleState[] = enemies.map((e) => ({
            ...e,
            lingeringEffects: e.lingeringEffects ? [...e.lingeringEffects] : undefined,
        }));

        // Increment turn counter in current level
        setTurnsInLevel((prev) => prev + 1);

        if (action.category === "defensive" || action.targetType === "self") {
            const result = executePlayerAction(action, playerCopy);
            setPlayer(playerCopy);
            playSfx("/assets/audio/sfx/combat/player_shield.wav");
            appendLog(result.logMessage, "player");
            spawnFloatingText("player", `+${result.shieldApplied} SHIELD`, "shield");
            runEnemyTurn(enemiesCopy, playerCopy);
            return;
        }

        const initialTargetIdx = enemiesCopy.findIndex((e) => e.id === targetEnemyId && e.currentHp > 0);
        if (initialTargetIdx === -1) return;

        const actionLogs: { text: string; tone: BattleLogEntry["tone"] }[] = [];
        let updatedXp = totalXp;

        // Rabbit Foot Charm: 100% crit chance for first 3 turns of each level
        const rabbitCritActive =
            hasDeckCard(draftedCards, "Rabbit Foot Charm") && turnsInLevel <= 3;
        const strikeCount = hasDeckCard(draftedCards, "Hydra Heads") ? 2 : 1;

        for (let strike = 0; strike < strikeCount; strike++) {
            const livingNow = enemiesCopy.filter((e) => e.currentHp > 0);
            if (livingNow.length === 0) break;

            let strikeIdx = initialTargetIdx;
            if (enemiesCopy[strikeIdx].currentHp <= 0) {
                strikeIdx = enemiesCopy.findIndex((e) => e.currentHp > 0);
                if (strikeIdx === -1) break;
            }

            if (strike === 1) {
                actionLogs.push({
                    text: "🐍 Hydra Heads triggered a second strike!",
                    tone: "reward",
                });
            }

            const targetEnemy = enemiesCopy[strikeIdx];
            triggerPlayerPose("attack", 450);
            const effectivePlayer = rabbitCritActive
                ? { ...playerCopy, crit_chance: 100 }
                : playerCopy;
            const result = executePlayerAction(action, effectivePlayer, targetEnemy);
            actionLogs.push({ text: result.logMessage, tone: "player" });

            if (!result.hit) {
                playSfx("/assets/audio/sfx/combat/miss.wav");
                spawnFloatingText(targetEnemy.id, "MISS!", "miss");
            } else {
                const isAoeAction =
                    action.targetType === "adjacent_aoe" || action.targetType === "all_enemies";
                const isDotAction = Boolean(action.lingeringTurns && action.lingeringTurns > 0);
                if (isAoeAction) {
                    playSfx("/assets/audio/sfx/combat/player_aoe.wav");
                }
                if (isDotAction) {
                    playSfx("/assets/audio/sfx/combat/player_poison.wav");
                }
                if (!isAoeAction && !isDotAction) {
                    playSfx("/assets/audio/sfx/combat/player_attack.wav");
                }
                playSfx(getEnemyHurtSfx(targetEnemy));
                triggerEnemyPose(targetEnemy.id, "hurt", 450);
                spawnFloatingText(
                    targetEnemy.id,
                    result.crit ? `CRIT! -${result.damageDealt}` : `-${result.damageDealt}`,
                    result.crit ? "crit" : "damage"
                );

                if (result.targetDefeated) {
                    updatedXp = processEnemyDefeat(targetEnemy, updatedXp, actionLogs, playerCopy);
                } else {
                    checkBossPhaseTransition(targetEnemy, actionLogs);
                }

                // Apply AoE splash damage to orthogonally adjacent enemies if applicable
                if (action.targetType === "adjacent_aoe" || action.targetType === "all_enemies") {
                    const splashHits = executeAoeSplash(
                        action,
                        playerCopy,
                        result.damageDealt,
                        strikeIdx,
                        enemiesCopy,
                        MAX_ROWS_PER_COLUMN
                    );
                    for (const splash of splashHits) {
                        triggerEnemyPose(splash.enemyId, "hurt", 450);
                        spawnFloatingText(splash.enemyId, `-${splash.damageDealt} AOE`, "damage");
                        actionLogs.push({
                            text: `↳ Splash hit ${splash.enemyName} for ${splash.damageDealt} damage!`,
                            tone: "player",
                        });
                        if (splash.defeated) {
                            const defeatedSplash = enemiesCopy.find((e) => e.id === splash.enemyId);
                            if (defeatedSplash) {
                                updatedXp = processEnemyDefeat(
                                    defeatedSplash,
                                    updatedXp,
                                    actionLogs,
                                    playerCopy
                                );
                            }
                        } else {
                            const hitSplash = enemiesCopy.find((e) => e.id === splash.enemyId);
                            if (hitSplash) {
                                checkBossPhaseTransition(hitSplash, actionLogs);
                            }
                        }
                    }
                } else if (
                    action.targetType === "single_enemy" &&
                    hasDeckCard(draftedCards, "Acidic Bile")
                ) {
                    // Passive: Acidic Bile (15% splash to all other living enemies)
                    const bileSplash = Math.max(1, Math.round(result.damageDealt * 0.15));
                    for (let i = 0; i < enemiesCopy.length; i++) {
                        if (i === strikeIdx) continue;
                        const other = enemiesCopy[i];
                        if (other.currentHp <= 0) continue;
                        other.currentHp = Math.max(0, other.currentHp - bileSplash);
                        triggerEnemyPose(other.id, "hurt", 450);
                        spawnFloatingText(other.id, `-${bileSplash} BILE`, "damage");
                        actionLogs.push({
                            text: `↳ Acidic Bile splashed ${other.name} for ${bileSplash} damage!`,
                            tone: "player",
                        });
                        if (other.currentHp === 0) {
                            updatedXp = processEnemyDefeat(other, updatedXp, actionLogs, playerCopy);
                        } else {
                            checkBossPhaseTransition(other, actionLogs);
                        }
                    }
                }
            }
        }

        // Passive: Additional Limbs (8 damage to lowest-HP living enemy at end of player turn)
        if (hasDeckCard(draftedCards, "Additional Limbs")) {
            const livingAfter = enemiesCopy.filter((e) => e.currentHp > 0);
            if (livingAfter.length > 0) {
                const lowest = [...livingAfter].sort((a, b) => a.currentHp - b.currentHp)[0];
                lowest.currentHp = Math.max(0, lowest.currentHp - 8);
                triggerEnemyPose(lowest.id, "hurt", 450);
                spawnFloatingText(lowest.id, "-8 LIMB", "damage");
                actionLogs.push({
                    text: `Additional Limbs struck ${lowest.name} for 8 damage!`,
                    tone: "player",
                });
                if (lowest.currentHp === 0) {
                    updatedXp = processEnemyDefeat(lowest, updatedXp, actionLogs, playerCopy);
                } else {
                    checkBossPhaseTransition(lowest, actionLogs);
                }
            }
        }

        appendLogs(actionLogs);
        const remainingEnemies = enemiesCopy.filter((e) => e.currentHp > 0);
        setEnemies(remainingEnemies);
        setPlayer(playerCopy);

        if (remainingEnemies.length === 0) {
            handleWaveCleared(updatedXp, playerCopy);
        } else {
            runEnemyTurn(remainingEnemies, playerCopy);
        }
    };

    // Use inventory item
    const handleUseItem = (itemEntry: InventoryItem) => {
        if (!isPlayerTurn || isTransitioningWave || isVictory || player.currentHp <= 0) return;
        if (itemEntry.quantity <= 0) return;

        playSfx("/assets/audio/sfx/combat/item_use.wav");
        const playerCopy: PlayerBattleState = { ...player };
        let enemiesCopy: EnemyBattleState[] = enemies.map((e) => ({ ...e }));
        let updatedXp = totalXp;

        if (itemEntry.item.effect_type === "heal") {
            const healVal = itemEntry.item.value;
            playerCopy.currentHp = Math.min(playerCopy.maxHp, playerCopy.currentHp + healVal);
            spawnFloatingText("player", `+${healVal} HP`, "heal");
            appendLog(`Used ${itemEntry.item.name}, restoring ${healVal} HP.`, "player");
        } else if (itemEntry.item.effect_type === "shield") {
            playerCopy.activeShield += itemEntry.item.value;
            spawnFloatingText("player", `+${itemEntry.item.value} SHIELD`, "shield");
            appendLog(`Used ${itemEntry.item.name}, gaining +${itemEntry.item.value} shield.`, "player");
        } else if (itemEntry.item.effect_type === "buff") {
            const atkBoost = itemEntry.item.value;
            playerCopy.attack += atkBoost;
            if (itemEntry.item.id === 109) {
                playerCopy.defense += atkBoost;
                spawnFloatingText("player", `+${atkBoost} ATK/DEF`, "heal");
                appendLog(`Used ${itemEntry.item.name}, gaining +${atkBoost} ATK and +${atkBoost} DEF!`, "reward");
            } else if (itemEntry.item.id === 113) {
                playerCopy.defense += atkBoost;
                playerCopy.crit_chance = Math.min(100, playerCopy.crit_chance + 10);
                spawnFloatingText("player", `+${atkBoost} ATK/DEF +10% CRIT`, "heal");
                appendLog(
                    `Used ${itemEntry.item.name}, gaining +${atkBoost} ATK, +${atkBoost} DEF, and +10% CRIT!`,
                    "reward"
                );
            } else {
                playerCopy.crit_chance = Math.min(100, playerCopy.crit_chance + 8);
                spawnFloatingText("player", `+${atkBoost} ATK +8% CRIT`, "heal");
                appendLog(`Used ${itemEntry.item.name}, gaining +${atkBoost} ATK and +8% CRIT!`, "reward");
            }
        } else if (itemEntry.item.effect_type === "damage") {
            if (enemiesCopy.length > 0) {
                const target = enemiesCopy[0];
                target.currentHp = Math.max(0, target.currentHp - itemEntry.item.value);
                triggerEnemyPose(target.id, "hurt", 450);
                spawnFloatingText(target.id, `-${itemEntry.item.value}`, "damage");
                const itemLogs: { text: string; tone: BattleLogEntry["tone"] }[] = [
                    {
                        text: `Threw ${itemEntry.item.name} dealing ${itemEntry.item.value} true damage to ${target.name}!`,
                        tone: "player",
                    },
                ];
                if (target.currentHp === 0) {
                    updatedXp = processEnemyDefeat(target, updatedXp, itemLogs, playerCopy);
                } else {
                    checkBossPhaseTransition(target, itemLogs);
                }
                appendLogs(itemLogs);
                enemiesCopy = enemiesCopy.filter((e) => e.currentHp > 0);
            }
        } else if (itemEntry.item.effect_type === "aoe_damage") {
            playSfx("/assets/audio/sfx/combat/player_aoe.wav");
            const itemLogs: { text: string; tone: BattleLogEntry["tone"] }[] = [
                {
                    text: `Threw ${itemEntry.item.name} dealing ${itemEntry.item.value} true damage to ALL enemies!`,
                    tone: "player",
                },
            ];
            for (const target of enemiesCopy) {
                target.currentHp = Math.max(0, target.currentHp - itemEntry.item.value);
                triggerEnemyPose(target.id, "hurt", 450);
                spawnFloatingText(target.id, `-${itemEntry.item.value}`, "damage");
                if (target.currentHp === 0) {
                    updatedXp = processEnemyDefeat(target, updatedXp, itemLogs, playerCopy);
                } else {
                    checkBossPhaseTransition(target, itemLogs);
                }
            }
            appendLogs(itemLogs);
            enemiesCopy = enemiesCopy.filter((e) => e.currentHp > 0);
        } else if (itemEntry.item.effect_type === "stun") {
            for (const target of enemiesCopy) {
                target.stunTurns = (target.stunTurns ?? 0) + itemEntry.item.value;
                spawnFloatingText(target.id, "STUNNED!", "miss");
            }
            appendLog(
                `Used ${itemEntry.item.name}, blinding and stunning ALL enemies for ${itemEntry.item.value} turn${itemEntry.item.value > 1 ? "s" : ""}!`,
                "player"
            );
        } else if (itemEntry.item.effect_type === "lifesteal") {
            if (enemiesCopy.length > 0) {
                const target = enemiesCopy[0];
                const dealt = Math.min(target.currentHp, itemEntry.item.value);
                target.currentHp = Math.max(0, target.currentHp - itemEntry.item.value);
                const beforeHp = playerCopy.currentHp;
                playerCopy.currentHp = Math.min(playerCopy.maxHp, playerCopy.currentHp + dealt);
                const healed = playerCopy.currentHp - beforeHp;
                spawnFloatingText(target.id, `-${itemEntry.item.value}`, "damage");
                triggerEnemyPose(target.id, "hurt", 450);
                if (healed > 0) {
                    spawnFloatingText("player", `+${healed} HP`, "heal");
                }
                const itemLogs: { text: string; tone: BattleLogEntry["tone"] }[] = [
                    {
                        text: `Used ${itemEntry.item.name}, dealing ${itemEntry.item.value} damage to ${target.name} and restoring ${healed} HP!`,
                        tone: "player",
                    },
                ];
                if (target.currentHp === 0) {
                    updatedXp = processEnemyDefeat(target, updatedXp, itemLogs, playerCopy);
                } else {
                    checkBossPhaseTransition(target, itemLogs);
                }
                appendLogs(itemLogs);
                enemiesCopy = enemiesCopy.filter((e) => e.currentHp > 0);
            }
        }

        setPlayer(playerCopy);
        setEnemies(enemiesCopy);
        setInventory((prev) =>
            prev
                .map((inv) =>
                    inv.item.id === itemEntry.item.id ? { ...inv, quantity: inv.quantity - 1 } : inv
                )
                .filter((inv) => inv.quantity > 0)
        );

        if (enemiesCopy.length === 0) {
            handleWaveCleared(updatedXp, playerCopy);
        } else {
            runEnemyTurn(enemiesCopy, playerCopy);
        }
    };

    // Finish Run
    const handleFinishRun = async () => {
        if (activeRun) {
            await completeActiveRun(totalXp, currentDepth);
        }
        navigate("/continue-journey");
    };

    // Derived HUD values
    const levelInfo = calculateLevelProgress(totalXp);
    const activeBoss = enemies.find((e) => e.isBoss && e.currentHp > 0) || null;

    // Group enemies into columns of up to 4 rows for the zig-zag checkerboard layout
    const enemyColumns: EnemyBattleState[][] = [];
    for (let i = 0; i < enemies.length; i += MAX_ROWS_PER_COLUMN) {
        enemyColumns.push(enemies.slice(i, i + MAX_ROWS_PER_COLUMN));
    }

    const renderFloatingTexts = (targetId: string) => {
        const items = floatingTexts.filter((ft) => ft.targetId === targetId);
        if (items.length === 0) return null;

        return (
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-30 space-y-0.5">
                {items.map((ft) => {
                    const color =
                        ft.tone === "crit"
                            ? "text-yellow-300 text-sm"
                            : ft.tone === "miss"
                            ? "text-gray-400 text-xs"
                            : ft.tone === "heal"
                            ? "text-[#b9f046] text-xs"
                            : ft.tone === "shield"
                            ? "text-blue-300 text-xs"
                            : "text-red-400 text-xs";

                    return (
                        <span
                            key={ft.id}
                            className={`font-black uppercase tracking-wider drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] animate-bounce ${color}`}
                        >
                            {ft.text}
                        </span>
                    );
                })}
            </div>
        );
    };

    return (
        <div
            className="min-h-screen md:h-screen md:overflow-hidden bg-[#070c0a] text-white p-2.5 md:p-4 font-mono flex flex-col justify-between select-none relative"
            style={{ fontFamily: `'Courier New', Courier, monospace, 'Press Start 2P'` }}
        >
            {/* Dev Console Component (only mounted/accessible when cheats are enabled) */}
            {journeyConfig.cheatsEnabled && (
                <DevConsole
                    isOpen={isConsoleOpen}
                    onClose={() => setIsConsoleOpen(false)}
                    player={player}
                    setPlayer={setPlayer}
                    enemies={enemies}
                    setEnemies={setEnemies}
                    inventory={inventory}
                    setInventory={setInventory}
                    onAddLog={(log) => appendLog(`[DEV] ${log}`, "system")}
                    onKillEnemies={() => {
                        if (isTransitioningWave || isVictory || enemies.length === 0) return;
                        const playerCopy: PlayerBattleState = { ...player };
                        const killLogs: { text: string; tone: BattleLogEntry["tone"] }[] = [];
                        let updatedXp = totalXp;
                        for (const enemy of enemies) {
                            if (enemy.currentHp > 0) {
                                updatedXp = processEnemyDefeat(enemy, updatedXp, killLogs, playerCopy);
                            }
                        }
                        appendLogs(killLogs);
                        setEnemies([]);
                        setPlayer(playerCopy);
                        handleWaveCleared(updatedXp, playerCopy);
                    }}
                />
            )}

            {/* Level Clear Card Draft Modal */}
            {pendingDraft && (
                <CardDraftModal
                    completedLevel={pendingDraft.completedLevel}
                    currentDraft={pendingDraft.currentDraft}
                    totalDrafts={pendingDraft.totalDrafts}
                    includedCustomCardIds={includedCustomCardIds}
                    excludeCardIds={excludedDraftCardIds}
                    onPickCard={handlePickDraftCard}
                    onSkipDraft={handleSkipDraft}
                />
            )}

            {/* Active Deck Viewer Modal */}
            {isDeckOpen && (
                <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 font-mono">
                    <div className="w-full max-w-4xl max-h-[90vh] bg-[#070c0a] border-2 border-[#22352d] p-3 sm:p-5 md:p-6 space-y-4 overflow-y-auto">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b2b23] pb-3">
                            <h2 className="text-sm sm:text-lg font-black uppercase tracking-wider text-[#b9f046] min-w-0">
                                Active Power-Up Deck ({draftedCards.reduce((sum, c) => sum + c.quantity, 0)})
                            </h2>
                            <button
                                type="button"
                                onClick={() => setIsDeckOpen(false)}
                                className="shrink-0 px-3 py-2 bg-black/60 border border-[#293d33] text-xs text-[#9cb19e] hover:text-white uppercase"
                            >
                                Close [X]
                            </button>
                        </div>
                        {draftedCards.length === 0 ? (
                            <p className="text-xs text-[#789077] py-6 text-center">
                                No cards drafted yet. Clear a depth to draft power-up cards!
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {draftedCards.map((card) => (
                                    <CardItem key={card.id} card={card} quantity={card.quantity} />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Top Utility Strip */}
            <header className="max-w-6xl w-full mx-auto flex flex-wrap justify-between items-center gap-2 text-xs tracking-widest uppercase border-b border-[#1b2b23] pb-3 mb-3">
                <div className="flex items-center gap-2">
                    <Link
                        to="/"
                        className="px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors"
                    >
                        ← MAIN MENU
                    </Link>
                    {journeyConfig.cheatsEnabled && (
                        <button
                            type="button"
                            onClick={() => setIsConsoleOpen((prev) => !prev)}
                            className={`px-2.5 py-1.5 text-[10px] font-bold uppercase border transition-all ${
                                isConsoleOpen
                                    ? "bg-[#b9f046] text-black border-[#b9f046]"
                                    : "bg-black/60 text-[#b9f046] border-[#293d33] hover:border-[#b9f046]"
                            }`}
                        >
                            {isConsoleOpen ? "HIDE CONSOLE [`]" : "DEV CONSOLE [`]"}
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {journeyConfig.cheatsEnabled && (
                        <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 text-[10px]">
                            CHEATS ON
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsDeckOpen((prev) => !prev)}
                        className="px-2.5 py-1 bg-[#14201c] border border-[#293d33] hover:border-[#b9f046] hover:text-[#b9f046] text-[10px] font-bold uppercase"
                    >
                        🃏 DECK ({draftedCards.reduce((sum, c) => sum + c.quantity, 0)})
                    </button>
                    <span className="text-[#8ca872] text-[10px] pl-1">
                        RUN #{activeRun ? activeRun.id : "OFFLINE"}
                    </span>
                </div>
            </header>

            {feedback && (
                <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 py-1.5 bg-green-950/95 border border-green-500 text-[#b9f046] text-xs font-bold tracking-wider shadow-lg">
                    {feedback}
                </div>
            )}

            {/* Main Combat Content */}
            <main className="flex-1 min-h-0 flex flex-col items-center max-w-6xl mx-auto w-full gap-2.5">
                {/* Combat Arena Viewport */}
                <section
                    className="relative w-full flex-1 min-h-[340px] md:min-h-0 bg-[#0a1310] border-2 border-[#22352d] shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col justify-between"
                    style={{
                        backgroundImage:
                            `url('${getLevelBackgroundPath(currentDepth)}')`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        backgroundRepeat: "no-repeat",
                    }}
                >
                    {/* Arena Floor Gradient Overlay */}
                    <div className="absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#060a08]/90 via-[#0c1713]/40 to-transparent pointer-events-none" />

                    {/* TOP-LEFT HUD: Player Stats */}
                    <div className="absolute top-2 left-2 sm:top-3 sm:left-3 md:top-4 md:left-4 z-20 pointer-events-none">
                        <div className="w-48 sm:w-56 md:w-64 max-w-[calc(100vw-1rem)] bg-black/75 border border-[#24382f] p-2 sm:p-2.5 space-y-1.5 backdrop-blur-sm">
                            {/* Name + Player XP Level Indicator */}
                            <div className="flex justify-between items-center gap-2 min-w-0">
                                <span className="min-w-0 text-[11px] sm:text-xs md:text-sm font-black uppercase text-white tracking-wider break-words leading-tight">
                                    {player.title}
                                </span>
                                <span className="px-2 py-0.5 bg-[#b9f046] text-black font-black text-[10px] tracking-widest">
                                    LVL {levelInfo.level}
                                </span>
                            </div>

                            {/* Health Bar */}
                            <div>
                                <div className="flex justify-between text-[10px] mb-0.5">
                                    <span className="text-red-400 font-bold">HP</span>
                                    <span className="text-white font-bold">
                                        {player.currentHp} / {player.maxHp}
                                    </span>
                                </div>
                                <div className="w-full h-2.5 bg-[#14201c] border border-[#293d33] overflow-hidden">
                                    <div
                                        className="h-full bg-red-500 transition-all duration-300"
                                        style={{
                                            width: `${Math.min(100, Math.max(0, (player.currentHp / player.maxHp) * 100))}%`,
                                        }}
                                    />
                                </div>
                            </div>

                            {/* XP Bar */}
                            <div>
                                <div className="flex justify-between text-[10px] mb-0.5">
                                    <span className="text-[#b9f046] font-bold">XP</span>
                                    <span className="text-[#9cb19e]">
                                        {levelInfo.currentLevelXp} / {levelInfo.xpForNextLevel}
                                    </span>
                                </div>
                                <div className="w-full h-1.5 bg-[#14201c] border border-[#293d33] overflow-hidden">
                                    <div
                                        className="h-full bg-[#b9f046] transition-all duration-300"
                                        style={{ width: `${levelInfo.progressPercent}%` }}
                                    />
                                </div>
                            </div>

                            {/* Level / Wave Progress Bar */}
                            <div>
                                <div className="flex justify-between text-[10px] mb-1">
                                    <span className="text-cyan-300 font-bold break-words leading-tight">
                                        {getLocationName(currentDepth)}
                                    </span>
                                    <span className="text-[#9cb19e] whitespace-nowrap">
                                        WAVE {currentWave} / {WAVES_PER_LEVEL}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                    {Array.from({ length: WAVES_PER_LEVEL }, (_, idx) => {
                                        const waveNum = idx + 1;
                                        const isDone = waveNum < currentWave;
                                        const isCurrent = waveNum === currentWave;
                                        return (
                                            <div
                                                key={waveNum}
                                                className={`h-1.5 border ${
                                                    isDone
                                                        ? "bg-cyan-400 border-cyan-300"
                                                        : isCurrent
                                                        ? "bg-cyan-600/80 border-cyan-400 animate-pulse"
                                                        : "bg-[#14201c] border-[#293d33]"
                                                }`}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* TOP-RIGHT BOSS HEALTH BAR */}
                    {activeBoss && (
                        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 md:top-4 md:right-4 w-[calc(100%-1rem)] sm:w-[44%] md:w-[40%] max-w-md z-20 pointer-events-none bg-black/85 border-2 border-red-600 px-2 sm:px-3 py-1.5 sm:py-2 shadow-[0_0_20px_rgba(220,38,38,0.4)]">
                            <div className="flex justify-between items-center gap-2 text-[9px] sm:text-[11px] font-black uppercase tracking-wider mb-1">
                                <span className="text-red-400 flex items-center gap-1.5 min-w-0">
                                    <span>👑</span>
                                    <span>{activeBoss.name}</span>
                                    {activeBoss.name.toLowerCase().includes("verminking") && (
                                        <span className="px-1.5 py-0.5 bg-red-900/80 border border-red-400 text-yellow-200 text-[8px] font-black shrink-0">
                                            PHASE {activeBoss.bossPhase ?? 1}/3
                                        </span>
                                    )}
                                </span>
                                <span className="text-white whitespace-nowrap">
                                    {activeBoss.currentHp} / {activeBoss.maxHp} HP
                                </span>
                            </div>
                            <div className="w-full h-3 bg-[#1f1111] border border-red-800 overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-all duration-300"
                                    style={{
                                        width: `${Math.min(100, Math.max(0, (activeBoss.currentHp / activeBoss.maxHp) * 100))}%`,
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {/* COMBAT STAGE: Left Player / Right Enemies */}
                    <div className="relative z-10 flex-1 min-h-0 flex items-end justify-between gap-2 pt-3 pb-3 sm:pb-4 px-2 sm:px-6 md:px-14 pr-2 sm:pr-8 md:pr-16">
                        {/* LEFT SIDE: Player Placeholder Sprite Facing Right */}
                        <div className="relative flex flex-col items-center self-end mb-3 sm:mb-6 shrink-0">
                            {renderFloatingTexts("player")}

                            {player.activeShield > 0 && (
                                <div className="mb-1.5 px-2 py-0.5 bg-blue-950/90 border border-blue-400 text-blue-200 text-[10px] font-bold">
                                    🛡 +{player.activeShield}
                                </div>
                            )}
                            {(player.stunTurns ?? 0) > 0 && (
                                <div className="mb-1.5 px-2 py-0.5 bg-yellow-950/90 border border-yellow-400 text-yellow-200 text-[10px] font-bold animate-pulse">
                                    ⚡ STUNNED
                                </div>
                            )}

                            {/* Player Sprite Facing Right */}
                            <div
                                className={`w-20 h-24 sm:w-24 sm:h-28 md:w-28 md:h-32 bg-[#172d24] border-2 border-[#b9f046] shadow-[0_0_18px_rgba(185,240,70,0.25)] flex flex-col items-center justify-center relative transition-transform duration-200 p-1.5 overflow-hidden ${
                                    !isPlayerTurn ? "opacity-90" : "scale-105"
                                }`}
                            >
                                {playerSpriteUrl && !playerSpriteError ? (
                                    <img
                                        src={
                                            playerPose === "attack"
                                                ? playerSpriteUrl.replace("/idle/", "/attack/")
                                                : playerPose === "hurt"
                                                ? playerSpriteUrl.replace("/idle/", "/hurt/")
                                                : playerSpriteUrl
                                        }
                                        alt={player.title}
                                        className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 object-contain pixelated select-none"
                                        onError={(e) => {
                                            const img = e.currentTarget as HTMLImageElement;
                                            if (img.src !== playerSpriteUrl && !img.src.endsWith(playerSpriteUrl)) {
                                                img.src = playerSpriteUrl;
                                            } else {
                                                setPlayerSpriteError(true);
                                            }
                                        }}
                                    />
                                ) : (
                                    <span className="text-4xl md:text-5xl inline-block scale-x-100 select-none">
                                        🐀
                                    </span>
                                )}
                                <span className="text-[8px] sm:text-[9px] text-[#b9f046] font-bold uppercase tracking-wider mt-0.5 text-center leading-tight break-words max-w-full px-0.5">
                                    {player.title}
                                </span>
                            </div>

                            {/* Shadow Base */}
                            <div className="w-20 sm:w-24 h-2.5 bg-black/60 rounded-full mt-1.5 blur-[1px]" />
                        </div>

                        {/* RIGHT SIDE: Enemies in Zig-Zag Checkerboard Pattern */}
                        <div
                            className={`flex min-w-0 flex-1 h-full justify-end overflow-visible ${
                                activeBoss ? "pt-14 sm:pt-16" : "pt-6"
                            }`}
                        >
                            {enemies.length === 0 ? (
                                <div className="my-auto text-xs text-[#789077] uppercase tracking-widest italic pr-8">
                                    {waveBanner ? "" : "No enemies in sight..."}
                                </div>
                            ) : (
                                <div className="my-auto flex items-center justify-end gap-2 sm:gap-4 md:gap-6 pr-2">
                                {enemyColumns.map((colEnemies, colIdx) => (
                                    <div key={`col-${colIdx}`} className="flex flex-col gap-2 sm:gap-2.5 shrink-0">
                                        {colEnemies.map((enemy, rowIdx) => {
                                            // Checkerboard zig-zag offset on odd rows
                                            const zigzagOffset =
                                                rowIdx % 2 === 1 ? "translate-x-2 sm:translate-x-4 md:translate-x-5" : "";

                                            return (
                                                <div
                                                    key={enemy.id}
                                                    className={`relative flex flex-col items-center transition-transform ${zigzagOffset}`}
                                                >
                                                    {renderFloatingTexts(enemy.id)}

                                                    {/* Small Health Bar above non-boss enemy heads */}
                                                    {!enemy.isBoss && (
                                                        <div className="min-w-[68px] sm:min-w-[84px] w-max mb-0.5 bg-black/85 border border-[#2a3f35] px-1.5 py-0.5">
                                                            <div className="flex justify-between items-center gap-1.5 text-[8px] leading-none mb-0.5">
                                                                <span className="text-white font-bold whitespace-nowrap">
                                                                    {enemy.name}
                                                                </span>
                                                                <span className="text-red-300 whitespace-nowrap">
                                                                    {enemy.currentHp}
                                                                </span>
                                                            </div>
                                                            <div className="w-full h-1 bg-[#1b2621] overflow-hidden">
                                                                <div
                                                                    className="h-full bg-red-500 transition-all duration-300"
                                                                    style={{
                                                                        width: `${Math.min(
                                                                            100,
                                                                            Math.max(
                                                                                0,
                                                                                (enemy.currentHp / enemy.maxHp) *
                                                                                    100
                                                                            )
                                                                        )}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Enemy Sprite Facing Left */}
                                                    {(() => {
                                                        const isMonster = isMonsterEnemy(enemy);
                                                        const boxSizeClass = enemy.isBoss
                                                            ? "w-24 h-28 sm:w-28 sm:h-32 md:w-32 md:h-36 bg-[#2b1212]/80 border-red-500 shadow-[0_0_24px_rgba(239,68,68,0.4)]"
                                                            : isMonster
                                                            ? "w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-[#25181e]/85 border-orange-500/80 shadow-[0_0_14px_rgba(249,115,22,0.28)]"
                                                            : "w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-[#1d171c]/80 border-red-800/80 shadow-[0_0_10px_rgba(0,0,0,0.6)]";
                                                        const imgSizeClass = enemy.isBoss
                                                            ? "w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28"
                                                            : isMonster
                                                            ? "w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20"
                                                            : "w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14";
                                                        const shadowSizeClass = enemy.isBoss
                                                            ? "w-20 sm:w-24 md:w-28"
                                                            : isMonster
                                                            ? "w-14 sm:w-16 md:w-20"
                                                            : "w-10 sm:w-12 md:w-14";

                                                        return (
                                                            <>
                                                                <div
                                                                    className={`flex flex-col items-center justify-center border-2 transition-all overflow-hidden p-1 ${boxSizeClass}`}
                                                                >
                                                                    <img
                                                                        src={
                                                                            enemyPoseOverrides[enemy.id] === "attack"
                                                                                ? getEnemyAttackSpriteUrl(enemy)
                                                                                : enemyPoseOverrides[enemy.id] === "hurt"
                                                                                ? getEnemyHurtSpriteUrl(enemy)
                                                                                : enemy.spriteUrl
                                                                        }
                                                                        alt={enemy.name}
                                                                        className={`${imgSizeClass} object-contain pixelated -scale-x-100 select-none`}
                                                                        onError={(e) => {
                                                                            const img = e.currentTarget as HTMLImageElement;
                                                                            if (img.src !== enemy.spriteUrl && !img.src.endsWith(enemy.spriteUrl)) {
                                                                                img.src = enemy.spriteUrl;
                                                                            } else {
                                                                                img.style.display = "none";
                                                                            }
                                                                        }}
                                                                    />
                                                                    {enemy.isBoss && (
                                                                        <span className="text-[8px] text-red-300 font-bold uppercase tracking-wider mt-0.5">
                                                                            BOSS
                                                                        </span>
                                                                    )}
                                                                    {enemy.lingeringEffects && enemy.lingeringEffects.length > 0 && (
                                                                        <span className="text-[8px] text-emerald-300 font-bold">
                                                                            ☣ {Math.max(...enemy.lingeringEffects.map((e) => e.remainingTurns))}T
                                                                        </span>
                                                                    )}
                                                                    {(enemy.stunTurns ?? 0) > 0 && (
                                                                        <span className="text-[8px] text-yellow-300 font-bold">
                                                                            ⚡ STUN
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Shadow Base */}
                                                                <div
                                                                    className={`${shadowSizeClass} h-1.5 bg-black/60 rounded-full mt-1 blur-[1px]`}
                                                                />
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Wave Transition Overlay */}
                    {waveBanner && (
                        <div className="absolute inset-0 z-30 bg-black/55 flex items-center justify-center pointer-events-none">
                            <div className="px-6 py-3 bg-[#0c1613] border-2 border-[#b9f046] text-[#b9f046] font-black text-sm md:text-lg tracking-widest uppercase shadow-[0_0_25px_rgba(185,240,70,0.35)]">
                                {waveBanner}
                            </div>
                        </div>
                    )}

                    {/* Level-Up Stat Allocation Pop-up */}
                    {pendingStatPoints > 0 && player.currentHp > 0 && !isVictory && (
                        <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                            <div className="w-full max-w-md max-h-full overflow-y-auto bg-[#0c1613] border-2 border-[#b9f046] p-3 sm:p-5 shadow-[0_0_30px_rgba(185,240,70,0.35)] text-center">
                                <div className="text-[10px] text-[#b9f046] font-bold tracking-widest uppercase mb-1">
                                    ★ LEVEL UP ★
                                </div>
                                <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-wider mb-1">
                                    XP Level {currentLevel} Reached!
                                </h2>
                                <p className="text-xs text-[#9cb19e] mb-4">
                                    Allocate your stat point{pendingStatPoints > 1 ? "s" : ""}{" "}
                                    (<span className="text-[#b9f046] font-bold">{pendingStatPoints} remaining</span>):
                                </p>

                                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 text-left">
                                    <button
                                        type="button"
                                        data-sfx="custom"
                                        onClick={() => handleAllocateStat("hp")}
                                        className="p-3 bg-[#111917] hover:bg-[#16241f] border border-[#293d33] hover:border-[#b9f046] transition"
                                    >
                                        <div className="text-xs font-bold text-red-400 uppercase">HP (+10)</div>
                                        <div className="text-[11px] text-white mt-0.5">
                                            Current: {player.maxHp}
                                        </div>
                                    </button>
                                    <button
                                        type="button"
                                        data-sfx="custom"
                                        onClick={() => handleAllocateStat("attack")}
                                        className="p-3 bg-[#111917] hover:bg-[#16241f] border border-[#293d33] hover:border-[#b9f046] transition"
                                    >
                                        <div className="text-xs font-bold text-[#b9f046] uppercase">Attack (+2)</div>
                                        <div className="text-[11px] text-white mt-0.5">
                                            Current: {player.attack}
                                        </div>
                                    </button>
                                    <button
                                        type="button"
                                        data-sfx="custom"
                                        onClick={() => handleAllocateStat("defense")}
                                        className="p-3 bg-[#111917] hover:bg-[#16241f] border border-[#293d33] hover:border-[#b9f046] transition"
                                    >
                                        <div className="text-xs font-bold text-blue-400 uppercase">Defense (+2)</div>
                                        <div className="text-[11px] text-white mt-0.5">
                                            Current: {player.defense}
                                        </div>
                                    </button>
                                    <button
                                        type="button"
                                        data-sfx="custom"
                                        disabled={player.crit_chance >= 100}
                                        onClick={() => handleAllocateStat("crit_chance")}
                                        className={`p-3 border transition ${
                                            player.crit_chance >= 100
                                                ? "bg-[#0a100e] border-[#1a2621] opacity-50 cursor-not-allowed"
                                                : "bg-[#111917] hover:bg-[#16241f] border-[#293d33] hover:border-[#b9f046]"
                                        }`}
                                    >
                                        <div className="text-xs font-bold text-yellow-300 uppercase">
                                            {player.crit_chance >= 100 ? "Crit (MAX)" : "Crit (+3%)"}
                                        </div>
                                        <div className="text-[11px] text-white mt-0.5">
                                            {player.crit_chance >= 100
                                                ? "Capped at 100%"
                                                : `Current: ${player.crit_chance}%`}
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Victory Overlay (Verminking Defeated) */}
                    {isVictory && (
                        <div className="absolute inset-0 z-40 bg-black/85 flex flex-col items-center justify-center p-3 sm:p-6 text-center overflow-y-auto">
                            <div className="text-3xl sm:text-4xl mb-2">👑</div>
                            <h2 className="text-xl sm:text-2xl font-black text-[#b9f046] uppercase tracking-wider sm:tracking-widest mb-2">
                                ALL HAIL THE NEW VERMINKING!
                            </h2>
                            <p className="text-[11px] sm:text-xs text-[#9cb19e] mb-5 max-w-md leading-relaxed">
                                {player.title} conquered all {MAX_DEPTH} depths of the sewer and claimed the Crown with{" "}
                                <span className="text-yellow-300 font-bold">{totalXp} XP</span>!
                            </p>
                            <div className="flex flex-col min-[400px]:flex-row gap-3 w-full max-w-md justify-center">
                                <Link
                                    to="/leaderboard"
                                    className="w-full min-[400px]:w-auto px-5 py-3 bg-[#b9f046] hover:bg-[#c8f564] text-black font-bold text-xs uppercase tracking-wider"
                                >
                                    VIEW LEADERBOARD
                                </Link>
                                <Link
                                    to="/"
                                    className="w-full min-[400px]:w-auto px-5 py-3 bg-[#14201c] border border-[#293d33] hover:border-[#b9f046] text-xs font-bold uppercase tracking-wider"
                                >
                                    MAIN MENU
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* Player Defeat Overlay */}
                    {player.currentHp <= 0 && (
                        <div className="absolute inset-0 z-40 bg-black/85 flex flex-col items-center justify-center p-3 sm:p-6 text-center overflow-y-auto">
                            <div className="text-3xl sm:text-4xl mb-2">💀</div>
                            <h2 className="text-xl sm:text-2xl font-black text-red-500 uppercase tracking-wider sm:tracking-widest mb-2">
                                FALLEN IN THE SEWERS
                            </h2>
                            <p className="text-[11px] sm:text-xs text-[#9cb19e] mb-5 max-w-md leading-relaxed">
                                {player.title} fell at Depth {currentDepth} (Wave {currentWave}) with{" "}
                                {totalXp} XP.
                            </p>
                            <div className="flex flex-col min-[400px]:flex-row gap-3 w-full max-w-md justify-center">
                                <button
                                    type="button"
                                    onClick={handleFinishRun}
                                    className="w-full min-[400px]:w-auto px-5 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider"
                                >
                                    END & RECORD RUN
                                </button>
                                <Link
                                    to="/"
                                    className="w-full min-[400px]:w-auto px-5 py-3 bg-[#14201c] border border-[#293d33] hover:border-[#b9f046] text-xs font-bold uppercase tracking-wider"
                                >
                                    MAIN MENU
                                </Link>
                            </div>
                        </div>
                    )}
                </section>

                {/* Bottom Dock: Combat Action Menu + Scrollable Battle Log */}
                <section className="w-full grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch md:h-48 shrink-0">
                    <div className="md:col-span-7 min-h-0 h-56 md:h-full">
                        <CombatActionMenu
                            isPlayerTurn={
                                isPlayerTurn &&
                                !isTransitioningWave &&
                                !isVictory &&
                                pendingStatPoints === 0 &&
                                player.currentHp > 0
                            }
                            actions={player.acquiredActions}
                            inventory={inventory}
                            enemies={enemies}
                            onSelectAction={handleSelectAction}
                            onUseItem={handleUseItem}
                        />
                    </div>

                    {/* Battle Log Panel */}
                    <div className="md:col-span-5 min-w-0 min-h-0 h-40 md:h-full border-2 border-[#22352d] bg-[#0c1613] p-2.5 sm:p-3 flex flex-col">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1.5 pb-2 mb-2 border-b border-[#182620] text-[11px] uppercase tracking-wider shrink-0">
                            <span className="font-bold text-[#8ca872]">Battle Log</span>
                            <span className="text-[9px] sm:text-[10px] text-[#556954]">
                                ATK {player.attack} · DEF {player.defense} · CRIT {player.crit_chance}%
                            </span>
                        </div>
                        <div
                            ref={battleLogContainerRef}
                            className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-1 text-[11px] break-words"
                        >
                            {battleLogs.map((entry) => {
                                const toneClass =
                                    entry.tone === "player"
                                        ? "text-[#b9f046]"
                                        : entry.tone === "enemy"
                                        ? "text-red-400"
                                        : entry.tone === "reward"
                                        ? "text-yellow-300 font-bold"
                                        : "text-[#8ca872]";

                                return (
                                    <div key={entry.id} className={`${toneClass} leading-snug`}>
                                        &gt; {entry.text}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="max-w-6xl w-full mx-auto text-[9px] sm:text-[10px] text-[#556954] tracking-wider sm:tracking-widest uppercase border-t border-[#1b2b23] pt-3 mt-3 flex flex-wrap justify-between items-center gap-2">
                <div>
                    {journeyConfig.cheatsEnabled
                        ? "PRESS ` TO TOGGLE DEV CONSOLE"
                        : "COMBAT ARENA"}
                </div>
                <div>THE SEWER. THE CROWN.</div>
            </footer>
        </div>
    );
};

export default PlayGamePage;
