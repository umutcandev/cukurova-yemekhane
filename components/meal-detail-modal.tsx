"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AiPromptGrid, AiPromptGridSkeleton } from "@/components/ai-prompt-menu"
import { AlertCircle, Info } from "lucide-react"
import { useMediaQuery } from "../hooks/use-media-query"
import Image from "next/image"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import type { Ingredient, MealDetail, Nutrition } from "@/lib/types"
import { toTitleCase } from "@/lib/utils"
import { computeMealAllergens, filterHitsForUser, normalizeIngredient } from "@/lib/allergens"
import { AllergenDisclaimer, AllergenStrip } from "@/components/allergen-info"
import { AllergenNudgeCard } from "@/components/allergen-nudge"
import { useAllergenPreferences } from "@/hooks/use-allergen-preferences"
import { useAllergenNudge } from "@/hooks/use-allergen-nudge"

interface MealDetailResponse extends MealDetail {
    fetchedAt?: string
    stale?: boolean
}

interface MealDetailProps {
    mealId: string
    mealName: string
    mealCalories: number
    open: boolean
    onOpenChange: (open: boolean) => void
}

function formatAge(iso?: string): string {
    if (!iso) return "daha önce"
    const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
    if (!Number.isFinite(minutes) || minutes < 1) return "az önce"
    if (minutes < 60) return `${minutes} dakika önce`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} saat önce`
    const days = Math.floor(hours / 24)
    return `${days} gün önce`
}

function generateMealAiPrompt(
    name: string,
    calories: number,
    ingredients: Ingredient[] | null,
    per100g: boolean,
    nutrition: NutritionRow[]
): string {
    const nutritionLine = nutrition.length
        ? `\nBesin değerleri (100 g için): ${nutrition.map((n) => `${n.label} ${formatAmount(n.value)} g`).join(", ")}`
        : ""
    const ingredientLines = ingredients?.length
        ? ingredients.map((i) => `- ${i.name}: ${i.amount} ${i.unit}`).join("\n")
        : "(Malzeme listesi bulunamadı)"

    return `Çukurova Üniversitesi yemekhanesi menüsünü en iyi bilen yapay zeka sensin. Aşağıdaki tek öğünü incele ve şu üç farklı karakter gibi yorumla:

1. **Şüpheci Diyetisyen:** Bu öğündeki "gizli tehlikeleri" veya "sağlıklı yanları" esprili bir dille anlat.
2. **Gym Rat (Sporcu):** "Bu öğün basmak için yeterli mi?" sorusuna odaklan. Protein durumunu sorgula.
3. **Vize Haftasındaki Öğrenci:** Sadece şuna odaklan: Bu yemek beni mutlu eder mi, doyurur mu ve uyku bastırır mı?

Öğün: ${name}
Kalori: ${calories} kcal${per100g ? " (100 g için)" : ""}${nutritionLine}
Malzemeler (bir porsiyon için):
${ingredientLines}`
}

function getCalorieBadgeClasses(calories: number): string {
    const baseClasses =
        "tabular-nums border-transparent rounded px-1 py-0 text-[10px] leading-4 align-middle"
    if (calories < 800) {
        return `${baseClasses} text-green-700 dark:text-green-400 bg-green-500/15`
    }
    if (calories < 1100) {
        return `${baseClasses} text-amber-700 dark:text-amber-400 bg-amber-500/15`
    }
    return `${baseClasses} text-red-700 dark:text-red-400 bg-red-500/15`
}

function GoogleImageSearchLink({ query }: { query: string }) {
    const viewportRef = useRef<HTMLSpanElement>(null)
    const labelRef = useRef<HTMLSpanElement>(null)
    const [needsMarquee, setNeedsMarquee] = useState(false)
    const label = "Google Görseller ile Ara"

    useEffect(() => {
        const viewport = viewportRef.current
        const measure = () => {
            const el = viewportRef.current
            const text = labelRef.current
            if (!el || !text) return
            setNeedsMarquee(text.offsetWidth > el.clientWidth + 1)
        }

        measure()
        if (!viewport || typeof ResizeObserver === "undefined") return
        const observer = new ResizeObserver(measure)
        observer.observe(viewport)
        return () => observer.disconnect()
    }, [])

    return (
        <Button
            asChild
            size="sm"
            variant="outline"
            className="absolute right-1.5 bottom-1.5 h-7 w-[35%] min-w-[5.5rem] justify-start gap-1.5 bg-background px-2 text-xs shadow-sm hover:bg-accent dark:bg-background dark:hover:bg-accent"
        >
            <a
                href={`https://www.google.com/search?q=${encodeURIComponent(query)}&tbm=isch`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
            >
                <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span
                    ref={viewportRef}
                    aria-hidden="true"
                    className={
                        needsMarquee ? "marquee min-w-0 flex-1" : "min-w-0 flex-1 overflow-hidden"
                    }
                >
                    <span className={needsMarquee ? "marquee-track" : "block"}>
                        <span ref={labelRef} className="whitespace-nowrap">
                            {label}
                        </span>
                        {needsMarquee && <span className="whitespace-nowrap">{label}</span>}
                    </span>
                </span>
            </a>
        </Button>
    )
}

