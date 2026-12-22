"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { arabicError } from "./errors";

/** Runs an admin change, shows an Arabic success/error message and refreshes the page data. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(
    async <T,>(
      key: string,
      fn: () => Promise<{ error: unknown } | T>,
      opts: { success?: string; error?: string; refresh?: boolean } = {},
    ): Promise<boolean> => {
      setBusy(key);
      try {
        const res = await fn();
        const err = res && typeof res === "object" && "error" in res ? (res as { error: unknown }).error : null;
        if (err) throw err;
        if (opts.success) toast.success(opts.success);
        if (opts.refresh !== false) router.refresh();
        return true;
      } catch (e) {
        toast.error(arabicError(e, opts.error ?? "تعذّر حفظ التغييرات. حاول مجدداً."));
        return false;
      } finally {
        setBusy(null);
      }
    },
    [router],
  );
  return { run, busy };
}
