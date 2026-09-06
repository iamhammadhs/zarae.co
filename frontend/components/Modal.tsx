"use client";

import { useEffect } from "react";

export default function Modal({
  open,
  onClose,
  children,
  maxWidthClassName = "max-w-sm",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClassName?: string;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidthClassName} rounded-lg border p-5 shadow-lg`}
        style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}
      >
        {children}
      </div>
    </div>
  );
}
