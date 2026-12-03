export type MealRole = "main" | "option" | null

export function getMealRole(
    meals: ReadonlyArray<{ isOption?: boolean }>,
    index: number
): MealRole {
    const hasOptionFlag = meals.some((meal) => meal.isOption)

    if (hasOptionFlag) {
        if (meals[index]?.isOption) return "option"
        return index === 0 ? "main" : null
    }

    if (meals.length === 5) {
        if (index === 0) return "main"
        if (index === 1) return "option"
    }
    return null
}
