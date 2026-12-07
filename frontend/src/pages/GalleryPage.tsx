/**
 * @file GalleryPage.tsx
 * @description Community content hub page allowing players to browse, filter, and inspect community-created characters and cards.
 */

import { useEffect, useMemo, useState } from "react";

import CharacterCard from "../components/characters/CharacterCard";
import CardItem from "../components/cards/CardItem";

import { getAllCharacters } from "../services/characterApi";
import { getAllCards } from "../services/cardApi";

import type { Character } from "../types/character";
import type { Card } from "../types/card";

type GalleryTab = "characters" | "cards";

export default function GalleryPage() {
    const [activeTab, setActiveTab] = useState<GalleryTab>("characters");

    const [characters, setCharacters] = useState<Character[]>([]);
    const [cards, setCards] = useState<Card[]>([]);

    const [searchQuery, setSearchQuery] = useState("");

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Load all available characters and cards.
    useEffect(() => {
        async function loadGallery(): Promise<void> {
            try {
                setIsLoading(true);
                setError(null);

                const [characterResults, cardResults] = await Promise.all([
                    getAllCharacters(),
                    getAllCards(),
                ]);

                setCharacters(characterResults);
                setCards(cardResults);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Failed to load gallery content."
                );
            } finally {
                setIsLoading(false);
            }
        }

        loadGallery();
    }, []);

    // Filter characters based on the search query.
    const filteredCharacters = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        if (!query) {
            return characters;
        }

        return characters.filter((character) =>
            character.title.toLowerCase().includes(query) ||
            character.description?.toLowerCase().includes(query)
        );
    }, [characters, searchQuery]);

    // Filter cards based on the search query.
    const filteredCards = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        if (!query) {
            return cards;
        }

        return cards.filter((card) =>
            card.title.toLowerCase().includes(query) ||
            card.description.toLowerCase().includes(query) ||
            card.effect_type.toLowerCase().includes(query) ||
            (card.rarity ?? "common").toLowerCase().includes(query)
        );
    }, [cards, searchQuery]);

    return (
        <main className="min-h-screen bg-black px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl">

                {/* Page heading */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-yellow-400">
                        Community Gallery
                    </h1>

                    <p className="mt-2 text-gray-400">
                        Browse characters and power-up cards available in the game.
                    </p>
                </div>

                {/* Gallery tabs */}
                <div className="mb-6 flex flex-wrap gap-3 border-b border-slate-700 pb-4">
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab("characters");
                            setSearchQuery("");
                        }}
                        className={`rounded-md px-5 py-2 font-bold transition ${
                            activeTab === "characters"
                                ? "bg-yellow-500 text-black"
                                : "bg-slate-800 text-gray-300 hover:bg-slate-700"
                        }`}
                    >
                        Characters ({characters.length})
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab("cards");
                            setSearchQuery("");
                        }}
                        className={`rounded-md px-5 py-2 font-bold transition ${
                            activeTab === "cards"
                                ? "bg-yellow-500 text-black"
                                : "bg-slate-800 text-gray-300 hover:bg-slate-700"
                        }`}
                    >
                        Cards ({cards.length})
                    </button>
                </div>

                {/* Search */}
                <div className="mb-8">
                    <label
                        htmlFor="gallery-search"
                        className="mb-2 block text-sm font-semibold text-gray-300"
                    >
                        Search {activeTab}
                    </label>

                    <input
                        id="gallery-search"
                        type="text"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder={
                            activeTab === "characters"
                                ? "Search characters..."
                                : "Search cards..."
                        }
                        className="w-full rounded-md border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-yellow-400"
                    />
                </div>

                {/* Loading state */}
                {isLoading && (
                    <p className="py-12 text-center text-gray-400">
                        Loading gallery...
                    </p>
                )}

                {/* Error state */}
                {!isLoading && error && (
                    <div className="rounded-md border border-red-500 bg-red-950/40 p-5 text-red-300">
                        <p className="font-semibold">
                            Unable to load gallery
                        </p>
                        <p className="mt-1 text-sm">{error}</p>
                    </div>
                )}

                {/* Gallery content */}
                {!isLoading && !error && (
                    <>
                        {activeTab === "characters" && (
                            <>
                                <p className="mb-4 text-sm text-gray-400">
                                    Showing {filteredCharacters.length} of {characters.length} characters.
                                </p>

                                {filteredCharacters.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                        {filteredCharacters.map((character) => (
                                            <CharacterCard
                                                key={character.id}
                                                character={character}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="py-12 text-center text-gray-400">
                                        No characters found.
                                    </p>
                                )}
                            </>
                        )}

                        {activeTab === "cards" && (
                            <>
                                <p className="mb-4 text-sm text-gray-400">
                                    Showing {filteredCards.length} of {cards.length} cards.
                                </p>

                                {filteredCards.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                        {filteredCards.map((card) => (
                                            <CardItem
                                                key={card.id}
                                                card={card}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="py-12 text-center text-gray-400">
                                        No cards found.
                                    </p>
                                )}
                            </>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
