// A fenced code block, rendered by the AI Elements markdown.
//
// highlight.js' semantic classes are mapped onto the app's design tokens rather
// than a packaged theme, so a block reads correctly in both light and dark mode
// and keeps the palette every other surface uses.

import { useRef, useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The token map for the highlight.js classes rehype-highlight emits. */
const HIGHLIGHT_CLASSES = [
  "[&_.hljs-keyword]:text-primary [&_.hljs-selector-tag]:text-primary [&_.hljs-literal]:text-primary",
  "[&_.hljs-string]:text-emerald-600 dark:[&_.hljs-string]:text-emerald-400",
  "[&_.hljs-number]:text-amber-600 dark:[&_.hljs-number]:text-amber-400",
  "[&_.hljs-comment]:text-muted-foreground [&_.hljs-comment]:italic",
  "[&_.hljs-title]:text-sky-700 dark:[&_.hljs-title]:text-sky-300",
  "[&_.hljs-attr]:text-violet-700 dark:[&_.hljs-attr]:text-violet-300",
  "[&_.hljs-built_in]:text-teal-700 dark:[&_.hljs-built_in]:text-teal-300",
  "[&_.hljs-variable]:text-foreground",
].join(" ");

export type CodeBlockProps = {
  /** The `language-*` class rehype-highlight put on the code element. */
  className?: string;
  children?: ReactNode;
  /** Shown in the header when the fence named a language. */
  language?: string;
};

/** CodeBlock draws one fenced block with a copy button. */
export function CodeBlock({ className, children, language }: CodeBlockProps) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = ref.current?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard denied; the block is still readable */
    }
  };

  const label = language ?? /language-([\w-]+)/.exec(className ?? "")?.[1] ?? "";

  return (
    <div className="group relative my-2 rounded-md border bg-muted/40">
      <div className="flex items-center justify-between gap-2 border-b px-2 py-1">
        <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{label || "code"}</span>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-6 opacity-60 transition-opacity group-hover:opacity-100"
          onClick={copy}
          title={copied ? "Copied" : "Copy"}
          aria-label={copied ? "Copied" : "Copy code"}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </Button>
      </div>
      <pre ref={ref} className={cn("overflow-auto px-2.5 py-2 text-xs leading-relaxed", HIGHLIGHT_CLASSES)}>
        <code className={cn("hljs bg-transparent p-0 font-mono", className)}>{children}</code>
      </pre>
    </div>
  );
}
