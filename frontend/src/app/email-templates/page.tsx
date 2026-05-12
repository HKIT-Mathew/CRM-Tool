"use client";

import AppLayout from "@/components/ui/AppLayout";
import { emailTemplates } from "@/lib/api";
import type { EmailTemplate } from "@/types";
import { Edit2, Mail, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const CATEGORIES = ["follow-up", "proposal", "renewal", "onboarding", "general"];

const VARIABLES = ["{{contact_name}}", "{{contact_email}}", "{{contact_role}}", "{{org_name}}", "{{org_industry}}", "{{engagement_title}}"];

export default function EmailTemplatesPage() {
  const router = useRouter();
  const [list, setList] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "", body: "", category: "general" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    emailTemplates.list().then(setList).finally(() => setLoading(false));
  }, [router]);

  function openNew() { setEditing(null); setForm({ name: "", subject: "", body: "", category: "general" }); setShowForm(true); }
  function openEdit(t: EmailTemplate) { setEditing(t); setForm({ name: t.name, subject: t.subject, body: t.body, category: t.category ?? "general" }); setShowForm(true); }
  function set(k: string, v: string) { setForm((f) => ({ ...f, [k]: v })); }
  function insertVar(v: string) { setForm((f) => ({ ...f, body: f.body + v })); }

  async function save() {
    if (!form.name.trim() || !form.subject.trim() || !form.body.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        const updated = await emailTemplates.update(editing.id, form);
        setList((prev) => prev.map((t) => t.id === updated.id ? updated : t));
      } else {
        const created = await emailTemplates.create(form);
        setList((prev) => [created, ...prev]);
      }
      setShowForm(false);
    } finally { setSaving(false); }
  }

  async function deleteTemplate(id: string) {
    await emailTemplates.delete(id);
    setList((prev) => prev.filter((t) => t.id !== id));
  }

  const grouped = CATEGORIES.reduce<Record<string, EmailTemplate[]>>((acc, cat) => {
    acc[cat] = list.filter((t) => (t.category ?? "general") === cat);
    return acc;
  }, {});

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Email Templates</h1>
            <p className="mt-1 text-sm text-slate-500">Reusable templates with auto-fill variables</p>
          </div>
          <button onClick={openNew}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
            <Plus size={16} /> New Template
          </button>
        </div>

        {/* Variable reference */}
        <div className="mb-6 rounded-2xl bg-blue-50 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-600">Available Variables</p>
          <div className="flex flex-wrap gap-2">
            {VARIABLES.map((v) => (
              <code key={v} className="rounded-lg bg-white px-2.5 py-1 text-xs font-mono text-blue-700 shadow-sm">{v}</code>
            ))}
          </div>
        </div>

        {/* Template form */}
        {showForm && (
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-blue-200">
            <h2 className="mb-4 font-semibold text-slate-800">{editing ? "Edit Template" : "New Template"}</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Name</label>
                  <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Template name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Category</label>
                  <select value={form.category} onChange={(e) => set("category", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Subject</label>
                <input value={form.subject} onChange={(e) => set("subject", e.target.value)} placeholder="Subject line — use {{variables}}"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-700">Body</label>
                  <div className="flex flex-wrap gap-1">
                    {VARIABLES.slice(0, 4).map((v) => (
                      <button key={v} type="button" onClick={() => insertVar(v)}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-slate-600 hover:bg-blue-100 hover:text-blue-700 transition-colors">
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea value={form.body} onChange={(e) => set("body", e.target.value)} rows={6}
                  placeholder="Email body — click variable buttons above to insert"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </div>
              <div className="flex gap-3">
                <button onClick={save} disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  {saving ? "Saving…" : editing ? "Update" : "Create"}
                </button>
                <button onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Template list by category */}
        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : list.length === 0 && !showForm ? (
          <div className="flex flex-col items-center py-20 text-slate-300"><Mail size={40} /><p className="mt-3 text-sm font-medium">No templates yet</p></div>
        ) : (
          <div className="space-y-6">
            {CATEGORIES.map((cat) => {
              const templates = grouped[cat] ?? [];
              if (!templates.length) return null;
              return (
                <div key={cat}>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400 capitalize">{cat}</h3>
                  <div className="space-y-2">
                    {templates.map((t) => (
                      <div key={t.id} className="flex items-start justify-between rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900">{t.name}</p>
                          <p className="mt-0.5 text-sm text-slate-500">{t.subject}</p>
                          <p className="mt-1 text-xs text-slate-400 line-clamp-2 font-mono">{t.body}</p>
                        </div>
                        <div className="flex shrink-0 gap-1 ml-4">
                          <button onClick={() => openEdit(t)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                            <Edit2 size={15} />
                          </button>
                          <button onClick={() => deleteTemplate(t.id)} className="rounded-lg p-2 text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
