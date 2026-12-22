import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findLayer, layerSections } from "@/registry/navigation";
import { COMPONENTS } from "@/registry/components";
import { Playground } from "@/components/playground/playground";
import { PlannedComponent } from "@/components/playground/planned";
import { KitPage } from "@/components/kit/kit-page";

export function generateStaticParams() {
  return layerSections().flatMap((s) => s.items.map((i) => ({ layer: s.base.slice(1), slug: i.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[layer]/[slug]">): Promise<Metadata> {
  const { layer, slug } = await params;
  return { title: findLayer(layer)?.items.find((i) => i.slug === slug)?.title ?? "Not found" };
}

/** A screen type: a kit of components, one component's playground, or its brief while planned. */
export default async function Page({ params }: PageProps<"/[layer]/[slug]">) {
  const { layer, slug } = await params;
  const item = findLayer(layer)?.items.find((i) => i.slug === slug);
  if (!item) notFound();
  if (item.status === "planned") return <PlannedComponent slug={slug} />;
  if (item.composedOf && !COMPONENTS[slug]) return <KitPage slug={slug} />;
  return <Playground slug={slug} />;
}
