"use client"

import { useRouter } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useAllergenNudge } from "@/hooks/use-allergen-nudge"
import { cn } from "@/lib/utils"

export const ALLERGEN_SETTINGS_HREF = "/ayarlar?vurgu=alerjen"

export const NUDGE_MORPH_DELAY_MS = 4000

export const NUDGE_HOLD_MS = 6000

export const CALORIE_COLUMN_WIDTH = 140
export const CALORIE_COLUMN_WIDTH_NUDGE = 156

interface CalorieNudgeBadgeProps {
    calories: number
    mealName: string
    active: boolean
    onClick: () => void
}

export function CalorieNudgeBadge({
    calories,
    mealName,
    active,
    onClick,
}: CalorieNudgeBadgeProps) {
    const reduceMotion = useReducedMotion()
    const transition = reduceMotion
        ? { duration: 0 }
        : ({ type: "spring", duration: 0.3, bounce: 0 } as const)

    return (
        <motion.button
            type="button"
            layout={!reduceMotion}
            layoutDependency={active}
            transition={transition}
            onClick={onClick}
            aria-label={
                active
                    ? `Alerjin mi var? ${mealName} detayını açıp alerjen tercihlerinizi ayarlayın. ${calories} kcal`
                    : `${calories} kcal — ${mealName} detayını aç`
            }
            className={cn(
                "relative inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md px-2 text-[10px] font-normal whitespace-nowrap",
                "transition-[background-color,color] duration-500 ease-[cubic-bezier(0.2,0,0,1)]",
                "focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-[3px]",
                active
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-foreground/[0.06] text-muted-foreground hover:bg-foreground/[0.09] dark:bg-secondary/50 dark:hover:bg-secondary/70"
            )}
        >
            <AnimatePresence initial={false} mode="popLayout">
                {active ? (
                    <motion.span
                        key="cta"
                        layout={!reduceMotion}
                        layoutDependency={active}
                        className="font-medium"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={transition}
                    >
                        Alerjin mi var?
                    </motion.span>
                ) : (
                    <motion.span
                        key="kcal"
                        layout={!reduceMotion}
                        layoutDependency={active}
                        className="tabular-nums"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={transition}
                    >
                        {calories} kcal
                    </motion.span>
                )}
            </AnimatePresence>
        </motion.button>
    )
}

interface AllergenNudgeCardProps {
    onNavigate?: () => void
    className?: string
}

export function AllergenNudgeCard({ onNavigate, className }: AllergenNudgeCardProps) {
    const router = useRouter()
    const { status } = useSession()
    const { dismiss } = useAllergenNudge()

    const isAuthenticated = status === "authenticated"

    const handleSetup = () => {
        if (isAuthenticated) {
            onNavigate?.()
            router.push(ALLERGEN_SETTINGS_HREF)
            return
        }
        signIn("google", { callbackUrl: ALLERGEN_SETTINGS_HREF })
    }

    const handleDismiss = () => {
        dismiss()
        toast.success("Tamam, alerjen sormayacağız.", {
            description: "Fikrinizi değiştirirseniz Hesap Ayarları'ndan açabilirsiniz.",
            duration: 4000,
        })
    }

    return (
        <div className={cn("rounded-lg border border-border bg-muted/40 p-3", className)}>
            <p className="text-sm font-medium text-foreground">
                Alerjenler sizin için işaretlensin
            </p>
            <p className="mt-1 text-xs leading-snug text-pretty text-muted-foreground">
                {isAuthenticated
                    ? "Alerjenlerinizi seçin, öğünlerinizde bulunduğunda uyaralım."
                    : "Giriş yapıp alerjenlerinizi seçin, öğünlerinizde bulunduğunda uyaralım."}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <Button
                    type="button"
                    size="sm"
                    className="h-7 gap-1 px-2.5 text-xs"
                    disabled={status === "loading"}
                    onClick={handleSetup}
                >
                    {isAuthenticated ? "Alerjenlerimi seç" : "Giriş yap ve seç"}
                    <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2.5 text-xs text-muted-foreground"
                    onClick={handleDismiss}
                >
                    Alerjim yok
                </Button>
            </div>
        </div>
    )
}
