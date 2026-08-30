"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Receipt, Users, ShoppingBag, Settings, LogOut } from "lucide-react";
import { api, isUnauthorized } from "@/lib/api";
import type { Me } from "@/lib/types";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/partners", label: "Partners", icon: Users },
  { href: "/sales", label: "Sales", icon: ShoppingBag },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    api
      .get<Me>("/auth/me")
      .then((res) => setMe(res.data))
      .catch((err) => {
        if (isUnauthorized(err)) router.push("/login");
      });
  }, [router]);

  async function handleLogout() {
    await api.post("/auth/logout");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-1">
      <aside
        className="flex w-56 shrink-0 flex-col border-r px-3 py-5"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        <div className="mb-6 px-2">
          <p className="text-sm font-semibold text-text-primary">Zarae</p>
          <p className="text-xs text-text-muted">Partners Ledger</p>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm"
                style={{
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  background: active ? "var(--page)" : "transparent",
                  fontWeight: active ? 600 : 400,
                }}
              >
                <Icon size={16} strokeWidth={2} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t pt-3" style={{ borderColor: "var(--border)" }}>
          {me && <p className="mb-2 truncate px-2.5 text-xs text-text-muted">{me.email}</p>}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-text-secondary hover:text-text-primary"
          >
            <LogOut size={16} strokeWidth={2} />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto px-8 py-6">{children}</main>
    </div>
  );
}
