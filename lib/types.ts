import type { AllergenHit } from './allergens';

export interface MenuData {
  month: string;
  lastUpdated: string;
  scrapeDate: string;
  totalDays: number;
  days: DayMenu[];
}

export interface DayMenu {
  ymk: number;
  date: string;
  dayName: string;
  hasData: boolean;
  meals: Meal[];
  totalCalories: number;
  calorieBasis?: "100g";
  totalCaloriesWithOption?: number;
}

export interface Meal {
  id: string;
  name: string;
  calories: number;
  category: MealCategory;
  isOption?: boolean;

  allergens?: AllergenHit[];
  unmappedIngredients?: string[];
  dietFlags?: { hasMeat: boolean; hasAnimalProduct: boolean };
  enrichedAt?: string;
  enrichmentFailed?: boolean;
}

export type MealCategory =
  | "ana_yemek"
  | "yan_yemek"
  | "corba"
  | "yan_urun"
  | "tatli"
  | "icecek";

export interface MealDetail {
  id: string;
  name: string;
  calories: number;
  imageUrl: string | null;
  ingredients: Ingredient[];
}

export interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

