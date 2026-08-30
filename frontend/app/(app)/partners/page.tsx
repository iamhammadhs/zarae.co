"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Partner } from "@/lib/types";
import StatTile from "@/components/StatTile";

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Partner[]>("/partners")
      .then((res) => setPartners(res.data))
      .catch((err) => setError(errorMessage(err, "Failed to load partners")));
  }, []);

  if (error) return <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Partners</h1>
        <p className="mt-0.5 text-sm text-text-muted">Equity split and running balance per partner.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {partners.map((p) => (
          <Link key={p.id} href={`/partners/${p.id}`}>
            <StatTile
              label={`${p.name} · ${Number(p.equity_percent)}% equity`}
              value={formatMoney(p.balance)}
              sub={`Invested ${formatMoney(p.initial_investment)}`}
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
