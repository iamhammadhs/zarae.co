"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatDate } from "@/lib/format";
import type { ShopifyOrder } from "@/lib/types";

export default function SalesPage() {
  const [orders, setOrders] = useState<ShopifyOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  async function load() {
    try {
      const res = await api.get<ShopifyOrder[]>("/sales");
      setOrders(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load sales"));
    }
  }

  useEffect(() => {
    api
      .get<ShopifyOrder[]>("/sales")
      .then((res) => setOrders(res.data))
      .catch((err) => setError(errorMessage(err, "Failed to load sales")));
  }, []);

  async function handleSync() {
    setSyncing(true);
    setSyncMessage(null);
    setError(null);
    try {
      const res = await api.post("/sales/sync");
      setSyncMessage(res.data.message);
      load();
    } catch (err) {
      setError(errorMessage(err, "Sync failed"));
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Sales</h1>
          <p className="mt-0.5 text-sm text-text-muted">Orders synced from the Shopify store.</p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="rounded-md px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          style={{ background: "var(--series-1)" }}
        >
          {syncing ? "Syncing…" : "Sync from Shopify"}
        </button>
      </div>

      {syncMessage && <p className="text-sm text-text-secondary">{syncMessage}</p>}
      {error && <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>}

      <div
        className="rounded-lg border"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        {orders.length === 0 && (
          <p className="p-4 text-sm text-text-muted">
            No orders yet. Set SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_TOKEN, then hit Sync.
          </p>
        )}
        {orders.map((o) => (
          <div
            key={o.id}
            className="flex items-center justify-between border-b px-4 py-3 last:border-b-0 text-sm"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="min-w-0">
              <p className="text-text-primary">#{o.order_number}</p>
              <p className="text-xs text-text-muted">
                {o.customer_name ?? "Guest"} · {formatDate(o.ordered_at)}
                {o.financial_status ? ` · ${o.financial_status}` : ""}
              </p>
            </div>
            <span className="tabular shrink-0 pl-3 text-text-primary">
              {formatMoney(o.total_amount, o.currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
