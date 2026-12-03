export const SITE_URL = process.env.APP_URL || "https://www.cukurova.app";

export const SITE_NAME = "Yemekhane";

export const SITE_TITLE = "Çukurova Üniversitesi Yemekhane";

export const SITE_DESCRIPTION =
    "Çukurova Üniversitesi Merkezi Kafeterya'nın günlük yemek menüsü: yemekler, kalori değerleri, alerjen uyarıları ve favori bildirimleri.";

export const REPO_URL = "https://github.com/umutcandev/cukurova-yemekhane";

export const UPSTREAM_URL = "https://yemekhane.cu.edu.tr/";

export const CONTACT_EMAIL = "hi@umutcan.dev";

export const INDEXABLE_ROUTES = [
    { path: "/", title: "Günlük Menü", priority: 1 },
] as const;

export const LOGIN_REQUIRED_ROUTES = [
    { path: "/favorilerim", title: "Favorilerim" },
    { path: "/ayarlar", title: "Hesap Ayarları" },
] as const;

export function absoluteUrl(path: string): string {
    return new URL(path, SITE_URL).toString();
}

export function normalizePath(path: string | null | undefined): string {
    if (!path) return "/";
    const trimmed = path.replace(/\/+$/, "");
    return trimmed === "" ? "/" : trimmed;
}

export function hasMarkdownRendition(path: string): boolean {
    const normalized = normalizePath(path);
    return (
        INDEXABLE_ROUTES.some((route) => route.path === normalized) ||
        LOGIN_REQUIRED_ROUTES.some((route) => route.path === normalized)
    );
}
