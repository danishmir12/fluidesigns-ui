import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NAVIGATION, findNavItem } from "@/registry/navigation";
import { FoundationPage } from "@/components/foundations/foundations";

export function generateStaticParams() {
  return NAVIGATION.find((s) => s.base === "/foundations")!.items.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/foundations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: findNavItem("/foundations", slug)?.title ?? "Foundations" };
}

export default async function Page({ params }: PageProps<"/foundations/[slug]">) {
  const { slug } = await params;
  if (!findNavItem("/foundations", slug)) notFound();
  return <FoundationPage slug={slug} />;
}
