"use client"

import { useEffect, useSyncExternalStore } from "react"
import { MENU_STATS_MAX_DATES, type MenuStats } from "@/lib/menu-stats"

/**
 * Menü kartlarının yorum ve beğeni sayaçları için ortak store.
 *
 * Aynı anda açılan kartların istekleri tek bir /api/menu-stats çağrısında
 * birleşir: 20 günlük seçim 40 istek yerine 1 istek atar. Sonuç kısa süre
 * önbellekte kalır; seçim değişip kartlar yeniden açılınca tekrar istenmez.
 */

const FRESH_MS = 60_000
const EMPTY: MenuStats = { comments: 0, likes: 0, dislikes: 0 }

interface Entry {
    stats: MenuStats
    fetchedAt: number
}

const store = new Map<string, Entry>()
const inFlight = new Set<string>()
const queue = new Set<string>()
const listeners = new Set<() => void>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

function emit() {
    for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

function isFresh(date: string) {
    const entry = store.get(date)
    return entry !== undefined && Date.now() - entry.fetchedAt < FRESH_MS
}

async function fetchBatch(dates: string[]) {
    for (const date of dates) inFlight.add(date)
    try {
        const res = await fetch(`/api/menu-stats?dates=${dates.join(",")}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data: { stats: Record<string, MenuStats> } = await res.json()
        const now = Date.now()
        for (const date of dates) {
            store.set(date, { stats: data.stats[date] ?? EMPTY, fetchedAt: now })
        }
    } catch (error) {
        console.error("Failed to fetch menu stats:", error)
        // Önceki davranış gibi sıfır göster ama bayat say: kart bir dahaki
        // açılışında yeniden denenir.
        for (const date of dates) {
            if (!store.has(date)) store.set(date, { stats: EMPTY, fetchedAt: 0 })
        }
    } finally {
        for (const date of dates) inFlight.delete(date)
        emit()
    }
}

function flush() {
    flushTimer = null
    const dates = [...queue].sort()
    queue.clear()
    for (let i = 0; i < dates.length; i += MENU_STATS_MAX_DATES) {
        void fetchBatch(dates.slice(i, i + MENU_STATS_MAX_DATES))
    }
}

function request(date: string, force = false) {
    if (inFlight.has(date) || (!force && isFresh(date))) return
    queue.add(date)
    if (!flushTimer) flushTimer = setTimeout(flush, 0)
}

/** Yorum paneli kapanınca vb. tek günün sayaçlarını tazeler */
export function refreshMenuStats(date: string) {
    request(date, true)
}

/** Sunucunun döndürdüğü güncel değeri (ör. beğeni sonrası) store'a yazar */
export function updateMenuStats(date: string, patch: Partial<MenuStats>) {
    const current = store.get(date)
    store.set(date, {
        stats: { ...(current?.stats ?? EMPTY), ...patch },
        fetchedAt: current?.fetchedAt ?? Date.now(),
    })
    emit()
}

export function useMenuStats(date: string): MenuStats | null {
    useEffect(() => {
        request(date)
    }, [date])

    return useSyncExternalStore(
        subscribe,
        () => store.get(date)?.stats ?? null,
        () => null
    )
}
