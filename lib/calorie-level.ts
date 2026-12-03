export type CalorieLevel = "low" | "mid" | "high"

export function getDayCalorieLevel(total: number, basis?: "100g"): CalorieLevel {
    const [low, high] = basis === "100g" ? [450, 700] : [800, 1100]
    if (total < low) return "low"
    if (total < high) return "mid"
    return "high"
}
