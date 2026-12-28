import type { Metadata } from "next";
import { ComponentsIndex } from "@/components/library/library-index";

export const metadata: Metadata = { title: "Components" };

export default function Page() {
  return <ComponentsIndex />;
}
