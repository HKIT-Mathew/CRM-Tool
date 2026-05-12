"use client";

import AppLayout from "@/components/ui/AppLayout";
import AttachmentsPanel from "@/components/ui/AttachmentsPanel";
import { engagements } from "@/lib/api";
import type { Activity, Engagement } from "@/types";
import { ArrowLeft, Calendar, IndianRupee, MessageSquare, Phone, RefreshCw, User, Video } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  call: Phone, email: MessageSquare, meeting: Video, note: MessageSquare,
};

const ACTIVITY_COLORS: Record<string, string> = {
  call: "bg-blue-100 text-blue-600",
  email: "bg-amber-100 text-amber-600",
  meeting: "bg-purple-100 text-purple-600",
  note: "bg-slate-100 text-slate-600",
};

const STATUS_STYLES: Record<string, string> = {
  prospect: "bg-slate-100 text-slate-600",
  proposal_sent: "bg-blue-100 text-blue-700",
  negotiation: "bg-amber-100 text-amber-700",
  active: "bg-emerald-100 text-emerald-700",
  on_hold: "bg-yellow-100 text-yellow-700",
  completed: "bg-purple-100 text-purple-700",
  lost: "bg-red-100 text-red-600",
};

const ACTIVITY_TYPES = ["note", "call", "email", "meeting"];

export default function EngagementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [eng, setEng] = useState<Engagement | null>(null);
  const [timeline, setTimeline] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [actType, setActType] = useState("note");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([engagements.get(id), engagements.activities.list(id)])
      .then(([e, a]) => { setEng(e); setTimeline(a); })
      .catch(() => router.push("/organizations"))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function logActivity() {
    if (!subject.trim()) return;
    setSubmitting(true);
    try {
      const act = await engagements.activities.create(id, {
        activity_type: actType, subject,
        body: body || undefined,
        occurred_at: new Date().toISOString().split("T")[0],
      });
      setTimeline([act, ...timeline]);
      setSubject(""); setBody("");
    } finally { setSubmitting(false); }
  }

  if (loading || !eng) return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/pipeline" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Pipeline
        </Link>

        {/* Engagement header */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{eng.title}</h1>
              {eng.description && <p className="mt-1 text-sm text-slate-500">{eng.description}</p>}
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">
                {eng.value && (
                  <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                    <IndianRupee size={14} /> {eng.value.toLocaleString()}
                  </span>
                )}
                {eng.renewal_date && (
                  <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Renews {eng.renewal_date}</span>
                )}
                {eng.start_date && (
                  <span className="flex items-center gap-1.5"><Calendar size={14} /> Started {eng.start_date}</span>
                )}
                {eng.assigned_to && (
                  <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">
                    <User size={11} /> {eng.assigned_to}
                  </span>
                )}
              </div>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold capitalize ${STATUS_STYLES[eng.status] ?? "bg-slate-100 text-slate-600"}`}>
              {eng.status.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Log activity */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            <h2 className="mb-4 font-semibold text-slate-800">Log Activity</h2>
            <form onSubmit={(e) => { e.preventDefault(); logActivity(); }} className="space-y-3">
              <div className="flex gap-2">
                {ACTIVITY_TYPES.map((t) => (
                  <button key={t} type="button" onClick={() => setActType(t)}
                    className={`flex-1 rounded-xl py-2 text-xs font-semibold capitalize transition-all ${
                      actType === t ? "bg-blue-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}>
                    {t}
                  </button>
                ))}
              </div>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject / summary" required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3}
                placeholder="Details (optional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              <button type="submit" disabled={submitting}
                className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {submitting ? "Saving…" : "Log"}
              </button>
            </form>
          </div>

          {/* Timeline */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            <h2 className="mb-4 font-semibold text-slate-800">Activity Timeline</h2>
            {timeline.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-slate-300">
                <MessageSquare size={32} /><p className="mt-2 text-sm">No activities yet</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {timeline.map((a) => {
                  const Icon = ACTIVITY_ICONS[a.activity_type] ?? MessageSquare;
                  const color = ACTIVITY_COLORS[a.activity_type] ?? "bg-slate-100 text-slate-600";
                  return (
                    <li key={a.id} className="flex gap-3">
                      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${color}`}>
                        <Icon size={14} />
                      </div>
                      <div className="flex-1 rounded-xl bg-slate-50 px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{a.subject}</p>
                          <span className="shrink-0 text-xs text-slate-400">{a.occurred_at ?? a.created_at.split("T")[0]}</span>
                        </div>
                        {a.body && <p className="mt-1 text-sm text-slate-500">{a.body}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-6">
          <AttachmentsPanel entityType="engagement" entityId={id} />
        </div>
      </div>
    </AppLayout>
  );
}
