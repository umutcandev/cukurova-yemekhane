import { NextRequest, NextResponse } from 'next/server';
import { getMealDetail } from '@/lib/meal-detail-cache';
import { MealNotFoundError } from '@/lib/meal-detail';

/**
 * Önbellek lib/meal-detail-cache.ts'te (15 dk taze + son bilinen iyi kayıt).
 *
 * Burada bir `export const revalidate` YOK ve olmamalı: route dinamik
 * (params + NextRequest) olduğu için Next onu yok sayardı — eskiden duran
 * `revalidate = 86400` satırı hiçbir şey yapmıyor, sadece okuyanı yanıltıyordu.
 * Tazelik politikası tek yerde, önbellek modülünde.
 */

const MAX_NAME_LENGTH = 200;

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const name = request.nextUrl.searchParams.get('name')?.slice(0, MAX_NAME_LENGTH) || null;

    try {
        const { detail, fetchedAt, stale } = await getMealDetail(id, name);

        // stale=true → veri son bilinen kayıttan geliyor; UI bunu etiketlemeli.
        return NextResponse.json({ ...detail, fetchedAt, stale });
    } catch (error) {
        if (error instanceof MealNotFoundError) {
            return NextResponse.json(
                { error: 'Meal not found in the current menu' },
                { status: 404 }
            );
        }
        console.error('Error scraping meal detail:', error);
        return NextResponse.json(
            { error: 'Failed to fetch meal detail' },
            { status: 500 }
        );
    }
}
