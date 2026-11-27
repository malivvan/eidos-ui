import { cn } from "@/lib/utils";

/**
 * The product's wordmark: its name, and nothing else for now.
 *
 * It used to be a mark — three linked nodes on a rounded tile — beside the
 * engine's name. The mark is gone until there is a real one, and the name is
 * eidos's: the pages belong to the companion, not to the engine they read.
 */
export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-semibold tracking-tight", className)}>EIDOS</span>;
}
