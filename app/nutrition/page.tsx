import type { Metadata } from "next";
import { LiveNutritionStudio } from "@/components/nutrition/live-nutrition-studio";

export const metadata: Metadata = {
  title: "Nutrition",
  description:
    "Live deterministic macronutrient and energy summaries derived from PostgreSQL recipes and ingredients.",
};

export default function NutritionPage() {
  return <LiveNutritionStudio />;
}
