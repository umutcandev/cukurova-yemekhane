"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/date-picker"
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerDescription,
    DrawerTrigger,
} from "@/components/ui/drawer"
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogTrigger,
} from "@/components/ui/dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import type { DateRange } from "react-day-picker"

interface MobileBottomNavProps {
    availableDates: Date[]
    currentDate: Date
    onDateRangeSelect: (range: DateRange | undefined) => void
    onPrevious: () => void
    onNext: () => void
    canGoPrevious: boolean
    canGoNext: boolean
    lastUpdated: string
    totalDays: number
}

export function MobileBottomNav({
    availableDates,
    currentDate,
    onDateRangeSelect,
    onPrevious,
    onNext,
    canGoPrevious,
    canGoNext,
    lastUpdated,
    totalDays,
}: MobileBottomNavProps) {
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined)
    const isMobile = useIsMobile()

    const handleShow = () => {
        onDateRangeSelect(dateRange)
        setDateRange(undefined)
        setIsDatePickerOpen(false)
    }

    const handleCancel = () => {
        setDateRange(undefined)
        setIsDatePickerOpen(false)
    }

    const formatCurrentDate = (date: Date): string => {
        return date.toLocaleDateString("tr-TR", {
            day: "numeric",
            month: "long",
            timeZone: "Europe/Istanbul",
        })
    }

    const formatLastUpdated = (dateString: string): string => {
        const updated = new Date(dateString)
        const dayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" })
        const now = Date.now()
        if (dayKey(updated) === dayKey(new Date(now))) return "Bugün"
        if (dayKey(updated) === dayKey(new Date(now - 86_400_000))) return "Dün"
        return updated.toLocaleDateString("tr-TR", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            timeZone: "Europe/Istanbul",
        })
    }

    return (
        <nav className="dark text-foreground fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border/40">
            <div className="bg-muted/20 border-b border-border/40">
                <div className="container mx-auto flex items-center justify-between px-4 py-1.5 text-xs text-muted-foreground">
                    <span>Son Güncelleme: <span className="tabular-nums text-foreground/80" suppressHydrationWarning>{formatLastUpdated(lastUpdated)}</span></span>
                    <span>Menüdeki Gün Sayısı: <span className="tabular-nums text-foreground/80">{totalDays}</span></span>
                </div>
            </div>

            <div className="container mx-auto flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={onPrevious}
                        disabled={!canGoPrevious}
                        className="rounded-lg"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>

                    <span className="text-sm font-medium text-foreground min-w-[70px] text-center">
                        {formatCurrentDate(currentDate)}
                    </span>

                    <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={onNext}
                        disabled={!canGoNext}
                        className="rounded-lg"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                {isMobile ? (
                    <Drawer open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                        <DrawerTrigger asChild>
                            <Button suppressHydrationWarning variant="outline" size="sm" className="rounded-lg gap-2">
                                <CalendarIcon className="h-4 w-4" />
                                <span className="text-xs">Tarih Seç</span>
                            </Button>
                        </DrawerTrigger>
                        <DrawerContent>
                            <DrawerHeader className="text-center">
                                <DrawerTitle className="text-lg">Tarih Seçin</DrawerTitle>
                                <DrawerDescription className="text-sm text-muted-foreground/80">
                                    Menüsünü görüntülemek istediğiniz günü veya tarih aralığını seçin.
                                </DrawerDescription>
                            </DrawerHeader>
                            <div className="flex-1 overflow-y-auto px-4">
                                <DatePicker
                                    availableDates={availableDates}
                                    dateRange={dateRange}
                                    onSelect={setDateRange}
                                />
                            </div>
                            <DrawerFooter>
                                <Button size="sm" onClick={handleShow} disabled={!dateRange?.from}>
                                    Göster
                                </Button>
                                <Button variant="outline" size="sm" onClick={handleCancel}>
                                    İptal
                                </Button>
                            </DrawerFooter>
                        </DrawerContent>
                    </Drawer>
                ) : (
                    <Dialog open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                        <DialogTrigger asChild>
                            <Button suppressHydrationWarning variant="outline" size="sm" className="rounded-lg gap-2">
                                <CalendarIcon className="h-4 w-4" />
                                <span className="text-xs">Tarih Seç</span>
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-sm">
                            <DialogHeader>
                                <DialogTitle>Tarih Seçin</DialogTitle>
                                <DialogDescription className="text-sm text-muted-foreground/80">
                                    Menüsünü görüntülemek istediğiniz günü veya tarih aralığını seçin.
                                </DialogDescription>
                            </DialogHeader>
                            <DatePicker
                                availableDates={availableDates}
                                dateRange={dateRange}
                                onSelect={setDateRange}
                            />
                            <DialogFooter>
                                <Button variant="outline" size="sm" onClick={handleCancel}>
                                    İptal
                                </Button>
                                <Button size="sm" onClick={handleShow} disabled={!dateRange?.from}>
                                    Göster
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </nav>
    )
}
