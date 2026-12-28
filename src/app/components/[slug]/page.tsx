import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allComponents } from "@/registry/navigation";
import { Playground } from "@/components/playground/playground";

const find = (slug: string) => allComponents().find((c) => c.item.slug === slug)?.item;

export function generateStaticParams() {
  return allComponents().map(({ item }) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps<"/components/[slug]">): Promise<Metadata> {
  const item = find((await params).slug);
  return { title: item?.title ?? "Not found", description: item?.summary };
}

export default async function Page({ params }: PageProps<"/components/[slug]">) {
  const { slug } = await params;
  if (!find(slug)) notFound();
  return <Playground slug={slug} />;
}
