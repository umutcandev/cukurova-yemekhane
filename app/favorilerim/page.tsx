"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useMenuData } from "@/components/menu-data-provider"
import { useRouter } from "next/navigation"
import { Bookmark, Trash2, ArrowLeft, Loader2, Eye, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { TablePagination } from "@/components/ui/table-pagination"
import { toast } from "sonner"
import { toTitleCase } from "@/lib/utils"
import { Header } from "@/components/header"
import { MealDetailModal } from "@/components/meal-detail-modal"

interface FavoriteItem {
    mealName: string
    mealId: string | null
}

export default function FavorilerimPage() {
    const { session, status } = useMenuData()
    const router = useRouter()
    const [favorites, setFavorites] = useState<FavoriteItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [selectedMeal, setSelectedMeal] = useState<{ id: string; name: string } | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(5)

    const totalPages = Math.max(1, Math.ceil(favorites.length / pageSize))
    const paginatedFavorites = favorites.slice(
        (currentPage - 1) * pageSize,
        (currentPage - 1) * pageSize + pageSize
    )

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages)
        }
    }, [currentPage, totalPages])

    useEffect(() => {
        if (session?.user) {
            fetchFavorites()
        }
    }, [session?.user])

    const fetchFavorites = async () => {
        try {
            setIsLoading(true)
            const res = await fetch("/api/favorites")
            if (res.ok) {
                const data = await res.json()
                setFavorites(data.favorites || [])
            }
        } catch (error) {
            console.error("Failed to fetch favorites:", error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleRemoveFavorite = async (mealName: string) => {
        setFavorites(prev => prev.filter(f => f.mealName !== mealName))

        try {
            const res = await fetch("/api/favorites", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mealName }),
            })

            if (res.ok) {
                toast.success(`${mealName} favorilerden çıkarıldı`, { duration: 2000 })
            } else {
                setFavorites(prev => [...prev, { mealName, mealId: null }])
                toast.error("Bir hata oluştu", { duration: 2000 })
            }
        } catch {
            setFavorites(prev => [...prev, { mealName, mealId: null }])
            toast.error("Bir hata oluştu", { duration: 2000 })
        }
    }

    const handleShowDetail = (fav: FavoriteItem) => {
        if (fav.mealId) {
            setSelectedMeal({ id: fav.mealId, name: fav.mealName })
        } else {
            const generatedId = fav.mealName.toLowerCase().replace(/\s+/g, "-")
            setSelectedMeal({ id: generatedId, name: fav.mealName })
        }
    }

    if (status === "loading" || (status === "authenticated" && isLoading)) {
        return (
            <main className="min-h-screen bg-background">
                <Header />
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            </main>
        )
    }

    return (
        <main className="min-h-screen bg-background">
            <Header />

            <div className="container mx-auto px-4 py-6 md:py-8 max-w-md">
                <div className="flex items-center gap-3 mb-6">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => router.push("/")}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-lg font-medium text-foreground">
                            Favorilerim
                        </h1>
                    </div>
                </div>

                <Card className="bg-card p-3 mb-4">
                    <div className="flex items-start gap-3">
                        <div className="p-1.5 rounded-md bg-muted/50 flex-shrink-0 mt-0.5">
                            <Settings className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs text-muted-foreground">
                                Favori e-posta gönderimi varsayılan olarak açıktır. Bu ayarı değiştirmek için{" "}
                                <Link
                                    href="/ayarlar"
                                    className="text-foreground font-medium underline underline-offset-2 hover:text-primary"
                                >
                                    Hesap Ayarları
                                </Link>
                                {" "}sayfasını ziyaret edin.
                            </p>
                        </div>
                    </div>
                </Card>

                {favorites.length === 0 ? (
                    <Card className="bg-card p-8 text-center">
                        <Bookmark className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">
                            Henüz favori yemeğiniz yok. Hemen favori yemeğinizi ekleyin!
                        </p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 text-xs"
                            onClick={() => router.push("/")}
                        >
                            Menüye Dön
                        </Button>
                    </Card>
                ) : (
                    <div className="space-y-2">
                        {paginatedFavorites.map((fav) => (
                            <Card
                                key={fav.mealName}
                                className="bg-card px-3 py-2.5 flex flex-row items-center justify-between gap-3"
                            >
                                <span className="text-sm font-medium text-foreground truncate min-w-0">
                                    {toTitleCase(fav.mealName)}
                                </span>
                                <div className="flex items-center gap-0.5 flex-shrink-0">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                        onClick={() => handleShowDetail(fav)}
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                        onClick={() => handleRemoveFavorite(fav.mealName)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </Card>
                        ))}

                        {favorites.length > 0 && (
                            <TablePagination
                                page={currentPage}
                                pageSize={pageSize}
                                totalItems={favorites.length}
                                onPageChange={setCurrentPage}
                                onPageSizeChange={(size) => {
                                    setPageSize(size)
                                    setCurrentPage(1)
                                }}
                                pageSizeOptions={[5, 10, 20, 30]}
                                className="pt-2"
                            />
                        )}
                    </div>
                )}
            </div>

            {selectedMeal && (
                <MealDetailModal
                    mealId={selectedMeal.id}
                    mealName={selectedMeal.name}
                    mealCalories={0}
                    open={!!selectedMeal}
                    onOpenChange={(open) => {
                        if (!open) setSelectedMeal(null)
                    }}
                />
            )}
        </main>
    )
}

