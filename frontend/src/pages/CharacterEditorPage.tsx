/**
 * @file CharacterEditorPage.tsx
 * @description Modification studio page allowing authors to adjust base stats and replace sprites of their existing characters.
 */


import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import CharacterForm from "../components/characters/CharacterForm";
import {
    getCharacterById,
    updateCharacter,
} from "../services/characterApi";

import type {
    Character,
    UpdateCharacterData,
} from "../types/character";

export default function CharacterEditorPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [character, setCharacter] = useState<Character | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Retrieve the character when the page loads.
    useEffect(() => {
        async function loadCharacter() {
            if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
                setError("Invalid character ID.");
                setIsLoading(false);
                return;
            }

            try {
                const result = await getCharacterById(Number(id));

                setCharacter(result);
            } catch (loadError) {
                const message =
                    loadError instanceof Error
                        ? loadError.message
                        : "Unable to load character.";

                setError(message);
            } finally {
                setIsLoading(false);
            }
        }

        void loadCharacter();
    }, [id]);

    // Save changes to the character.
    async function handleUpdateCharacter(
        data: UpdateCharacterData
    ) {
        if (!character) {
            throw new Error("Character information is unavailable.");
        }

        setError(null);

        try {
            await updateCharacter(character.id, data);

            navigate(-1);
        } catch (updateError) {
            const message =
                updateError instanceof Error
                    ? updateError.message
                    : "Unable to update character.";

            setError(message);
            throw updateError;
        }
    }

    function handleCancel() {
        navigate(-1);
    }

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-black text-yellow-400">
                Loading character...
            </div>
        );
    }

    if (!character) {
        return (
            <div className="min-h-screen bg-black px-4 py-10 text-slate-200">
                <div className="mx-auto max-w-3xl">
                    <h1 className="text-2xl font-bold text-red-400">
                        Unable to Load Character
                    </h1>

                    <p className="mt-3 text-slate-400">
                        {error || "The requested character could not be found."}
                    </p>

                    <button
                        type="button"
                        onClick={handleCancel}
                        className="mt-5 rounded-md bg-slate-700 px-5 py-2 font-bold hover:bg-slate-600"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black px-4 py-10 text-slate-200">
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <h1 className="text-3xl font-bold text-yellow-400">
                        Edit Character
                    </h1>

                    <p className="mt-2 text-sm text-slate-400">
                        Update your character's information and combat stats.
                    </p>
                </div>

                <div className="rounded-lg border border-slate-700 bg-slate-900 p-6">
                    {error && (
                        <p className="mb-4 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    <CharacterForm
                        character={character}
                        onSubmit={handleUpdateCharacter}
                        onCancel={handleCancel}
                    />
                </div>
            </div>
        </div>
    );
}
