"use client";

import AppLayout from "@/components/ui/AppLayout";
import { customModules } from "@/lib/api";
import type { CustomModuleField } from "@/types";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const FIELD_TYPES = ["text", "textarea", "number", "date", "select", "checkbox"] as const;
const ICONS = ["📦", "🔧", "🏗️", "🚗", "📋", "🏷️", "💼", "📍", "🔑", "💡", "📊", "🎯"];

const BLANK_FIELD: CustomModuleField = { name: "", label: "", type: "text", required: false, options: [] };

export default function NewModulePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("📦");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<CustomModuleField[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function addField() {
    setFields((prev) => [...prev, { ...BLANK_FIELD }]);
  }

  function updateField(idx: number, updates: Partial<CustomModuleField>) {
    setFields((prev) => prev.map((f, i) => i === idx ? { ...f, ...updates } : f));
  }

  function removeField(idx: number) {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  }

  function autoSlug(label: string): string {
    return label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
  }

  async function save() {
    if (!name.trim()) { setError("Module name is required"); return; }
    if (fields.some((f) => !f.name.trim() || !f.label.trim())) {
      setError("All fields must have a name and label"); return;
    }
    setSaving(true); setError("");
    try {
      const mod = await customModules.create({ name, icon, description: description || undefined, fields });
      router.push(`/modules/${mod.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create module");
      setSaving(false);
    }
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/modules" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Custom Modules
        </Link>
        <h1 className="mb-6 text-2xl font-bold text-slate-900">New Module</h1>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Module settings */}
          <div className="lg:col-span-1 space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h2 className="mb-4 font-semibold text-slate-800">Module Settings</h2>
              <div className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Module Name *</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Site Visit, Service Ticket"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
                    placeholder="What is this module for?"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Icon</label>
                  <div className="flex flex-wrap gap-2">
                    {ICONS.map((ic) => (
                      <button key={ic} onClick={() => setIcon(ic)}
                        className={`rounded-lg p-2 text-xl transition-all ${icon === ic ? "bg-blue-100 ring-2 ring-blue-400" : "hover:bg-slate-100"}`}>
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Field builder */}
          <div className="lg:col-span-2 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Fields ({fields.length})</h2>
              <button onClick={addField}
                className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-900 transition-colors">
                <Plus size={14} /> Add Field
              </button>
            </div>

            {fields.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-slate-300">
                <p className="text-sm">No fields yet — add fields to define what data this module captures</p>
              </div>
            ) : (
              <div className="space-y-3">
                {fields.map((field, idx) => (
                  <div key={idx} className="rounded-xl bg-slate-50 p-4">
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Label</label>
                        <input value={field.label} onChange={(e) => {
                          updateField(idx, { label: e.target.value, name: autoSlug(e.target.value) });
                        }} placeholder="Display label"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Field Key</label>
                        <input value={field.name} onChange={(e) => updateField(idx, { name: e.target.value })}
                          placeholder="field_key"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-blue-400" />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <select value={field.type} onChange={(e) => updateField(idx, { type: e.target.value as CustomModuleField["type"] })}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400">
                        {FIELD_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                      </select>
                      <label className="flex items-center gap-2 text-sm text-slate-600">
                        <input type="checkbox" checked={field.required} onChange={(e) => updateField(idx, { required: e.target.checked })}
                          className="rounded" />
                        Required
                      </label>
                      {field.type === "select" && (
                        <input value={field.options?.join(", ") ?? ""}
                          onChange={(e) => updateField(idx, { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                          placeholder="Option 1, Option 2, Option 3"
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      )}
                      <button onClick={() => removeField(idx)} className="ml-auto text-slate-300 hover:text-red-500 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <div className="mt-5 flex gap-3">
              <button onClick={save} disabled={saving || !name.trim()}
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {saving ? "Creating…" : `Create ${icon} ${name || "Module"}`}
              </button>
              <Link href="/modules" className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
