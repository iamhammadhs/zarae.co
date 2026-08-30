"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatDate } from "@/lib/format";
import type { PartnerDetail, LedgerEntryType } from "@/lib/types";
import StatTile from "@/components/StatTile";

const ENTRY_LABELS: Record<LedgerEntryType, string> = {
  initial_investment: "Initial investment",
  expense_settlement: "Expense settlement",
  distribution: "Distribution",
  adjustment: "Adjustment",
};

export default function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const [partner, setPartner] = useState<PartnerDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<PartnerDetail>(`/partners/${params.id}`)
      .then((res) => setPartner(res.data))
      .catch((err) => setError(errorMessage(err, "Failed to load partner")));
  }, [params.id]);

  if (error) return <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>;
  if (!partner) return <p className="text-sm text-text-muted">Loading…</p>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">{partner.name}</h1>
        <p className="mt-0.5 text-sm text-text-muted">{partner.email}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Current balance" value={formatMoney(partner.balance)} />
        <StatTile label="Equity" value={`${Number(partner.equity_percent)}%`} />
        <StatTile label="Initial investment" value={formatMoney(partner.initial_investment)} />
      </div>

      <section>
        <p className="mb-3 text-sm font-medium text-text-secondary">Ledger</p>
        <div
          className="rounded-lg border"
          style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
        >
          {partner.ledger_entries.length === 0 && (
            <p className="p-4 text-sm text-text-muted">No entries.</p>
          )}
          {partner.ledger_entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between border-b px-4 py-3 last:border-b-0 text-sm"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="min-w-0">
                <p className="text-text-primary">{entry.description ?? ENTRY_LABELS[entry.entry_type]}</p>
                <p className="text-xs text-text-muted">
                  {ENTRY_LABELS[entry.entry_type]} · {formatDate(entry.created_at)}
                </p>
              </div>
              <span
                className="tabular shrink-0 pl-3"
                style={{ color: Number(entry.amount) < 0 ? "var(--series-8)" : "var(--success-text)" }}
              >
                {Number(entry.amount) >= 0 ? "+" : ""}
                {formatMoney(entry.amount)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
