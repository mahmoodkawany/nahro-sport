"use client";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm data-[state=open]:animate-in" />
        <D.Content
          dir="rtl"
          className={cn(
            "fixed inset-x-3 bottom-3 z-50 mx-auto flex max-h-[calc(100dvh-1.5rem)] max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:inset-x-6 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <D.Title className="text-lg font-extrabold">{title}</D.Title>
              {description ? (
                <D.Description className="mt-1 text-sm text-zinc-500">{description}</D.Description>
              ) : (
                <D.Description className="sr-only">{typeof title === "string" ? title : ""}</D.Description>
              )}
            </div>
            <D.Close className="grid size-9 shrink-0 place-items-center rounded-xl text-zinc-500 hover:bg-mist" aria-label="إغلاق">
              <X className="size-5" />
            </D.Close>
          </div>
          <div className="scroll-thin overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-mist/50 px-5 py-3.5">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** confirmation for destructive actions */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  confirmLabel = "حذف",
  onConfirm,
  loading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  text?: React.ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        <>
          <button className="h-10 rounded-xl px-4 text-sm font-bold text-zinc-600 hover:bg-zinc-100" onClick={() => onOpenChange(false)}>
            إلغاء
          </button>
          <button
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "جارٍ التنفيذ…" : confirmLabel}
          </button>
        </>
      }
    >
      {text && <p className="text-sm leading-7 text-zinc-600">{text}</p>}
    </Dialog>
  );
}
