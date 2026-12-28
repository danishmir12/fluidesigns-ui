import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LIBRARY, findComponent } from "@/registry/navigation";
import { Playground } from "@/components/playground/playground";

export function generateStaticParams() {
  return LIBRARY.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/components/[slug]">): Promise<Metadata> {
  const item = findComponent((await params).slug);
  return { title: item?.title ?? "Not found", description: item?.summary };
}

export default async function Page({ params }: PageProps<"/components/[slug]">) {
  const { slug } = await params;
  if (!findComponent(slug)) notFound();
  return <Playground slug={slug} />;
}
