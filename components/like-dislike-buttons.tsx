"use client"

import { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

function ThumbIcon({ down = false, className }: { down?: boolean; className?: string }) {
    return (
        <svg viewBox="1.5 1.5 21 21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
            <g transform={down ? "matrix(1 0 0 -1 0 24)" : undefined}>
                <path d="M7.5 10.4 10.1 5.1C10.6 4 11.9 3.6 12.9 4.1 14 4.6 14.5 5.8 14.2 7L13.6 9.6H18C19.7 9.6 20.9 11.2 20.5 12.8L19.2 18.4C18.9 19.7 17.8 20.5 16.5 20.5H7.5" />
                <rect x="3.5" y="10.4" width="4" height="10.1" rx="1.6" />
            </g>
        </svg>
    )
}

function AnimatedNumber({ value }: { value: number }) {
    const motionVal = useMotionValue(value)
    const spring = useSpring(motionVal, { stiffness: 300, damping: 30 })
    const rounded = useTransform(spring, Math.round)

    useEffect(() => {
        motionVal.set(value)
    }, [value, motionVal])

    return (
        <AnimatePresence>
            {value > 0 && (
                <motion.span
                    key="num"
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.15 }}
                    className="tabular-nums text-[10px] overflow-hidden inline-block"
                >
                    <motion.span>{rounded}</motion.span>
                </motion.span>
            )}
        </AnimatePresence>
    )
}

interface LikeDislikeButtonsProps {
    menuDate: string
}

type UserAction = "like" | "dislike" | null

export function LikeDislikeButtons({ menuDate }: LikeDislikeButtonsProps) {
    const [likeCount, setLikeCount] = useState<number | null>(null)
    const [dislikeCount, setDislikeCount] = useState<number | null>(null)
    const [userAction, setUserAction] = useState<UserAction>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [lastClickTime, setLastClickTime] = useState(0)

    const DEBOUNCE_MS = 300

    const storageKey = `reaction_${menuDate}`

    useEffect(() => {
        setUserAction(null)
        setLikeCount(null)
        setDislikeCount(null)
        setIsLoading(false)

        const storedAction = localStorage.getItem(storageKey)
        if (storedAction === "like" || storedAction === "dislike") {
            setUserAction(storedAction)
        }

        const fetchCounts = async () => {
            try {
                const res = await fetch(`/api/reactions?date=${menuDate}`)
                if (res.ok) {
                    const data = await res.json()
                    setLikeCount(data.likeCount)
                    setDislikeCount(data.dislikeCount)
                }
            } catch (error) {
                console.error("Failed to fetch reaction counts:", error)
                setLikeCount(0)
                setDislikeCount(0)
            }
        }

        fetchCounts()
    }, [menuDate, storageKey])

    const handleReaction = useCallback(async (action: "like" | "dislike") => {
        const now = Date.now()
        if (now - lastClickTime < DEBOUNCE_MS) return
        setLastClickTime(now)

        if (isLoading) return
        setIsLoading(true)

        const previousAction = userAction
        const previousLikeCount = likeCount
        const previousDislikeCount = dislikeCount

        let apiActions: string[] = []
        let newUserAction: UserAction = null
        let optimisticLike = likeCount ?? 0
        let optimisticDislike = dislikeCount ?? 0

        if (previousAction === action) {
            apiActions = [action === "like" ? "removeLike" : "removeDislike"]
            newUserAction = null
            if (action === "like") optimisticLike = Math.max(0, optimisticLike - 1)
            else optimisticDislike = Math.max(0, optimisticDislike - 1)
        } else if (previousAction === null) {
            apiActions = [action]
            newUserAction = action
            if (action === "like") optimisticLike += 1
            else optimisticDislike += 1
        } else {
            apiActions = [
                previousAction === "like" ? "removeLike" : "removeDislike",
                action
            ]
            newUserAction = action
            if (previousAction === "like") {
                optimisticLike = Math.max(0, optimisticLike - 1)
                optimisticDislike += 1
            } else {
                optimisticDislike = Math.max(0, optimisticDislike - 1)
                optimisticLike += 1
            }
        }

        setUserAction(newUserAction)
        setLikeCount(optimisticLike)
        setDislikeCount(optimisticDislike)

        if (newUserAction) {
            localStorage.setItem(storageKey, newUserAction)
        } else {
            localStorage.removeItem(storageKey)
        }

        try {
            let finalData = { likeCount: optimisticLike, dislikeCount: optimisticDislike }

            for (const apiAction of apiActions) {
                const res = await fetch("/api/reactions", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ menuDate, action: apiAction })
                })

                if (res.status === 429) {
                    const errorData = await res.json()
                    const resetInSeconds = Math.ceil((errorData.resetIn || 60000) / 1000)
                    toast.error(`Çok fazla istek! ${resetInSeconds} saniye bekleyin.`)
                    throw new Error("Rate limited")
                }

                if (res.ok) {
                    finalData = await res.json()
                }
            }

            setLikeCount(finalData.likeCount)
            setDislikeCount(finalData.dislikeCount)
        } catch (error) {
            console.error("Failed to update reaction:", error)
            setUserAction(previousAction)
            setLikeCount(previousLikeCount)
            setDislikeCount(previousDislikeCount)
            if (previousAction) {
                localStorage.setItem(storageKey, previousAction)
            } else {
                localStorage.removeItem(storageKey)
            }
        } finally {
            setIsLoading(false)
        }
    }, [menuDate, userAction, likeCount, dislikeCount, isLoading, lastClickTime, storageKey])

    return (
        <div className="flex items-center gap-1">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => handleReaction("like")}
                aria-label="Beğen"
                className={cn(
                    "h-6 min-w-6 px-1 has-[>svg]:px-1 gap-1 text-xs rounded-md border border-foreground/10",
                    userAction === "like"
                        ? "bg-green-500/10 border-green-500/50 text-green-600 dark:text-green-400 hover:bg-green-500/15 hover:text-green-600 dark:hover:text-green-400"
                        : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-green-600 dark:hover:text-green-400"
                )}
            >
                <ThumbIcon className="size-3.5 shrink-0" />
                <AnimatedNumber value={likeCount ?? 0} />
            </Button>

            <Button
                variant="ghost"
                size="sm"
                onClick={() => handleReaction("dislike")}
                aria-label="Beğenme"
                className={cn(
                    "h-6 min-w-6 px-1 has-[>svg]:px-1 gap-1 text-xs rounded-md border border-foreground/10",
                    userAction === "dislike"
                        ? "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                        : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-red-600 dark:hover:text-red-400"
                )}
            >
                <ThumbIcon down className="size-3.5 shrink-0" />
                <AnimatedNumber value={dislikeCount ?? 0} />
            </Button>
        </div>
    )
}
