"use client";

import AppLayout from "@/components/ui/AppLayout";
import { orgs } from "@/lib/api";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewOrgPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", industry: "", website: "", phone: "", address: "", notes: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function set(field: string, value: string) { setForm((f) => ({ ...f, [field]: value })); }

  async function save() {
    if (!form.name.trim()) { setError("Name is required"); return; }
    setSaving(true); setError("");
    try {
      const org = await orgs.create({ name: form.name, industry: form.industry || undefined, website: form.website || undefined, phone: form.phone || undefined, address: form.address || undefined, notes: form.notes || undefined });
      router.push(`/organizations/${org.id}`);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); setSaving(false); }
  }

  const fields = [
    { f: "name", l: "Organization Name *", p: "Acme Pvt Ltd", span: 2 },
    { f: "industry", l: "Industry", p: "IT Services, Manufacturing…", span: 1 },
    { f: "website", l: "Website", p: "acme.com", span: 1 },
    { f: "phone", l: "Phone", p: "+91 98765 43210", span: 1 },
    { f: "address", l: "Address", p: "Mumbai, India", span: 1 },
    { f: "notes", l: "Notes", p: "Any additional context…", span: 2 },
  ];

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/organizations" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Organizations
        </Link>
        <h1 className="mb-6 text-2xl font-bold text-slate-900">New Organization</h1>

        <div className="max-w-lg rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {fields.map(({ f, l, p, span }) => (
              <div key={f} className={span === 2 ? "col-span-2" : ""}>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">{l}</label>
                {f === "notes" ? (
                  <textarea value={form[f as keyof typeof form]} onChange={(e) => set(f, e.target.value)} placeholder={p} rows={3}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                ) : (
                  <input value={form[f as keyof typeof form]} onChange={(e) => set(f, e.target.value)} placeholder={p}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                )}
              </div>
            ))}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button onClick={save} disabled={saving}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
              {saving ? "Saving…" : "Create"}
            </button>
            <Link href="/organizations" className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
