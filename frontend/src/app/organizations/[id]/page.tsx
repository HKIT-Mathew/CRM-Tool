"use client";

import AppLayout from "@/components/ui/AppLayout";
import { contacts, engagements, orgs } from "@/lib/api";
import type { Contact, Engagement, OrgStats, Organization, TimelineItem } from "@/types";
import {
  ArrowLeft, Building2, Calendar, CheckSquare, ChevronRight,
  Globe, IndianRupee, Mail, MessageSquare, Phone, RefreshCw, Video,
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
const STATUS_STYLES: Record<string, string> = {
  prospect: "bg-slate-100 text-slate-600", proposal_sent: "bg-blue-100 text-blue-700",
  negotiation: "bg-amber-100 text-amber-700", active: "bg-emerald-100 text-emerald-700",
  on_hold: "bg-yellow-100 text-yellow-700", completed: "bg-purple-100 text-purple-700",
  lost: "bg-red-100 text-red-600",
};

function StatBadge({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100 text-center">
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-600">{label}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export default function OrgDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [org, setOrg] = useState<Organization | null>(null);
  const [contactList, setContactList] = useState<Contact[]>([]);
  const [engList, setEngList] = useState<Engagement[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [stats, setStats] = useState<OrgStats | null>(null);
  const [activeTab, setActiveTab] = useState<"timeline" | "contacts" | "engagements">("timeline");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([
      orgs.get(id), contacts.list(id), engagements.list(id),
      orgs.timeline(id), orgs.stats(id),
    ])
      .then(([o, c, e, t, s]) => {
        setOrg(o); setContactList(c); setEngList(e); setTimeline(t); setStats(s);
      })
      .catch(() => router.push("/organizations"))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading || !org) return (
    <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>
  );

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/organizations" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Organizations
        </Link>

        {/* Header */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <div className="flex items-start gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-3xl font-bold text-blue-600">
              {org.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-slate-900">{org.name}</h1>
              <p className="text-sm text-slate-400">{org.industry ?? "—"}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
                {org.phone && <span className="flex items-center gap-1.5"><Phone size={14} />{org.phone}</span>}
                {org.website && <span className="flex items-center gap-1.5"><Globe size={14} />{org.website}</span>}
              </div>
              {Object.keys(org.custom_values).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.entries(org.custom_values).map(([k, v]) => (
                    <span key={k} className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">{k}: {v}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats row */}
        {stats && (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBadge label="Contacts" value={stats.total_contacts} />
            <StatBadge label="Engagements" value={stats.total_engagements} />
            <StatBadge label="Active" value={stats.active_engagements} />
            <StatBadge
              label="Pipeline Value"
              value={stats.pipeline_value > 0 ? `₹${stats.pipeline_value.toLocaleString()}` : "—"}
            />
          </div>
        )}

        {/* Tabs */}
        <div className="mb-4 flex gap-1 rounded-xl bg-slate-100 p-1 w-fit">
          {([
            { key: "timeline", label: `Timeline (${timeline.length})` },
            { key: "contacts", label: `Contacts (${contactList.length})` },
            { key: "engagements", label: `Engagements (${engList.length})` },
          ] as const).map(({ key, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                activeTab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* Timeline tab */}
        {activeTab === "timeline" && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            {timeline.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-slate-300">
                <Building2 size={40} />
                <p className="mt-3 text-sm font-medium">No activity recorded yet</p>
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
                          <div>
                            <p className={`text-sm font-semibold text-slate-900 ${item.item_type === "task" && item.done ? "line-through" : ""}`}>
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-400">{item.sub}</p>
                          </div>
                          <span className="shrink-0 text-xs text-slate-400">{item.date}</span>
                        </div>
                        {item.body && <p className="mt-1.5 text-sm text-slate-500">{item.body}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Contacts tab */}
        {activeTab === "contacts" && (
          <div className="space-y-2">
            {contactList.length === 0 ? (
              <p className="py-12 text-center text-slate-300">No contacts</p>
            ) : contactList.map((c) => (
              <Link key={c.id} href={`/contacts/${c.id}`}
                className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100 hover:ring-blue-200 hover:shadow-md transition-all group">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-500">
                  {c.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <p className="text-sm text-slate-400">{c.role ?? "—"} · {c.email ?? "—"}</p>
                  {c.follow_up_date && <p className="text-xs text-blue-500 mt-0.5">Follow-up: {c.follow_up_date}</p>}
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
              </Link>
            ))}
          </div>
        )}

        {/* Engagements tab */}
        {activeTab === "engagements" && (
          <div className="space-y-2">
            {engList.length === 0 ? (
              <p className="py-12 text-center text-slate-300">No engagements</p>
            ) : engList.map((e) => (
              <Link key={e.id} href={`/engagements/${e.id}`}
                className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100 hover:ring-blue-200 hover:shadow-md transition-all group">
                <div>
                  <p className="font-semibold text-slate-900">{e.title}</p>
                  <div className="mt-1 flex items-center gap-3 text-sm">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[e.status] ?? "bg-slate-100 text-slate-600"}`}>
                      {e.status.replace(/_/g, " ")}
                    </span>
                    {e.value && (
                      <span className="flex items-center gap-1 text-emerald-600 font-medium text-xs">
                        <IndianRupee size={11} />{Number(e.value).toLocaleString()}
                      </span>
                    )}
                    {e.renewal_date && (
                      <span className="flex items-center gap-1 text-slate-400 text-xs">
                        <RefreshCw size={11} />{e.renewal_date}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
