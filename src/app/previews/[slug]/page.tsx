import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LIBRARY, findComponent } from "@/registry/navigation";
import { PreviewsView } from "@/components/previews/previews-view";

export function generateStaticParams() {
  return LIBRARY.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/previews/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const item = findComponent(slug);
  return { title: item ? `${item.title} previews` : "Previews" };
}

export default async function ComponentPreviewsPage({ params }: PageProps<"/previews/[slug]">) {
  const { slug } = await params;
  if (!findComponent(slug)) notFound();
  return <PreviewsView slug={slug} />;
}
