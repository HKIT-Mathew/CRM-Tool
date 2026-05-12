"use client";

import AppLayout from "@/components/ui/AppLayout";
import { contacts, followUps } from "@/lib/api";
import type { FollowUpContact } from "@/types";
import { Bell, Building2, Check, Mail, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const SNOOZE_OPTIONS = [
  { label: "Tomorrow",  days: 1 },
  { label: "+3 days",   days: 3 },
  { label: "+1 week",   days: 7 },
  { label: "+2 weeks",  days: 14 },
  { label: "+1 month",  days: 30 },
];

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function ContactRow({
  contact,
  onUpdate,
}: {
  contact: FollowUpContact;
  onUpdate: (id: string, date: string | null) => void;
}) {
  const [loading, setLoading] = useState(false);

  async function reschedule(date: string | null) {
    setLoading(true);
    try {
      await contacts.update(contact.id, { follow_up_date: date ?? undefined });
      onUpdate(contact.id, date);
    } finally {
      setLoading(false); }
  }

  return (
    <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 transition-opacity ${loading ? "opacity-50" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-600">
            {contact.name[0]}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{contact.name}</p>
            <p className="flex items-center gap-1 text-sm text-slate-500">
              <Building2 size={13} /> {contact.org_name}
              {contact.role && <span className="ml-1 text-slate-300">· {contact.role}</span>}
            </p>
            <div className="mt-1 flex gap-3 text-xs text-slate-400">
              {contact.email && <span className="flex items-center gap-1"><Mail size={11} />{contact.email}</span>}
              {contact.phone && <span className="flex items-center gap-1"><Phone size={11} />{contact.phone}</span>}
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <button
            onClick={() => reschedule(null)}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <Check size={12} /> Done
          </button>
          <div className="flex flex-wrap justify-end gap-1">
            {SNOOZE_OPTIONS.map(({ label, days }) => (
              <button
                key={days}
                onClick={() => reschedule(addDays(days))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FollowUpsPage() {
  const router = useRouter();
  const [overdue, setOverdue] = useState<FollowUpContact[]>([]);
  const [upcoming, setUpcoming] = useState<FollowUpContact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([followUps.overdue(), followUps.upcoming(14)])
      .then(([o, u]) => { setOverdue(o); setUpcoming(u); })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  function handleUpdate(id: string, newDate: string | null) {
    // Remove from overdue list; if rescheduled, refresh upcoming
    setOverdue((prev) => prev.filter((c) => c.id !== id));
    if (newDate) {
      followUps.upcoming(14).then(setUpcoming);
    } else {
      setUpcoming((prev) => prev.filter((c) => c.id !== id));
    }
  }

  if (loading) return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Follow-ups</h1>
          <p className="mt-1 text-sm text-slate-500">
            {overdue.length} overdue · {upcoming.length} coming up in 14 days
          </p>
        </div>

        {/* Overdue */}
        <section className="mb-8">
          <div className="mb-3 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-red-500" />
            <h2 className="font-semibold text-slate-800">Overdue</h2>
            {overdue.length > 0 && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
                {overdue.length}
              </span>
            )}
          </div>
          {overdue.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-5 text-emerald-700">
              <Check size={20} />
              <p className="font-medium">All caught up — no overdue follow-ups!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {overdue.map((c) => (
                <ContactRow key={c.id} contact={c} onUpdate={handleUpdate} />
              ))}
            </div>
          )}
        </section>

        {/* Upcoming */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-blue-400" />
            <h2 className="font-semibold text-slate-800">Coming Up (next 14 days)</h2>
          </div>
          {upcoming.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-5 text-slate-400">
              <Bell size={20} />
              <p>No upcoming follow-ups scheduled.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((c) => (
                <ContactRow key={c.id} contact={c} onUpdate={handleUpdate} />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
