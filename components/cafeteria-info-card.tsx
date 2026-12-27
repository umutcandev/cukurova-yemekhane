"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Card } from "@/components/ui/card"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTurkeyMinutes } from "@/hooks/use-turkey-minutes"
import {
    CAFETERIA_HALLS,
    PRICE_YEAR,
    SERVICE_DAY,
    formatSlotTime,
    type CafeteriaHall,
    type MealSlot,
} from "@/lib/cafeteria"
import { cn } from "@/lib/utils"

const TRIGGER_CLASSES =
    "group flex items-center gap-1 rounded-sm text-sm font-medium text-foreground whitespace-nowrap cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"

const CHEVRON_CLASSES =
    "h-4 w-4 text-muted-foreground/70 transition-transform group-data-[state=open]:rotate-180"

const toPercent = (minutes: number) => `${(minutes / (SERVICE_DAY.end - SERVICE_DAY.start)) * 100}%`

function formatPriceRange({ prices }: CafeteriaHall) {
    // Öğrencide 2. çekim istisna; başlıkta standart ücret gösterilir.
    if (prices.length <= 2) return `₺${prices[0].price}`
    const values = prices.map(({ price }) => price)
    return `₺${Math.min(...values)}–${Math.max(...values)}`
}

function ServiceTimeline({ slots, now, closed }: { slots: MealSlot[]; now: number | null; closed: boolean }) {
    const isActive = (slot: MealSlot) => now !== null && now >= slot.start && now < slot.end
    const isServing = slots.some(isActive)
    const showMarker = now !== null && now >= SERVICE_DAY.start && now < SERVICE_DAY.end

    return (
        <div className={cn(closed && "opacity-20")} aria-hidden={closed || undefined}>
            <div aria-hidden="true" className="relative h-2 rounded-full bg-muted">
                {slots.map((slot) => (
                    <span
                        key={slot.start}
                        className={cn("absolute inset-y-0 rounded-full", isActive(slot) ? "bg-foreground" : "bg-foreground/25")}
                        style={{ left: toPercent(slot.start - SERVICE_DAY.start), width: toPercent(slot.end - slot.start) }}
                    />
                ))}
                {showMarker && (
                    <span
                        className={cn(
                            "absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full ring-2 ring-card",
                            isServing ? "bg-green-500" : "bg-muted-foreground"
                        )}
                        style={{ left: toPercent(now - SERVICE_DAY.start) }}
                    />
                )}
            </div>

            <ul className="relative mt-2 h-8 text-xs leading-4 max-[359px]:text-[11px]">
                {slots.map((slot) => {
                    const atStart = slot.start === SERVICE_DAY.start
                    const atEnd = slot.end === SERVICE_DAY.end
                    return (
                        <li
                            key={slot.start}
                            className={cn(
                                "absolute top-0 whitespace-nowrap",
                                atStart ? "left-0" : atEnd ? "right-0 text-right" : "-translate-x-1/2 text-center",
                                isActive(slot) ? "font-medium text-foreground" : "text-muted-foreground"
                            )}
                            style={atStart || atEnd ? undefined : { left: toPercent((slot.start + slot.end) / 2 - SERVICE_DAY.start) }}
                        >
                            <span className="block">{slot.label}</span>
                            <span className="block tabular-nums">
                                {formatSlotTime(slot.start)}–{formatSlotTime(slot.end)}
                            </span>
                            {isActive(slot) && <span className="sr-only">Şu an servis var</span>}
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

interface CafeteriaInfoCardProps {
    /** Görüntülenen gün bugünse şerit canlı saati gösterir. */
    isToday: boolean
    /** Görüntülenen günde servis yok. */
    closed: boolean
}

export function CafeteriaInfoCard({ isToday, closed }: CafeteriaInfoCardProps) {
    const [hallId, setHallId] = useState(CAFETERIA_HALLS[0].id)
    const minutes = useTurkeyMinutes()
    const hall = CAFETERIA_HALLS.find(({ id }) => id === hallId) ?? CAFETERIA_HALLS[0]

    return (
        <Card className="mt-4 gap-0 bg-card px-3 py-2.5" role="region" aria-label="Yemek saatleri ve ücretleri">
            <div className="mb-3 flex items-center justify-between gap-2">
                <DropdownMenu>
                    <DropdownMenuTrigger suppressHydrationWarning className={TRIGGER_CLASSES} title="Salon seç">
                        {hall.name}
                        <ChevronDown className={CHEVRON_CLASSES} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56">
                        <DropdownMenuLabel className="text-xs font-medium">Salon Seçin</DropdownMenuLabel>
                        <DropdownMenuRadioGroup value={hall.id} onValueChange={setHallId}>
                            {CAFETERIA_HALLS.map(({ id, name }) => (
                                <DropdownMenuRadioItem key={id} value={id} className="cursor-pointer text-xs text-foreground/80">
                                    {name}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Popover>
                    <PopoverTrigger suppressHydrationWarning className={cn(TRIGGER_CLASSES, "tabular-nums")} title="Yemek ücretleri">
                        {formatPriceRange(hall)}
                        <ChevronDown className={CHEVRON_CLASSES} />
                    </PopoverTrigger>
                    <PopoverContent
                        align="end"
                        collisionPadding={8}
                        aria-label={`${PRICE_YEAR} yemek ücretleri`}
                        className="max-h-(--radix-popover-content-available-height) w-60 overflow-y-auto rounded-[calc(var(--radius-sm)+5px)] p-1"
                    >
                        <p className="px-2 py-1.5 text-xs font-medium">{PRICE_YEAR} Yemek Ücretleri</p>
                        <dl>
                            {hall.prices.map(({ label, price }) => (
                                <div key={label} className="flex items-center justify-between gap-4 px-2 py-1.5 text-xs">
                                    <dt className="text-foreground/80">{label}</dt>
                                    <dd className="font-medium tabular-nums text-foreground">₺{price}</dd>
                                </div>
                            ))}
                        </dl>
                        {hall.priceNote && (
                            <p className="px-2 py-1.5 text-[12px] leading-tight text-muted-foreground/60">{hall.priceNote}</p>
                        )}
                    </PopoverContent>
                </Popover>
            </div>

            <ServiceTimeline slots={hall.slots} now={isToday && !closed ? minutes : null} closed={closed} />
        </Card>
    )
}
