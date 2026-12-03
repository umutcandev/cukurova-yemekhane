import { TriangleAlert } from "lucide-react"
import { cn, toTitleCase } from "@/lib/utils"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    ALLERGEN_LABELS,
    CONFIDENCE_LABELS,
    DIET_CONFLICT_LABELS,
    dietConflict,
    filterHitsForUser,
    type AllergenHit,
    type AllergenId,
    type DietFlags,
    type DietPreference,
} from "@/lib/allergens"

const DIET_LABELS: Record<Exclude<DietPreference, "none">, string> = {
    vegetarian: "vejetaryen",
    vegan: "vegan",
}

const GLYPH_CLASSES =
    "inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground/[0.04] text-foreground/40 dark:bg-foreground/[0.06] dark:text-foreground/55"

function WarningGlyph() {
    return (
        <span className={GLYPH_CLASSES} aria-hidden="true">
            <TriangleAlert className="size-3" strokeWidth={1.75} />
        </span>
    )
}

interface AllergenStripProps {
    allergens: AllergenHit[]
    unmapped: string[]
    hasIngredients: boolean
    unavailable?: boolean
    userAllergens: readonly AllergenId[]
    includeProbable: boolean
    dietFlags?: DietFlags
    dietPreference: DietPreference
    className?: string
}

function AllergenBadge({
    hit,
    muted = false,
}: {
    hit: AllergenHit
    muted?: boolean
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-md border border-border px-2 py-1 text-xs font-medium",
                muted ? "bg-muted/60 text-muted-foreground" : "bg-background text-foreground/80"
            )}
        >
            {ALLERGEN_LABELS[hit.id]}
            <span className="ml-1 font-normal opacity-70">({CONFIDENCE_LABELS[hit.confidence]})</span>
        </span>
    )
}

function Notice({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-2.5">
            <WarningGlyph />
            <p className="pt-0.5 text-xs text-pretty text-muted-foreground">{children}</p>
        </div>
    )
}

export function AllergenStrip({
    allergens,
    unmapped,
    hasIngredients,
    unavailable = false,
    userAllergens,
    includeProbable,
    dietFlags,
    dietPreference,
    className,
}: AllergenStripProps) {
    const wantsAllergens = userAllergens.length > 0
    const wantsDiet = dietPreference !== "none"

    if (!wantsAllergens && !wantsDiet) return null

    if (unavailable) {
        return (
            <div className={className}>
                <Notice>
                    Alerjen bilgisi şu an yüklenemedi. Bu,{" "}
                    <strong>alerjen yok anlamına gelmez</strong>.
                </Notice>
            </div>
        )
    }

    if (!hasIngredients) {
        return (
            <div className={className}>
                <Notice>
                    Bu yemek için malzeme listesi yayınlanmamış, bu yüzden alerjen
                    analizi yapılamıyor.
                </Notice>
            </div>
        )
    }

    const matched = filterHitsForUser(allergens, userAllergens, includeProbable)
    const matchedIds = new Set(matched.map((hit) => hit.id))
    const others = allergens.filter((hit) => !matchedIds.has(hit.id))
    const conflict = dietConflict(dietFlags, dietPreference)

    return (
        <div className={cn("space-y-4", className)}>
            {conflict && (
                <Notice>
                    <strong className="text-foreground/80">{DIET_CONFLICT_LABELS[conflict]}.</strong> Beslenme
                    tercihinizle uyuşmuyor. Reçetede görünmeyen hayvansal içerik
                    (jelatin, bulyon vb.) ayrıca tespit edilemez.
                </Notice>
            )}

            {!wantsAllergens ? null : matched.length > 0 ? (
                <div className="rounded-lg border border-border p-3">
                    <div className="mb-2 flex items-center gap-2">
                        <WarningGlyph />
                        <h4 className="text-xs font-medium text-foreground/80">
                            Seçtiğiniz alerjenlerden bu yemekte var
                        </h4>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {matched.map((hit) => (
                            <AllergenBadge key={hit.id} hit={hit} />
                        ))}
                    </div>
                </div>
            ) : (
                <Notice>
                    Yayınlanan reçetede seçtiğiniz alerjenler geçmiyor. Bu bir güvenlik
                    güvencesi değildir; aşağıdaki notu okuyun.
                </Notice>
            )}

            {wantsAllergens && others.length > 0 && (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <h4 className="mb-2 text-xs font-medium text-muted-foreground">
                        Yemekte tespit edilen diğer alerjenler
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                        {others.map((hit) => (
                            <AllergenBadge key={hit.id} hit={hit} muted />
                        ))}
                    </div>
                </div>
            )}

            {unmapped.length > 0 && (
                <Notice>
                    Bu yemeğin bazı malzemeleri sınıflandırılamadı (
                    {unmapped.map((name) => toTitleCase(name)).join(", ")}). Alerjen
                    listesi <strong>eksik olabilir</strong>.
                </Notice>
            )}
        </div>
    )
}

