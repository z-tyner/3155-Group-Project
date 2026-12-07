/**
 * @file CardEditorPage.tsx
 * @description Card workshop page allowing authors to edit numerical effects, descriptions, and artwork of their created cards.
 */

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import CardForm from "../components/cards/CardForm";
import { getCardById, updateCard } from "../services/cardApi";
import type { Card, CreateCardData } from "../types/card";

export default function CardEditorPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [card, setCard] = useState<Card | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Load the card being edited.
    useEffect(() => {
        async function loadCard(): Promise<void> {
            if (!id) {
                setError("No card ID was provided.");
                setIsLoading(false);
                return;
            }

            try {
                const cardId = Number(id);

                if (!Number.isInteger(cardId) || cardId <= 0) {
                    throw new Error("Invalid card ID.");
                }

                const existingCard = await getCardById(cardId);
                setCard(existingCard);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Failed to load card."
                );
            } finally {
                setIsLoading(false);
            }
        }

        loadCard();
    }, [id]);

    // Save the updated card.
    async function handleSubmit(data: CreateCardData): Promise<void> {
        if (!id) {
            throw new Error("No card ID was provided.");
        }

        await updateCard(Number(id), data);
        navigate(-1);
    }

    if (isLoading) {
        return (
            <main className="min-h-screen bg-black p-6 text-white">
                <p>Loading card...</p>
            </main>
        );
    }

    if (error || !card) {
        return (
            <main className="min-h-screen bg-black p-6 text-white">
                <h1 className="mb-4 text-2xl font-bold">
                    Unable to Load Card
                </h1>

                <p className="mb-6 text-red-400">
                    {error || "Card not found."}
                </p>

                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="rounded bg-gray-700 px-4 py-2 hover:bg-gray-600"
                >
                    Go Back
                </button>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-black px-6 py-10 text-white">
            <div className="mx-auto max-w-3xl">
                <h1 className="mb-2 text-3xl font-bold">
                    Edit Card
                </h1>

                <p className="mb-8 text-gray-400">
                    Update your card's information and artwork.
                </p>

                <CardForm
                    card={card}
                    onSubmit={handleSubmit}
                    onCancel={() => navigate(-1)}
                />
            </div>
        </main>
    );
}
