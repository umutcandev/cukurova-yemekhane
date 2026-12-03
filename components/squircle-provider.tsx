"use client"

import { useEffect } from "react"
import { startSquircles, stopSquircles } from "@/lib/squircle"

export function SquircleProvider() {
  useEffect(() => {
    startSquircles()
    return stopSquircles
  }, [])

  return null
}
