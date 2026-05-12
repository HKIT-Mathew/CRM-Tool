"use client";

import AppLayout from "@/components/ui/AppLayout";
import { customModules } from "@/lib/api";
import type { CustomModule } from "@/types";
import { ArrowRight, Layers, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ModulesPage() {
  const router = useRouter();
  const [list, setList] = useState<CustomModule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    customModules.list().then(setList).finally(() => setLoading(false));
  }, [router]);

  async function deleteModule(id: string) {
    await customModules.delete(id);
    setList((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Custom Modules</h1>
            <p className="mt-1 text-sm text-slate-500">Define your own record types — Site Visits, Service Tickets, Invoices, and more</p>
          </div>
          <Link href="/modules/new"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
            <Plus size={16} /> New Module
          </Link>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <Layers size={40} />
            <p className="mt-3 text-sm font-medium">No custom modules yet</p>
            <p className="text-xs">Create a module to track anything specific to your business</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((mod) => (
              <div key={mod.id} className="group relative rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 hover:ring-blue-200 hover:shadow-md transition-all">
                <Link href={`/modules/${mod.id}`} className="block">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="text-3xl">{mod.icon}</span>
                    <div>
                      <p className="font-semibold text-slate-900">{mod.name}</p>
                      <p className="text-xs text-slate-400">{mod.fields.length} field{mod.fields.length !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                  {mod.description && <p className="text-sm text-slate-500">{mod.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {mod.fields.slice(0, 4).map((f) => (
                      <span key={f.name} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">{f.label}</span>
                    ))}
                    {mod.fields.length > 4 && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-400">+{mod.fields.length - 4} more</span>
                    )}
                  </div>
                </Link>
                <div className="absolute right-3 top-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link href={`/modules/new?edit=${mod.id}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                    <ArrowRight size={14} />
                  </Link>
                  <button onClick={() => deleteModule(mod.id)}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
