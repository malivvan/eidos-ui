// The markdown renderer: react-markdown + GFM + highlight.js, styled onto the
// app's tokens.
//
// This is the one renderer for every rich-text surface in the cortex view —
// memories, knowledge documents, recall content, ontology descriptions and
// analysis text — replacing the hand-rolled heading/bullet/bold subset each
// panel used to parse for itself.

import Markdown_, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";

/** Inline code: a fenced block is intercepted in `code` before this is used. */
function InlineCode({ className, children, ...props }: React.ComponentProps<"code">) {
  return (
    <code className={cn("rounded bg-muted px-1 py-0.5 font-mono text-[0.92em]", className)} {...props}>
      {children}
    </code>
  );
}

const components: Components = {
  h1: ({ children }) => <h1 className="mt-3 mb-1.5 text-base font-semibold first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="mt-3 mb-1 text-sm font-semibold first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-2.5 mb-1 text-sm font-semibold first:mt-0">{children}</h3>,
  h4: ({ children }) => <h4 className="mt-2 mb-0.5 text-[13px] font-semibold first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="my-1 leading-relaxed first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-1 list-disc space-y-0.5 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-1 list-decimal space-y-0.5 pl-5">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="text-muted-foreground line-through">{children}</del>,
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-1.5 border-l-2 bg-muted/60 px-2.5 py-1 text-muted-foreground">{children}</blockquote>
  ),
  hr: () => <hr className="my-2 border-border" />,
  table: ({ children }) => (
    <div className="my-2 overflow-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-muted/60 text-left">{children}</thead>,
  th: ({ children }) => <th className="border px-2 py-1 font-medium">{children}</th>,
  td: ({ children }) => <td className="border px-2 py-1 align-top">{children}</td>,
  // rehype-highlight turns a fence into pre > code.hljs.language-*; the code
  // element renders the block itself, so the pre wrapper is dropped.
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children, ...props }) => {
    const language = /language-([\w-]+)/.exec(className ?? "");
    if (language) {
      return (
        <CodeBlock className={className} language={language[1]}>
          {children}
        </CodeBlock>
      );
    }
    return (
      <InlineCode className={className} {...props}>
        {children}
      </InlineCode>
    );
  },
};

export type MarkdownProps = {
  children: string;
  className?: string;
};

/**
 * Markdown renders a string as GFM markdown: headings, lists, tables, links,
 * strikethrough, and fenced code with per-language highlighting.
 *
 * Long content stays bounded by the caller's container (the panels keep their
 * `max-h-* overflow-auto` wrappers), so this adds nothing that would push a
 * panel past its layout.
 */
export function Markdown({ children, className }: MarkdownProps) {
  if (!children.trim()) return null;
  return (
    <div className={cn("text-[13px] leading-relaxed break-words", className)}>
      <Markdown_
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={components}
      >
        {children}
      </Markdown_>
    </div>
  );
}
