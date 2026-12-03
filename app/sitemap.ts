import type { MetadataRoute } from "next"
import { loadAllMenuData } from "@/lib/menu-loader"
import { INDEXABLE_ROUTES, absoluteUrl } from "@/lib/site"

export const dynamic = "force-dynamic"

async function homeLastModified(): Promise<Date> {
    try {
        const { lastUpdated } = await loadAllMenuData()
        const parsed = new Date(lastUpdated)
        if (!Number.isNaN(parsed.getTime())) return parsed
    } catch {
    }
    return new Date()
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const homeDate = await homeLastModified()

    return INDEXABLE_ROUTES.map((route) => ({
        url: absoluteUrl(route.path),
        lastModified: homeDate,
        changeFrequency: "daily" as const,
        priority: route.priority,
    }))
}
