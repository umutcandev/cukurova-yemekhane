
export const UPSTREAM_ORIGIN = (
    process.env.YEMEKHANE_ORIGIN || 'https://yemekhane.cu.edu.tr'
).replace(/\/+$/, '');

const IS_PROXIED = Boolean(process.env.YEMEKHANE_ORIGIN);

export const MENU_PAGE_URL = `${UPSTREAM_ORIGIN}/`;

const IMAGE_ORIGIN = 'https://yemekhaneyonetim.cu.edu.tr';
const IMAGE_PATH = /\/static\/yemekler\/([\w.\-]+\.(?:png|jpe?g|webp|gif))$/i;
const PLACEHOLDER_IMAGE = /^resimyok\./i;

export function resolveMealImageUrl(siteUrl: string | undefined): string | null {
    const match = siteUrl?.trim().match(IMAGE_PATH);
    if (!match || PLACEHOLDER_IMAGE.test(match[1])) return null;
    return IS_PROXIED
        ? `${UPSTREAM_ORIGIN}/yemekler/${match[1]}`
        : `${IMAGE_ORIGIN}/static/yemekler/${match[1]}`;
}
