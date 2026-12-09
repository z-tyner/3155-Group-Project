/**
 * @file userApi.ts
 * @description API functions for retrieving and managing user profiles.
 */

import { apiRequest } from "./api.js";
import type { User, UserProfileUpdate } from "../types/user.js";
import type { Card } from "../types/card.js";
import type { Character } from "../types/character.js";

interface UserResponse {
    user: User;
}

interface CardsResponse {
    cards: Card[];
}

interface CharactersResponse {
    characters: Character[];
}

interface RunsResponse {
    runs: {
        run_id: number;
        user_id: number;
        username: string;
        character_title: string | null;
        score: number;
        level_reached: number;
        completed_at: string;
    }[];
}

interface DeleteUserResponse {
    message: string;
}

/**
 * Retrieves a user's public profile.
 */
export async function getUserById(userId: number): Promise<User> {
    const response = await apiRequest<UserResponse>(`/users/${userId}`);
    return response.user;
}

/**
 * Retrieves all cards created by a user.
 */
export async function getUserCards(userId: number): Promise<Card[]> {
    const response = await apiRequest<CardsResponse>(`/users/${userId}/cards`);
    return response.cards;
}

/**
 * Retrieves all characters created by a user.
 */
export async function getUserCharacters(userId: number): Promise<Character[]> {
    const response = await apiRequest<CharactersResponse>(`/users/${userId}/characters`);
    return response.characters;
}

/**
 * Retrieves a user's top leaderboard-eligible runs.
 */
export async function getUserRuns(userId: number) {
    const response = await apiRequest<RunsResponse>(`/users/${userId}/runs`);
    return response.runs;
}

/**
 * Updates the currently authenticated user's profile.
 */
export async function updateCurrentUser(data: UserProfileUpdate): Promise<User> {
    const response = await apiRequest<UserResponse>("/users/me", {
        method: "PATCH",
        body: JSON.stringify(data),
    });

    return response.user;
}

/**
 * Deletes the currently authenticated user's account.
 */
export async function deleteCurrentUser(): Promise<DeleteUserResponse> {
    return await apiRequest<DeleteUserResponse>("/users/me", {
        method: "DELETE",
    });
}
