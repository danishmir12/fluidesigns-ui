import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findLayer, layerSections } from "@/registry/navigation";
import { Playground } from "@/components/playground/playground";
import { PlannedComponent } from "@/components/playground/planned";

export function generateStaticParams() {
  return layerSections().flatMap((s) => s.items.map((i) => ({ layer: s.base.slice(1), slug: i.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[layer]/[slug]">): Promise<Metadata> {
  const { layer, slug } = await params;
  return { title: findLayer(layer)?.items.find((i) => i.slug === slug)?.title ?? "Not found" };
}

/** A screen: its playground when built, its brief while planned. */
export default async function Page({ params }: PageProps<"/[layer]/[slug]">) {
  const { layer, slug } = await params;
  const item = findLayer(layer)?.items.find((i) => i.slug === slug);
  if (!item) notFound();
  if (item.status === "planned") return <PlannedComponent slug={slug} />;
  return <Playground slug={slug} />;
}
