"use client";

import { useEffect } from "react";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onCancel} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="relative w-full max-w-sm rounded-lg border p-5 shadow-lg"
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        <h2 id="confirm-dialog-title" className="text-sm font-semibold text-text-primary">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-sm text-text-secondary">{description}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-md border px-3 py-1.5 text-sm text-text-secondary hover:text-text-primary"
            style={{ borderColor: "var(--border)" }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            style={{ background: destructive ? "var(--series-8)" : "var(--text-primary)" }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
