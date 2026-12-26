import type { Metadata } from "next";
import { VirtualSupermarket } from "@/components/supermarket/virtual-supermarket";

export const metadata: Metadata = {
  title: "Virtual Supermarket",
  description:
    "Browse Indian and international ingredients across 15 aisles with reference nutrition, kitchen compatibility metadata, and one-click pantry transfer into the 3D Virtual Kitchen.",
};

export default function SupermarketPage() {
  return <VirtualSupermarket />;
}
