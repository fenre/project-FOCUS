// Renders catalog markdown safely. The catalog is third-party content: every render is sanitized with DOMPurify.
// marked and DOMPurify are loaded lazily, so they are not part of the initial bundle.

import { useEffect, useState } from 'preact/hooks';

type Renderer = (md: string) => string;
let rendererPromise: Promise<Renderer> | null = null;

export function loadRenderer(): Promise<Renderer> {
  rendererPromise ??= Promise.all([import('marked'), import('dompurify')]).then(([markedMod, purifyMod]) => {
    const purify = purifyMod.default;
    purify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A') {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    });
    return (md: string) =>
      purify.sanitize(markedMod.marked.parse(md, { async: false, gfm: true, breaks: false }) as string, {
        FORBID_TAGS: ['style', 'img', 'iframe', 'form', 'input', 'script'],
        FORBID_ATTR: ['style', 'onerror', 'onclick'],
      });
  });
  return rendererPromise;
}

/** Catalog steps often arrive as one line ("1. Do this. 2. Then that."). Put each step on its own line. */
export function splitInlineSteps(text: string): string {
  if (text.includes('\n')) return text;
  return text.replace(
    /(^|[.!?)])\s+(\d{1,2})\.\s+(?=[A-Z`'"(])/g,
    (_m, end: string, n: string) => `${end}\n${n}. `,
  );
}

export function Markdown({ source, class: cls }: { source: string; class?: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setHtml(null);
    loadRenderer().then((render) => {
      if (alive) setHtml(render(source));
    });
    return () => {
      alive = false;
    };
  }, [source]);
  if (html === null) return <p class={['md', cls].filter(Boolean).join(' ')}>{source}</p>;
  return <div class={['md', cls].filter(Boolean).join(' ')} dangerouslySetInnerHTML={{ __html: html }} />;
}
