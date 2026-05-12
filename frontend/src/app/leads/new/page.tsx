"use client";

import AppLayout from "@/components/ui/AppLayout";
import { leads } from "@/lib/api";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const SOURCES = ["website", "referral", "cold_call", "email_campaign", "social_media", "event", "other"];

export default function NewLeadPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", company: "", source: "referral", notes: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function set(field: string, value: string) { setForm((f) => ({ ...f, [field]: value })); }

  async function save() {
    if (!form.name.trim()) { setError("Name is required"); return; }
    setSaving(true); setError("");
    try {
      const lead = await leads.create({ name: form.name, email: form.email || undefined, phone: form.phone || undefined, company: form.company || undefined, source: form.source, notes: form.notes || undefined });
      router.push(`/leads/${lead.id}`);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); setSaving(false); }
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/leads" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Leads
        </Link>
        <h1 className="mb-6 text-2xl font-bold text-slate-900">New Lead</h1>

        <div className="max-w-lg rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Name *</label>
              <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ravi Kumar"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
            {[{ f: "email", l: "Email", p: "ravi@company.com", t: "email" }, { f: "phone", l: "Phone", p: "+91 98765 43210", t: "text" }].map(({ f, l, p, t }) => (
              <div key={f}>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">{l}</label>
                <input type={t} value={form[f as keyof typeof form]} onChange={(e) => set(f, e.target.value)} placeholder={p}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </div>
            ))}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Company</label>
              <input value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Acme Pvt Ltd"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Source</label>
              <select value={form.source} onChange={(e) => set("source", e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                {SOURCES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Notes</label>
              <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} placeholder="Initial notes…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button onClick={save} disabled={saving}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
              {saving ? "Saving…" : "Save Lead"}
            </button>
            <Link href="/leads" className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
