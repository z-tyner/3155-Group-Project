/**
 * @file aiApi.ts
 * @description API client service methods for "The Grand Mutator", sending player prompts to backend AI endpoints to generate custom cards.
 */

import { apiRequest } from "./api.js";
import type { EffectType } from "../types/card.js";

export interface GeneratedCardPreview {
    title: string;
    description: string;
    effect_type: EffectType;
    value: number;
    image_url: string;
}

/**
 * Sends a player's prompt to the backend AI service.
 * Returns a generated card preview without saving it.
 */
export async function generateCard(prompt: string): Promise<GeneratedCardPreview> {
    return await apiRequest<GeneratedCardPreview>("/ai/generate-card", {
        method: "POST",
        body: JSON.stringify({ prompt }),
    });
}
