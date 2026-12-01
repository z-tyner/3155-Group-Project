/**
 * @file GrandMutatorPage.tsx
 * @description Custom Content hub accessible from the Main Menu, featuring the Character Customizer
 * and the Grand Mutator AI card generator.
 */

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CharacterCustomizer } from "../components/characters/CharacterCustomizer.js";
import { CardMutator } from "../components/cards/CardMutator.js";

type CustomTab = "character" | "card";

export const GrandMutatorPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<CustomTab>("character");

    return (
        <div
            className="min-h-screen bg-[#070c0a] text-[#b6c7b5] p-6 md:p-10 font-mono"
            style={{ fontFamily: `'Courier New', Courier, monospace, 'Press Start 2P'` }}
        >
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header */}
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1b2b23] pb-4">
                    <Link
                        to="/"
                        className="px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-xs text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors uppercase tracking-widest"
                    >
                        ← BACK TO MAIN MENU
                    </Link>

                    <div className="flex items-center gap-2 text-xs text-[#789077] bg-black/60 px-3 py-1.5 border border-[#2b3a2a] uppercase tracking-widest">
                        <span className="inline-block w-2 h-2 rounded-full bg-[#b9f046] animate-pulse" />
                        <span>CUSTOM CONTENT</span>
                    </div>
                </header>

                {/* Title & Tabs */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-black text-[#b9f046] tracking-wider uppercase">
                            THE GRAND MUTATOR
                        </h1>
                        <p className="text-xs text-[#789077] mt-1 tracking-widest uppercase">
                            Forge custom playable rats or mutate new power-up cards for your runs.
                        </p>
                    </div>

                    <div className="flex border border-[#22352d] bg-[#0c1613]">
                        <button
                            type="button"
                            onClick={() => setActiveTab("character")}
                            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                                activeTab === "character"
                                    ? "bg-[#b9f046] text-black"
                                    : "text-[#8ba28a] hover:text-white"
                            }`}
                        >
                            Character Customizer
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("card")}
                            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                                activeTab === "card"
                                    ? "bg-[#b9f046] text-black"
                                    : "text-[#8ba28a] hover:text-white"
                            }`}
                        >
                            Card Mutator
                        </button>
                    </div>
                </div>

                {/* Active Tab Content */}
                {activeTab === "character" ? <CharacterCustomizer /> : <CardMutator />}
            </div>
        </div>
    );
};

export default GrandMutatorPage;
