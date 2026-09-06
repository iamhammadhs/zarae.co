"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Paperclip, Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import Modal from "@/components/Modal";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, formatDate } from "@/lib/format";
import type { Expense, Partner } from "@/lib/types";

const CATEGORIES = ["marketing", "operations", "inventory", "logistics", "software", "other"];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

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
    load();
  }, []);

  function openCreateForm() {
    setEditingExpense(null);
    setFormOpen(true);
  }

  function openEditForm(expense: Expense) {
    setEditingExpense(expense);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingExpense(null);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await api.delete(`/expenses/${deleteTarget.id}`);
    setDeleteTarget(null);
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
          onClick={openCreateForm}
          className="rounded-md px-3 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
          style={{ background: "var(--text-primary)", color: "var(--page)" }}
        >
          Add expense
        </button>
      </div>

      {error && <p className="text-sm" style={{ color: "var(--series-8)" }}>{error}</p>}

      <div
        className="overflow-x-auto rounded-lg border"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        {expenses.length === 0 ? (
          <p className="p-4 text-sm text-text-muted">No expenses yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", background: "var(--page)" }}>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Description</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Category</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Date</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Paid by</th>
                <th className="px-4 py-2.5 text-left font-medium text-text-muted">Created by</th>
                <th className="px-4 py-2.5 text-right font-medium text-text-muted">Amount</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr
                  key={e.id}
                  className="border-b last:border-b-0 hover:bg-[var(--page)]"
                  style={{ borderColor: "var(--border)" }}
                >
                  <td className="max-w-xs truncate px-4 py-3 text-text-primary">{e.description}</td>
                  <td className="px-4 py-3 text-text-secondary">{e.category}</td>
                  <td className="px-4 py-3 text-text-secondary">{formatDate(e.expense_date)}</td>
                  <td className="px-4 py-3 text-text-secondary">{partnerName(e.paid_by_partner_id)}</td>
                  <td className="px-4 py-3 text-text-secondary">{e.created_by_name ?? "—"}</td>
                  <td className="tabular px-4 py-3 text-right text-text-primary">{formatMoney(e.amount)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      {e.has_receipt && (
                        <a
                          href={`/api/v1/expenses/${e.id}/receipt`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="View receipt"
                          className="text-text-muted hover:text-text-primary"
                        >
                          <Paperclip size={15} strokeWidth={2} />
                        </a>
                      )}
                      <button
                        onClick={() => openEditForm(e)}
                        aria-label="Edit expense"
                        className="text-text-muted hover:text-text-primary"
                      >
                        <Pencil size={15} strokeWidth={2} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(e)}
                        aria-label="Delete expense"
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

      <Modal open={formOpen} onClose={closeForm} maxWidthClassName="max-w-lg">
        <ExpenseForm
          partners={partners}
          expense={editingExpense}
          onSaved={() => {
            closeForm();
            load();
          }}
          onCancel={closeForm}
        />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this expense?"
        description={
          deleteTarget
            ? `"${deleteTarget.description}" — this also reverses any ledger settlement.`
            : undefined
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function ExpenseForm({
  partners,
  expense,
  onSaved,
  onCancel,
}: {
  partners: Partner[];
  expense: Expense | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const isEditing = !!expense;
  const [description, setDescription] = useState(expense?.description ?? "");
  const [amount, setAmount] = useState(expense?.amount ?? "");
  const [category, setCategory] = useState(expense?.category ?? CATEGORIES[0]);
  const [expenseDate, setExpenseDate] = useState(
    expense ? expense.expense_date.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [paidBy, setPaidBy] = useState(expense?.paid_by_partner_id ?? "company");
  const [notes, setNotes] = useState(expense?.notes ?? "");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Instant local preview for a newly-picked file, falling back to the
  // existing server-side receipt (if any and not marked for removal).
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!receiptFile) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(receiptFile);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [receiptFile]);

  const previewSrc =
    objectUrl ?? (isEditing && expense.has_receipt && !removeReceipt ? `/api/v1/expenses/${expense.id}/receipt` : null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const body = {
        description,
        amount: Number(amount),
        category,
        expense_date: new Date(expenseDate).toISOString(),
        notes: notes || null,
        paid_by_partner_id: paidBy === "company" ? null : paidBy,
      };

      const expenseId = isEditing
        ? (await api.patch<Expense>(`/expenses/${expense.id}`, body)).data.id
        : (await api.post<Expense>("/expenses", body)).data.id;

      // Single-slot receipt: a new file replaces whatever was there, "Remove"
      // only applies when no new file was picked to replace it with.
      if (receiptFile) {
        const formData = new FormData();
        formData.append("file", receiptFile);
        await api.post(`/expenses/${expenseId}/receipt`, formData);
      } else if (removeReceipt) {
        await api.delete(`/expenses/${expenseId}/receipt`);
      }

      onSaved();
    } catch (err) {
      setError(errorMessage(err, `Failed to ${isEditing ? "update" : "create"} expense`));
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = {
    borderColor: "var(--border)",
    background: "var(--page)",
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-text-primary">{isEditing ? "Edit expense" : "Add expense"}</h2>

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
          <div className="relative">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full appearance-none rounded-md border py-2 pl-3 pr-9 text-sm text-text-primary outline-none"
              style={inputStyle}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              strokeWidth={2}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
          </div>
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
          <div className="relative">
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="w-full appearance-none rounded-md border py-2 pl-3 pr-9 text-sm text-text-primary outline-none"
              style={inputStyle}
            >
              <option value="company">Company (pooled funds)</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (personally — settles their balance)
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              strokeWidth={2}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
          </div>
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

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-text-secondary">Receipt (optional, one image)</label>
          <div className="flex items-center gap-3">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border text-center text-[11px] text-text-muted"
              style={{ borderColor: "var(--border)", background: "var(--page)" }}
            >
              {previewSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewSrc} alt="Receipt preview" className="h-full w-full object-cover" />
              ) : (
                "No file chosen"
              )}
            </div>

            <div className="flex flex-col items-start gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity"
                style={{ background: "var(--text-primary)", color: "var(--page)" }}
              >
                Choose file
              </button>
              {previewSrc && (
                <button
                  type="button"
                  onClick={() => {
                    setReceiptFile(null);
                    setRemoveReceipt(true);
                  }}
                  className="text-xs text-text-muted hover:text-text-primary"
                >
                  Remove
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                setReceiptFile(e.target.files?.[0] ?? null);
                setRemoveReceipt(false);
              }}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="text-sm" style={{ color: "var(--series-8)" }}>
          {error}
        </p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md px-3 py-2 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
          style={{ background: "var(--text-primary)", color: "var(--page)" }}
        >
          {submitting ? "Saving…" : isEditing ? "Update expense" : "Save expense"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border px-3 py-2 text-sm text-text-secondary hover:text-text-primary"
          style={{ borderColor: "var(--border)" }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
