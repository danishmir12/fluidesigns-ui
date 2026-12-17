import type { Metadata } from "next";
import { PreviewsView, previewableComponents } from "@/components/previews/previews-view";

export const metadata: Metadata = { title: "Previews" };

export default function PreviewsPage() {
  return <PreviewsView slug={previewableComponents()[0].slug} />;
}
