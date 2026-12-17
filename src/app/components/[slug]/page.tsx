import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NAVIGATION, findNavItem } from "@/registry/navigation";
import { Playground } from "@/components/playground/playground";
import { PlannedComponent } from "@/components/playground/planned";

export function generateStaticParams() {
  return NAVIGATION.find((s) => s.base === "/components")!.items.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/components/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: findNavItem("/components", slug)?.title ?? "Component" };
}

export default async function ComponentPage({ params }: PageProps<"/components/[slug]">) {
  const { slug } = await params;
  const item = findNavItem("/components", slug);
  if (!item) notFound();
  if (item.status === "planned") return <PlannedComponent item={item} />;
  return <Playground slug={slug} />;
}
