"use client";

import AppLayout from "@/components/ui/AppLayout";
import { orgs } from "@/lib/api";
import type { Organization } from "@/types";
import { Building2, ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function OrganizationsPage() {
  const router = useRouter();
  const [list, setList] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("crm_token")) { router.push("/login"); return; }
    orgs.list().then(setList).catch(() => router.push("/login")).finally(() => setLoading(false));
  }, [router]);

  const filtered = list.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Organizations</h1>
            <p className="mt-1 text-sm text-slate-500">{list.length} clients</p>
          </div>
          <Link href="/organizations/new"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
            <Plus size={16} /> New
          </Link>
        </div>

        <div className="relative mb-5">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center text-slate-400">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-slate-300">
            <Building2 size={40} /><p className="mt-3 text-sm font-medium">No organizations found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((org) => (
              <Link key={org.id} href={`/organizations/${org.id}`}
                className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100 hover:ring-blue-200 hover:shadow-md transition-all group">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 font-bold text-sm">
                  {org.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{org.name}</p>
                  <p className="text-sm text-slate-400">{org.industry ?? "—"}</p>
                </div>
                <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
