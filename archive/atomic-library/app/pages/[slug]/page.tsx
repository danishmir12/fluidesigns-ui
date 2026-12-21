import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findNavItem } from "@/registry/navigation";
import { levelStaticParams } from "@/components/nav/level-route";
import { PageView } from "@/components/pages/page-view";
import { PlannedComponent } from "@/components/playground/planned";

export function generateStaticParams() {
  return levelStaticParams("/pages");
}

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">): Promise<Metadata> {
  return { title: findNavItem("/pages", (await params).slug)?.title ?? "Not found" };
}

export default async function Page({ params }: PageProps<"/pages/[slug]">) {
  const { slug } = await params;
  const item = findNavItem("/pages", slug);
  if (!item) notFound();
  if (item.status === "planned") return <PlannedComponent slug={slug} />;
  return <PageView slug={slug} />;
}
