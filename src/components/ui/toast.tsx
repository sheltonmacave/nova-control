import { useEffect, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastType = "default" | "success" | "warning" | "error";
export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface ToastInput {
  id?: string;
  title: string;
  description?: string;
  type?: ToastType;
  timeout?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  updateKey: number;
}

type Listener = (toasts: ToastItem[]) => void;

class ToastManager {
  private toasts: ToastItem[] = [];
  private listeners = new Set<Listener>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener([...this.toasts]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snapshot = [...this.toasts];
    this.listeners.forEach((l) => l(snapshot));
  }

  add(input: ToastInput): string {
    const id = input.id ?? `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const timeout = input.timeout ?? 2800;

    const existingTimer = this.timers.get(id);
    if (existingTimer) clearTimeout(existingTimer);

    const existingIdx = this.toasts.findIndex((t) => t.id === id);
    if (existingIdx >= 0) {
      const prev = this.toasts[existingIdx];
      this.toasts[existingIdx] = {
        ...prev,
        ...input,
        id,
        updateKey: prev.updateKey + 1,
      };
    } else {
      this.toasts.push({
        ...input,
        id,
        type: input.type ?? "default",
        updateKey: 1,
      });
      if (this.toasts.length > 4) {
        const removed = this.toasts.shift();
        if (removed) {
          const old = this.timers.get(removed.id);
          if (old) clearTimeout(old);
          this.timers.delete(removed.id);
        }
      }
    }

    this.emit();

    if (timeout > 0) {
      const timer = setTimeout(() => this.dismiss(id), timeout);
      this.timers.set(id, timer);
    }
    return id;
  }

  dismiss(id: string) {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    const next = this.toasts.filter((t) => t.id !== id);
    if (next.length !== this.toasts.length) {
      this.toasts = next;
      this.emit();
    }
  }
}

export const toastManager = new ToastManager();
export const anchoredToastManager = toastManager;

function ToastIcon({ type }: { type?: ToastType }) {
  if (type === "success") return <CheckCircle2 size={15} className="coss-toast-icon ok" />;
  if (type === "error") return <AlertCircle size={15} className="coss-toast-icon err" />;
  if (type === "warning") return <AlertCircle size={15} className="coss-toast-icon warn" />;
  return <Info size={15} className="coss-toast-icon info" />;
}

export function ToastProvider({
  position = "bottom-right",
  children,
}: {
  position?: ToastPosition;
  children: ReactNode;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => toastManager.subscribe(setToasts), []);

  return (
    <>
      {children}
      <div
        className={`coss-toast-viewport pos-${position}`}
        aria-live="polite"
        aria-relevant="additions text"
      >
        {toasts.map((t) => (
          <div
            key={`${t.id}-${t.updateKey}`}
            role="status"
            className={`coss-toast type-${t.type ?? "default"}`}
          >
            <ToastIcon type={t.type} />
            <div className="coss-toast-body">
              <div className="coss-toast-title">{t.title}</div>
              {t.description && <div className="coss-toast-desc">{t.description}</div>}
            </div>
            <button
              type="button"
              className="coss-toast-close"
              aria-label="Close"
              onClick={() => toastManager.dismiss(t.id)}
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

export function AnchoredToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
