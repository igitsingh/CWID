import { cn } from "@/lib/cn";

export interface DefinitionEntry {
  readonly term: string;
  readonly detail: string;
}

export interface DefinitionListProps {
  readonly items: readonly DefinitionEntry[];
  readonly columns?: 1 | 2 | 3;
  readonly className?: string;
}

/**
 * Semantic <dl> ledger layout for entity specifications and governance attributes.
 */
export function DefinitionList({
  items,
  columns = 2,
  className,
}: DefinitionListProps) {
  const gridCols =
    columns === 3
      ? "sm:grid-cols-2 lg:grid-cols-3"
      : columns === 2
        ? "sm:grid-cols-2"
        : "grid-cols-1";

  return (
    <dl className={cn("grid grid-cols-1 gap-x-8 gap-y-5", gridCols, className)}>
      {items.map((item) => (
        <div
          key={item.term}
          className="border-t border-rule pt-3"
        >
          <dt className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-ink-muted">
            {item.term}
          </dt>
          <dd className="mt-1.5 text-sm leading-relaxed text-ink">
            {item.detail}
          </dd>
        </div>
      ))}
    </dl>
  );
}
