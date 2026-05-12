"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  { href: "/dashboard",     label: "Dashboard" },
  { href: "/leads",         label: "Leads" },
  { href: "/pipeline",      label: "Pipeline" },
  { href: "/organizations", label: "Organizations" },
  { href: "/contacts",      label: "Contacts" },
];

export default function Nav() {
  const router = useRouter();
  const pathname = usePathname();

  function logout() {
    localStorage.removeItem("crm_token");
    router.push("/login");
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <nav className="border-b bg-white px-6 py-4 flex items-center justify-between">
      <Link href="/dashboard" className="font-bold text-gray-900">CRM</Link>
      <div className="flex items-center gap-4 text-sm">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={isActive(href) ? "font-semibold text-blue-600" : "text-gray-600 hover:text-gray-900"}
          >
            {label}
          </Link>
        ))}
        <button onClick={logout} className="text-red-500 hover:text-red-700">Logout</button>
      </div>
    </nav>
  );
}
