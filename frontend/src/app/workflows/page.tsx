"use client";

import AppLayout from "@/components/ui/AppLayout";
import { workflowRules } from "@/lib/api";
import type { WorkflowRule } from "@/types";
import { Plus, Power, Trash2, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ENTITIES = ["engagement", "lead", "contact"];
const FIELD_OPTIONS: Record<string, string[]> = {
  engagement: ["status"],
  lead: ["status"],
  contact: ["follow_up_date"],
};
const ENGAGEMENT_STATUSES = ["prospect", "proposal_sent", "negotiation", "active", "completed", "lost"];
const LEAD_STATUSES = ["new", "contacted", "qualified", "converted", "lost"];
const ACTION_TYPES = [
  { value: "create_task", label: "Create a Task" },
  { value: "log_note",    label: "Log a Note" },
  { value: "send_email",  label: "Send an Email" },
];

const ENTITY_BADGE: Record<string, string> = {
  engagement: "bg-purple-100 text-purple-700",
  lead:       "bg-blue-100 text-blue-700",
  contact:    "bg-emerald-100 text-emerald-700",
};
const ACTION_BADGE: Record<string, string> = {
  create_task: "bg-amber-100 text-amber-700",
  log_note:    "bg-slate-100 text-slate-600",
  send_email:  "bg-blue-100 text-blue-700",
};

type ActionParams = Record<string, string | number>;

const BLANK = {
  name: "", trigger_entity: "engagement", trigger_field: "status",
  trigger_value: "proposal_sent", action_type: "create_task",
  action_params: { title: "", due_days: 3, priority: "high" } as ActionParams,
};

export default function WorkflowsPage() {
  const router = useRouter();
  const [rules, setRules] = useState<WorkflowRule[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...BLANK, action_params: { ...BLANK.action_params } });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    workflowRules.list().then(setRules).finally(() => setLoading(false));
  }, [router]);

  function setField(key: string, value: string | number) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function setParam(key: string, value: string | number) {
    setForm((f) => ({ ...f, action_params: { ...f.action_params, [key]: value } }));
  }

  const triggerValues = form.trigger_entity === "engagement" ? ENGAGEMENT_STATUSES : LEAD_STATUSES;

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const rule = await workflowRules.create(form);
      setRules((prev) => [rule, ...prev]);
      setShowForm(false);
      setForm({ ...BLANK, action_params: { ...BLANK.action_params } });
    } finally { setSaving(false); }
  }

  async function toggleActive(rule: WorkflowRule) {
    const updated = await workflowRules.update(rule.id, { is_active: !rule.is_active });
    setRules((prev) => prev.map((r) => r.id === updated.id ? updated : r));
  }

  async function deleteRule(id: string) {
    await workflowRules.delete(id);
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Workflow Rules</h1>
            <p className="mt-1 text-sm text-slate-500">Trigger automatic actions when records change</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} /> New Rule
          </button>
        </div>

        {/* Rule builder form */}
        {showForm && (
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-blue-200">
            <h2 className="mb-5 font-semibold text-slate-800">New Automation Rule</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Rule Name</label>
                <input value={form.name} onChange={(e) => setField("name", e.target.value)}
                  placeholder="e.g. Proposal follow-up task"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </div>

              {/* Trigger section */}
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">When</p>
                <div className="flex flex-wrap gap-3 items-center text-sm">
                  <select value={form.trigger_entity} onChange={(e) => setField("trigger_entity", e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 capitalize">
                    {ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                  <span className="text-slate-400">status changes to</span>
                  <select value={form.trigger_value} onChange={(e) => setField("trigger_value", e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400">
                    {triggerValues.map((v) => (
                      <option key={v} value={v}>{v.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action section */}
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">Then</p>
                <div className="space-y-3">
                  <select value={form.action_type} onChange={(e) => setField("action_type", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400">
                    {ACTION_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                  </select>

                  {form.action_type === "create_task" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Task Title</label>
                        <input value={String(form.action_params.title ?? "")} onChange={(e) => setParam("title", e.target.value)}
                          placeholder="e.g. Follow up on proposal"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Due in (days)</label>
                        <input type="number" value={form.action_params.due_days ?? 3} onChange={(e) => setParam("due_days", parseInt(e.target.value))}
                          min={0} max={30}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      </div>
                    </div>
                  )}

                  {(form.action_type === "send_email" || form.action_type === "log_note") && (
                    <div className="space-y-2">
                      <input value={String(form.action_params.subject ?? "")} onChange={(e) => setParam("subject", e.target.value)}
                        placeholder="Subject"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      <textarea value={String(form.action_params.body ?? "")} onChange={(e) => setParam("body", e.target.value)}
                        placeholder="Body" rows={2}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      {form.action_type === "send_email" && (
                        <input value={String(form.action_params.to_email ?? "")} onChange={(e) => setParam("to_email", e.target.value)}
                          placeholder="To email address"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400" />
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={save} disabled={saving || !form.name.trim()}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  {saving ? "Saving…" : "Create Rule"}
                </button>
                <button onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rules list */}
        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : rules.length === 0 && !showForm ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <Zap size={40} />
            <p className="mt-3 text-sm font-medium">No workflow rules yet</p>
            <p className="text-xs">Rules fire automatically when records change</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rules.map((rule) => (
              <div key={rule.id}
                className={`flex items-start gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 transition-all ${rule.is_active ? "ring-slate-100" : "opacity-60 ring-slate-100"}`}>
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${rule.is_active ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-400"}`}>
                  <Zap size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900">{rule.name}</p>
                    {!rule.is_active && <span className="text-xs text-slate-400">(paused)</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-full px-2.5 py-1 font-medium ${ENTITY_BADGE[rule.trigger_entity] ?? "bg-slate-100 text-slate-600"}`}>
                      {rule.trigger_entity}
                    </span>
                    <span className="text-slate-400">status = <strong className="text-slate-600">{rule.trigger_value.replace(/_/g, " ")}</strong></span>
                    <span className="text-slate-300">→</span>
                    <span className={`rounded-full px-2.5 py-1 font-medium ${ACTION_BADGE[rule.action_type] ?? "bg-slate-100 text-slate-600"}`}>
                      {rule.action_type.replace(/_/g, " ")}
                    </span>
                    {rule.action_params.title && (
                      <span className="text-slate-500">"{rule.action_params.title}"</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">Fired {rule.run_count} times</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => toggleActive(rule)}
                    title={rule.is_active ? "Pause" : "Activate"}
                    className={`rounded-lg p-2 transition-colors ${rule.is_active ? "text-emerald-600 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}`}>
                    <Power size={16} />
                  </button>
                  <button onClick={() => deleteRule(rule.id)}
                    className="rounded-lg p-2 text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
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
