import type { Metadata } from "next";
import { ComponentRoute, levelMetadata, levelStaticParams } from "@/components/nav/level-route";

export function generateStaticParams() {
  return levelStaticParams("/atoms");
}

export async function generateMetadata({ params }: PageProps<"/atoms/[slug]">): Promise<Metadata> {
  return levelMetadata("/atoms", (await params).slug);
}

export default async function Page({ params }: PageProps<"/atoms/[slug]">) {
  return <ComponentRoute base="/atoms" slug={(await params).slug} />;
}
