import { NextRequest, NextResponse } from "next/server";
import { count, inArray, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/index";
import { comments, menuReactions } from "@/lib/db/schema";
import { MENU_STATS_MAX_DATES as MAX_DATES, type MenuStats } from "@/lib/menu-stats";
import { checkRateLimit, isValidDateFormat, rateLimitIdentity } from "@/lib/rate-limiter";

const RATE_LIMIT = 30;

// GET /api/menu-stats?dates=2026-12-01,2026-12-02
// Seçili günlerin yorum ve beğeni sayılarını tek istekte döndürür; gün başına
// ayrı istek atmak çok günlü seçimde rate limit'e takılıyordu.
export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        const limit = await checkRateLimit(
            rateLimitIdentity(request.headers, session?.user?.id),
            { prefix: "menu-stats", maxRequests: RATE_LIMIT }
        );
        if (!limit.allowed) {
            return NextResponse.json(
                { error: "Çok fazla istek gönderdiniz. Lütfen bekleyin." },
                { status: 429 }
            );
        }

        const dates = [
            ...new Set(
                (request.nextUrl.searchParams.get("dates") ?? "")
                    .split(",")
                    .map((d) => d.trim())
                    .filter(Boolean)
            ),
        ];

        if (dates.length === 0 || dates.length > MAX_DATES || !dates.every(isValidDateFormat)) {
            return NextResponse.json(
                { error: `1-${MAX_DATES} arası geçerli tarih (YYYY-MM-DD) gönderin.` },
                { status: 400 }
            );
        }

        const [commentRows, reactionRows] = await Promise.all([
            db
                .select({ menuDate: comments.menuDate, total: count() })
                .from(comments)
                .where(inArray(comments.menuDate, dates))
                .groupBy(comments.menuDate),
            db
                .select({
                    menuDate: menuReactions.menuDate,
                    likes: sql<number>`${menuReactions.likeCount} + COALESCE(${menuReactions.legacyLikeCount}, 0)`,
                    dislikes: sql<number>`${menuReactions.dislikeCount} + COALESCE(${menuReactions.legacyDislikeCount}, 0)`,
                })
                .from(menuReactions)
                .where(inArray(menuReactions.menuDate, dates)),
        ]);

        const stats: Record<string, MenuStats> = {};
        for (const date of dates) {
            stats[date] = { comments: 0, likes: 0, dislikes: 0 };
        }
        for (const row of commentRows) {
            stats[row.menuDate].comments = Number(row.total);
        }
        for (const row of reactionRows) {
            stats[row.menuDate].likes = Number(row.likes);
            stats[row.menuDate].dislikes = Number(row.dislikes);
        }

        return NextResponse.json({ stats });
    } catch (error) {
        console.error("Menu stats error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
