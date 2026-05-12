"use client";

import { search } from "@/lib/api";
import type { SearchResults } from "@/types";
import { Building2, Kanban, Search, Users, X, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const SECTION_META = {
  orgs:        { label: "Organizations", icon: Building2,  href: (id: string) => `/organizations/${id}` },
  contacts:    { label: "Contacts",      icon: Users,       href: (id: string) => `/contacts` },
  leads:       { label: "Leads",         icon: Zap,         href: (id: string) => `/leads/${id}` },
  engagements: { label: "Deals",         icon: Kanban,      href: (id: string) => `/engagements/${id}` },
} as const;

export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (query.length < 2) { setResults(null); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try { setResults(await search(query)); }
      finally { setLoading(false); }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const hasResults = results && Object.values(results).some((arr) => arr.length > 0);

  function go(href: string) { router.push(href); onClose(); }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search organizations, contacts, leads, deals…"
            className="flex-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          {loading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />}
          <button onClick={onClose} className="shrink-0 text-slate-400 hover:text-slate-600">
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-2">
          {!query && (
            <p className="py-8 text-center text-sm text-slate-400">Start typing to search everything…</p>
          )}
          {query.length === 1 && (
            <p className="py-8 text-center text-sm text-slate-400">Type at least 2 characters</p>
          )}
          {query.length >= 2 && !loading && !hasResults && (
            <p className="py-8 text-center text-sm text-slate-400">No results for "{query}"</p>
          )}
          {results && Object.entries(SECTION_META).map(([key, meta]) => {
            const items = results[key as keyof SearchResults];
            if (!items.length) return null;
            const Icon = meta.icon;
            return (
              <div key={key} className="mb-2">
                <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {meta.label}
                </p>
                {items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => go(meta.href(item.id))}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <Icon size={16} className="shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                      {item.sub && <p className="truncate text-xs text-slate-400">{item.sub}</p>}
                    </div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>

        <div className="border-t border-slate-100 px-5 py-2.5 flex items-center gap-4 text-xs text-slate-400">
          <span><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-500">↵</kbd> to open</span>
          <span><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-500">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
