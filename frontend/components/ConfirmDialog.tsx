"use client";

import Modal from "@/components/Modal";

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
  return (
    <Modal open={open} onClose={onCancel} maxWidthClassName="max-w-sm">
      <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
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
    </Modal>
  );
}
