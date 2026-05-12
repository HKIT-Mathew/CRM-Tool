"use client";

import AppLayout from "@/components/ui/AppLayout";
import { cadences } from "@/lib/api";
import type { Cadence } from "@/types";
import { ArrowRight, CheckSquare, Mail, MessageSquare, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ACTION_ICON: Record<string, React.ElementType> = {
  create_task: CheckSquare, send_email: Mail, log_note: MessageSquare,
};
const ACTION_COLOR: Record<string, string> = {
  create_task: "bg-amber-100 text-amber-600",
  send_email:  "bg-blue-100 text-blue-600",
  log_note:    "bg-slate-100 text-slate-600",
};

export default function CadencesPage() {
  const router = useRouter();
  const [list, setList] = useState<Cadence[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    cadences.list().then(setList).finally(() => setLoading(false));
  }, [router]);

  async function create() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const c = await cadences.create({ name, description: desc || undefined });
      setList((prev) => [c, ...prev]);
      setName(""); setDesc(""); setShowForm(false);
    } finally { setSaving(false); }
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Sales Cadences</h1>
            <p className="mt-1 text-sm text-slate-500">Automated communication sequences for leads and contacts</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
            <Plus size={16} /> New Cadence
          </button>
        </div>

        {/* Create form */}
        {showForm && (
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-blue-200">
            <h2 className="mb-4 font-semibold text-slate-800">New Cadence</h2>
            <div className="space-y-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New Lead Nurture"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optional)" rows={2}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              <div className="flex gap-3">
                <button onClick={create} disabled={saving || !name.trim()}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  {saving ? "Creating…" : "Create"}
                </button>
                <button onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cadence list */}
        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : list.length === 0 && !showForm ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <Mail size={40} />
            <p className="mt-3 text-sm font-medium">No cadences yet</p>
            <p className="text-xs">Create a sequence of emails, tasks, and notes</p>
          </div>
        ) : (
          <div className="space-y-3">
            {list.map((cad) => (
              <Link key={cad.id} href={`/cadences/${cad.id}`}
                className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 hover:ring-blue-200 hover:shadow-md transition-all group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900">{cad.name}</p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                      {cad.steps.length} step{cad.steps.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  {cad.description && <p className="mt-0.5 text-sm text-slate-400">{cad.description}</p>}

                  {/* Step preview */}
                  {cad.steps.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {cad.steps.map((step, i) => {
                        const Icon = ACTION_ICON[step.action_type] ?? MessageSquare;
                        const color = ACTION_COLOR[step.action_type] ?? "bg-slate-100 text-slate-600";
                        return (
                          <div key={step.id} className="flex items-center gap-1.5">
                            <div className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
                              <Icon size={11} />
                              <span>Day {step.day_offset}</span>
                            </div>
                            {i < cad.steps.length - 1 && <span className="text-slate-200">→</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <ArrowRight size={16} className="shrink-0 mt-1 text-slate-300 group-hover:text-blue-500 transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
