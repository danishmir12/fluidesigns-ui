import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewsView, previewableComponents } from "@/components/previews/previews-view";

export function generateStaticParams() {
  return previewableComponents().map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/previews/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const item = previewableComponents().find((i) => i.slug === slug);
  return { title: item ? `${item.title} previews` : "Previews" };
}

export default async function ComponentPreviewsPage({ params }: PageProps<"/previews/[slug]">) {
  const { slug } = await params;
  if (!previewableComponents().some((i) => i.slug === slug)) notFound();
  return <PreviewsView slug={slug} />;
}
