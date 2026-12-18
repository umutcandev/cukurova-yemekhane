import type { MenuData, DayMenu, Meal } from './types.js';
import { getMenuPage } from './menu-page.js';

export async function scrapeFullMonth(): Promise<MenuData> {
  console.log('📡 Yemekhane sitesinden veri çekiliyor...');

  const page = await getMenuPage({ signal: AbortSignal.timeout(30000) });

  console.log(`✅ Sayfa çekildi: ${page.days.length} menülü gün bulundu`);

  if (page.days.length === 0) {
    throw new Error('Menü sayfasında hiç gün bulunamadı');
  }

  const totalMeals = page.days.reduce((sum, d) => sum + d.meals.length, 0);
  if (totalMeals === 0) {
    throw new Error(
      `Menü sayfasında ${page.days.length} gün bulundu ama hiç yemek parse edilemedi — site yapısı değişmiş olabilir (lib/menu-page.ts selector'larını kontrol et)`
    );
  }
  
  const days: DayMenu[] = page.days.map((day) => ({
    ymk: 0,
    date: day.date,
    dayName: day.dayName,
    hasData: day.meals.length > 0,
    meals: day.meals.map(
      (meal): Meal => ({
        id: meal.id,
        name: meal.name,
        calories: meal.calories,
        category: 'ana_yemek',
        ...(meal.isOption ? { isOption: true } : {}),
      })
    ),
    totalCalories: day.totalCalories,
    totalCaloriesWithOption: day.totalCaloriesWithOption,
    calorieBasis: '100g',
  }));

  for (const { date, dayName } of page.weekdaysWithoutMenu) {
    days.push({ ymk: 0, date, dayName, hasData: false, meals: [], totalCalories: 0 });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  days.forEach((day, index) => {
    day.ymk = index + 1;
  });

  for (const day of days) {
    const optionCount = day.meals.filter((m) => m.isOption).length;
    if (day.hasData && optionCount !== 1) {
      console.warn(`⚠️  ${day.date}: ${optionCount} seçenek yemeği bulundu (beklenen 1)`);
    }
  }

  const today = new Date();
  const year = today.getFullYear();
  const monthNum = String(today.getMonth() + 1).padStart(2, '0');
  const dayNum = String(today.getDate()).padStart(2, '0');

  const scrapeDate = `${year}-${monthNum}-${dayNum}`;
  const scrapeDateFilename = `${year}${monthNum}${dayNum}`;
  const month = `${year}-${monthNum}`;

  const menuData: MenuData = {
    month,
    lastUpdated: new Date().toISOString(),
    scrapeDate,
    totalDays: days.length,
    days,
  };

  return { ...menuData, _filename: `menu-${month}-${scrapeDateFilename}.json` } as MenuData & { _filename: string };
}
