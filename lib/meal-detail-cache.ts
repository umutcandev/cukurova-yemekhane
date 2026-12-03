import { Redis } from "@upstash/redis";
import { fetchMealDetail, MealNotFoundError } from "./meal-detail";
import { mealSlug } from "./menu-page";
import type { MealDetail } from "./types";

const FRESH_MS = 15 * 60 * 1000;

const KEEP_SECONDS = 7 * 24 * 60 * 60;

const FETCH_TIMEOUT_MS = 15000;

const KEY_PREFIX = "meal-detail:";

interface CachedEntry {
    detail: MealDetail;
    fetchedAt: number;
}

export interface MealDetailResult {
    detail: MealDetail;
    fetchedAt: string;
    stale: boolean;
}

let redisClient: Redis | null = null;

function getRedis(): Redis | null {
    if (redisClient) return redisClient;
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (url && token) {
        redisClient = new Redis({ url, token });
    }
    return redisClient;
}

const memoryStore = new Map<string, CachedEntry>();
const MEMORY_MAX = 500;

function readMemory(id: string): CachedEntry | null {
    const entry = memoryStore.get(id);
    if (!entry) return null;
    if (Date.now() - entry.fetchedAt > KEEP_SECONDS * 1000) {
        memoryStore.delete(id);
        return null;
    }
    return entry;
}

function writeMemory(id: string, entry: CachedEntry): void {
    if (memoryStore.size >= MEMORY_MAX) {
        let oldestKey: string | null = null;
        let oldestAt = Infinity;
        for (const [key, value] of memoryStore) {
            if (value.fetchedAt < oldestAt) {
                oldestAt = value.fetchedAt;
                oldestKey = key;
            }
        }
        if (oldestKey) memoryStore.delete(oldestKey);
    }
    memoryStore.set(id, entry);
}

async function readCache(id: string): Promise<CachedEntry | null> {
    const redis = getRedis();
    if (!redis) return readMemory(id);

    try {
        const entry = await redis.get<CachedEntry>(`${KEY_PREFIX}${id}`);
        if (!entry || typeof entry.fetchedAt !== "number" || !entry.detail) {
            return null;
        }
        return entry;
    } catch (error) {
        console.error("meal-detail cache read failed:", error);
        return readMemory(id);
    }
}

async function writeCache(id: string, entry: CachedEntry): Promise<void> {
    const redis = getRedis();
    if (!redis) {
        writeMemory(id, entry);
        return;
    }

    try {
        await redis.set(`${KEY_PREFIX}${id}`, entry, { ex: KEEP_SECONDS });
    } catch (error) {
        console.error("meal-detail cache write failed:", error);
        writeMemory(id, entry);
    }
}

export async function getMealDetail(
    id: string,
    name?: string | null
): Promise<MealDetailResult> {
    const cacheId = name ? mealSlug(name) || id : id;
    const cached = await readCache(cacheId);
    const now = Date.now();

    if (cached && now - cached.fetchedAt < FRESH_MS) {
        return {
            detail: cached.detail,
            fetchedAt: new Date(cached.fetchedAt).toISOString(),
            stale: false,
        };
    }

    try {
        const detail = await fetchMealDetail(id, {
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            name,
        });
        await writeCache(cacheId, { detail, fetchedAt: now });
        return { detail, fetchedAt: new Date(now).toISOString(), stale: false };
    } catch (error) {
        if (cached && !(error instanceof MealNotFoundError)) {
            console.error(`meal-detail upstream failed for id=${cacheId}, serving stale:`, error);
            return {
                detail: cached.detail,
                fetchedAt: new Date(cached.fetchedAt).toISOString(),
                stale: true,
            };
        }
        throw error;
    }
}
