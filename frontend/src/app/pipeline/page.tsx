"use client";

import AppLayout from "@/components/ui/AppLayout";
import { engagements, pipeline } from "@/lib/api";
import type { PipelineCard } from "@/types";
import { IndianRupee, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const COLUMNS = [
  { key: "prospect",      label: "Prospect",      dot: "bg-slate-400" },
  { key: "proposal_sent", label: "Proposal Sent",  dot: "bg-blue-500" },
  { key: "negotiation",   label: "Negotiation",    dot: "bg-amber-500" },
  { key: "active",        label: "Active",         dot: "bg-emerald-500" },
  { key: "completed",     label: "Completed",      dot: "bg-purple-500" },
  { key: "lost",          label: "Lost",           dot: "bg-red-400" },
];

export default function PipelinePage() {
  const router = useRouter();
  const [cards, setCards] = useState<PipelineCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingOver, setDraggingOver] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragCard = useRef<PipelineCard | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    pipeline.board().then(setCards).catch(() => router.push("/login")).finally(() => setLoading(false));
  }, [router]);

  const grouped = COLUMNS.reduce<Record<string, PipelineCard[]>>((acc, col) => {
    acc[col.key] = cards.filter((c) => c.status === col.key);
    return acc;
  }, {});

  const totalValue = cards
    .filter((c) => !["lost", "completed"].includes(c.status))
    .reduce((s, c) => s + (c.value ?? 0), 0);

  function handleDragStart(card: PipelineCard) {
    dragCard.current = card;
    setDraggingId(card.id);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDraggingOver(null);
  }

  async function handleDrop(targetStatus: string) {
    const card = dragCard.current;
    setDraggingOver(null);
    setDraggingId(null);
    if (!card || card.status === targetStatus) return;

    setCards((prev) => prev.map((c) => c.id === card.id ? { ...c, status: targetStatus } : c));
    try {
      await engagements.update(card.id, { status: targetStatus });
    } catch {
      setCards((prev) => prev.map((c) => c.id === card.id ? { ...c, status: card.status } : c));
    }
    dragCard.current = null;
  }

  if (loading) {
    return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="flex h-screen flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Pipeline</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {cards.filter((c) => !["lost", "completed"].includes(c.status)).length} active deals
              {totalValue > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 font-semibold text-emerald-600">
                  <IndianRupee size={12} />
                  {totalValue.toLocaleString()}
                </span>
              )}
            </p>
          </div>
          <Link
            href="/engagements/new"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} /> New Deal
          </Link>
        </div>

        {/* Board */}
        <div className="flex flex-1 gap-4 overflow-x-auto p-6">
          {COLUMNS.map((col) => {
            const colCards = grouped[col.key] ?? [];
            const colValue = colCards.reduce((s, c) => s + (c.value ?? 0), 0);
            const isOver = draggingOver === col.key;

            return (
              <div
                key={col.key}
                className={`flex w-64 shrink-0 flex-col rounded-2xl transition-all ${
                  isOver ? "ring-2 ring-blue-400 ring-offset-2" : ""
                }`}
                onDragOver={(e) => { e.preventDefault(); setDraggingOver(col.key); }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setDraggingOver(null);
                }}
                onDrop={() => handleDrop(col.key)}
              >
                {/* Column header */}
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                    <span className="text-sm font-semibold text-slate-700">{col.label}</span>
                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-500">
                      {colCards.length}
                    </span>
                  </div>
                  {colValue > 0 && (
                    <span className="text-xs text-slate-400">₹{colValue.toLocaleString()}</span>
                  )}
                </div>

                {/* Cards */}
                <div className={`flex flex-1 flex-col gap-2 rounded-2xl p-2 min-h-40 transition-colors ${
                  isOver ? "bg-blue-50" : "bg-slate-100/60"
                }`}>
                  {colCards.map((card) => (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={() => handleDragStart(card)}
                      onDragEnd={handleDragEnd}
                      className={`cursor-grab rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 transition-all hover:shadow-md active:cursor-grabbing ${
                        draggingId === card.id ? "opacity-40 scale-95" : ""
                      }`}
                    >
                      <p className="text-sm font-semibold leading-snug text-slate-900">{card.title}</p>
                      <p className="mt-1 text-xs text-slate-400">{card.org_name}</p>

                      <div className="mt-3 flex items-center justify-between">
                        {card.value ? (
                          <span className="flex items-center gap-0.5 text-xs font-semibold text-emerald-600">
                            <IndianRupee size={10} />
                            {card.value.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">No value</span>
                        )}
                        {card.renewal_date && (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <RefreshCw size={10} />
                            {card.renewal_date}
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/engagements/${card.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-3 block text-xs text-blue-500 hover:underline"
                      >
                        View details →
                      </Link>
                    </div>
                  ))}

                  {colCards.length === 0 && (
                    <div className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 py-8 text-xs text-slate-300">
                      {isOver ? "Drop here" : "Empty"}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
