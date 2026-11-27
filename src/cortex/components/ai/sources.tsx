// The provenance block: the chunks a record rests on, presented the way the AI
// Elements present sources — a collapsed list whose trigger says how many there
// are, so a record's evidence is available without dominating the panel.

import type { ReactNode } from "react";
import { BookOpenIcon, ChevronDownIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

export type SourcesProps = React.ComponentProps<typeof Collapsible>;

/** Sources is the collapsible container for a record's supporting chunks. */
export function Sources({ className, ...props }: SourcesProps) {
  return <Collapsible className={cn("my-1.5 rounded-md border", className)} {...props} />;
}

export type SourcesTriggerProps = React.ComponentProps<typeof CollapsibleTrigger> & {
  count: number;
  /** What the count counts, singular and plural: "chunk"/"chunks". */
  singular?: string;
  plural?: string;
};

/** SourcesTrigger is the one-line summary: "3 of 5 chunks shown". */
export function SourcesTrigger({ count, singular = "source", plural = "sources", className, children, ...props }: SourcesTriggerProps) {
  return (
    <CollapsibleTrigger
      className={cn("flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs text-muted-foreground hover:text-foreground", className)}
      {...props}
    >
      <span className="flex items-center gap-1.5">
        <BookOpenIcon className="size-3.5" />
        {children ?? `${count} ${count === 1 ? singular : plural}`}
      </span>
      <ChevronDownIcon className="size-3.5 transition-transform data-[state=open]:rotate-180" />
    </CollapsibleTrigger>
  );
}

export type SourcesContentProps = React.ComponentProps<typeof CollapsibleContent>;

export function SourcesContent({ className, ...props }: SourcesContentProps) {
  return <CollapsibleContent className={cn("space-y-1.5 border-t px-2.5 py-2", className)} {...props} />;
}

export type SourceProps = {
  /** The record or document the chunk came from, when one is known. */
  href?: string;
  title?: string;
  children?: ReactNode;
  className?: string;
};

/** Source is one supporting item: its origin, then its text. */
export function Source({ href, title, children, className }: SourceProps) {
  return (
    <div className={cn("rounded-md bg-muted/40 p-2", className)}>
      {(title || href) && (
        <div className="mb-0.5 truncate font-mono text-[10px] text-muted-foreground">
          {title ?? href}
        </div>
      )}
      <div className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">{children}</div>
    </div>
  );
}
