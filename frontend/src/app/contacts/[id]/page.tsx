"use client";

import AppLayout from "@/components/ui/AppLayout";
import AttachmentsPanel from "@/components/ui/AttachmentsPanel";
import CallLogger from "@/components/ui/CallLogger";
import EmailComposer from "@/components/ui/EmailComposer";
import { comms, contacts, engagements as engApi, tasks } from "@/lib/api";
import type { Activity, Contact, Engagement, TimelineItem } from "@/types";
import {
  ArrowLeft, Bell, Building2, CheckSquare, Clock, Flag,
  Mail, MessageSquare, Phone, Plus, User, Video,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ACTIVITY_ICON: Record<string, React.ElementType> = {
  call: Phone, email: Mail, meeting: Video, note: MessageSquare, task: CheckSquare,
};
const ACTIVITY_COLOR: Record<string, string> = {
  call: "bg-blue-100 text-blue-600", email: "bg-amber-100 text-amber-600",
  meeting: "bg-purple-100 text-purple-600", note: "bg-slate-100 text-slate-500",
  task: "bg-emerald-100 text-emerald-600",
};

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [contact, setContact] = useState<Contact | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [commsHistory, setCommsHistory] = useState<Activity[]>([]);
  const [engList, setEngList] = useState<Engagement[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"timeline" | "communications">("timeline");

  // Modals
  const [showEmail, setShowEmail] = useState(false);
  const [showCall, setShowCall] = useState(false);

  // Quick task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [addingTask, setAddingTask] = useState(false);

  // Follow-up
  const [followUpDate, setFollowUpDate] = useState("");
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([contacts.get(id), contacts.timeline(id), comms.contactHistory(id)])
      .then(([c, t, h]) => { setContact(c); setTimeline(t); setCommsHistory(h); setFollowUpDate(c.follow_up_date ?? ""); })
      .catch(() => router.push("/contacts"))
      .finally(() => setLoading(false));

    // Also fetch engagements for this contact's org (for call logger)
    contacts.get(id).then((c) => {
      engApi.list(c.organization_id).then(setEngList).catch(() => {});
    }).catch(() => {});
  }, [id, router]);

  async function addTask() {
    if (!taskTitle.trim()) return;
    setAddingTask(true);
    try {
      await tasks.create({ title: taskTitle, due_date: taskDue || undefined, contact_id: id, priority: "medium" });
      setTaskTitle(""); setTaskDue("");
      const updated = await contacts.timeline(id);
      setTimeline(updated);
    } finally { setAddingTask(false); }
  }

  async function saveFollowUp() {
    setSavingFollowUp(true);
    try {
      const updated = await contacts.update(id, { follow_up_date: followUpDate || undefined });
      setContact(updated);
    } finally { setSavingFollowUp(false); }
  }

  function onEmailSent(activity: Activity) {
    setCommsHistory((prev) => [activity, ...prev]);
    contacts.timeline(id).then(setTimeline);
  }

  function onCallLogged(activity: Activity) {
    setCommsHistory((prev) => [activity, ...prev]);
    contacts.timeline(id).then(setTimeline);
  }

  const primaryEngagementId = engList[0]?.id;

  if (loading || !contact) return (
    <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>
  );

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/contacts" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Contacts
        </Link>

        {/* Header */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-blue-600">
                {contact.name[0]}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{contact.name}</h1>
                {contact.role && <p className="text-sm text-slate-400">{contact.role}</p>}
                <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
                  {contact.email && <span className="flex items-center gap-1.5"><Mail size={14} />{contact.email}</span>}
                  {contact.phone && <span className="flex items-center gap-1.5"><Phone size={14} />{contact.phone}</span>}
                  {contact.assigned_to && (
                    <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">
                      <User size={11} /> {contact.assigned_to}
                    </span>
                  )}
                  {contact.last_contacted_at && (
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock size={11} /> Last contacted {contact.last_contacted_at}
                    </span>
                  )}
                  <Link href={`/organizations/${contact.organization_id}`} className="flex items-center gap-1.5 text-blue-600 hover:underline">
                    <Building2 size={14} /> View Org
                  </Link>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex shrink-0 gap-2">
              {contact.email && primaryEngagementId && (
                <button onClick={() => setShowEmail(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-600 transition-colors">
                  <Mail size={14} /> Email
                </button>
              )}
              {primaryEngagementId && (
                <button onClick={() => setShowCall(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors">
                  <Phone size={14} /> Log Call
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"><Bell size={15} /> Follow-up Date</h3>
              <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              <button onClick={saveFollowUp} disabled={savingFollowUp}
                className="mt-2 w-full rounded-xl bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {savingFollowUp ? "Saving…" : "Set Follow-up"}
              </button>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"><Flag size={15} /> Add Task</h3>
              <div className="space-y-2">
                <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTask()}
                  placeholder="Task title…"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                <button onClick={addTask} disabled={addingTask || !taskTitle.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50 transition-colors">
                  <Plus size={14} /> Add
                </button>
              </div>
            </div>

            <AttachmentsPanel entityType="contact" entityId={id} />
          </div>

          {/* Main area */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="mb-4 flex gap-1 rounded-xl bg-slate-100 p-1 w-fit">
              {([
                { key: "timeline", label: `Timeline (${timeline.length})` },
                { key: "communications", label: `Emails & Calls (${commsHistory.length})` },
              ] as const).map(({ key, label }) => (
                <button key={key} onClick={() => setActiveTab(key)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                    activeTab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
              {/* Timeline tab */}
              {activeTab === "timeline" && (
                timeline.length === 0 ? (
                  <div className="flex flex-col items-center py-12 text-slate-300">
                    <MessageSquare size={36} /><p className="mt-2 text-sm">No activity yet</p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {timeline.map((item) => {
                      const Icon = ACTIVITY_ICON[item.activity_type] ?? MessageSquare;
                      const color = ACTIVITY_COLOR[item.activity_type] ?? "bg-slate-100 text-slate-500";
                      return (
                        <li key={item.id} className={`flex gap-3 ${item.item_type === "task" && item.done ? "opacity-50" : ""}`}>
                          <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${color}`}>
                            <Icon size={14} />
                          </div>
                          <div className="flex-1 rounded-xl bg-slate-50 px-4 py-3">
                            <div className="flex items-start justify-between gap-2">
                              <p className={`text-sm font-semibold text-slate-900 ${item.item_type === "task" && item.done ? "line-through" : ""}`}>
                                {item.title}
                              </p>
                              <span className="shrink-0 text-xs text-slate-400">{item.date}</span>
                            </div>
                            <p className="text-xs text-slate-400">{item.sub}</p>
                            {item.body && <p className="mt-1 text-sm text-slate-500">{item.body}</p>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )
              )}

              {/* Communications tab */}
              {activeTab === "communications" && (
                commsHistory.length === 0 ? (
                  <div className="flex flex-col items-center py-12 text-slate-300">
                    <Mail size={36} /><p className="mt-2 text-sm">No emails or calls logged yet</p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {commsHistory.map((a) => {
                      const isEmail = a.activity_type === "email";
                      return (
                        <li key={a.id} className="rounded-xl bg-slate-50 px-4 py-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className={`flex h-7 w-7 items-center justify-center rounded-full ${isEmail ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"}`}>
                                {isEmail ? <Mail size={13} /> : <Phone size={13} />}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{a.subject}</p>
                                {isEmail && a.recipient_email && (
                                  <p className="text-xs text-slate-400">To: {a.recipient_email}</p>
                                )}
                                {!isEmail && a.duration_minutes && (
                                  <p className="text-xs text-slate-400">{a.duration_minutes} min call</p>
                                )}
                              </div>
                            </div>
                            <span className="shrink-0 text-xs text-slate-400">{a.occurred_at ?? a.created_at.split("T")[0]}</span>
                          </div>
                          {a.body && <p className="mt-2 pl-9 text-sm text-slate-500 line-clamp-3">{a.body}</p>}
                        </li>
                      );
                    })}
                  </ul>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showEmail && contact.email && primaryEngagementId && (
        <EmailComposer
          contactId={id}
          contactName={contact.name}
          contactEmail={contact.email}
          engagementId={primaryEngagementId}
          onSent={onEmailSent}
          onClose={() => setShowEmail(false)}
        />
      )}
      {showCall && primaryEngagementId && (
        <CallLogger
          engagementId={primaryEngagementId}
          onLogged={onCallLogged}
          onClose={() => setShowCall(false)}
        />
      )}
    </AppLayout>
  );
}
