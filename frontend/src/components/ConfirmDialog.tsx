import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Accessible native modal <dialog> following modern-web-guidance:
 * - opened with showModal()
 * - no redundant role="dialog" or aria-modal
 * - scroll containment via CSS dialog:modal & dialog::backdrop
 * - safe Cancel button receives autofocus for destructive confirmations
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="posey-confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => {
        const dialog = ref.current;
        if (!dialog) return;
        const rect = dialog.getBoundingClientRect();
        const outside =
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom;
        if (outside) onCancel();
      }}
      className="m-auto w-[min(440px,92vw)] rounded-2xl p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="posey-confirm-title" className="font-display text-lg font-semibold text-ink">
          {title}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close dialog"
          className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{description}</p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          autoFocus={destructive}
          onClick={onCancel}
          className="btn-posey-outline rounded-xl px-4 py-2 text-sm font-medium cursor-pointer"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer ${
            destructive
              ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
              : 'btn-posey-blue'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
