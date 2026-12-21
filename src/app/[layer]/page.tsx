import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findLayer, layerSections } from "@/registry/navigation";
import { LayerIndex } from "@/components/nav/layer-index";

export function generateStaticParams() {
  return layerSections().map((s) => ({ layer: s.base.slice(1) }));
}

export async function generateMetadata({ params }: PageProps<"/[layer]">): Promise<Metadata> {
  return { title: findLayer((await params).layer)?.title ?? "Not found" };
}

export default async function Page({ params }: PageProps<"/[layer]">) {
  const section = findLayer((await params).layer);
  if (!section) notFound();
  return <LayerIndex base={section.base} />;
}
