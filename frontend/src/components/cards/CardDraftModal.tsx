/**
 * @file CardDraftModal.tsx
 * @description Stage-cleared overlay modal presenting 3 power-up cards for the player to draft 1
 * to augment their character. Runs twice when a boss is defeated (1 card picked per draft).
 */

import React, { useState, useEffect, useCallback } from "react";
import * as cardApi from "../../services/cardApi.js";
import { pickFallbackDraftCards, pickItemDraftCard } from "../../game/systems/DeckSystem.js";
import { CardItem } from "./CardItem.js";
import { useAudio } from "../../context/AudioContext.js";
import type { Card } from "../../types/card.js";

interface CardDraftModalProps {
    completedLevel: number;
    currentDraft: number;
    totalDrafts: number;
    includedCustomCardIds: number[];
    excludeCardIds?: number[];
    onPickCard: (card: Card) => void;
    onSkipDraft: () => void;
}

export const CardDraftModal: React.FC<CardDraftModalProps> = ({
    completedLevel,
    currentDraft,
    totalDrafts,
    includedCustomCardIds,
    excludeCardIds = [],
    onPickCard,
    onSkipDraft,
}) => {
    const { playSfx } = useAudio();
    const [options, setOptions] = useState<Card[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        let mounted = true;
        setLoading(true);

        cardApi
            .getDraftPool(3, includedCustomCardIds, excludeCardIds)
            .then((cards) => {
                if (!mounted) return;
                if (Array.isArray(cards) && cards.length > 0) {
                    const nextOptions = [...cards];
                    if (!nextOptions.some((c) => c.effect_type === "item") && Math.random() < 0.4) {
                        nextOptions[nextOptions.length - 1] = pickItemDraftCard();
                    }
                    setOptions(nextOptions);
                } else {
                    setOptions(pickFallbackDraftCards(3, excludeCardIds));
                }
            })
            .catch(() => {
                if (mounted) {
                    setOptions(pickFallbackDraftCards(3, excludeCardIds));
                }
            })
            .finally(() => {
                if (mounted) {
                    setLoading(false);
                    playSfx("/assets/audio/sfx/card_draw.wav");
                }
            });

        return () => {
            mounted = false;
        };
    }, [completedLevel, currentDraft, includedCustomCardIds, excludeCardIds]);

    const handleSelect = useCallback(
        (card: Card) => {
            if (loading) return;
            onPickCard(card);
        },
        [loading, onPickCard]
    );

    // Keyboard shortcuts 1, 2, 3 to pick a card
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (loading || options.length === 0) return;
            if (e.key === "1" && options[0]) {
                e.preventDefault();
                handleSelect(options[0]);
            } else if (e.key === "2" && options[1]) {
                e.preventDefault();
                handleSelect(options[1]);
            } else if (e.key === "3" && options[2]) {
                e.preventDefault();
                handleSelect(options[2]);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handleSelect, loading, options]);

    return (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 font-mono">
            <div className="w-full max-w-4xl bg-[#070c0a] border-2 border-[#b9f046] shadow-[0_0_40px_rgba(185,240,70,0.25)] p-6 md:p-8 space-y-6 max-h-[92vh] overflow-y-auto">
                {/* Header */}
                <div className="text-center space-y-2 border-b border-[#1b2b23] pb-4">
                    <div className="inline-block px-3 py-0.5 bg-[#b9f046] text-black text-[10px] font-black uppercase tracking-widest">
                        {totalDrafts > 1
                            ? `BOSS REWARD — DRAFT ${currentDraft} OF ${totalDrafts}`
                            : `DEPTH ${completedLevel} CLEARED`}
                    </div>
                    <h2 className="text-2xl md:text-3xl font-black uppercase tracking-wider text-white">
                        Choose a Power-Up Card
                    </h2>
                    <p className="text-xs text-[#8ba28a] uppercase tracking-widest">
                        Select 1 card to empower your rat for the depths ahead
                    </p>
                </div>

                {/* Cards Grid */}
                {loading ? (
                    <div className="py-12 text-center text-xs text-[#b9f046] uppercase tracking-widest animate-pulse">
                        Drawing cards from the sewer mutator...
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {options.map((card, idx) => (
                            <CardItem
                                key={`${card.id}-${idx}`}
                                card={card}
                                hotkeyLabel={String(idx + 1)}
                                onSelect={handleSelect}
                            />
                        ))}
                    </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-[#1b2b23] text-[10px] text-[#657a66] uppercase tracking-widest">
                    <span>[ 1 / 2 / 3 ] QUICK DRAFT</span>
                    <button
                        type="button"
                        onClick={onSkipDraft}
                        className="px-3 py-1.5 bg-[#111917] border border-[#293d33] text-[#8ba28a] hover:text-white hover:border-[#4d6b5e]"
                    >
                        Skip Draft ▶
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CardDraftModal;
