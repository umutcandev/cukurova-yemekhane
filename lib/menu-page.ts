import * as cheerio from 'cheerio';
import type { Ingredient } from './types';
import { MENU_PAGE_URL, resolveMealImageUrl } from './upstream';

export interface ParsedMeal {
    id: string;
    name: string;
    calories: number;
    macrosPer100g: { protein: number | null; fat: number | null; carb: number | null };
    imageUrl: string | null;
    ingredients: Ingredient[];
    siteAllergenText: string | null;
    isOption: boolean;
}

export interface ParsedDay {
    date: string;
    dayName: string;
    meals: ParsedMeal[];
    totalCalories: number;
    totalCaloriesWithOption: number;
}

export interface ParsedMenuPage {
    days: ParsedDay[];
    weekdaysWithoutMenu: { date: string; dayName: string }[];
}

const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const MENU_MARKER = 'daily-menu-container';

export class MenuPageStructureError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'MenuPageStructureError';
    }
}

const TR_ASCII: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

export function mealSlug(name: string): string {
    return name
        .toLocaleLowerCase('tr-TR')
        .replace(/[çğıöşü]/g, (c) => TR_ASCII[c] ?? c)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function parseTrNumber(value: string | undefined): number | null {
    if (!value || value.trim() === '-') return null;
    const n = parseFloat(value.trim().replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
}

export function parseIngredientList(raw: string): Ingredient[] {
    const text = raw.replace(/\s+/g, ' ').trim();
    if (!text) return [];

    const parts = text.split(/\)\s*,\s*/);
    const ingredients: Ingredient[] = [];

    parts.forEach((part, index) => {
        const chunk = (index < parts.length - 1 ? `${part})` : part).trim();
        const match = chunk.match(/^(.*?)\s*\(\s*([\d.,]+)\s+([^()]+?)\s*\)$/);
        if (match) {
            const amount = parseTrNumber(match[2]);
            ingredients.push({
                name: match[1].trim(),
                amount: amount ?? 0,
                unit: match[3].trim().toLocaleUpperCase('tr-TR'),
            });
        } else if (chunk) {
            ingredients.push({ name: chunk, amount: 0, unit: '' });
        }
    });

    return ingredients.filter((ing) => ing.name);
}

export function parseMenuPage(html: string): ParsedMenuPage {
    if (!html.includes(MENU_MARKER)) {
        throw new MenuPageStructureError(
            'Menü sayfasında beklenen işaret yok — site yapısı değişmiş ya da hata/bakım sayfası döndü'
        );
    }

    const $ = cheerio.load(html);

    const sliderTotals = new Map<string, { main: number; withOption: number }>();
    $('#menuSlider').children().each((_, card) => {
        const text = $(card).text().replace(/\s+/g, ' ');
        const date = text.match(/(\d{2})\.(\d{2})\.(\d{4})/);
        const main = text.match(/ANA MENÜ\s*(\d+)/i);
        const withOption = text.match(/Seçenekli\s*(\d+)/i);
        if (date && main) {
            sliderTotals.set(`${date[3]}-${date[2]}-${date[1]}`, {
                main: parseInt(main[1], 10),
                withOption: withOption ? parseInt(withOption[1], 10) : parseInt(main[1], 10),
            });
        }
    });

    const calendarDates = new Set<string>();
    $('[id^="day-"]').each((_, el) => {
        const match = ($(el).attr('id') || '').match(/^day-(\d{4}-\d{2}-\d{2})$/);
        if (match) calendarDates.add(match[1]);
    });

    const days: ParsedDay[] = [];

    $('.daily-menu-container[id^="menu-"]').each((_, container) => {
        const $container = $(container);
        const date = ($container.attr('id') || '').replace(/^menu-/, '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
        calendarDates.delete(date);

        const subtitle = $container.find('p').first().text().trim();
        const dayName =
            subtitle.split(',')[1]?.trim() ||
            DAY_NAMES[new Date(`${date}T12:00:00Z`).getUTCDay()];

        const regular: ParsedMeal[] = [];
        const options: ParsedMeal[] = [];

        $container.find('[onclick^="openFoodModalFromEl"]').each((_, el) => {
            const $el = $(el);
            const name = ($el.attr('data-ad') || '').replace(/\s+/g, ' ').trim();
            if (!name) return;

            const isOption =
                $el.parent().children('p').filter((_, p) => /Seçenek/i.test($(p).text())).length > 0;

            const meal: ParsedMeal = {
                id: mealSlug(name),
                name,
                calories: parseInt($el.attr('data-kalori') || '0', 10) || 0,
                macrosPer100g: {
                    protein: parseTrNumber($el.attr('data-protein')),
                    fat: parseTrNumber($el.attr('data-yag')),
                    carb: parseTrNumber($el.attr('data-karb')),
                },
                imageUrl: resolveMealImageUrl($el.attr('data-gorsel')),
                ingredients: parseIngredientList($el.attr('data-malzemeler') || ''),
                siteAllergenText: ($el.attr('data-alerjen') || '').trim() || null,
                isOption,
            };

            (isOption ? options : regular).push(meal);
        });

        const meals = regular.length > 0
            ? [regular[0], ...options, ...regular.slice(1)]
            : options;

        const regularSum = regular.reduce((sum, m) => sum + m.calories, 0);
        const computedWithOption =
            regular.length > 0 && options.length > 0
                ? regularSum - regular[0].calories + options[0].calories
                : regularSum;
        const totals = sliderTotals.get(date) ?? { main: regularSum, withOption: computedWithOption };

        days.push({
            date,
            dayName,
            meals,
            totalCalories: totals.main,
            totalCaloriesWithOption: totals.withOption,
        });
    });

    const weekdaysWithoutMenu = [...calendarDates]
        .map((date) => ({ date, dow: new Date(`${date}T12:00:00Z`).getUTCDay() }))
        .filter(({ dow }) => dow !== 0 && dow !== 6)
        .map(({ date, dow }) => ({ date, dayName: DAY_NAMES[dow] }));

    days.sort((a, b) => a.date.localeCompare(b.date));
    return { days, weekdaysWithoutMenu };
}

export async function fetchMenuPageHtml(init?: { signal?: AbortSignal }): Promise<string> {
    const response = await fetch(MENU_PAGE_URL, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; cukurova-app/1.0; +https://cukurova.app)',
            Accept: 'text/html',
        },
        signal: init?.signal,
    });

    if (!response.ok) {
        throw new Error(`Yemekhane menü sayfası alınamadı: HTTP ${response.status}`);
    }

    return response.text();
}