interface MealAllergenMarkProps {
    allergens?: AllergenHit[]
    unmapped?: string[]
    userAllergens: readonly AllergenId[]
    includeProbable: boolean
    dietFlags?: DietFlags
    dietPreference: DietPreference
}

export function MealAllergenMark({
    allergens,
    unmapped,
    userAllergens,
    includeProbable,
    dietFlags,
    dietPreference,
}: MealAllergenMarkProps) {
    const wantsAllergens = userAllergens.length > 0
    const conflict = dietConflict(dietFlags, dietPreference)

    if (!wantsAllergens && !conflict) return null

    const matched = wantsAllergens
        ? filterHitsForUser(allergens ?? [], userAllergens, includeProbable)
        : []
    const notes: string[] = []
    if (matched.length > 0) {
        notes.push(
            matched
                .map((hit) => `${ALLERGEN_LABELS[hit.id]} (${CONFIDENCE_LABELS[hit.confidence]})`)
                .join(", ")
        )
    }
    if (conflict && dietPreference !== "none") {
        notes.push(`${DIET_CONFLICT_LABELS[conflict]}, ${DIET_LABELS[dietPreference]} tercihinize uymuyor.`)
    }
    if (wantsAllergens && (unmapped?.length ?? 0) > 0) {
        notes.push("Bazı malzemeler sınıflandırılamadı.")
    }
    if (notes.length === 0) return null

    const title = matched.length > 0 ? "Alerjen uyarısı" : conflict ? "Beslenme uyarısı" : "Eksik bilgi"
    const stop = (event: React.SyntheticEvent) => event.stopPropagation()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={title}
                    onClick={stop}
                    className={cn(
                        GLYPH_CLASSES,
                        "transition-colors hover:bg-foreground/[0.08] hover:text-foreground/70 data-[state=open]:text-foreground/70"
                    )}
                >
                    <TriangleAlert className="size-3" strokeWidth={1.75} aria-hidden="true" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56" onClick={stop}>
                <DropdownMenuLabel className="text-xs font-medium">{title}</DropdownMenuLabel>
                {notes.map((note) => (
                    <p key={note} className="px-2 pb-1.5 text-[12px] text-muted-foreground/60 leading-tight">
                        {note}
                    </p>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export function AllergenDisclaimer({ className }: { className?: string }) {
    return (
        <p
            className={cn(
                "max-w-prose text-xs leading-relaxed text-pretty text-muted-foreground",
                className
            )}
        >
        Bu bilgi yemekhanenin yayınladığı reçeteden otomatik olarak
        türetilmiştir; resmî bir gıda etiketi değildir.
        Hazır ürünlerin içeriği ve mutfaktaki çapraz bulaşma bu listeye dahil
        değildir. Ciddi bir gıda alerjiniz varsa yemeği tüketmeden önce mutlaka
        yemekhane yetkililerine danışın. Kaynak:{" "}
            <a
                href="https://yemekhane.cu.edu.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
            >
                yemekhane.cu.edu.tr
            </a>
        </p>
    )
}
