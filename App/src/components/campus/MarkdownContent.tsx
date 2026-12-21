"use client";

import React from 'react';

/**
 * Markdown as students read it: lesson content, and the context and explanation of game
 * questions. Hand-written parser for what the course editor (Tiptap) writes: headings,
 * paragraphs, lists, quotes, GitHub callouts, code, tables, rules, links and images.
 */

/** Only http(s), site-relative, mailto (links) and data-image (images) URLs reach an href or src. */
const safeUrl = (url: string, image = false): string | null => {
  const u = url.trim();
  if (/^https?:\/\//i.test(u) || (!image && /^mailto:/i.test(u)) || /^\/(?!\/)/.test(u) || u.startsWith('#')) return u;
  if (image && /^data:image\/(png|jpe?g|gif|webp);/i.test(u)) return u;
  return null;
};

interface MarkdownBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'blockquote' | 'code-block' | 'hr' | 'table' | 'callout';
  content: string[];
  lang?: string;
  calloutType?: 'note' | 'tip' | 'important' | 'warning' | 'caution';
}

const parseInlineMarkdown = (text: string): React.ReactNode[] => {
  if (!text) return [];

  const tokens: { type: string; content: string; url?: string }[] = [];
  let currentIndex = 0;

  // Images first, so ![alt](src) is not read as a link. An optional "title" is ignored.
  const inlineRegex = /(!\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\))|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let match;

  while ((match = inlineRegex.exec(text)) !== null) {
    const matchIndex = match.index;

    if (matchIndex > currentIndex) {
      tokens.push({ type: 'text', content: text.substring(currentIndex, matchIndex) });
    }

    if (match[1]) {
      tokens.push({ type: 'image', content: match[2], url: match[3] });
    } else if (match[4]) {
      tokens.push({ type: 'bold', content: match[5] });
    } else if (match[6]) {
      tokens.push({ type: 'italic', content: match[7] });
    } else if (match[8]) {
      tokens.push({ type: 'code', content: match[9] });
    } else if (match[10]) {
      tokens.push({ type: 'link', content: match[11], url: match[12] });
    }

    currentIndex = inlineRegex.lastIndex;
  }

  if (currentIndex < text.length) {
    tokens.push({ type: 'text', content: text.substring(currentIndex) });
  }

  return tokens.map((token, i) => {
    switch (token.type) {
      case 'bold':
        return <strong key={i} className="font-extrabold text-neutral-950">{token.content}</strong>;
      case 'italic':
        return <em key={i} className="italic text-neutral-850">{token.content}</em>;
      case 'code':
        return <code key={i} className="bg-slate-100 text-rose-600 px-1.5 py-0.5 rounded font-mono text-xs border border-slate-200/50">{token.content}</code>;
      case 'image': {
        const src = safeUrl(token.url ?? '', true);
        if (!src) return token.content;
        return (
          // Images come from any URL the author pastes, so next/image (fixed hosts) does not fit.
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={src} alt={token.content} loading="lazy" className="my-3 inline-block h-auto max-w-full rounded-xl" />
        );
      }
      case 'link': {
        const href = safeUrl(token.url ?? '');
        if (!href) return token.content;
        return (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-info-main hover:text-info-hover font-semibold underline decoration-2 underline-offset-2 transition-colors"
          >
            {token.content}
          </a>
        );
      }
      default:
        return token.content;
    }
  });
};

