import { loadAllMenuData } from "@/lib/menu-loader"
import { getTurkeyDate } from "@/lib/date-utils"
import { formatMenuMarkdown } from "@/lib/agent-content"
import {
    MARKDOWN_HEADERS,
    MARKDOWN_PATH_HEADER,
    formatNotFoundMarkdown,
} from "@/lib/markdown-response"
import { LOGIN_REQUIRED_ROUTES, SITE_TITLE, absoluteUrl, normalizePath } from "@/lib/site"

export const dynamic = "force-dynamic"

const LOGIN_REQUIRED = new Map<string, string>(
    LOGIN_REQUIRED_ROUTES.map((route) => [route.path, route.title])
)

async function menuMarkdown(): Promise<string> {
    try {
        const menuData = await loadAllMenuData()
        return formatMenuMarkdown(menuData.days, getTurkeyDate())
    } catch {
        return `# ${SITE_TITLE}\n\nMenü verisi şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.`
    }
}

function loginRequiredMarkdown(title: string): string {
    return `# ${title}

Bu sayfa Google ile giriş yapmayı gerektirir ve içeriği kullanıcıya özeldir;
makine okunur bir karşılığı sunulmaz.

- [Günlük menü](${absoluteUrl("/")})
`
}

export async function GET(request: Request) {
    const path = normalizePath(
        request.headers.get(MARKDOWN_PATH_HEADER) ??
            new URL(request.url).searchParams.get("path")
    )

    if (path === "/") {
        return new Response(await menuMarkdown(), { headers: MARKDOWN_HEADERS })
    }

    const loginRequiredTitle = LOGIN_REQUIRED.get(path)
    if (loginRequiredTitle) {
        return new Response(loginRequiredMarkdown(loginRequiredTitle), {
            headers: MARKDOWN_HEADERS,
        })
    }

    return new Response(formatNotFoundMarkdown(), { status: 404, headers: MARKDOWN_HEADERS })
}
