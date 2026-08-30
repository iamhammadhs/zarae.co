"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatDate } from "@/lib/format";
import type { DashboardSummary } from "@/lib/types";
import StatTile from "@/components/StatTile";
import CategoryBars from "@/components/CategoryBars";

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardSummary>("/dashboard/summary")
      .then((res) => setSummary(res.data))
      .catch((err) => setError(errorMessage(err, "Failed to load dashboard")));
  }, []);

  if (error) return <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>;
  if (!summary) return <p className="text-sm text-text-muted">Loading…</p>;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Dashboard</h1>
        <p className="mt-0.5 text-sm text-text-muted">Partner balances, expenses, and sales at a glance.</p>
      </div>

      <section>
        <p className="mb-3 text-sm font-medium text-text-secondary">Partner balances</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {summary.partners.map((p) => (
            <Link key={p.id} href={`/partners/${p.id}`}>
              <StatTile
                label={`${p.name} · ${Number(p.equity_percent)}% equity`}
                value={formatMoney(p.balance, summary.currency)}
                sub={
                  Number(p.balance) < 0
                    ? `Owed back by the business`
                    : `Recovered + in profit`
                }
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatTile label="Total expenses" value={formatMoney(summary.total_expenses, summary.currency)} />
        <StatTile
          label="Total sales revenue (Shopify)"
          value={formatMoney(summary.total_sales_revenue, summary.currency)}
        />
      </section>

      <section>
        <p className="mb-3 text-sm font-medium text-text-secondary">Expenses by category</p>
        <div
          className="rounded-lg border p-4"
          style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
        >
          <CategoryBars data={summary.expenses_by_category} currency={summary.currency} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <p className="mb-3 text-sm font-medium text-text-secondary">Recent expenses</p>
          <div
            className="rounded-lg border"
            style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
          >
            {summary.recent_expenses.length === 0 && (
              <p className="p-4 text-sm text-text-muted">No expenses yet.</p>
            )}
            {summary.recent_expenses.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between border-b px-4 py-2.5 last:border-b-0 text-sm"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="min-w-0">
                  <p className="truncate text-text-primary">{e.description}</p>
                  <p className="text-xs text-text-muted">
                    {e.category} · {formatDate(e.expense_date)}
                  </p>
                </div>
                <span className="tabular shrink-0 pl-3 text-text-primary">
                  {formatMoney(e.amount, summary.currency)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-3 text-sm font-medium text-text-secondary">Recent Shopify orders</p>
          <div
            className="rounded-lg border"
            style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
          >
            {summary.recent_orders.length === 0 && (
              <p className="p-4 text-sm text-text-muted">
                No orders synced yet — connect Shopify from the Sales page.
              </p>
            )}
            {summary.recent_orders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between border-b px-4 py-2.5 last:border-b-0 text-sm"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="min-w-0">
                  <p className="truncate text-text-primary">#{o.order_number}</p>
                  <p className="text-xs text-text-muted">
                    {o.customer_name ?? "Guest"} · {formatDate(o.ordered_at)}
                  </p>
                </div>
                <span className="tabular shrink-0 pl-3 text-text-primary">
                  {formatMoney(o.total_amount, o.currency)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
