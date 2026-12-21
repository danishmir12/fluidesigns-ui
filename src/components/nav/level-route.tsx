import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NAVIGATION, findNavItem, type NavSection } from "@/registry/navigation";
import { Playground } from "@/components/playground/playground";
import { PlannedComponent } from "@/components/playground/planned";

type Base = Extract<NavSection["base"], "/atoms" | "/molecules">;

export function levelStaticParams(base: NavSection["base"]) {
  return NAVIGATION.find((s) => s.base === base)!.items.map((i) => ({ slug: i.slug }));
}

export function levelMetadata(base: NavSection["base"], slug: string): Metadata {
  return { title: findNavItem(base, slug)?.title ?? "Not found" };
}

/** An atom or molecule: its playground when built, a placeholder while planned. */
export function ComponentRoute({ base, slug }: { base: Base; slug: string }) {
  const item = findNavItem(base, slug);
  if (!item) notFound();
  if (item.status === "planned") return <PlannedComponent slug={slug} />;
  return <Playground slug={slug} />;
}
