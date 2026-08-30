"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatDate } from "@/lib/format";
import type { Expense, Partner } from "@/lib/types";

const CATEGORIES = ["marketing", "operations", "inventory", "logistics", "software", "other"];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    try {
      const [expRes, partnersRes] = await Promise.all([
        api.get<Expense[]>("/expenses"),
        api.get<Partner[]>("/partners"),
      ]);
      setExpenses(expRes.data);
      setPartners(partnersRes.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load expenses"));
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const [expRes, partnersRes] = await Promise.all([
          api.get<Expense[]>("/expenses"),
          api.get<Partner[]>("/partners"),
        ]);
        setExpenses(expRes.data);
        setPartners(partnersRes.data);
      } catch (err) {
        setError(errorMessage(err, "Failed to load expenses"));
      }
    })();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this expense? This also reverses any ledger settlement.")) return;
    await api.delete(`/expenses/${id}`);
    load();
  }

  function partnerName(id: string | null) {
    if (!id) return "Company";
    return partners.find((p) => p.id === id)?.name ?? "—";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Expenses</h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Company-paid expenses don&apos;t touch anyone&apos;s balance. Partner-paid expenses settle
            what&apos;s owed to them.
          </p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md px-3 py-2 text-sm font-medium text-white"
          style={{ background: "var(--series-1)" }}
        >
          {showForm ? "Cancel" : "Add expense"}
        </button>
      </div>

      {error && <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>}

      {showForm && (
        <ExpenseForm
          partners={partners}
          onCreated={() => {
            setShowForm(false);
            load();
          }}
        />
      )}

      <div
        className="rounded-lg border"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        {expenses.length === 0 && <p className="p-4 text-sm text-text-muted">No expenses yet.</p>}
        {expenses.map((e) => (
          <div
            key={e.id}
            className="flex items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0 text-sm"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-text-primary">{e.description}</p>
              <p className="text-xs text-text-muted">
                {e.category} · {formatDate(e.expense_date)} · paid by {partnerName(e.paid_by_partner_id)}
              </p>
            </div>
            <span className="tabular shrink-0 text-text-primary">{formatMoney(e.amount)}</span>
            <button
              onClick={() => handleDelete(e.id)}
              className="shrink-0 text-xs text-text-muted hover:text-text-primary"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExpenseForm({
  partners,
  onCreated,
}: {
  partners: Partner[];
  onCreated: () => void;
}) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paidBy, setPaidBy] = useState("company");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/expenses", {
        description,
        amount: Number(amount),
        category,
        expense_date: new Date(expenseDate).toISOString(),
        notes: notes || null,
        paid_by_partner_id: paidBy === "company" ? null : paidBy,
      });
      onCreated();
    } catch (err) {
      setError(errorMessage(err, "Failed to create expense"));
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = {
    borderColor: "var(--border)",
    background: "var(--page)",
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border p-4"
      style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-text-secondary">Description</label>
          <input
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm text-text-primary outline-none"
            style={inputStyle}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-text-secondary">Amount (PKR)</label>
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm text-text-primary outline-none"
            style={inputStyle}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-text-secondary">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm text-text-primary outline-none"
            style={inputStyle}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-text-secondary">Date</label>
          <input
            required
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm text-text-primary outline-none"
            style={inputStyle}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-text-secondary">Paid by</label>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm text-text-primary outline-none"
            style={inputStyle}
          >
            <option value="company">Company (pooled funds)</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (personally — settles their balance)
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-text-secondary">Notes (optional)</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm text-text-primary outline-none"
            style={inputStyle}
          />
        </div>
      </div>

      {error && (
        <p className="mt-3 text-sm" style={{ color: "var(--series-8)" }}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 rounded-md px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        style={{ background: "var(--series-1)" }}
      >
        {submitting ? "Saving…" : "Save expense"}
      </button>
    </form>
  );
}
