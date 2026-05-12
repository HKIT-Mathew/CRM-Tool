"use client";

import AppLayout from "@/components/ui/AppLayout";
import { engagements, orgs } from "@/lib/api";
import type { Organization } from "@/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const STATUSES = ["prospect", "proposal_sent", "negotiation", "active", "completed", "lost"];

export default function NewEngagementPage() {
  const router = useRouter();
  const [orgList, setOrgList] = useState<Organization[]>([]);
  const [form, setForm] = useState({ organization_id: "", title: "", status: "prospect", value: "", start_date: "", renewal_date: "", description: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    orgs.list().then(setOrgList).catch(() => router.push("/login"));
  }, [router]);

  function set(field: string, value: string) { setForm((f) => ({ ...f, [field]: value })); }

  async function save() {
    if (!form.organization_id || !form.title.trim()) { setError("Organization and title are required"); return; }
    setSaving(true); setError("");
    try {
      const eng = await engagements.create({
        organization_id: form.organization_id, title: form.title, status: form.status,
        value: form.value ? parseFloat(form.value) : undefined,
        start_date: form.start_date || undefined, renewal_date: form.renewal_date || undefined,
        description: form.description || undefined,
      });
      router.push(`/engagements/${eng.id}`);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); setSaving(false); }
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/pipeline" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Pipeline
        </Link>
        <h1 className="mb-6 text-2xl font-bold text-slate-900">New Deal</h1>

        <div className="max-w-lg rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Organization *</label>
            <select value={form.organization_id} onChange={(e) => set("organization_id", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
              <option value="">Select organization…</option>
              {orgList.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Deal Title *</label>
            <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Network AMC 2026"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Stage</label>
              <select value={form.status} onChange={(e) => set("status", e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Value (₹)</label>
              <input type="number" value={form.value} onChange={(e) => set("value", e.target.value)} placeholder="e.g. 120000"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Start Date</label>
              <input type="date" value={form.start_date} onChange={(e) => set("start_date", e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Renewal Date</label>
              <input type="date" value={form.renewal_date} onChange={(e) => set("renewal_date", e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} placeholder="Optional notes…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button onClick={save} disabled={saving}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
              {saving ? "Saving…" : "Create Deal"}
            </button>
            <Link href="/pipeline" className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
