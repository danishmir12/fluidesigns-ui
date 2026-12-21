import type { Metadata } from "next";
import { ComponentRoute, levelMetadata, levelStaticParams } from "@/components/nav/level-route";

export function generateStaticParams() {
  return levelStaticParams("/molecules");
}

export async function generateMetadata({ params }: PageProps<"/molecules/[slug]">): Promise<Metadata> {
  return levelMetadata("/molecules", (await params).slug);
}

export default async function Page({ params }: PageProps<"/molecules/[slug]">) {
  return <ComponentRoute base="/molecules" slug={(await params).slug} />;
}