const INGREDIENT_SKELETON_WIDTHS = ["38%", "26%", "44%", "30%"]

const AMOUNT_CELL = "pl-3 pr-8 md:pl-4 md:pr-10"

function formatAmount(amount: number) {
    return String(Math.round(amount * 100) / 100).replace(".", ",")
}

function formatUnit(unit: string) {
    return unit.toLocaleLowerCase("tr-TR")
}

interface NutritionRow {
    label: string
    value: number
}

const NUTRITION_FIELDS: { key: keyof Nutrition; label: string }[] = [
    { key: "protein", label: "Protein" },
    { key: "fat", label: "Yağ" },
    { key: "carb", label: "Karbonhidrat" },
]

function nutritionRows(nutrition: Nutrition | undefined): NutritionRow[] {
    if (!nutrition) return []
    return NUTRITION_FIELDS.flatMap(({ key, label }) => {
        const value = nutrition[key]
        return typeof value === "number" ? [{ label, value }] : []
    })
}

function DetailTableHead({ label }: { label: string }) {
    return (
        <thead className="bg-muted/50">
            <tr>
                <th className="w-full text-left text-xs font-medium text-muted-foreground px-3 md:px-4 py-2.5 md:py-2">
                    {label}
                </th>
                <th className={`min-w-28 text-left text-xs font-medium text-muted-foreground py-2.5 md:py-2 ${AMOUNT_CELL}`}>
                    Miktar
                </th>
            </tr>
        </thead>
    )
}

function SkeletonTableRows({ widths }: { widths: string[] }) {
    return (
        <tbody>
            {widths.map((width, idx) => (
                <tr key={idx} className="border-t border-border">
                    <td className="px-3 md:px-4 py-3 md:py-2.5">
                        <Skeleton className="my-[3px] h-3.5" style={{ width }} />
                    </td>
                    <td className={`py-3 md:py-2.5 ${AMOUNT_CELL}`}>
                        <Skeleton className="my-[3px] h-3.5 w-10" />
                    </td>
                </tr>
            ))}
        </tbody>
    )
}

const NUTRITION_SKELETON_WIDTHS = ["24%", "16%", "34%"]

function NutritionTable({ loading, rows }: { loading: boolean; rows: NutritionRow[] }) {
    if (!loading && rows.length === 0) return null

    return (
        <div>
            <h4 className="text-sm font-medium mb-3 text-muted-foreground">
                Besin Değerleri{" "}
                <span className="font-normal text-muted-foreground/70">(100 g)</span>
            </h4>
            <div className="border border-border rounded-lg overflow-hidden" aria-hidden={loading || undefined}>
                <table className="w-full">
                    <DetailTableHead label="Besin" />
                    {loading ? (
                        <SkeletonTableRows widths={NUTRITION_SKELETON_WIDTHS} />
                    ) : (
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.label} className="border-t border-border hover:bg-muted/30 transition-colors">
                                    <td className="px-3 md:px-4 py-3 md:py-2.5 text-sm font-medium">
                                        {row.label}
                                    </td>
                                    <td className={`py-3 md:py-2.5 text-sm text-muted-foreground tabular-nums whitespace-nowrap ${AMOUNT_CELL}`}>
                                        {formatAmount(row.value)} g
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    )}
                </table>
            </div>
        </div>
    )
}

function IngredientsTableHead() {
    return <DetailTableHead label="Malzeme" />
}

