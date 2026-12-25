import type { Metadata } from "next";
import { VirtualKitchenStudio } from "@/components/kitchen/virtual-kitchen-studio";

export const metadata: Metadata = {
  title: "Virtual Kitchen",
  description:
    "Interactive 3D Virtual Kitchen powered by Three.js, React Three Fiber, PostgreSQL ingredients, and live deterministic nutrition calculation.",
};

export default function VirtualKitchenPage() {
  return <VirtualKitchenStudio />;
}
