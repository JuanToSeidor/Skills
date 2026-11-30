"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, HelpItem } from "@/lib/api";
import { Button } from "caralstable";
import { CaralIcon } from "iconcaral2";
import Link from "next/link";

interface MarkdownBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'blockquote' | 'code-block' | 'hr' | 'table' | 'callout' | 'media';
  content: string[];
  lang?: string;
  calloutType?: 'note' | 'tip' | 'important' | 'warning' | 'caution';
}

const parseInlineMarkdown = (text: string): React.ReactNode[] => {
  if (!text) return [];

  const tokens: { type: string; content: string; url?: string }[] = [];
  let currentIndex = 0;

  const inlineRegex = /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let match;

  while ((match = inlineRegex.exec(text)) !== null) {
    const matchIndex = match.index;

    if (matchIndex > currentIndex) {
      tokens.push({ type: 'text', content: text.substring(currentIndex, matchIndex) });
    }

    if (match[1]) {
      tokens.push({ type: 'bold', content: match[2] });
    } else if (match[3]) {
      tokens.push({ type: 'italic', content: match[4] });
    } else if (match[5]) {
      tokens.push({ type: 'code', content: match[6] });
    } else if (match[7]) {
      tokens.push({ type: 'link', content: match[8], url: match[9] });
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
      case 'link':
        return (
          <a
            key={i}
            href={token.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-info-main hover:text-info-hover font-semibold underline decoration-2 underline-offset-2 transition-colors"
          >
            {token.content}
          </a>
        );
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

    // Image or video on its own line: ![alt](url) — only site-relative or http(s) URLs
    const mediaMatch = trimmed.match(/^!\[([^\]]*)\]\(((?:\/|https?:\/\/)[^)\s]+)\)$/);
    if (mediaMatch) {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      blocks.push({ type: 'media', content: [mediaMatch[1], mediaMatch[2]] });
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
        const calloutType = alertMatch[1].toLowerCase() as any;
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

const renderMarkdown = (text: string) => {
  if (!text) return null;
  const blocks = parseMarkdownBlocks(text);

  return blocks.map((block, index) => {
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
      case 'media': {
        const [alt, src] = block.content;
        const isVideo = /\.(webm|mp4|mov)$/i.test(src);
        return (
          <figure key={index} className="my-6">
            {isVideo ? (
              <video src={src} controls preload="metadata" className="w-full rounded-xl border border-slate-200 shadow-sm" aria-label={alt} />
            ) : (
              <img src={src} alt={alt} loading="lazy" className="w-full rounded-xl border border-slate-200 shadow-sm" />
            )}
            {alt && <figcaption className="text-sm text-neutral-500 mt-2 text-center">{alt}</figcaption>}
          </figure>
        );
      }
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
                      <td key={cIdx} className="px-4 py-3 text-slate-650 font-medium align-top">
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
};

export default function HelpDocumentationPage() {
  const { token, user } = useAuth();
  
  const [helpItems, setHelpItems] = useState<HelpItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<HelpItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const contentScrollContainerRef = useRef<HTMLDivElement>(null);

  // Fetch help documentation items from Strapi
  useEffect(() => {
    if (!token) return;
    const fetchHelpItems = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await strapiApi.getHelpItems(token);
        setHelpItems(data);
        
        // Populate default expanded categories (expanded by default)
        const initialExpanded: Record<string, boolean> = {};
        data.forEach(item => {
          if (!item.Padre) {
            initialExpanded[item.documentId] = true;
          }
        });
        setExpandedCategories(initialExpanded);
      } catch (err: any) {
        console.error("Error fetching help documentation:", err);
        setError(err.message || 'Error al cargar los documentos de ayuda');
      } finally {
        setIsLoading(false);
      }
    };
    fetchHelpItems();
  }, [token]);

  // Group and sort categories/articles based on search query
  const { categories, articlesByParent, orderedItems } = useMemo(() => {
    const cats = helpItems.filter(item => !item.Padre);
    const arts = helpItems.filter(item => !!item.Padre);
    
    const query = searchQuery.toLowerCase().trim();
    const matchingArts = query 
      ? arts.filter(a => a.Title.toLowerCase().includes(query) || a.Content.toLowerCase().includes(query))
      : arts;
      
    const matchingCats = cats.filter(cat => {
      const catMatches = query ? (cat.Title.toLowerCase().includes(query) || cat.Content.toLowerCase().includes(query)) : true;
      const hasMatchingChildren = matchingArts.some(art => 
        art.Padre?.documentId === cat.documentId || art.Padre?.id === cat.id
      );
      return catMatches || hasMatchingChildren;
    });
    
    // Sort categories by Order (asc), then by Title
    matchingCats.sort((a, b) => {
      const orderA = a.Order ?? 0;
      const orderB = b.Order ?? 0;
      if (orderA !== orderB) return orderA - orderB;
      return a.Title.localeCompare(b.Title);
    });
    
    // Group and sort matching articles by parent
    const grouped: Record<string, HelpItem[]> = {};
    matchingArts.forEach(art => {
      const parentKey = art.Padre?.documentId || art.Padre?.id?.toString();
      if (parentKey) {
        if (!grouped[parentKey]) {
          grouped[parentKey] = [];
        }
        grouped[parentKey].push(art);
      }
    });
    
    Object.keys(grouped).forEach(key => {
      grouped[key].sort((a, b) => {
        const orderA = a.Order ?? 0;
        const orderB = b.Order ?? 0;
        if (orderA !== orderB) return orderA - orderB;
        return a.Title.localeCompare(b.Title);
      });
    });
    
    // Flat list of matching items for navigation flow
    const flatList: HelpItem[] = [];
    matchingCats.forEach(cat => {
      flatList.push(cat);
      const children = grouped[cat.documentId] || grouped[cat.id.toString()] || [];
      flatList.push(...children);
    });
    
    return {
      categories: matchingCats,
      articlesByParent: grouped,
      orderedItems: flatList
    };
  }, [helpItems, searchQuery]);

  // Handle setting active item and scroll reading view to top
  const handleSelectActiveItem = (item: HelpItem) => {
    setActiveItem(item);
    if (contentScrollContainerRef.current) {
      contentScrollContainerRef.current.scrollTop = 0;
    }
  };

  // Select first item if current activeItem is no longer available in the matching tree
  useEffect(() => {
    if (orderedItems.length > 0) {
      const isStillAvailable = activeItem && orderedItems.some(item => item.id === activeItem.id);
      if (!isStillAvailable) {
        setActiveItem(orderedItems[0]);
      }
    } else {
      setActiveItem(null);
    }
  }, [orderedItems, activeItem]);

  // Compute previous and next items
  const { prevItem, nextItem } = useMemo(() => {
    if (!activeItem) return { prevItem: null, nextItem: null };
    const currentIndex = orderedItems.findIndex(item => item.id === activeItem.id);
    if (currentIndex === -1) return { prevItem: null, nextItem: null };
    
    return {
      prevItem: currentIndex > 0 ? orderedItems[currentIndex - 1] : null,
      nextItem: currentIndex < orderedItems.length - 1 ? orderedItems[currentIndex + 1] : null
    };
  }, [activeItem, orderedItems]);

  const toggleCategory = (catId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [catId]: !prev[catId]
    }));
  };

  if (!token) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-slate-50 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-300 border-t-slate-800"></div>
          <p className="text-slate-500 font-medium">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-100 flex items-stretch relative h-screen w-screen overflow-hidden font-sans">
      
      {/* 1. Left Sidebar: Collapsible Help Tree Navigation */}
      <div
        className={`bg-white border-r border-slate-200 flex flex-col h-full shrink-0 transition-all duration-300 overflow-hidden relative z-20 ${
          isSidebarOpen ? "w-[320px]" : "w-0 border-r-0"
        }`}
      >
        {/* Sidebar Header */}
        <div className="border-b border-slate-200 flex items-center justify-between p-4 bg-slate-50">
          <span className="font-bold text-slate-850 text-sm uppercase tracking-wider">Documentación</span>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 p-1.5 rounded-lg transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </button>
        </div>

        {/* Buscador de artículos */}
        <div className="p-3 bg-white border-b border-slate-200 flex gap-2 items-center">
          <div className="relative flex-1">
            <input
              id="help-search-input"
              type="text"
              placeholder="Buscar artículos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-4 focus:ring-info-main/10 focus:border-info-main transition-all text-slate-700 placeholder:text-slate-400 font-medium"
            />
            <div className="absolute left-3 top-2.5 text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21-21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Tree Navigation Container */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 bg-slate-50/30">
          {categories.map((cat) => {
            const catChildren = articlesByParent[cat.documentId] || articlesByParent[cat.id.toString()] || [];
            const isCatExpanded = !!expandedCategories[cat.documentId];
            const isCatActive = activeItem?.id === cat.id;

            return (
              <div key={cat.id} className="flex flex-col gap-1">
                {/* Category Header Row */}
                <div
                  onClick={() => handleSelectActiveItem(cat)}
                  className={`flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer border ${
                    isCatActive
                      ? "bg-sky-50 border-sky-400 text-sky-850 shadow-sm"
                      : "bg-white hover:bg-slate-100/50 border-slate-200 text-slate-800 hover:border-slate-350"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 shrink-0 ${isCatActive ? "text-sky-600" : "text-slate-450"}`}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
                    </svg>
                    <span className={`text-sm truncate ${isCatActive ? "font-bold" : "font-semibold"}`}>
                      {cat.Title}
                    </span>
                  </div>

                  {/* Expand / Collapse Category Chevron */}
                  {catChildren.length > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCategory(cat.documentId);
                      }}
                      className={`text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 p-1 rounded-lg transition-all ${
                        isCatActive ? "text-sky-600 hover:bg-sky-100/60" : ""
                      }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2.5}
                        stroke="currentColor"
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${isCatExpanded ? "rotate-180" : ""}`}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Children Sub-Articles List */}
                {catChildren.length > 0 && isCatExpanded && (
                  <div className="flex flex-col gap-1 pl-4 mt-0.5 border-l border-slate-200 ml-4.5">
                    {catChildren.map((art) => {
                      const isArtActive = activeItem?.id === art.id;
                      return (
                        <div
                          key={art.id}
                          onClick={() => handleSelectActiveItem(art)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl transition-all cursor-pointer border ${
                            isArtActive
                              ? "bg-sky-50 border-sky-300 text-sky-850 shadow-sm"
                              : "bg-transparent border-transparent hover:bg-slate-100 hover:text-slate-800 text-slate-600"
                          }`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-3.5 h-3.5 shrink-0 ${isArtActive ? "text-sky-600" : "text-slate-400"}`}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                          </svg>
                          <span className={`text-xs truncate font-medium ${isArtActive ? "font-bold text-sky-850" : ""}`}>
                            {art.Title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          
          {categories.length === 0 && (
            <div className="text-center py-8">
              <p className="text-slate-400 text-xs italic">No se encontraron artículos.</p>
            </div>
          )}
        </div>
      </div>

      {/* Floating toggle sidebar button (if sidebar collapsed) */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="absolute left-4 top-4 bg-white border border-slate-200 shadow-md p-2.5 rounded-full hover:bg-slate-50 transition-all z-30 flex items-center justify-center h-10 w-10"
          title="Abrir menú"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-slate-700">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
      )}

      {/* 2. Right Panel: Reading Canvas & Navigation Footer */}
      <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden relative">
        
        {/* Header inside the page */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm shrink-0">
          <div className="flex items-center gap-4">
            <Link href="/campus" style={{ textDecoration: 'none' }}>
              <Button variant="ghost" iconName="chevronLeft" size="sm">
                Volver
              </Button>
            </Link>
            
            <div className="h-4 w-px bg-slate-200" />
            
            <span className="text-sm font-bold text-slate-600">Centro de Ayuda</span>
          </div>
          
          <div className="flex items-center gap-2">
            <img src="/img/Logo.png" alt="Skills Logo" className="h-6 object-contain" />
          </div>
        </div>

        {/* Scrollable Reading Panel */}
        <div
          ref={contentScrollContainerRef}
          className="flex-1 overflow-y-auto px-6 py-8 md:px-16 md:py-12 bg-slate-50/50"
        >
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="h-10 w-10 animate-spin rounded-full border-3 border-info-main border-t-transparent"></div>
                <p className="text-slate-500 font-semibold text-sm">Cargando documentación...</p>
              </div>
            </div>
          ) : error ? (
            <div className="h-full flex items-center justify-center p-8">
              <div className="max-w-md text-center flex flex-col items-center gap-4">
                <div className="bg-red-50 p-4 rounded-full text-red-500">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-800">No se pudo cargar la ayuda</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{error}</p>
              </div>
            </div>
          ) : activeItem ? (
            <article className="max-w-3xl mx-auto prose prose-slate bg-white p-6 md:p-12 rounded-3xl border border-slate-200/60 shadow-sm animate-fade-in">
              {/* Category path breadcrumb */}
              {activeItem.Padre && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">
                  <span>Centro de Ayuda</span>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-2.5 h-2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                  <span className="text-sky-600 font-bold">{(activeItem.Padre as any).Title || "Artículo"}</span>
                </div>
              )}
              
              {/* Title */}
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight border-b border-slate-100 pb-4 mb-6 tracking-tight">
                {activeItem.Title}
              </h1>

              {/* Body Content parsed from Markdown */}
              <div className="markdown-body text-slate-700 leading-relaxed text-base space-y-4">
                {renderMarkdown(activeItem.Content)}
              </div>
            </article>
          ) : (
            <div className="h-full flex items-center justify-center text-center p-8">
              <div className="max-w-xs flex flex-col items-center gap-3">
                <div className="bg-slate-100 p-4 rounded-full text-slate-400">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                  </svg>
                </div>
                <h4 className="text-sm font-bold text-slate-800">Selecciona un artículo</h4>
                <p className="text-slate-400 text-xs">Elige un tema del menú lateral de la izquierda para comenzar a leer la documentación.</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Footer (Prev / Next Buttons) */}
        {activeItem && !isLoading && !error && (prevItem || nextItem) && (
          <div className="border-t border-slate-200 px-6 py-4 bg-white shrink-0">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
              {/* Previous Link */}
              {prevItem ? (
                <button
                  onClick={() => handleSelectActiveItem(prevItem)}
                  className="group flex flex-col items-start gap-1 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-350 px-4 py-2 rounded-xl shadow-sm hover:shadow transition-all max-w-[48%] text-left"
                >
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 group-hover:text-slate-500 transition-colors flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-2.5 h-2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                    Anterior
                  </span>
                  <span className="text-xs font-bold text-slate-800 truncate w-full">
                    {prevItem.Title}
                  </span>
                </button>
              ) : (
                <div className="flex-1" />
              )}

              {/* Next Link */}
              {nextItem ? (
                <button
                  onClick={() => handleSelectActiveItem(nextItem)}
                  className="group flex flex-col items-end gap-1 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-350 px-4 py-2 rounded-xl shadow-sm hover:shadow transition-all max-w-[48%] text-right"
                >
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 group-hover:text-slate-500 transition-colors flex items-center gap-1">
                    Siguiente
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-2.5 h-2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </span>
                  <span className="text-xs font-bold text-slate-850 truncate w-full">
                    {nextItem.Title}
                  </span>
                </button>
              ) : (
                <div className="flex-1" />
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
