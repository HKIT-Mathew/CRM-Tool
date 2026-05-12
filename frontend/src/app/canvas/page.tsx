"use client";

import AppLayout from "@/components/ui/AppLayout";
import { canvasApi, type CanvasField } from "@/lib/api";
import { Eye, EyeOff, GripVertical, RefreshCw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const ENTITIES = [
  { key: "organization", label: "Organization Detail" },
  { key: "contact",      label: "Contact Detail" },
];

function FieldRow({
  field,
  onToggle,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  isOver,
}: {
  field: CanvasField;
  onToggle: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  isDragging: boolean;
  isOver: boolean;
}) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-40 scale-95" : ""
      } ${isOver ? "ring-2 ring-blue-400 bg-blue-50" : "bg-white ring-1 ring-slate-100 hover:ring-slate-200"}`}
    >
      <GripVertical size={16} className="shrink-0 text-slate-300" />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${field.visible ? "text-slate-900" : "text-slate-400 line-through"}`}>
          {field.label}
        </p>
        <p className="text-xs text-slate-400 font-mono">{field.field}</p>
      </div>
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{field.group}</span>
      <button onClick={onToggle} className="shrink-0 transition-colors">
        {field.visible
          ? <Eye size={16} className="text-blue-500 hover:text-blue-700" />
          : <EyeOff size={16} className="text-slate-300 hover:text-slate-500" />}
      </button>
    </div>
  );
}

export default function CanvasPage() {
  const router = useRouter();
  const [entity, setEntity] = useState("organization");
  const [layout, setLayout] = useState<CanvasField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const draggingIndex = useRef<number | null>(null);
  const overIndex = useRef<number | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    loadLayout();
  }, [entity, router]);

  async function loadLayout() {
    setLoading(true);
    try {
      const data = await canvasApi.get(entity);
      setLayout([...data.layout].sort((a, b) => a.order - b.order));
    } finally { setLoading(false); }
  }

  function toggleVisible(idx: number) {
    setLayout((prev) => prev.map((f, i) => i === idx ? { ...f, visible: !f.visible } : f));
  }

  function handleDrop(targetIdx: number) {
    const from = draggingIndex.current;
    if (from === null || from === targetIdx) return;
    setLayout((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((f, i) => ({ ...f, order: i }));
    });
    draggingIndex.current = null;
    overIndex.current = null;
  }

  async function save() {
    setSaving(true);
    try {
      await canvasApi.save(entity, layout.map((f, i) => ({ ...f, order: i })));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally { setSaving(false); }
  }

  async function reset() {
    const data = await canvasApi.reset(entity);
    setLayout([...data.layout].sort((a, b) => a.order - b.order));
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Canvas View</h1>
          <p className="mt-1 text-sm text-slate-500">Customize which fields appear on detail pages and in what order</p>
        </div>

        {/* Entity selector */}
        <div className="mb-6 flex gap-2">
          {ENTITIES.map(({ key, label }) => (
            <button key={key} onClick={() => setEntity(key)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                entity === key ? "bg-blue-600 text-white" : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Drag-and-drop editor */}
            <div className="lg:col-span-2 rounded-2xl bg-slate-50 p-6">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">Field Order & Visibility</p>
                <p className="text-xs text-slate-400">Drag to reorder · Click eye to show/hide</p>
              </div>
              <div className="space-y-2">
                {layout.map((field, idx) => (
                  <FieldRow
                    key={field.field}
                    field={field}
                    onToggle={() => toggleVisible(idx)}
                    onDragStart={() => { draggingIndex.current = idx; }}
                    onDragOver={(e) => { e.preventDefault(); overIndex.current = idx; }}
                    onDrop={() => handleDrop(idx)}
                    isDragging={false}
                    isOver={false}
                  />
                ))}
              </div>
            </div>

            {/* Preview + actions */}
            <div className="space-y-4">
              {/* Preview */}
              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                <p className="mb-3 text-sm font-semibold text-slate-700">Preview</p>
                <div className="space-y-2">
                  {layout.filter((f) => f.visible).map((f) => (
                    <div key={f.field} className="rounded-lg bg-slate-50 px-3 py-2">
                      <p className="text-xs font-medium text-slate-500">{f.label}</p>
                      <div className="mt-1 h-3 rounded bg-slate-200 w-3/4" />
                    </div>
                  ))}
                </div>
                {layout.filter((f) => !f.visible).length > 0 && (
                  <p className="mt-3 text-xs text-slate-400">
                    {layout.filter((f) => !f.visible).length} field{layout.filter((f) => !f.visible).length !== 1 ? "s" : ""} hidden
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <button onClick={save} disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  <Save size={15} /> {saving ? "Saving…" : saved ? "Saved!" : "Save Layout"}
                </button>
                <button onClick={reset}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                  <RefreshCw size={15} /> Reset to Default
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