const parseMarkdownBlocks = (text: string): MarkdownBlock[] => {
  if (!text) return [];
  const lines = text.split('\n');
  const blocks: MarkdownBlock[] = [];

  let currentBlock: MarkdownBlock | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code Block handler
    if (currentBlock && currentBlock.type === 'code-block') {
      if (trimmed.startsWith('```')) {
        blocks.push(currentBlock);
        currentBlock = null;
      } else {
        currentBlock.content.push(line);
      }
      continue;
    }

    if (trimmed.startsWith('```')) {
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      const lang = trimmed.slice(3).trim();
      currentBlock = { type: 'code-block', content: [], lang };
      continue;
    }

    // Empty line
    if (!trimmed) {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      continue;
    }

    // Horizontal Rule
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      blocks.push({ type: 'hr', content: [] });
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      if (currentBlock) blocks.push(currentBlock);
      blocks.push({ type: 'h1', content: [trimmed.slice(2)] });
      currentBlock = null;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      if (currentBlock) blocks.push(currentBlock);
      blocks.push({ type: 'h2', content: [trimmed.slice(3)] });
      currentBlock = null;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      if (currentBlock) blocks.push(currentBlock);
      blocks.push({ type: 'h3', content: [trimmed.slice(4)] });
      currentBlock = null;
      continue;
    }

    // Blockquotes and Callouts
    if (trimmed.startsWith('>')) {
      const quoteLine = trimmed.slice(1).trim();

      // Check for GitHub-style Alerts/Callouts
      const alertMatch = quoteLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);

      if (alertMatch) {
        if (currentBlock) blocks.push(currentBlock);
        const calloutType = alertMatch[1].toLowerCase() as NonNullable<MarkdownBlock['calloutType']>;
        const remainder = quoteLine.slice(alertMatch[0].length).trim();
        currentBlock = {
          type: 'callout',
          content: remainder ? [remainder] : [],
          calloutType
        };
        continue;
      }

      if (currentBlock && currentBlock.type === 'callout') {
        currentBlock.content.push(quoteLine);
        continue;
      }

      if (currentBlock && currentBlock.type === 'blockquote') {
        currentBlock.content.push(quoteLine);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'blockquote', content: [quoteLine] };
      }
      continue;
    }

    // Unordered Lists
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const itemText = trimmed.slice(2);
      if (currentBlock && currentBlock.type === 'ul') {
        currentBlock.content.push(itemText);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'ul', content: [itemText] };
      }
      continue;
    }

    // Ordered Lists
    const olMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (olMatch) {
      const itemText = olMatch[2];
      if (currentBlock && currentBlock.type === 'ol') {
        currentBlock.content.push(itemText);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'ol', content: [itemText] };
      }
      continue;
    }

    // Tables
    if (trimmed.startsWith('|')) {
      if (currentBlock && currentBlock.type === 'table') {
        currentBlock.content.push(line);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'table', content: [line] };
      }
      continue;
    }

    // Paragraphs
    if (currentBlock && currentBlock.type === 'p') {
      currentBlock.content.push(line);
    } else {
      if (currentBlock) blocks.push(currentBlock);
      currentBlock = { type: 'p', content: [line] };
    }
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  return blocks;
};

