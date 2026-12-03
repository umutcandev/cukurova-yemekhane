export interface MenuStats {
    comments: number;
    likes: number;
    dislikes: number;
}

/** Bir ayın tamamı + komşu ay taşması; daha büyük istek gerçek bir kullanım değil */
export const MENU_STATS_MAX_DATES = 62;
