"use client";

import AppLayout from "@/components/ui/AppLayout";
import { cadences, contacts } from "@/lib/api";
import type { Cadence, CadenceEnrollment, CadenceStep, Contact } from "@/types";
import {
  ArrowLeft, CheckSquare, Mail, MessageSquare, Play, Plus, Trash2, Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ACTION_TYPES = [
  { value: "create_task", label: "Create Task",  icon: CheckSquare, color: "bg-amber-100 text-amber-700" },
  { value: "send_email",  label: "Send Email",   icon: Mail,        color: "bg-blue-100 text-blue-700" },
  { value: "log_note",    label: "Log Note",     icon: MessageSquare, color: "bg-slate-100 text-slate-600" },
];

function ActionPill({ type }: { type: string }) {
  const meta = ACTION_TYPES.find((a) => a.value === type);
  if (!meta) return null;
  const Icon = meta.icon;
  return (
    <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${meta.color}`}>
      <Icon size={11} /> {meta.label}
    </span>
  );
}

export default function CadenceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [cadence, setCadence] = useState<Cadence | null>(null);
  const [enrollments, setEnrollments] = useState<CadenceEnrollment[]>([]);
  const [contactList, setContactList] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  // Step form
  const [stepDay, setStepDay] = useState(0);
  const [stepAction, setStepAction] = useState("create_task");
  const [stepSubject, setStepSubject] = useState("");
  const [stepBody, setStepBody] = useState("");
  const [addingStep, setAddingStep] = useState(false);

  // Enroll form
  const [selectedContact, setSelectedContact] = useState("");
  const [enrolling, setEnrolling] = useState(false);

  // Processing
  const [processing, setProcessing] = useState(false);
  const [processResult, setProcessResult] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([cadences.get(id), cadences.enrollments(id), contacts.list()])
      .then(([c, e, ct]) => { setCadence(c); setEnrollments(e); setContactList(ct); })
      .catch(() => router.push("/cadences"))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function addStep() {
    if (!stepSubject.trim()) return;
    setAddingStep(true);
    try {
      await cadences.addStep(id, { day_offset: stepDay, action_type: stepAction, subject: stepSubject, body: stepBody || undefined });
      const updated = await cadences.get(id);
      setCadence(updated);
      setStepSubject(""); setStepBody(""); setStepDay(0);
    } finally { setAddingStep(false); }
  }

  async function deleteStep(stepId: string) {
    await cadences.deleteStep(id, stepId);
    const updated = await cadences.get(id);
    setCadence(updated);
  }

  async function enroll() {
    if (!selectedContact) return;
    setEnrolling(true);
    try {
      const e = await cadences.enroll(id, { contact_id: selectedContact });
      setEnrollments((prev) => [e, ...prev]);
      setSelectedContact("");
    } finally { setEnrolling(false); }
  }

  async function runProcess() {
    setProcessing(true);
    setProcessResult(null);
    try {
      const result = await cadences.process();
      setProcessResult(`${result.executed} step${result.executed !== 1 ? "s" : ""} executed`);
      const updated = await cadences.enrollments(id);
      setEnrollments(updated);
    } finally { setProcessing(false); }
  }

  if (loading || !cadence) return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;

  const sortedSteps = [...cadence.steps].sort((a, b) => a.day_offset - b.day_offset);

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/cadences" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Cadences
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">{cadence.name}</h1>
          {cadence.description && <p className="mt-1 text-sm text-slate-400">{cadence.description}</p>}
          <p className="mt-1 text-sm text-slate-400">{sortedSteps.length} steps · {enrollments.length} enrollments</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Steps editor */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h2 className="mb-4 font-semibold text-slate-800">Sequence Steps</h2>

              {/* Step timeline */}
              {sortedSteps.length === 0 ? (
                <p className="mb-4 text-sm text-slate-300">No steps yet. Add one below.</p>
              ) : (
                <ol className="mb-4 space-y-2 border-l-2 border-slate-100 pl-4">
                  {sortedSteps.map((step) => (
                    <li key={step.id} className="flex items-start gap-3 group">
                      <div className="mt-0.5 flex h-6 w-6 shrink-0 -ml-[21px] items-center justify-center rounded-full bg-white ring-2 ring-slate-200 text-xs font-bold text-slate-500">
                        {step.day_offset}
                      </div>
                      <div className="flex-1 rounded-xl bg-slate-50 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ActionPill type={step.action_type} />
                            <p className="text-sm font-medium text-slate-800">{step.subject}</p>
                          </div>
                          <button onClick={() => deleteStep(step.id)}
                            className="shrink-0 text-slate-200 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all">
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {step.body && <p className="mt-1 text-xs text-slate-400 truncate">{step.body}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {/* Add step form */}
              <div className="rounded-xl border border-dashed border-slate-200 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Add Step</p>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">Day</label>
                      <input type="number" value={stepDay} onChange={(e) => setStepDay(parseInt(e.target.value) || 0)} min={0}
                        className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none focus:border-blue-400" />
                    </div>
                    <div className="flex-1">
                      <label className="mb-1 block text-xs text-slate-500">Action</label>
                      <select value={stepAction} onChange={(e) => setStepAction(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none focus:border-blue-400">
                        {ACTION_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </div>
                  </div>
                  <input value={stepSubject} onChange={(e) => setStepSubject(e.target.value)} placeholder="Subject / task title"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400" />
                  {(stepAction === "send_email" || stepAction === "log_note") && (
                    <textarea value={stepBody} onChange={(e) => setStepBody(e.target.value)} placeholder="Body (optional)" rows={2}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400" />
                  )}
                  <button onClick={addStep} disabled={addingStep || !stepSubject.trim()}
                    className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50 transition-colors">
                    <Plus size={14} /> Add Step
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Enrollments */}
          <div className="space-y-4">
            {/* Enroll form */}
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h2 className="mb-4 font-semibold text-slate-800">Enroll a Contact</h2>
              <div className="flex gap-2">
                <select value={selectedContact} onChange={(e) => setSelectedContact(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400">
                  <option value="">Select contact…</option>
                  {contactList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button onClick={enroll} disabled={enrolling || !selectedContact}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  <Plus size={14} /> Enroll
                </button>
              </div>
            </div>

            {/* Process button */}
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h2 className="mb-1 font-semibold text-slate-800">Run Cadence Steps</h2>
              <p className="mb-4 text-sm text-slate-400">Executes all steps that are due today across all active enrollments.</p>
              <button onClick={runProcess} disabled={processing}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors">
                <Play size={14} /> {processing ? "Processing…" : "Process Now"}
              </button>
              {processResult && (
                <p className="mt-2 text-sm font-medium text-emerald-600">✓ {processResult}</p>
              )}
            </div>

            {/* Enrollment list */}
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h2 className="mb-4 font-semibold text-slate-800">Enrollments ({enrollments.length})</h2>
              {enrollments.length === 0 ? (
                <div className="flex items-center gap-2 py-4 text-slate-300"><Users size={20} /><p className="text-sm">No enrollments yet</p></div>
              ) : (
                <ul className="space-y-2">
                  {enrollments.map((e) => {
                    const contact = contactList.find((c) => c.id === e.contact_id);
                    return (
                      <li key={e.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {contact?.name ?? e.contact_id ?? e.lead_id ?? "Unknown"}
                          </p>
                          <p className="text-xs text-slate-400">
                            Started {e.started_at} · Step {e.steps_completed}/{cadence.steps.length}
                          </p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          e.status === "active" ? "bg-emerald-100 text-emerald-700"
                          : e.status === "completed" ? "bg-purple-100 text-purple-700"
                          : "bg-slate-100 text-slate-600"
                        }`}>
                          {e.status}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