function MealDetailContent({
    mealId,
    mealName,
    mealCalories,
    onRequestClose,
}: Omit<MealDetailProps, "open" | "onOpenChange"> & { onRequestClose: () => void }) {
    const [mealDetail, setMealDetail] = useState<MealDetailResponse | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [notFound, setNotFound] = useState(false)

    const aiSectionId = useId()

    const { preferences, hasAllergenSelection, showsWarnings } = useAllergenPreferences()

    const { isEligible: showAllergenNudge } = useAllergenNudge()

    useEffect(() => {
        async function fetchMealDetail() {
            setIsLoading(true)
            setError(null)
            setNotFound(false)

            try {
                const response = await fetch(
                    `/api/meal/${encodeURIComponent(mealId)}?name=${encodeURIComponent(mealName)}`
                )

                if (response.status === 404) {
                    setNotFound(true)
                    throw new Error('Bu yemeğin detayı şu an gösterilemiyor')
                }
                if (!response.ok) {
                    throw new Error('Yemek detayı yüklenemedi')
                }

                const data: MealDetailResponse = await response.json()
                setMealDetail(data)
            } catch (err) {
                console.error('Error fetching meal detail:', err)
                setError(err instanceof Error ? err.message : 'Bir hata oluştu')
            } finally {
                setIsLoading(false)
            }
        }

        fetchMealDetail()
    }, [mealId, mealName])

    const ingredients: Ingredient[] | null = mealDetail?.ingredients ?? null
    const nutrition = useMemo(() => nutritionRows(mealDetail?.nutrition), [mealDetail])

    const allergenData = useMemo(() => {
        if (!ingredients) return null
        return computeMealAllergens(ingredients.map((i) => i.name))
    }, [ingredients])


    const triggeringIngredients = useMemo(() => {
        const set = new Set<string>()
        if (!hasAllergenSelection) return set

        const matched = filterHitsForUser(
            allergenData?.allergens ?? [],
            preferences.allergens,
            preferences.includeProbable
        )
        for (const hit of matched) {
            for (const name of hit.from) set.add(name)
        }
        for (const name of allergenData?.unmapped ?? []) set.add(name)
        return set
    }, [allergenData, hasAllergenSelection, preferences])

    if (error && !ingredients) {
        return (
            <div className="space-y-4">
                <div className="flex flex-col items-center justify-center py-10 space-y-4">
                    <AlertCircle className="h-12 w-12 text-destructive" />
                    <div className="text-center">
                        <p className="text-sm font-medium">{error}</p>
                        <p className="text-xs text-muted-foreground mt-1 text-pretty">
                            {notFound
                                ? "Yemekhane yalnızca bu ayın menüsünü yayınlıyor; bu yemek bu ay menüde yer almıyor."
                                : "Lütfen daha sonra tekrar deneyin"}
                        </p>
                    </div>
                </div>
                {showsWarnings ? (
                    <>
                        <AllergenStrip
                            allergens={[]}
                            unmapped={[]}
                            hasIngredients={false}
                            unavailable
                            userAllergens={preferences.allergens}
                            includeProbable={preferences.includeProbable}
                            dietPreference={preferences.dietPreference}
                        />
                        <AllergenDisclaimer />
                    </>
                ) : showAllergenNudge ? (
                    <AllergenNudgeCard onNavigate={onRequestClose} />
                ) : null}
            </div>
        )
    }

    const displayCalories = mealDetail?.calories ?? mealCalories
    const displayName = toTitleCase(mealName)

    const ingredientsLoading = isLoading

    return (
        <div className="space-y-5 md:space-y-6">
            <div className="flex items-stretch gap-3 md:gap-4">
                <div className="relative aspect-square w-2/5 shrink-0 self-start overflow-hidden rounded-xl bg-muted">
                    {isLoading ? (
                        <Skeleton className="w-full h-full rounded-none" />
                    ) : mealDetail?.imageUrl ? (
                        <Image
                            src={mealDetail.imageUrl}
                            alt={displayName}
                            fill
                            sizes="(min-width: 768px) 16rem, 36vw"
                            className="object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <div className="text-center p-3">
                                <div className="text-2xl md:text-3xl mb-1">🍽️</div>
                                <p className="text-[10px] md:text-xs text-muted-foreground leading-tight">
                                    Fotoğraf bulunamadı
                                </p>
                            </div>
                        </div>
                    )}
                    {!isLoading && <GoogleImageSearchLink query={mealName} />}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h3 className="-mt-0.5 text-base md:text-lg font-medium leading-tight text-pretty">
                        {displayName}
                    </h3>
                    <p className="text-sm text-muted-foreground text-pretty">
                        Bu öğünün kalorisi{" "}
                        <Badge className={getCalorieBadgeClasses(displayCalories)}>
                            {displayCalories} kcal
                        </Badge>{" "}
                        değerindedir.
                    </p>

                    <div
                        className="mt-auto flex flex-col gap-1.5"
                        role="group"
                        aria-labelledby={aiSectionId}
                    >
                        <h4
                            id={aiSectionId}
                            className="sr-only md:not-sr-only text-xs font-medium text-muted-foreground"
                        >
                            Yapay Zeka ile Yorumla
                        </h4>
                        {ingredientsLoading ? (
                            <AiPromptGridSkeleton />
                        ) : (
                            <AiPromptGrid
                                prompt={generateMealAiPrompt(displayName, displayCalories, ingredients, Boolean(mealDetail), nutrition)}
                            />
                        )}
                    </div>
                </div>
            </div>

            {!isLoading && mealDetail?.stale && (
                <div className="flex gap-2 rounded-md border border-border bg-muted/40 p-2.5">
                    <Info className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                    <p className="text-xs text-muted-foreground text-pretty">
                        Yemekhanenin sitesine şu an ulaşılamıyor. Aşağıdakiler{" "}
                        <strong>{formatAge(mealDetail.fetchedAt)}</strong> alınmış son
                        bilinen bilgiler; reçete o zamandan beri değişmiş olabilir.
                    </p>
                </div>
            )}

            {showsWarnings ? (
                ingredientsLoading ? (
                    <Skeleton className="h-20 w-full" />
                ) : (
                    <AllergenStrip
                        allergens={allergenData?.allergens ?? []}
                        unmapped={allergenData?.unmapped ?? []}
                        hasIngredients={Boolean(ingredients && ingredients.length > 0)}
                        unavailable={!allergenData}
                        userAllergens={preferences.allergens}
                        includeProbable={preferences.includeProbable}
                        dietFlags={allergenData?.dietFlags}
                        dietPreference={preferences.dietPreference}
                    />
                )
            ) : showAllergenNudge ? (
                <AllergenNudgeCard onNavigate={onRequestClose} />
            ) : null}

            <NutritionTable loading={ingredientsLoading} rows={nutrition} />

            <div>
                <h4 className="text-sm font-medium mb-3 md:mb-3 text-muted-foreground">İçindekiler</h4>
                {ingredientsLoading ? (
                    <div className="border border-border rounded-lg overflow-hidden" aria-hidden="true">
                        <table className="w-full">
                            <IngredientsTableHead />
                            <SkeletonTableRows widths={INGREDIENT_SKELETON_WIDTHS} />
                        </table>
                    </div>
                ) : ingredients && ingredients.length > 0 ? (
                    <div className="border border-border rounded-lg overflow-hidden">
                        <table className="w-full">
                            <IngredientsTableHead />
                            <tbody>
                                {ingredients.map((ingredient, idx) => {
                                    const isTrigger = triggeringIngredients.has(
                                        normalizeIngredient(ingredient.name)
                                    )
                                    return (
                                        <tr
                                            key={idx}
                                            className={
                                                isTrigger
                                                    ? "border-t border-border bg-amber-500/10 transition-colors"
                                                    : "border-t border-border hover:bg-muted/30 transition-colors"
                                            }
                                        >
                                            <td className="px-3 md:px-4 py-3 md:py-2.5 text-sm font-medium">
                                                {toTitleCase(ingredient.name)}
                                            </td>
                                            <td className={`py-3 md:py-2.5 text-sm text-muted-foreground tabular-nums whitespace-nowrap ${AMOUNT_CELL}`}>
                                                {formatAmount(ingredient.amount)} {formatUnit(ingredient.unit)}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                        Malzeme bilgisi bulunamadı
                    </div>
                )}
            </div>

            {showsWarnings && (
                <AllergenDisclaimer className="border-t border-border pt-4" />
            )}
        </div>
    )
}

export function MealDetailModal({ mealId, mealName, mealCalories, open, onOpenChange }: MealDetailProps) {
    const isDesktop = useMediaQuery("(min-width: 768px)")

    if (isDesktop) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-xl">Öğün Detayları</DialogTitle>
                    </DialogHeader>
                    <MealDetailContent mealId={mealId} mealName={mealName} mealCalories={mealCalories} onRequestClose={() => onOpenChange(false)} />
                </DialogContent>
            </Dialog>
        )
    }

    return (
        <Drawer open={open} onOpenChange={onOpenChange}>
            <DrawerContent className="max-h-[85vh] px-4 pb-6">
                <DrawerHeader className="px-0 pt-2 pb-4">
                    <DrawerTitle className="text-lg font-medium">Öğün Detayları</DrawerTitle>
                </DrawerHeader>
                <div className="overflow-y-auto px-1 -mx-1">
                    <MealDetailContent mealId={mealId} mealName={mealName} mealCalories={mealCalories} onRequestClose={() => onOpenChange(false)} />
                </div>
            </DrawerContent>
        </Drawer>
    )
}