const PAGE_TTL_MS = 5 * 60 * 1000;

let pageCache: { page: ParsedMenuPage; fetchedAt: number } | null = null;
let inFlight: Promise<ParsedMenuPage> | null = null;

export async function getMenuPage(init?: { signal?: AbortSignal }): Promise<ParsedMenuPage> {
    if (pageCache && Date.now() - pageCache.fetchedAt < PAGE_TTL_MS) {
        return pageCache.page;
    }

    if (!inFlight) {
        inFlight = fetchMenuPageHtml(init)
            .then((html) => {
                const page = parseMenuPage(html);
                pageCache = { page, fetchedAt: Date.now() };
                return page;
            })
            .finally(() => {
                inFlight = null;
            });
    }

    return inFlight;
}

export function uniqueMeals(page: ParsedMenuPage): Map<string, ParsedMeal> {
    const meals = new Map<string, ParsedMeal>();
    for (const day of page.days) {
        for (const meal of day.meals) {
            if (!meals.has(meal.id)) meals.set(meal.id, meal);
        }
    }
    return meals;
}

export function findMeal(
    page: ParsedMenuPage,
    id: string,
    name?: string | null
): ParsedMeal | null {
    const meals = uniqueMeals(page);
    return meals.get(id) ?? (name ? meals.get(mealSlug(name)) ?? null : null);
}
