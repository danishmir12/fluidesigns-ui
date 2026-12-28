import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The page column: one width for every page inside the panel. */
export function PageColumn({ children, wide, className }: { children: ReactNode; wide?: boolean; className?: string }) {
  return <div className={cn("mx-auto flex w-full flex-col px-5 pt-10 pb-20 md:px-10 lg:pt-20", wide ? "max-w-[1180px]" : "max-w-[974px]", className)}>{children}</div>;
}

export function PageHeader({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header>
      <h1 className="text-[28px] leading-[1.35] font-semibold tracking-[-0.025em] md:text-[32px]">{title}</h1>
      {lead && <p className="mt-1.5 max-w-[720px] text-[16px] leading-6 text-pretty text-muted">{lead}</p>}
      {children}
    </header>
  );
}

/** One titled section of a component's docs. */
export function DocSection({ id, title, description, children }: { id: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-14 scroll-mt-6">
      <h2 id={`${id}-title`} className="text-[20px] leading-6 font-semibold tracking-[-0.02em]">
        {title}
      </h2>
      {description && <p className="mt-1.5 text-[14px] leading-[22px] text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function DocList({ items }: { items: string[] }) {
  return (
    <ul className="fd-list flex flex-col gap-2 text-[14px] leading-[22px] text-muted">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
