"use client"

import { Suspense, useState, useEffect, useCallback } from "react"
import type { ReadonlyURLSearchParams } from "next/navigation"
import { MealDetailModal } from "@/components/meal-detail-modal"
import { MobileBottomNav } from "@/components/mobile-bottom-nav"
import { MenuCard } from "@/components/menu-card"
import { Header } from "@/components/header"
import { MenuDataProvider } from "@/components/menu-data-provider"
import { SearchParamsSync } from "@/components/search-params-sync"
import { getTurkeyDate } from "@/lib/date-utils"
import { useDayChange } from "@/hooks/use-day-change"
import { X } from "lucide-react"
import { DehostLogo } from "@/components/dehost-logo"

import type { DateRange } from "react-day-picker"
import type { MenuData } from "@/lib/types"

export default function MenuPage({ menuData }: { menuData: MenuData }) {
    const initialDate = getTurkeyDate()

    const [augmentedDays] = useState(() => {
        if (menuData.days.length === 0) return menuData.days

        const existingDates = new Set(menuData.days.map((day) => day.date))
        const syntheticDays: typeof menuData.days = []

        const firstDate = menuData.days[0].date
        const lastDate = menuData.days[menuData.days.length - 1].date
        const current = new Date(firstDate + "T00:00:00")
        const end = new Date(lastDate + "T00:00:00")

        while (current <= end) {
            const dateStr = current.toISOString().split("T")[0]
            if (!existingDates.has(dateStr)) {
                syntheticDays.push({
                    ymk: 0,
                    date: dateStr,
                    dayName: current.toLocaleDateString("tr-TR", {
                        weekday: "long",
                        timeZone: "Europe/Istanbul",
                    }),
                    hasData: false,
                    meals: [],
                    totalCalories: 0,
                })
            }
            current.setDate(current.getDate() + 1)
        }

        if (!existingDates.has(initialDate) && (initialDate < firstDate || initialDate > lastDate)) {
            syntheticDays.push({
                ymk: 0,
                date: initialDate,
                dayName: new Date(initialDate + "T00:00:00").toLocaleDateString("tr-TR", {
                    weekday: "long",
                    timeZone: "Europe/Istanbul",
                }),
                hasData: false,
                meals: [],
                totalCalories: 0,
            })
        }

        if (syntheticDays.length === 0) return menuData.days

        const days = [...menuData.days, ...syntheticDays]
        days.sort((a, b) => a.date.localeCompare(b.date))
        return days
    })

    const effectiveMenuData = { ...menuData, days: augmentedDays }

    useDayChange()

    const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>(undefined)
    const [selectedMeal, setSelectedMeal] = useState<{ id: string; name: string; calories: number } | null>(null)
    const [showNotice, setShowNotice] = useState(false)

    useEffect(() => {
        const hiddenUntil = localStorage.getItem('hide-github-notice-until')
        if (!hiddenUntil || new Date().getTime() > parseInt(hiddenUntil)) {
            setShowNotice(true)
        }
    }, [])

    const handleDismissNotice = () => {
        setShowNotice(false)
        const thirtyDaysFromNow = new Date().getTime() + 30 * 24 * 60 * 60 * 1000
        localStorage.setItem('hide-github-notice-until', thirtyDaysFromNow.toString())
    }

    const findInitialDateIndex = (): number => {
        const today = initialDate

        const todayIndex = effectiveMenuData.days.findIndex((day) => day.date === today)
        if (todayIndex !== -1) return todayIndex

        const futureIndex = effectiveMenuData.days.findIndex((day) => day.date > today)
        if (futureIndex !== -1) return futureIndex

        return effectiveMenuData.days.length - 1
    }

    const [mobileSelectedDateIndex, setMobileSelectedDateIndex] = useState<number>(findInitialDateIndex())

    const [autoOpenCommentsDate, setAutoOpenCommentsDate] = useState<string | null>(null)
    const handleCommentsOpened = useCallback(() => setAutoOpenCommentsDate(null), [])
    const handleSearchParams = useCallback(
        (searchParams: ReadonlyURLSearchParams) => {
            const dateParam = searchParams.get("date")
            if (!dateParam) return

            const targetIndex = effectiveMenuData.days.findIndex((day) => day.date === dateParam)
            if (targetIndex !== -1) {
                setMobileSelectedDateIndex(targetIndex)
                setSelectedDateRange(undefined)
            }
            if (searchParams.get("openComments")) {
                setAutoOpenCommentsDate(dateParam)
            }
        },
        [effectiveMenuData.days]
    )

    const today = initialDate

    const todayMenu = effectiveMenuData.days.find((day) => day.date === today)

    const availableDates = effectiveMenuData.days.map((day) => {
        const [year, month, dayNum] = day.date.split("-").map(Number)
        return new Date(year, month - 1, dayNum)
    })

    const selectedDateMenus = selectedDateRange?.from
        ? effectiveMenuData.days.filter((day) => {
            const dayDateStr = day.date
            const fromDate = selectedDateRange.from!
            const fromStr = `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, '0')}-${String(fromDate.getDate()).padStart(2, '0')}`
            const toDate = selectedDateRange.to || selectedDateRange.from!
            const toStr = `${toDate.getFullYear()}-${String(toDate.getMonth() + 1).padStart(2, '0')}-${String(toDate.getDate()).padStart(2, '0')}`
            return dayDateStr >= fromStr && dayDateStr <= toStr
        })
        : []

    const handleDateRangeSelect = (range: DateRange | undefined) => {
        setSelectedDateRange(range)
    }

    const handleCancel = () => {
        setSelectedDateRange(undefined)
    }

    const handleMealClick = (mealId: string, mealName: string, mealCalories: number) => {
        setSelectedMeal({ id: mealId, name: mealName, calories: mealCalories })
    }

    const handleModalClose = () => {
        setSelectedMeal(null)
    }

    const handleMobileDateRangeSelect = (range: DateRange | undefined) => {
        if (range?.from) {
            const index = availableDates.findIndex(
                (d) => d.toISOString().split("T")[0] === range.from!.toISOString().split("T")[0]
            )
            if (index !== -1) {
                setMobileSelectedDateIndex(index)
            }
            setSelectedDateRange(range)
        }
    }

    const handleMobilePrevious = () => {
        if (mobileSelectedDateIndex > 0) {
            setMobileSelectedDateIndex(mobileSelectedDateIndex - 1)
            setSelectedDateRange(undefined)
        }
    }

    const handleMobileNext = () => {
        if (mobileSelectedDateIndex < availableDates.length - 1) {
            setMobileSelectedDateIndex(mobileSelectedDateIndex + 1)
            setSelectedDateRange(undefined)
        }
    }

    const mobileCurrentDate = availableDates[mobileSelectedDateIndex]
    const mobileCurrentMenu = effectiveMenuData.days[mobileSelectedDateIndex]

    return (
        <main className="relative min-h-screen bg-background pb-20 md:pb-8">
            <Suspense fallback={null}>
                <SearchParamsSync onChange={handleSearchParams} />
            </Suspense>

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[28rem] w-full bg-[url('/Halftone-Dots-forlight.png')] bg-[length:100%_auto] bg-bottom bg-no-repeat opacity-20 md:hidden dark:bg-[url('/Halftone-Dots-fordark.png')]"
                style={{
                    maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 100%)',
                    WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 100%)',
                }}
            />

            <div className="relative">
                <Header />

                <div className="container mx-auto px-4 py-6 md:py-8">

                    <h1 className="sr-only">
                        Çukurova Üniversitesi Yemekhane Günlük Menüsü
                    </h1>

                    {showNotice && (
                        <div className="max-w-md mx-auto mb-4 relative">
                            <button
                                onClick={handleDismissNotice}
                                className="absolute top-1 right-1 text-muted-foreground/60 hover:text-foreground transition-colors p-1.5 rounded-sm hover:bg-muted/50"
                                aria-label="Kapat"
                            >
                                <X className="w-3 h-3" />
                            </button>
                            <div className="flex items-center gap-3 border border-dashed border-border rounded-lg pl-3 pr-7 py-2.5 text-xs text-muted-foreground/80 bg-muted/20">
                                <a
                                    href="https://dehost.com.tr/?utm_source=cukurova-yemekhane&utm_medium=sponsor&utm_campaign=notice_banner"
                                    title="dehost"
                                    target="_blank"
                                    rel="sponsored noopener noreferrer"
                                    className="shrink-0 flex flex-col items-start gap-[3px] text-foreground/80 hover:text-foreground transition-colors"
                                >
                                    <span className="text-[6.5px] leading-none font-medium tracking-[0.14em] text-muted-foreground/70">SPONSORLU</span>
                                    <DehostLogo className="h-4 w-auto" />
                                </a>
                                <span aria-hidden className="h-6 w-px shrink-0 bg-border" />
                                <p className="leading-snug">
                                    Bu proje üniversiteden bağımsız, gönüllü ve <a href="https://github.com/umutcandev/cukurova-yemekhane" title="Çukurova Yemekhane GitHub" target="_blank" rel="noopener noreferrer nofollow" style={{ textDecoration: "underline" }}>açık kaynak</a> bir projedir.
                                </p>
                            </div>
                        </div>
                    )}

                    <MenuDataProvider>
                        <section className="max-w-md mx-auto">

                            {selectedDateRange?.from && selectedDateMenus.length > 0 ? (
                                <div className="grid gap-4">
                                    {selectedDateMenus.map((day, index) => (
                                        <MenuCard key={day.date} day={day} onMealClick={handleMealClick} autoOpenComments={autoOpenCommentsDate === day.date} onCommentsOpened={handleCommentsOpened} allowAllergenNudge={index === 0} />
                                    ))}
                                </div>
                            ) : mobileCurrentMenu ? (
                                <div className="max-w-md mx-auto">
                                    <MenuCard day={mobileCurrentMenu} onMealClick={handleMealClick} autoOpenComments={autoOpenCommentsDate === mobileCurrentMenu.date} onCommentsOpened={handleCommentsOpened} allowAllergenNudge />
                                </div>
                            ) : null}

                        </section>
                    </MenuDataProvider>
                </div>
            </div>

            <MobileBottomNav
                availableDates={availableDates}
                currentDate={mobileCurrentDate}
                onDateRangeSelect={handleMobileDateRangeSelect}
                onPrevious={handleMobilePrevious}
                onNext={handleMobileNext}
                canGoPrevious={mobileSelectedDateIndex > 0}
                canGoNext={mobileSelectedDateIndex < availableDates.length - 1}
                lastUpdated={menuData.lastUpdated}
                totalDays={menuData.totalDays}
            />

            {selectedMeal && (
                <MealDetailModal
                    mealId={selectedMeal.id}
                    mealName={selectedMeal.name}
                    mealCalories={selectedMeal.calories}
                    open={!!selectedMeal}
                    onOpenChange={handleModalClose}
                />
            )}
        </main>
    )
}
