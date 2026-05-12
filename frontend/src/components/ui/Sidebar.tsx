"use client";

import CommandPalette from "@/components/ui/CommandPalette";
import QuickAdd from "@/components/ui/QuickAdd";
import { tasks } from "@/lib/api";
import {
  BarChart3,
  Bell,
  Building2,
  CheckSquare,
  ChevronRight,
  GitBranch,
  Kanban,
  Layers,
  Layout,
  LineChart,
  LogOut,
  Mail,
  Plus,
  Search,
  UserSquare2,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/dashboard",     label: "Dashboard",      icon: BarChart3 },
  { href: "/leads",         label: "Leads",          icon: Zap },
  { href: "/pipeline",      label: "Pipeline",       icon: Kanban },
  { href: "/follow-ups",    label: "Follow-ups",     icon: Bell,        badgeKey: "followups" },
  { href: "/tasks",         label: "Tasks",          icon: CheckSquare, badgeKey: "tasks" },
  { href: "/organizations", label: "Organizations",  icon: Building2 },
  { href: "/contacts",      label: "Contacts",       icon: Users },
  { href: "/modules",         label: "Modules",        icon: Layers },
  { href: "/canvas",          label: "Canvas View",    icon: Layout },
  { href: "/email-templates", label: "Email Templates", icon: Mail },
  { href: "/workflows",       label: "Workflows",      icon: GitBranch },
  { href: "/cadences",        label: "Cadences",       icon: Mail },
  { href: "/reports",         label: "Reports",        icon: LineChart },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [showSearch, setShowSearch] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [overdueTaskCount, setOverdueTaskCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("crm_token");
    if (!token) return;
    tasks.overdueCount().then((r) => setOverdueTaskCount(r.count)).catch(() => {});
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSearch((v) => !v);
      }
      if (e.key === "Escape") { setShowSearch(false); setShowQuickAdd(false); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/");
  }

  function logout() {
    localStorage.removeItem("crm_token");
    router.push("/login");
  }

  return (
    <>
      <aside className="fixed left-0 top-0 flex h-screen w-56 flex-col bg-slate-900 text-white">
        {/* Logo */}
        <div className="flex items-center gap-2.5 border-b border-slate-700/50 px-4 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500">
            <UserSquare2 size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">CRM</p>
            <p className="text-xs text-slate-400">IT Consulting</p>
          </div>
        </div>

        {/* Search + Quick-add */}
        <div className="flex gap-2 px-3 pt-3 pb-1">
          <button
            onClick={() => setShowSearch(true)}
            className="flex flex-1 items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-400 hover:bg-slate-700 transition-colors"
          >
            <Search size={13} />
            <span>Search</span>
            <kbd className="ml-auto rounded bg-slate-700 px-1.5 py-0.5 font-mono text-slate-500 text-[10px]">⌘K</kbd>
          </button>
          <button
            onClick={() => setShowQuickAdd(true)}
            className="flex items-center justify-center rounded-lg bg-blue-600 p-2 hover:bg-blue-700 transition-colors"
            title="Quick add"
          >
            <Plus size={15} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {NAV.map(({ href, label, icon: Icon, badgeKey }) => {
            const active = isActive(href);
            const badge = badgeKey === "tasks" ? overdueTaskCount : 0;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={16} />
                <span className="flex-1">{label}</span>
                {badge > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                    {badge}
                  </span>
                )}
                {active && !badge && <ChevronRight size={14} className="opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-slate-700/50 p-3">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {showSearch && <CommandPalette onClose={() => setShowSearch(false)} />}
      {showQuickAdd && <QuickAdd onClose={() => setShowQuickAdd(false)} />}
    </>
  );
}
