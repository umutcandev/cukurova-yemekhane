"use client"

import { useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Download, Share2, Loader2 } from "lucide-react"
import { toPng } from "html-to-image"
import { getMealRole } from "@/lib/meal-role"
import { getDayCalorieLevel } from "@/lib/calorie-level"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"

interface Meal {
    id: string
    name: string
    calories: number
    isOption?: boolean
}

interface MenuDay {
    ymk: number
    date: string
    meals: Meal[]
    totalCalories: number
    calorieBasis?: "100g"
}

interface MenuShareBarProps {
    day: MenuDay
}

function formatDateForShare(dateString: string) {
    const date = new Date(dateString)
    return date.toLocaleDateString("tr-TR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Europe/Istanbul",
    })
}

function ShareableMenuTemplate({ day, templateRef }: { day: MenuDay; templateRef: React.RefObject<HTMLDivElement | null> }) {
    const formattedDate = formatDateForShare(day.date)

    const calorieColors = { low: "#22c55e", mid: "#f59e0b", high: "#ef4444" } as const

    return (
        <div
            aria-hidden="true"
            style={{
                position: "fixed",
                left: 0,
                top: 0,
                width: "1px",
                height: "1px",
                overflow: "hidden",
                clip: "rect(0, 0, 0, 0)",
                whiteSpace: "nowrap",
                border: 0,
            }}
        >
            <div
                ref={templateRef}
                style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: "420px",
                    fontFamily: "var(--font-allo), ui-sans-serif, system-ui, sans-serif",
                    background: "#0a0a0a",
                    borderRadius: "16px",
                    padding: "28px",
                    color: "#fafafa",
                }}
            >
                <div style={{ textAlign: "center", marginBottom: "24px" }}>
                    <div style={{
                        fontSize: "22px",
                        fontWeight: "500",
                        color: "#fafafa",
                        letterSpacing: "-0.025em",
                        marginBottom: "6px"
                    }}>
                        Çukurova Yemekhane'de Bugün
                    </div>
                    <div style={{
                        fontSize: "13px",
                        color: "#a1a1aa",
                        fontWeight: "500"
                    }}>
                        {formattedDate}
                    </div>
                </div>

                <div style={{
                    borderRadius: "12px",
                    overflow: "hidden",
                    border: "1px solid #27272a",
                    marginBottom: "20px",
                }}>
                    <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "12px 16px",
                        background: "#121212",
                        borderBottom: "1px solid #27272a",
                    }}>
                        <span style={{
                            fontSize: "12px",
                            fontWeight: "500",
                            color: "#71717a",
                            textTransform: "uppercase",
                            letterSpacing: "0.05em"
                        }}>
                            Yemek
                        </span>
                        <span style={{
                            fontSize: "12px",
                            fontWeight: "500",
                            color: "#71717a",
                            textTransform: "uppercase",
                            letterSpacing: "0.05em"
                        }}>
                            Kalori
                        </span>
                    </div>

                    {day.meals.map((meal, idx) => (
                        <div
                            key={idx}
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: "14px 16px",
                                background: idx % 2 === 0 ? "#0a0a0a" : "#101010",
                                borderBottom: idx < day.meals.length - 1 ? "1px solid #27272a" : "none"
                            }}
                        >
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                maxWidth: "260px"
                            }}>
                                <span style={{
                                    fontSize: "14px",
                                    fontWeight: "500",
                                    color: "#fafafa",
                                }}>
                                    {meal.name}
                                </span>
                                {getMealRole(day.meals, idx) === "main" && (
                                    <span style={{
                                        fontSize: "10px",
                                        fontWeight: "500",
                                        color: "#a1a1aa",
                                        background: "#27272a",
                                        borderRadius: "6px",
                                        padding: "2px 8px",
                                        whiteSpace: "nowrap",
                                    }}>
                                        Ana Yemek
                                    </span>
                                )}
                                {getMealRole(day.meals, idx) === "option" && (
                                    <span style={{
                                        fontSize: "10px",
                                        fontWeight: "500",
                                        color: "#a1a1aa",
                                        background: "#27272a",
                                        borderRadius: "6px",
                                        padding: "2px 8px",
                                        whiteSpace: "nowrap",
                                    }}>
                                        Seçenek
                                    </span>
                                )}
                            </div>
                            <span style={{
                                fontSize: "13px",
                                color: "#a1a1aa",
                                fontVariantNumeric: "tabular-nums",
                                fontWeight: "500"
                            }}>
                                {meal.calories} kcal
                            </span>
                        </div>
                    ))}
                </div>

                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingTop: "16px",
                    borderTop: "1px solid #27272a"
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            background: calorieColors[getDayCalorieLevel(day.totalCalories, day.calorieBasis)]
                        }} />
                        <span style={{
                            fontSize: "14px",
                            fontWeight: "500",
                            color: "#fafafa"
                        }}>
                            Toplam: {day.totalCalories} kcal
                        </span>
                    </div>
                    <div style={{
                        fontSize: "12px",
                        color: "#71717a",
                        fontWeight: "500"
                    }}>
                        www.cukurova.app
                    </div>
                </div>
            </div>
        </div>
    )
}

