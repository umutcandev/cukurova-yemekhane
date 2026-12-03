import fs from 'fs';
import type { MenuData, Meal } from './types';
import { fetchMealDetail, MealNotFoundError } from './meal-detail';
import { computeMealAllergens, normalizeIngredient } from './allergens';

export interface EnrichmentReport {
    uniqueMeals: number;
    enriched: number;
    failed: string[];
    withoutIngredients: string[];
    notOnCurrentPage: string[];
    unknownIngredients: Map<string, string[]>;
}

export interface EnrichOptions {
    concurrency?: number;
    delayMs?: number;
    timeoutMs?: number;
    log?: (message: string) => void;
}

const DEFAULTS = {
    concurrency: 3,
    delayMs: 150,
    timeoutMs: 20000,
} as const;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function collectUniqueMeals(menuData: MenuData): Map<string, string> {
    const ids = new Map<string, string>();
    for (const day of menuData.days) {
        for (const meal of day.meals ?? []) {
            if (!ids.has(meal.id)) ids.set(meal.id, meal.name);
        }
    }
    return ids;
}

function collectMealRefs(menuData: MenuData): Map<string, Meal[]> {
    const refs = new Map<string, Meal[]>();
    for (const day of menuData.days) {
        for (const meal of day.meals ?? []) {
            const list = refs.get(meal.id);
            if (list) list.push(meal);
            else refs.set(meal.id, [meal]);
        }
    }
    return refs;
}

async function fetchWithRetry(id: string, name: string | undefined, timeoutMs: number) {
    try {
        return await fetchMealDetail(id, { signal: AbortSignal.timeout(timeoutMs), name });
    } catch (error) {
        if (error instanceof MealNotFoundError) throw error;
        await sleep(500);
        return await fetchMealDetail(id, { signal: AbortSignal.timeout(timeoutMs), name });
    }
}

export async function enrichMenuData(
    menuData: MenuData,
    options: EnrichOptions = {}
): Promise<EnrichmentReport> {
    const { concurrency, delayMs, timeoutMs } = { ...DEFAULTS, ...options };
    const log = options.log ?? console.log;

    const uniqueMeals = collectUniqueMeals(menuData);
    const mealRefs = collectMealRefs(menuData);
    const ids = [...uniqueMeals.keys()];

    const report: EnrichmentReport = {
        uniqueMeals: ids.length,
        enriched: 0,
        failed: [],
        withoutIngredients: [],
        notOnCurrentPage: [],
        unknownIngredients: new Map(),
    };

    log(`🧪 Alerjen zenginleştirmesi: ${ids.length} benzersiz yemek`);

    const enrichedAt = new Date().toISOString();

    for (let i = 0; i < ids.length; i += concurrency) {
        const batch = ids.slice(i, i + concurrency);

        await Promise.all(
            batch.map(async (id) => {
                const targets = mealRefs.get(id) ?? [];

                let detail;
                try {
                    detail = await fetchWithRetry(id, uniqueMeals.get(id), timeoutMs);
                } catch (error) {
                    if (error instanceof MealNotFoundError) {
                        report.notOnCurrentPage.push(id);
                        return;
                    }
                    report.failed.push(id);
                    for (const meal of targets) {
                        meal.enrichmentFailed = true;
                        meal.enrichedAt = enrichedAt;
                    }
                    return;
                }

                const names = detail.ingredients.map((ing) => ing.name);

                if (names.length === 0) {
                    report.withoutIngredients.push(id);
                }

                const { allergens, unmapped, dietFlags } = computeMealAllergens(names);

                for (const token of unmapped) {
                    const seen = report.unknownIngredients.get(token) ?? [];
                    const mealName = uniqueMeals.get(id) ?? `#${id}`;
                    if (!seen.includes(mealName)) seen.push(mealName);
                    report.unknownIngredients.set(token, seen);
                }

                for (const meal of targets) {
                    meal.allergens = allergens;
                    meal.unmappedIngredients = unmapped;
                    meal.dietFlags = dietFlags;
                    meal.enrichedAt = enrichedAt;
                    delete meal.enrichmentFailed;
                }

                report.enriched++;
            })
        );

        if (i + concurrency < ids.length) await sleep(delayMs);
    }

    return report;
}

export function printEnrichmentReport(
    report: EnrichmentReport,
    log: (message: string) => void = console.log
): void {
    log('');
    log('🧪 Alerjen zenginleştirme raporu:');
    log(`   - Benzersiz yemek: ${report.uniqueMeals}`);
    log(`   - Etiketlenen: ${report.enriched}`);
    log(`   - Malzeme listesi boş: ${report.withoutIngredients.length}` +
        (report.withoutIngredients.length
            ? ` (id: ${report.withoutIngredients.join(', ')})`
            : ''));
    if (report.notOnCurrentPage.length) {
        log(`   - Bu ayın menüsünde olmadığı için dokunulmayan: ${report.notOnCurrentPage.length}`);
    }
    log(`   - Çekilemeyen: ${report.failed.length}` +
        (report.failed.length ? ` (id: ${report.failed.join(', ')})` : ''));

    if (report.unknownIngredients.size === 0) {
        log('   - Bilinmeyen malzeme: yok ✅');
        return;
    }

    log('');
    log(`⚠️  SÖZLÜKTE OLMAYAN ${report.unknownIngredients.size} MALZEME BULUNDU`);
    log('   Bu malzemeleri içeren yemekler "eksik veri" olarak işaretlendi.');
    log('   lib/allergens.ts sözlüğüne eklenmeden alerjen bilgisi eksiktir:');
    for (const [token, meals] of report.unknownIngredients) {
        log(`   - ${token}  →  ${meals.join(', ')}`);
    }
}

export function unknownTokenList(report: EnrichmentReport): string[] {
    return [...report.unknownIngredients.keys()].map(normalizeIngredient);
}

export function emitCIAnnotations(report: EnrichmentReport): void {
    if (!process.env.GITHUB_ACTIONS) return;

    const tokens = [...report.unknownIngredients.entries()];
    if (tokens.length === 0) return;

    for (const [token, meals] of tokens) {
        console.log(
            `::warning title=Sözlükte olmayan malzeme::${token} — geçtiği yemekler: ${meals.join(', ')}`
        );
    }

    const summaryPath = process.env.GITHUB_STEP_SUMMARY;
    if (!summaryPath) return;

    const lines = [
        '### ⚠️ Alerjen sözlüğü eksik',
        '',
        `Yemekhane, \`lib/allergens.ts\` sözlüğünde bulunmayan **${tokens.length}** malzeme kullanıyor.`,
        'Bu malzemeleri içeren yemekler "eksik veri" olarak işaretlendi; alerjen bilgileri güvenilir değil.',
        '',
        '| Malzeme | Geçtiği yemekler |',
        '| --- | --- |',
        ...tokens.map(([token, meals]) => `| \`${token}\` | ${meals.join(', ')} |`),
        '',
    ];

    try {
        fs.appendFileSync(summaryPath, lines.join('\n'), 'utf-8');
    } catch {
    }
}
