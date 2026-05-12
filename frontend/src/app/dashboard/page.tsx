"use client";

import AppLayout from "@/components/ui/AppLayout";
import { dashboard } from "@/lib/api";
import type { Contact, DashboardSummary, Engagement } from "@/types";
import { AlertCircle, ArrowRight, RefreshCw, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function MetricCard({
  label, value, icon: Icon, color, sub,
}: { label: string; value: number; icon: React.ElementType; color: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-4xl font-bold text-slate-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
        </div>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [followUps, setFollowUps] = useState<Contact[]>([]);
  const [renewals, setRenewals] = useState<Engagement[]>([]);
  const [stale, setStale] = useState<Engagement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([dashboard.summary(), dashboard.followUps(), dashboard.renewals(30), dashboard.stale(60)])
      .then(([s, f, r, st]) => { setSummary(s); setFollowUps(f); setRenewals(r); setStale(st); })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex h-screen items-center justify-center text-slate-400">Loading…</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            {summary?.as_of ? `As of ${summary.as_of}` : ""}
          </p>
        </div>

        {/* Metrics */}
        {summary && (
          <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <MetricCard label="Active Engagements" value={summary.active_engagements} icon={TrendingUp} color="bg-blue-500" />
            <MetricCard label="Overdue Follow-ups" value={summary.overdue_followups} icon={AlertCircle} color="bg-red-500" sub="Need attention now" />
            <MetricCard label="Renewals (30d)" value={summary.renewals_next_30_days} icon={RefreshCw} color="bg-amber-500" sub="Coming up soon" />
            <MetricCard label="Stale (60d+)" value={summary.stale_engagements_60d} icon={Users} color="bg-slate-500" sub="No recent activity" />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Overdue follow-ups */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Overdue Follow-ups</h2>
              <Link href="/contacts" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                All contacts <ArrowRight size={12} />
              </Link>
            </div>
            {followUps.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-slate-300">
                <Users size={32} />
                <p className="mt-2 text-sm">All caught up!</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {followUps.slice(0, 6).map((c) => (
                  <li key={c.id} className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.role ?? "—"}</p>
                    </div>
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                      {c.follow_up_date}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Renewals */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Renewals in 30 Days</h2>
              <Link href="/pipeline" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                Pipeline <ArrowRight size={12} />
              </Link>
            </div>
            {renewals.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-slate-300">
                <RefreshCw size={32} />
                <p className="mt-2 text-sm">No upcoming renewals</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {renewals.slice(0, 6).map((e) => (
                  <li key={e.id} className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{e.title}</p>
                      <p className="text-xs text-slate-500">₹{e.value?.toLocaleString() ?? "—"}</p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                      {e.renewal_date}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Stale engagements */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 lg:col-span-2">
            <h2 className="mb-4 font-semibold text-slate-800">
              Stale Clients <span className="ml-1 text-sm font-normal text-slate-400">— no activity in 60+ days</span>
            </h2>
            {stale.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-400">No stale engagements. 🎉</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stale.map((e) => (
                  <div key={e.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-2 rounded-full bg-slate-300" />
                      <p className="text-sm font-medium text-slate-800">{e.title}</p>
                    </div>
                    <Link href={`/engagements/${e.id}`} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                      View <ArrowRight size={12} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
