/**
 * @file CardCreatorPage.tsx
 * @description Card workshop page allowing users to configure effect types, numerical buffs/debuffs, and upload card artwork.
 */


import { useState } from "react";
import { useNavigate } from "react-router-dom";

import CardForm from "../components/cards/CardForm";
import { createCard } from "../services/cardApi";
import type { CreateCardData } from "../types/card";

export default function CardCreatorPage() {
    const navigate = useNavigate();
    const [error, setError] = useState<string | null>(null);

    // Submit the new card to the backend.
    async function handleSubmit(data: CreateCardData): Promise<void> {
        setError(null);

        try {
            await createCard(data);

            // Return to the previous page after successful creation.
            navigate(-1);
        } catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to create card.";

            setError(message);
            throw err;
        }
    }

    return (
        <main className="min-h-screen bg-black px-6 py-10 text-white">
            <div className="mx-auto max-w-3xl">
                <h1 className="mb-2 text-3xl font-bold">
                    Create a Card
                </h1>

                <p className="mb-8 text-gray-400">
                    Create a custom card for your collection.
                </p>

                {error && (
                    <div className="mb-6 rounded border border-red-500 bg-red-950/40 p-4 text-red-300">
                        {error}
                    </div>
                )}

                <CardForm
                    onSubmit={handleSubmit}
                    onCancel={() => navigate(-1)}
                />
            </div>
        </main>
    );
}
