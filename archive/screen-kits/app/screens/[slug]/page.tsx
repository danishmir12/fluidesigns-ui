import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allScreens } from "@/registry/navigation";
import { KitPage } from "@/components/kit/kit-page";

const find = (slug: string) => allScreens().find((c) => c.item.slug === slug)?.item;

export function generateStaticParams() {
  return allScreens().map(({ item }) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps<"/screens/[slug]">): Promise<Metadata> {
  const item = find((await params).slug);
  return { title: item?.title ?? "Not found", description: item?.summary };
}

export default async function Page({ params }: PageProps<"/screens/[slug]">) {
  const { slug } = await params;
  if (!find(slug)) notFound();
  return <KitPage slug={slug} />;
}
