"use client"

import { useEffect, useState } from "react"
import { getTurkeyMinutes } from "@/lib/date-utils"

const REFRESH_INTERVAL_MS = 15_000

/** Türkiye saatini dakika olarak döner; sunucuda ve ilk render'da null'dır. */
export function useTurkeyMinutes(): number | null {
    const [minutes, setMinutes] = useState<number | null>(null)

    useEffect(() => {
        const update = () => setMinutes(getTurkeyMinutes())
        update()

        const intervalId = setInterval(update, REFRESH_INTERVAL_MS)
        document.addEventListener("visibilitychange", update)

        return () => {
            clearInterval(intervalId)
            document.removeEventListener("visibilitychange", update)
        }
    }, [])

    return minutes
}
