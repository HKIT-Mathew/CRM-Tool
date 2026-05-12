"use client";

import AppLayout from "@/components/ui/AppLayout";
import { customModules } from "@/lib/api";
import type { CustomModule, CustomModuleField, CustomModuleRecord } from "@/types";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function DynamicField({ field, value, onChange }: {
  field: CustomModuleField;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const cls = "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100";
  const str = value as string ?? "";

  if (field.type === "checkbox") return (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="rounded" />
      {field.label}
    </label>
  );
  if (field.type === "textarea") return (
    <textarea value={str} onChange={(e) => onChange(e.target.value)} placeholder={field.label} rows={3} className={cls} />
  );
  if (field.type === "select" && field.options?.length) return (
    <select value={str} onChange={(e) => onChange(e.target.value)} className={cls}>
      <option value="">Select…</option>
      {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
  return (
    <input
      type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
      value={str}
      onChange={(e) => onChange(field.type === "number" ? parseFloat(e.target.value) || 0 : e.target.value)}
      placeholder={field.label}
      className={cls}
    />
  );
}

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [mod, setMod] = useState<CustomModule | null>(null);
  const [records, setRecords] = useState<CustomModuleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([customModules.get(id), customModules.records.list(id)])
      .then(([m, r]) => { setMod(m); setRecords(r); })
      .catch(() => router.push("/modules"))
      .finally(() => setLoading(false));
  }, [id, router]);

  function resetForm() {
    setFormTitle("");
    setFormData(mod ? Object.fromEntries(mod.fields.map((f) => [f.name, f.type === "checkbox" ? false : ""])) : {});
    setShowForm(true);
  }

  async function save() {
    if (!formTitle.trim()) return;
    setSaving(true);
    try {
      const record = await customModules.records.create(id, { title: formTitle, data: formData });
      setRecords((prev) => [record, ...prev]);
      setShowForm(false);
    } finally { setSaving(false); }
  }

  async function deleteRecord(recordId: string) {
    await customModules.records.delete(id, recordId);
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
  }

  if (loading || !mod) return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/modules" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Modules
        </Link>

        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{mod.icon}</span>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{mod.name}</h1>
              {mod.description && <p className="text-sm text-slate-400">{mod.description}</p>}
              <p className="text-xs text-slate-400 mt-0.5">{records.length} records · {mod.fields.length} fields</p>
            </div>
          </div>
          <button onClick={resetForm}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
            <Plus size={16} /> New Record
          </button>
        </div>

        {/* Create form */}
        {showForm && (
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-blue-200">
            <h2 className="mb-4 font-semibold text-slate-800">New {mod.name} Record</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Record Title *</label>
                <input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g. Site visit — Acme Corp, 12 May"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {mod.fields.map((field) => (
                  <div key={field.name} className={field.type === "textarea" || field.type === "checkbox" ? "col-span-2" : ""}>
                    {field.type !== "checkbox" && (
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        {field.label}{field.required && <span className="text-red-500 ml-1">*</span>}
                      </label>
                    )}
                    <DynamicField
                      field={field}
                      value={formData[field.name]}
                      onChange={(v) => setFormData((prev) => ({ ...prev, [field.name]: v }))}
                    />
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-1">
                <button onClick={save} disabled={saving || !formTitle.trim()}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  {saving ? "Saving…" : "Create Record"}
                </button>
                <button onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Records table */}
        {records.length === 0 && !showForm ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <span className="text-5xl">{mod.icon}</span>
            <p className="mt-3 text-sm font-medium">No {mod.name} records yet</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Title</th>
                  {mod.fields.slice(0, 4).map((f) => (
                    <th key={f.name} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">{f.label}</th>
                  ))}
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Created</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{record.title}</td>
                    {mod.fields.slice(0, 4).map((f) => (
                      <td key={f.name} className="px-5 py-3.5 text-slate-500">
                        {f.type === "checkbox"
                          ? (record.data[f.name] ? "✓" : "—")
                          : String(record.data[f.name] ?? "—")}
                      </td>
                    ))}
                    <td className="px-5 py-3.5 text-slate-400 text-xs">{record.created_at.split("T")[0]}</td>
                    <td className="px-5 py-3.5">
                      <button onClick={() => deleteRecord(record.id)}
                        className="text-slate-200 hover:text-red-400 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
