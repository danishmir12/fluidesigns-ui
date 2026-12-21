import type { Metadata } from "next";
import { LevelIndex } from "@/components/nav/level-index";

export const metadata: Metadata = { title: "Pages" };

export default function Page() {
  return <LevelIndex base="/pages" />;
}
