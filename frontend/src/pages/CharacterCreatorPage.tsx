/**
 * @file CharacterCreatorPage.tsx
 * @description Creation studio page providing forms and sprite upload tools for designing new playable character archetypes.
 */


import { useNavigate } from "react-router-dom";
import { useState } from "react";

import CharacterForm from "../components/characters/CharacterForm";
import { createCharacter } from "../services/characterApi";

import type { CreateCharacterData } from "../types/character";

export default function CharacterCreatorPage() {
    const navigate = useNavigate();

    const [error, setError] = useState<string | null>(null);

    async function handleCreateCharacter(data: CreateCharacterData) {
        setError(null);

        try {
            await createCharacter(data);

            // Return to the previous page after successful creation.
            navigate(-1);
        } catch (createError) {
            const message =
                createError instanceof Error
                    ? createError.message
                    : "Unable to create character.";

            setError(message);
            throw createError;
        }
    }

    function handleCancel() {
        navigate(-1);
    }

    return (
        <div className="min-h-screen bg-black px-4 py-10 text-slate-200">
            <div className="mx-auto max-w-3xl space-y-6">
                {/* Page heading */}
                <div>
                    <h1 className="text-3xl font-bold text-yellow-400">
                        Create Character
                    </h1>

                    <p className="mt-2 text-sm text-slate-400">
                        Design your own character and customize its combat stats.
                    </p>
                </div>

                {/* Character creation form */}
                <div className="rounded-lg border border-slate-700 bg-slate-900 p-6">
                    {error && (
                        <p className="mb-4 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    <CharacterForm
                        onSubmit={handleCreateCharacter}
                        onCancel={handleCancel}
                    />
                </div>
            </div>
        </div>
    );
}
