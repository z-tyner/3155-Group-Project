/**
 * @file leaderboardApi.ts
 * @description API service methods for fetching top eligible runs and player rankings.
 */

import { apiRequest } from "./api.js";

export interface LeaderboardRunEntry {
    run_id: number;
    user_id: number;
    username: string;
    character_title: string | null;
    score: number;
    level_reached: number;
    completed_at: string;
}

export async function getTopScores(limit: number = 5): Promise<LeaderboardRunEntry[]> {
    return await apiRequest<LeaderboardRunEntry[]>(`/leaderboard/top-scores?limit=${limit}`);
}
