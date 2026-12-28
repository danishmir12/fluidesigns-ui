import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FOUNDATIONS, findFoundation } from "@/registry/navigation";
import { FoundationPage } from "@/components/foundations/foundations";

export function generateStaticParams() {
  return FOUNDATIONS.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/foundations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: findFoundation(slug)?.title ?? "Foundations" };
}

export default async function Page({ params }: PageProps<"/foundations/[slug]">) {
  const { slug } = await params;
  if (!findFoundation(slug)) notFound();
  return <FoundationPage slug={slug} />;
}
