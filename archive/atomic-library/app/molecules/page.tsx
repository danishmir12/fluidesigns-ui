import type { Metadata } from "next";
import { LevelIndex } from "@/components/nav/level-index";

export const metadata: Metadata = { title: "Molecules" };

export default function Page() {
  return <LevelIndex base="/molecules" />;
}
