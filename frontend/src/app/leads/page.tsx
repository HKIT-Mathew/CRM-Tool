"use client";

import AppLayout from "@/components/ui/AppLayout";
import { leads } from "@/lib/api";
import type { Lead } from "@/types";
import { ExternalLink, Plus, Search, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = ["all", "new", "contacted", "qualified", "converted", "lost"] as const;

const STATUS_BADGE: Record<string, string> = {
  new:       "bg-slate-100 text-slate-600",
  contacted: "bg-blue-100 text-blue-700",
  qualified: "bg-emerald-100 text-emerald-700",
  converted: "bg-purple-100 text-purple-700",
  lost:      "bg-red-100 text-red-600",
};

const SOURCE_LABEL: Record<string, string> = {
  website: "Website", referral: "Referral", cold_call: "Cold Call",
  email_campaign: "Email Campaign", social_media: "Social Media", event: "Event", other: "Other",
};

export default function LeadsPage() {
  const router = useRouter();
  const [list, setList] = useState<Lead[]>([]);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    fetchLeads("all");
  }, [router]);

  function fetchLeads(status: string) {
    setLoading(true);
    leads.list(status === "all" ? undefined : status)
      .then(setList).catch(() => router.push("/login")).finally(() => setLoading(false));
  }

  function switchTab(tab: string) {
    setActiveTab(tab);
    fetchLeads(tab);
  }

  const filtered = list.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    (l.company ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (l.email ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
            <p className="mt-1 text-sm text-slate-500">{list.length} total leads</p>
          </div>
          <Link
            href="/leads/new"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} /> New Lead
          </Link>
        </div>

        {/* Tabs */}
        <div className="mb-4 flex gap-1 rounded-xl bg-slate-100 p-1 w-fit">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => switchTab(tab)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-all ${
                activeTab === tab
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, company or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <Zap size={40} />
            <p className="mt-3 text-sm font-medium">No leads found</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Name</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Company</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Source</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Email</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{lead.name}</td>
                    <td className="px-5 py-3.5 text-slate-500">{lead.company ?? "—"}</td>
                    <td className="px-5 py-3.5 text-slate-500">{SOURCE_LABEL[lead.source ?? ""] ?? lead.source ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[lead.status] ?? "bg-slate-100 text-slate-600"}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{lead.email ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <Link href={`/leads/${lead.id}`} className="flex items-center gap-1 text-xs text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity hover:underline">
                        View <ExternalLink size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
