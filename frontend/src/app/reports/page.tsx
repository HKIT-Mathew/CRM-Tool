"use client";

import AppLayout from "@/components/ui/AppLayout";
import { reports } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STAGE_COLORS: Record<string, string> = {
  prospect: "#94a3b8", proposal_sent: "#60a5fa", negotiation: "#fbbf24",
  active: "#34d399", completed: "#a78bfa", lost: "#f87171",
};

const FUNNEL_COLORS: Record<string, string> = {
  new: "#94a3b8", contacted: "#60a5fa", qualified: "#34d399",
  converted: "#a78bfa", lost: "#f87171",
};

function ChartCard({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
      <h2 className="font-semibold text-slate-800">{title}</h2>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

type PipelineRow = { stage: string; label: string; count: number; value: number };
type FunnelRow = { status: string; label: string; count: number };
type ActivityRow = Record<string, number | string>;
type ForecastRow = { month: string; value: number };

export default function ReportsPage() {
  const router = useRouter();
  const [pipeline, setPipeline] = useState<PipelineRow[]>([]);
  const [funnel, setFunnel] = useState<FunnelRow[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [forecast, setForecast] = useState<ForecastRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    Promise.all([
      reports.pipeline(),
      reports.leadsFunnel(),
      reports.activityVolume(8),
      reports.revenueForecast(6),
    ])
      .then(([p, f, a, r]) => {
        setPipeline(p as PipelineRow[]);
        setFunnel(f as FunnelRow[]);
        setActivity(a as ActivityRow[]);
        setForecast(r as ForecastRow[]);
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  // Derived numbers for summary cards
  const totalPipelineValue = pipeline
    .filter((p) => !["lost", "completed"].includes(p.stage))
    .reduce((s, p) => s + p.value, 0);
  const totalLeads = funnel.reduce((s, f) => s + f.count, 0);
  const conversionRate = totalLeads > 0
    ? Math.round(((funnel.find((f) => f.status === "converted")?.count ?? 0) / totalLeads) * 100)
    : 0;
  const totalForecastRevenue = forecast.reduce((s, f) => s + f.value, 0);

  if (loading) return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">Live data — updates as records change</p>
        </div>

        {/* Summary metrics */}
        <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            { label: "Pipeline Value", value: `₹${totalPipelineValue.toLocaleString()}`, sub: "Excl. lost & completed" },
            { label: "Total Leads", value: totalLeads, sub: "All time" },
            { label: "Conversion Rate", value: `${conversionRate}%`, sub: "Leads → converted" },
            { label: "Forecast Revenue", value: `₹${totalForecastRevenue.toLocaleString()}`, sub: "Next 6 months" },
          ].map(({ label, value, sub }) => (
            <div key={label} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p className="mt-1.5 text-3xl font-bold text-slate-900">{value}</p>
              <p className="mt-0.5 text-xs text-slate-400">{sub}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {/* Pipeline by stage */}
          <ChartCard title="Pipeline by Stage" sub="Deal count and value per stage">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={pipeline} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis type="category" dataKey="label" width={100} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={24}>
                  {pipeline.map((entry) => (
                    <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage] ?? "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Leads funnel */}
          <ChartCard title="Leads Funnel" sub="Conversion through each stage">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={funnel} margin={{ left: 0, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0" }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {funnel.map((entry) => (
                    <Cell key={entry.status} fill={FUNNEL_COLORS[entry.status] ?? "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Activity volume */}
          <ChartCard title="Activity Volume" sub="Calls, emails, meetings and notes per week">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={activity} margin={{ left: 0, right: 8 }}>
                <defs>
                  {[
                    { key: "call", color: "#60a5fa" },
                    { key: "email", color: "#fbbf24" },
                    { key: "meeting", color: "#a78bfa" },
                    { key: "note", color: "#94a3b8" },
                  ].map(({ key, color }) => (
                    <linearGradient key={key} id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: "#94a3b8" }}
                  tickFormatter={(v: string) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0" }}
                />
                {[
                  { key: "call", color: "#60a5fa", label: "Calls" },
                  { key: "email", color: "#fbbf24", label: "Emails" },
                  { key: "meeting", color: "#a78bfa", label: "Meetings" },
                  { key: "note", color: "#94a3b8", label: "Notes" },
                ].map(({ key, color, label }) => (
                  <Area key={key} type="monotone" dataKey={key} name={label}
                    stroke={color} strokeWidth={2} fill={`url(#grad-${key})`} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Revenue forecast */}
          <ChartCard title="Revenue Forecast" sub="Upcoming renewal value by month (active engagements)">
            {forecast.every((f) => f.value === 0) ? (
              <div className="flex flex-col items-center py-12 text-slate-300">
                <p className="text-sm">No upcoming renewals in the next 6 months</p>
                <p className="text-xs mt-1">Add renewal dates to active engagements</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={forecast} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }}
                    tickFormatter={(v: number) => v > 0 ? `₹${(v / 1000).toFixed(0)}k` : "0"} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0" }} />
                  <Bar dataKey="value" fill="#34d399" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </div>
    </AppLayout>
  );
}
