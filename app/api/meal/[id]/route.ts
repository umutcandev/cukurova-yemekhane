import { NextRequest, NextResponse } from 'next/server';
import { getMealDetail } from '@/lib/meal-detail-cache';
import { MealNotFoundError } from '@/lib/meal-detail';

const MAX_NAME_LENGTH = 200;

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const name = request.nextUrl.searchParams.get('name')?.slice(0, MAX_NAME_LENGTH) || null;

    try {
        const { detail, fetchedAt, stale } = await getMealDetail(id, name);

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