export default function MarkdownContent({ markdown, className = '' }: { markdown: string | null | undefined; className?: string }) {
  const blocks = parseMarkdownBlocks(markdown ?? '');
  if (blocks.length === 0) return null;

  const content = blocks.map((block, index) => {
    switch (block.type) {
      case 'h1':
        return (
          <h1 key={index} className="text-3xl font-extrabold text-neutral-900 mt-8 mb-4 border-b pb-2 tracking-tight">
            {parseInlineMarkdown(block.content[0])}
          </h1>
        );
      case 'h2':
        return (
          <h2 key={index} className="text-2xl font-bold text-neutral-900 mt-6 mb-3 tracking-tight">
            {parseInlineMarkdown(block.content[0])}
          </h2>
        );
      case 'h3':
        return (
          <h3 key={index} className="text-xl font-bold text-neutral-900 mt-5 mb-2 tracking-tight">
            {parseInlineMarkdown(block.content[0])}
          </h3>
        );
      case 'p':
        return (
          <p key={index} className="text-neutral-750 leading-relaxed mb-4 text-base">
            {parseInlineMarkdown(block.content.join(' '))}
          </p>
        );
      case 'ul':
        return (
          <ul key={index} className="list-disc pl-6 mb-4 space-y-2 text-neutral-700">
            {block.content.map((item, idx) => (
              <li key={idx}>{parseInlineMarkdown(item)}</li>
            ))}
          </ul>
        );
      case 'ol':
        return (
          <ol key={index} className="list-decimal pl-6 mb-4 space-y-2 text-neutral-700">
            {block.content.map((item, idx) => (
              <li key={idx}>{parseInlineMarkdown(item)}</li>
            ))}
          </ol>
        );
      case 'hr':
        return <hr key={index} className="my-8 border-t border-slate-200" />;
      case 'blockquote':
        return (
          <blockquote key={index} className="border-l-4 border-slate-300 pl-4 py-1 italic my-4 text-neutral-600 bg-slate-50/50 rounded-r-lg">
            {block.content.map((c, idx) => (
              <p key={idx} className="mb-2 last:mb-0">{parseInlineMarkdown(c)}</p>
            ))}
          </blockquote>
        );
      case 'callout': {
        const calloutStyles = {
          note: {
            border: 'border-l-4 border-sky-500 bg-sky-50/50 text-sky-900',
            titleColor: 'text-sky-850',
            title: 'Nota',
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
              </svg>
            )
          },
          tip: {
            border: 'border-l-4 border-emerald-500 bg-emerald-50/50 text-emerald-900',
            titleColor: 'text-emerald-850',
            title: 'Consejo',
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zm0 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 17zm5.657-12.657a.75.75 0 010 1.06l-1.06 1.061a.75.75 0 11-1.061-1.06l1.06-1.06a.75.75 0 011.06 0zm-9.193 9.193a.75.75 0 010 1.06l-1.06 1.06a.75.75 0 11-1.061-1.06l1.06-1.06a.75.75 0 011.06 0zm9.193 0a.75.75 0 011.06 0l1.06 1.06a.75.75 0 11-1.06 1.061l-1.06-1.06a.75.75 0 010-1.06zm-11.314-8.133a.75.75 0 011.06 0l1.06 1.06a.75.75 0 11-1.06 1.06l-1.06-1.06a.75.75 0 010-1.06zM10 6a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            )
          },
          important: {
            border: 'border-l-4 border-indigo-500 bg-indigo-50/50 text-indigo-900',
            titleColor: 'text-indigo-850',
            title: 'Importante',
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
            )
          },
          warning: {
            border: 'border-l-4 border-amber-500 bg-amber-50/50 text-amber-900',
            titleColor: 'text-amber-850',
            title: 'Advertencia',
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
            )
          },
          caution: {
            border: 'border-l-4 border-rose-500 bg-rose-50/50 text-rose-900',
            titleColor: 'text-rose-850',
            title: 'Precaución',
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
              </svg>
            )
          }
        };

        const style = calloutStyles[block.calloutType || 'note'];
        return (
          <div key={index} className={`p-4 rounded-xl my-4 ${style.border} flex flex-col gap-1.5 shadow-sm`}>
            <div className={`flex items-center gap-2 font-extrabold text-sm ${style.titleColor}`}>
              {style.icon}
              <span>{style.title}</span>
            </div>
            <div className="text-sm leading-relaxed opacity-95">
              {block.content.map((c, idx) => (
                <p key={idx} className="mb-1 last:mb-0">{parseInlineMarkdown(c)}</p>
              ))}
            </div>
          </div>
        );
      }
      case 'code-block':
        return (
          <div key={index} className="my-6 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900 text-slate-100 font-mono text-sm">
            {block.lang && (
              <div className="bg-slate-800 px-4 py-1.5 text-xs font-semibold text-slate-400 border-b border-slate-700/60 flex items-center justify-between">
                <span>{block.lang}</span>
                <button
                  onClick={(e) => {
                    const btn = e.currentTarget;
                    navigator.clipboard.writeText(block.content.join('\n'));
                    btn.textContent = '¡Copiado!';
                    setTimeout(() => { btn.textContent = 'Copiar'; }, 2000);
                  }}
                  className="hover:text-slate-200 transition-colors text-[10px] uppercase font-bold"
                >
                  Copiar
                </button>
              </div>
            )}
            <pre className="p-4 overflow-x-auto leading-relaxed">
              <code>{block.content.join('\n')}</code>
            </pre>
          </div>
        );
      case 'table': {
        const rows = block.content.map((r) =>
          r
            .split('|')
            .map((cell) => cell.trim())
            .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
        );
        const headers = rows[0] || [];
        const bodyRows = rows.slice(2) || []; // Skip headers and separator

        return (
          <div key={index} className="my-6 overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {headers.map((h, idx) => (
                    <th key={idx} className="px-4 py-3 text-left font-extrabold text-slate-700 tracking-wider">
                      {parseInlineMarkdown(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/50 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 text-slate-650 font-medium whitespace-nowrap">
                        {parseInlineMarkdown(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      default:
        return null;
    }
  });

  return <div className={className}>{content}</div>;
}
