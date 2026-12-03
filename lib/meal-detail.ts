import type { MealDetail } from './types';
import { findMeal, getMenuPage } from './menu-page';

export class MealNotFoundError extends Error {
    constructor(id: string, name?: string | null) {
        super(`Yemek bu ayın menüsünde bulunamadı: id=${id}${name ? `, ad="${name}"` : ''}`);
        this.name = 'MealNotFoundError';
    }
}

export async function fetchMealDetail(
    id: string,
    init?: { signal?: AbortSignal; name?: string | null }
): Promise<MealDetail> {
    const page = await getMenuPage({ signal: init?.signal });
    const meal = findMeal(page, id, init?.name);

    if (!meal) {
        throw new MealNotFoundError(id, init?.name);
    }

    return {
        id: meal.id,
        name: meal.name,
        calories: meal.calories,
        imageUrl: meal.imageUrl,
        ingredients: meal.ingredients,
        nutrition: meal.macrosPer100g,
    };
}