interface ShareDialogProps {
    isOpen: boolean
    onOpenChange: (open: boolean) => void
    isGenerating: boolean
    generatedImage: string | null
    copied: boolean
    onDownload: () => void
    onCopyLink: () => void
    onNativeShare: () => void
}

function ShareDialog({
    isOpen,
    onOpenChange,
    isGenerating,
    generatedImage,
    copied,
    onDownload,
    onCopyLink,
    onNativeShare,
}: ShareDialogProps) {
    const isImageReady = !isGenerating && generatedImage !== null

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        Menüyü Paylaş
                    </DialogTitle>
                    <DialogDescription>
                        Menü görselini indir veya arkadaşlarınla paylaş.
                    </DialogDescription>
                </DialogHeader>

                <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-muted/50 border border-border/40">
                    {isGenerating ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">Görsel oluşturuluyor...</p>
                        </div>
                    ) : generatedImage ? (
                        <img
                            src={generatedImage}
                            alt="Menü Görseli"
                            className="w-full h-full object-contain"
                        />
                    ) : null}
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={onDownload}
                        disabled={!isImageReady}
                    >
                        <Download className="h-4 w-4" />
                        Görseli İndir
                    </Button>
                    <Button
                        size="sm"
                        className="gap-2"
                        onClick={onNativeShare}
                        disabled={!isImageReady}
                    >
                        <Share2 className="h-4 w-4" />
                        Paylaş
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function MenuShareButton({ day }: MenuShareBarProps) {
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [generatedImage, setGeneratedImage] = useState<string | null>(null)
    const [copied, setCopied] = useState(false)
    const templateRef = useRef<HTMLDivElement>(null)

    const generateImage = useCallback(async () => {
        if (!templateRef.current) return

        setIsGenerating(true)
        setGeneratedImage(null)

        try {
            await new Promise(resolve => setTimeout(resolve, 100))

            const dataUrl = await toPng(templateRef.current, {
                quality: 1,
                pixelRatio: 2,
                backgroundColor: "#101010",
            })

            await new Promise(resolve => setTimeout(resolve, 300))

            setGeneratedImage(dataUrl)
        } catch (error) {
            console.error("Image generation failed:", error)
        } finally {
            setIsGenerating(false)
        }
    }, [])

    const handleShareClick = useCallback(() => {
        setIsDialogOpen(true)
        generateImage()
    }, [generateImage])

    const handleDownload = useCallback(() => {
        if (!generatedImage) return

        const link = document.createElement("a")
        link.download = `cukurova-menu-${day.date}.png`
        link.href = generatedImage
        link.click()
    }, [generatedImage, day.date])

    const handleCopyLink = useCallback(async () => {
        const textToCopy = "https://www.cukurova.app"

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(textToCopy)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
                return
            }
        } catch (error) {
            console.warn("Clipboard API failed, trying fallback:", error)
        }

        try {
            const textArea = document.createElement("textarea")
            textArea.value = textToCopy
            textArea.style.position = "fixed"
            textArea.style.left = "-999999px"
            textArea.style.top = "-999999px"
            document.body.appendChild(textArea)
            textArea.focus()
            textArea.select()

            const successful = document.execCommand('copy')
            document.body.removeChild(textArea)

            if (successful) {
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            } else {
                console.error("Fallback copy failed")
            }
        } catch (error) {
            console.error("All copy methods failed:", error)
        }
    }, [])

    const handleNativeShare = useCallback(async () => {
        if (!generatedImage) return

        try {
            if (!navigator.share) {
                console.warn("Share API not available, falling back to download")
                handleDownload()
                return
            }

            const response = await fetch(generatedImage)
            const blob = await response.blob()
            const file = new File([blob], `cukurova-menu-${day.date}.png`, { type: "image/png" })

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title: "Çukurova Yemekhane Menüsü",
                    text: `${formatDateForShare(day.date)} menüsüne göz at! Menüyü daha detaylı incelemek için cukurova.app ziyaret etmeyi unutma.`,
                    files: [file],
                })
            } else {
                await navigator.share({
                    title: "Çukurova Yemekhane Menüsü",
                    text: `${formatDateForShare(day.date)} menüsüne göz at! https://www.cukurova.app`,
                })
            }
        } catch (error) {
            if ((error as Error).name !== "AbortError") {
                console.error("Share failed, falling back to download:", error)
                handleDownload()
            }
        }
    }, [generatedImage, day.date, handleDownload])

    return (
        <>
            <ShareableMenuTemplate day={day} templateRef={templateRef} />

            <Button
                suppressHydrationWarning
                size="sm"
                variant="outline"
                onClick={handleShareClick}
                className="h-7 text-xs gap-1.5 px-2.5 border-border/40 transition-colors"
                title="Paylaş"
            >
                <Share2 className="w-3.5 h-3.5" />
                <span className="font-medium">Paylaş</span>
            </Button>

            <ShareDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                isGenerating={isGenerating}
                generatedImage={generatedImage}
                copied={copied}
                onDownload={handleDownload}
                onCopyLink={handleCopyLink}
                onNativeShare={handleNativeShare}
            />
        </>
    )
}
