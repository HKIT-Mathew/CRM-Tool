"use client";

import AppLayout from "@/components/ui/AppLayout";
import { leads } from "@/lib/api";
import type { Lead } from "@/types";
import { ArrowLeft, Building2, CheckCircle2, Mail, Phone, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const STATUS_BADGE: Record<string, string> = {
  new:       "bg-slate-100 text-slate-600",
  contacted: "bg-blue-100 text-blue-700",
  qualified: "bg-emerald-100 text-emerald-700",
  converted: "bg-purple-100 text-purple-700",
  lost:      "bg-red-100 text-red-600",
};

const STATUS_FLOW = ["new", "contacted", "qualified", "lost"];

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [showConvert, setShowConvert] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [engTitle, setEngTitle] = useState("");
  const [engValue, setEngValue] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    leads.get(id)
      .then((l) => { setLead(l); setOrgName(l.company ?? ""); setEngTitle(`Initial Engagement — ${l.company ?? l.name}`); })
      .catch(() => router.push("/leads"))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function handleStatusChange(s: string) {
    if (!lead) return;
    const updated = await leads.update(id, { status: s });
    setLead(updated);
  }

  async function handleConvert() {
    if (!orgName.trim() || !engTitle.trim()) return;
    setConverting(true); setConvertError("");
    try {
      const result = await leads.convert(id, {
        org_name: orgName, engagement_title: engTitle,
        engagement_value: engValue ? parseFloat(engValue) : undefined,
        contact_role: contactRole || undefined,
      });
      router.push(`/organizations/${result.org_id}`);
    } catch (err: unknown) {
      setConvertError(err instanceof Error ? err.message : "Conversion failed");
    } finally { setConverting(false); }
  }

  if (loading || !lead) return <AppLayout><div className="flex h-screen items-center justify-center text-slate-400">Loading…</div></AppLayout>;

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <Link href="/leads" className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ArrowLeft size={16} /> Back to Leads
        </Link>

        {/* Lead card */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 font-bold text-lg">
                  {lead.name[0]}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">{lead.name}</h1>
                  {lead.company && (
                    <p className="flex items-center gap-1 text-sm text-slate-500">
                      <Building2 size={13} /> {lead.company}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">
                {lead.email && <span className="flex items-center gap-1.5"><Mail size={14} /> {lead.email}</span>}
                {lead.phone && <span className="flex items-center gap-1.5"><Phone size={14} /> {lead.phone}</span>}
                {lead.source && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{lead.source}</span>}
              </div>
              {lead.notes && <p className="mt-3 text-sm italic text-slate-400">"{lead.notes}"</p>}
            </div>
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_BADGE[lead.status] ?? "bg-slate-100 text-slate-600"}`}>
              {lead.status}
            </span>
          </div>

          {lead.status === "converted" && lead.converted_org_id && (
            <div className="mt-5 rounded-xl bg-purple-50 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-purple-700">
                <CheckCircle2 size={16} /> Converted successfully
              </p>
              <div className="flex gap-4 text-sm">
                <Link href={`/organizations/${lead.converted_org_id}`} className="text-blue-600 hover:underline">View Organization →</Link>
                <Link href={`/engagements/${lead.converted_engagement_id}`} className="text-blue-600 hover:underline">View Engagement →</Link>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        {lead.status !== "converted" && (
          <div className="flex flex-wrap gap-2">
            {STATUS_FLOW.filter((s) => s !== lead.status).map((s) => (
              <button key={s} onClick={() => handleStatusChange(s)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 capitalize transition-colors shadow-sm">
                Mark as {s}
              </button>
            ))}
            {lead.status === "qualified" && (
              <button onClick={() => setShowConvert(true)}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors shadow-sm">
                <CheckCircle2 size={16} /> Convert Lead
              </button>
            )}
          </div>
        )}
      </div>

      {/* Convert modal */}
      {showConvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Convert Lead</h2>
                <p className="text-sm text-slate-500">Creates Organization + Contact + Engagement</p>
              </div>
              <button onClick={() => setShowConvert(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3">
              {[
                { label: "Organization Name", value: orgName, onChange: setOrgName, placeholder: "Company name" },
                { label: "Contact Role", value: contactRole, onChange: setContactRole, placeholder: "e.g. Decision Maker, CTO" },
                { label: "Engagement Title", value: engTitle, onChange: setEngTitle, placeholder: "e.g. Network AMC" },
              ].map(({ label, value, onChange, placeholder }) => (
                <div key={label}>
                  <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
                  <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                </div>
              ))}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Estimated Value (₹)</label>
                <input type="number" value={engValue} onChange={(e) => setEngValue(e.target.value)} placeholder="Optional"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </div>
            </div>
            {convertError && <p className="mt-3 text-sm text-red-600">{convertError}</p>}
            <div className="mt-5 flex gap-3">
              <button onClick={handleConvert} disabled={converting || !orgName.trim() || !engTitle.trim()}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors">
                {converting ? "Converting…" : "Convert"}
              </button>
              <button onClick={() => setShowConvert(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
