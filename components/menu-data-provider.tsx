"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"
import { useSession } from "next-auth/react"

interface MenuDataContextType {
    session: ReturnType<typeof useSession>["data"] | null
    status: ReturnType<typeof useSession>["status"]
    isAuthenticated: boolean

    favorites: string[]
    isFavorited: (mealName: string) => boolean
    toggleFavorite: (mealName: string, mealId?: string) => Promise<{ success: boolean; action: "added" | "removed"; emailOptedIn: boolean } | null>
    onboardingCompleted: boolean | null
    completeOnboarding: () => Promise<void>
}

const MenuDataContext = createContext<MenuDataContextType | null>(null)

export function MenuDataProvider({ children }: { children: ReactNode }) {
    const { data: session, status } = useSession()
    const isAuthenticated = status === "authenticated"

    const [favorites, setFavorites] = useState<string[]>([])

    useEffect(() => {
        if (!isAuthenticated) {
            setFavorites([])
            return
        }
        const fetchFavorites = async () => {
            try {
                const res = await fetch("/api/favorites")
                if (res.ok) {
                    const data = await res.json()
                    const favs = data.favorites || []
                    setFavorites(favs.map((f: { mealName: string }) => f.mealName))
                }
            } catch (error) {
                console.error("Failed to fetch favorites:", error)
            }
        }
        fetchFavorites()
    }, [isAuthenticated])

    const isFavorited = useCallback(
        (mealName: string) => favorites.includes(mealName),
        [favorites]
    )

    const toggleFavorite = useCallback(
        async (mealName: string, mealId?: string) => {
            if (!isAuthenticated) return null

            const wasFavorited = favorites.includes(mealName)
            setFavorites((prev) =>
                wasFavorited
                    ? prev.filter((f) => f !== mealName)
                    : [...prev, mealName]
            )

            try {
                const res = await fetch("/api/favorites", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ mealName, mealId }),
                })

                if (!res.ok) {
                    setFavorites((prev) =>
                        wasFavorited
                            ? [...prev, mealName]
                            : prev.filter((f) => f !== mealName)
                    )
                    return null
                }

                const data = await res.json()
                return {
                    success: true,
                    action: data.action as "added" | "removed",
                    emailOptedIn: data.emailOptedIn ?? false,
                }
            } catch {
                setFavorites((prev) =>
                    wasFavorited
                        ? [...prev, mealName]
                        : prev.filter((f) => f !== mealName)
                )
                return null
            }
        },
        [isAuthenticated, favorites]
    )

    const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null)

    useEffect(() => {
        if (!isAuthenticated) {
            setOnboardingCompleted(null)
            return
        }
        const controller = new AbortController()
        const fetchOnboarding = async () => {
            try {
                const res = await fetch("/api/onboarding", { signal: controller.signal })
                if (res.ok) {
                    const data = await res.json()
                    setOnboardingCompleted(data.completed)
                }
            } catch (e) {
                if (!controller.signal.aborted) {
                    setOnboardingCompleted(true)
                }
            }
        }
        fetchOnboarding()
        return () => controller.abort()
    }, [isAuthenticated])

    const completeOnboarding = useCallback(async () => {
        try {
            await fetch("/api/onboarding", { method: "POST" })
            setOnboardingCompleted(true)
        } catch {
            setOnboardingCompleted(true)
        }
    }, [])

    return (
        <MenuDataContext.Provider
            value={{
                session,
                status,
                isAuthenticated,
                favorites,
                isFavorited,
                toggleFavorite,
                onboardingCompleted,
                completeOnboarding,
            }}
        >
            {children}
        </MenuDataContext.Provider>
    )
}

export function useMenuData() {
    const context = useContext(MenuDataContext)
    if (!context) {
        throw new Error("useMenuData must be used within a MenuDataProvider")
    }
    return context
}
