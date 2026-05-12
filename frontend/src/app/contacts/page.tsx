"use client";

import AppLayout from "@/components/ui/AppLayout";
import { contacts } from "@/lib/api";
import type { Contact } from "@/types";
import { ArrowUpDown, Search, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type SortKey = "name" | "follow_up_date" | "last_contacted_at" | "assigned_to";

export default function ContactsPage() {
  const router = useRouter();
  const [list, setList] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [filterOwner, setFilterOwner] = useState("");
  const [filterOverdue, setFilterOverdue] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    contacts.list().then(setList).catch(() => router.push("/login")).finally(() => setLoading(false));
  }, [router]);

  // All unique owners for the filter dropdown
  const owners = useMemo(() => [...new Set(list.map((c) => c.assigned_to).filter(Boolean))], [list]);

  const filtered = useMemo(() => {
    let result = list.filter((c) => {
      const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.email ?? "").toLowerCase().includes(search.toLowerCase());
      const matchOwner = !filterOwner || c.assigned_to === filterOwner;
      const matchOverdue = !filterOverdue || (c.follow_up_date != null && c.follow_up_date <= today);
      return matchSearch && matchOwner && matchOverdue;
    });

    result = [...result].sort((a, b) => {
      const va = a[sortKey] ?? "";
      const vb = b[sortKey] ?? "";
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });

    return result;
  }, [list, search, filterOwner, filterOverdue, sortKey, sortAsc, today]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortTh({ label, k }: { label: string; k: SortKey }) {
    return (
      <th className="px-5 py-3 text-left">
        <button onClick={() => toggleSort(k)}
          className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-600 transition-colors">
          {label}
          <ArrowUpDown size={11} className={sortKey === k ? "text-blue-500" : ""} />
        </button>
      </th>
    );
  }

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Contacts</h1>
            <p className="mt-1 text-sm text-slate-500">{filtered.length} of {list.length} contacts</p>
          </div>
        </div>

        {/* Search + filters */}
        <div className="mb-5 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </div>

          {owners.length > 0 && (
            <select value={filterOwner} onChange={(e) => setFilterOwner(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400">
              <option value="">All owners</option>
              {owners.map((o) => <option key={o!} value={o!}>{o}</option>)}
            </select>
          )}

          <button onClick={() => setFilterOverdue((v) => !v)}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
              filterOverdue ? "bg-red-100 text-red-700" : "border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}>
            Overdue follow-ups
          </button>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <Users size={40} /><p className="mt-3 text-sm font-medium">No contacts found</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <SortTh label="Name" k="name" />
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Role</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">Email</th>
                  <SortTh label="Follow-up" k="follow_up_date" />
                  <SortTh label="Last Contacted" k="last_contacted_at" />
                  <SortTh label="Assigned To" k="assigned_to" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link href={`/contacts/${c.id}`} className="flex items-center gap-3 hover:text-blue-600">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                          {c.name[0]}
                        </div>
                        <span className="font-semibold text-slate-900">{c.name}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{c.role ?? "—"}</td>
                    <td className="px-5 py-3.5 text-slate-500">{c.email ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      {c.follow_up_date ? (
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          c.follow_up_date <= today ? "bg-red-100 text-red-700" : "bg-blue-50 text-blue-700"
                        }`}>{c.follow_up_date}</span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">{c.last_contacted_at ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      {c.assigned_to ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{c.assigned_to}</span>
                      ) : <span className="text-slate-300">—</span>}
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
