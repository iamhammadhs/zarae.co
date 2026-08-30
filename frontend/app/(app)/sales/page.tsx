"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatDate } from "@/lib/format";
import type { ShopifyOrder, ShopifyStatus } from "@/lib/types";

export default function SalesPage() {
  const [orders, setOrders] = useState<ShopifyOrder[]>([]);
  const [status, setStatus] = useState<ShopifyStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShopifyOrder | null>(null);

  async function load() {
    try {
      const res = await api.get<ShopifyOrder[]>("/sales");
      setOrders(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load sales"));
    }
  }

  useEffect(() => {
    load();
    api
      .get<ShopifyStatus>("/shopify/status")
      .then((res) => setStatus(res.data))
      .catch(() => {});
  }, []);

  async function confirmDelete() {
    if (!deleteTarget) return;
    await api.delete(`/sales/${deleteTarget.id}`);
    setDeleteTarget(null);
    load();
  }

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
        {status && !status.connected ? (
          <a
            href="/api/v1/shopify/install"
            className="rounded-md px-3 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
            style={{ background: "var(--text-primary)", color: "var(--page)" }}
          >
            Connect Shopify
          </a>
        ) : (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="rounded-md px-3 py-2 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
            style={{ background: "var(--text-primary)", color: "var(--page)" }}
          >
            {syncing ? "Syncing…" : "Sync from Shopify"}
          </button>
        )}
      </div>

      {status && !status.connected && !status.oauth_configured && (
        <p className="text-sm text-text-muted">
          Shopify isn&apos;t connected, and OAuth isn&apos;t configured either — set
          SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET (or a static SHOPIFY_ADMIN_TOKEN) in .env.
        </p>
      )}

      {syncMessage && <p className="text-sm text-text-secondary">{syncMessage}</p>}
      {error && <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>}

      <div
        className="overflow-x-auto rounded-lg border"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        {orders.length === 0 ? (
          <p className="p-4 text-sm text-text-muted">
            {status?.connected
              ? "No orders yet. Hit Sync to pull them from Shopify."
              : "No orders yet. Connect Shopify, then hit Sync."}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", background: "var(--page)" }}>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Order</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Customer</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Date</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Status</th>
                <th className="px-4 py-2.5 text-right font-medium text-text-muted">Amount</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-b last:border-b-0 hover:bg-[var(--page)]"
                  style={{ borderColor: "var(--border)" }}
                >
                  <td className="px-4 py-3 text-text-primary">#{o.order_number}</td>
                  <td className="px-4 py-3 text-text-secondary">{o.customer_name ?? "Guest"}</td>
                  <td className="px-4 py-3 text-text-secondary">{formatDate(o.ordered_at)}</td>
                  <td
                    className="px-4 py-3 capitalize"
                    style={{ color: o.financial_status === "paid" ? "var(--success-text)" : "var(--text-secondary)" }}
                  >
                    {o.financial_status ?? "—"}
                  </td>
                  <td className="tabular px-4 py-3 text-right text-text-primary">
                    {formatMoney(o.total_amount, o.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <button
                        onClick={() => setDeleteTarget(o)}
                        aria-label="Delete order"
                        className="text-text-muted hover:text-text-primary"
                      >
                        <Trash2 size={15} strokeWidth={2} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Remove this order?"
        description={
          deleteTarget
            ? `#${deleteTarget.order_number} — this only removes the local copy; it'll come back on the next sync.`
            : undefined
        }
        confirmLabel="Remove"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
