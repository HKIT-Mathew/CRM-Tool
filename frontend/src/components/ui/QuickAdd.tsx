"use client";

import { Building2, Kanban, Users, X, Zap } from "lucide-react";
import Link from "next/link";

const OPTIONS = [
  { label: "New Lead",         icon: Zap,       href: "/leads/new",         color: "bg-blue-50 text-blue-600 hover:bg-blue-100" },
  { label: "New Deal",         icon: Kanban,     href: "/engagements/new",   color: "bg-purple-50 text-purple-600 hover:bg-purple-100" },
  { label: "New Organization", icon: Building2,  href: "/organizations/new", color: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" },
];

export default function QuickAdd({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-72 rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <p className="font-semibold text-slate-800">Quick Add</p>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
        </div>
        <div className="space-y-2">
          {OPTIONS.map(({ label, icon: Icon, href, color }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-xl p-3 transition-colors ${color}`}
            >
              <Icon size={18} />
              <span className="text-sm font-medium">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
