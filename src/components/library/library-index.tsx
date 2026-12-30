import { LIBRARY, hrefFor } from "@/registry/navigation";
import { CardGrid, LibraryCard } from "@/components/library/thumb";
import { PageColumn, PageHeader } from "@/components/library/ui";

export function ComponentsIndex() {
  return (
    <PageColumn wide>
      <PageHeader title="Components" lead="Open one to try it, change it and copy the code." />
      <div data-library="components" className="mt-8">
        <CardGrid columns={3}>
          {LIBRARY.map((item, i) => (
            <LibraryCard key={item.slug} {...item} href={hrefFor(item.slug)} wide={i === 0} />
          ))}
        </CardGrid>
      </div>
    </PageColumn>
  );
}
