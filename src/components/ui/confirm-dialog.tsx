"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Dialog } from "./dialog";
import { Button } from "./button";

type ConfirmOptions = { title?: string; message: string; confirmLabel?: string };
type PendingConfirm = ConfirmOptions & { resolve: (confirmed: boolean) => void };
type ConfirmContextValue = { confirm: (options: ConfirmOptions | string) => Promise<boolean> };

const ConfirmContext = createContext<ConfirmContextValue | null>(null);
let requestConfirmation: ConfirmContextValue["confirm"] | undefined;

export function confirmDialog(options: ConfirmOptions | string) {
  return requestConfirmation ? requestConfirmation(options) : Promise.resolve(false);
}

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback((options: ConfirmOptions | string) => {
    return new Promise<boolean>((resolve) => {
      const normalized = typeof options === "string" ? { message: options } : options;
      setPending({ ...normalized, resolve });
    });
  }, []);

  useEffect(() => {
    requestConfirmation = confirm;
    return () => {
      requestConfirmation = undefined;
    };
  }, [confirm]);

  const finish = (confirmed: boolean) => {
    pending?.resolve(confirmed);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) finish(false);
        }}
        title={pending?.title ?? "¿Confirmar acción?"}
        description={pending?.message}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => finish(false)}>
            Cancelar
          </Button>
          <Button type="button" variant="destructive" onClick={() => finish(true)}>
            {pending?.confirmLabel ?? "Confirmar"}
          </Button>
        </div>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirmDialog() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error("useConfirmDialog debe usarse dentro de ConfirmDialogProvider");
  return context.confirm;
}
