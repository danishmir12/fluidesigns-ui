import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryId, findLayer, layerSections } from "@/registry/navigation";
import { CategoryIndex } from "@/components/library/library-index";

export function generateStaticParams() {
  return layerSections().map((s) => ({ layer: categoryId(s.base) }));
}

export async function generateMetadata({ params }: PageProps<"/category/[layer]">): Promise<Metadata> {
  return { title: findLayer((await params).layer)?.title ?? "Not found" };
}

export default async function Page({ params }: PageProps<"/category/[layer]">) {
  const section = findLayer((await params).layer);
  if (!section) notFound();
  return <CategoryIndex section={section} />;
}
