import type { Metadata } from "next";
import { ScreensIndex } from "@/components/library/library-index";

export const metadata: Metadata = { title: "Screens" };

export default function Page() {
  return <ScreensIndex />;
}
