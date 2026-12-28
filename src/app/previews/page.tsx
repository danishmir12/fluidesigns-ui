import type { Metadata } from "next";
import { LIBRARY } from "@/registry/navigation";
import { PreviewsView } from "@/components/previews/previews-view";

export const metadata: Metadata = { title: "Previews" };

export default function PreviewsPage() {
  return <PreviewsView slug={LIBRARY[0].slug} />;
}
