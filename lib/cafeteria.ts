export interface MealSlot {
    label: string
    /** Gün içindeki dakika (00.00 = 0) */
    start: number
    end: number
}

export interface MealPrice {
    label: string
    price: number
}

export interface CafeteriaHall {
    id: string
    name: string
    slots: MealSlot[]
    prices: MealPrice[]
    priceNote?: string
}

const at = (hour: number, minute = 0) => hour * 60 + minute

/** Şeridin kapsadığı servis günü */
export const SERVICE_DAY = { start: at(8), end: at(17) }

/** Kaynak: https://yemekhane.cu.edu.tr/ (2026 mali yılı ücretleri) */
export const CAFETERIA_HALLS: CafeteriaHall[] = [
    {
        id: "student",
        name: "Öğrenci Salonu",
        slots: [
            { label: "Sabah Çorbası", start: at(8), end: at(9) },
            { label: "Öğle Yemeği", start: at(10, 30), end: at(13, 30) },
            { label: "Akşam Yemeği", start: at(15, 30), end: at(17) },
        ],
        prices: [
            { label: "Öğrenci", price: 40 },
            { label: "Öğrenci (2. çekim)", price: 133 },
        ],
    },
    {
        id: "staff",
        name: "İdari ve Akademik Salon",
        slots: [{ label: "Öğle Yemeği", start: at(11, 30), end: at(13, 30) }],
        prices: [
            { label: "Ek gösterge 2.800'e kadar", price: 68 },
            { label: "Ek gösterge 4.200'e kadar", price: 86 },
            { label: "Ek gösterge 5.400'e kadar", price: 119 },
            { label: "Ek gösterge 5.400'ün üzeri", price: 130 },
            { label: "Sözleşmeli", price: 157 },
            { label: "İşçi*", price: 235 },
            { label: "Misafir", price: 235 },
        ],
        priceNote: "* İşçi ücreti, toplu iş sözleşmesindeki zam oranına göre güncellenecektir.",
    },
]

export function formatSlotTime(minutes: number): string {
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${pad(Math.floor(minutes / 60))}.${pad(minutes % 60)}`
}
