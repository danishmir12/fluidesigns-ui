import { PARTS, SCREENS, hrefFor } from "@/registry/navigation";
import { CardGrid, LibraryCard } from "@/components/library/thumb";
import { PageColumn, PageHeader } from "@/components/library/ui";

export function ComponentsIndex() {
  return (
    <PageColumn wide>
      <PageHeader title="Components" lead="Open one to try it, change it and copy the code." />
      <div data-library="components" className="mt-8">
        <CardGrid columns={3}>
          {PARTS.map((item, i) => (
            <LibraryCard key={item.slug} {...item} href={hrefFor(item.slug)} wide={i === 0} />
          ))}
        </CardGrid>
      </div>
      <h2 className="mt-14 text-[20px] leading-6 font-semibold tracking-[-0.02em]">Screens</h2>
      <div data-library="screens" className="mt-4">
        <CardGrid columns={2}>
          {SCREENS.map((item) => (
            <LibraryCard key={item.slug} {...item} href={hrefFor(item.slug)} />
          ))}
        </CardGrid>
      </div>
    </PageColumn>
  );
}
