import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type Tone = "neutral" | "good" | "bad" | "warn" | "info" | "alert";

const tones: Record<Tone, string> = {
  neutral: "bg-white text-ink border-line",
  good: "bg-[#e7f3ea] text-[#1f6b3a] border-[#c9e4d0]",
  bad: "bg-[#fdeceb] text-[#9c3b32] border-[#f3cdc9]",
  warn: "bg-[#fff4df] text-[#8a5a10] border-[#f0ddb4]",
  info: "bg-[#e7f2f7] text-lagoon border-[#c9dfea]",
  alert: "bg-[#e8f0ff] text-[#1d4ed8] border-[#c7d7fe]",
};

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  tone = "primary",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  tone?: "primary" | "ghost" | "danger" | "quiet";
  disabled?: boolean;
}) {
  const styles = {
    primary: "bg-terra text-white hover:bg-terra-dark",
    ghost: "border border-mist bg-white text-pine hover:bg-[#f8fbff]",
    danger: "bg-[#9c3b32] text-white hover:bg-[#7e2e27]",
    quiet: "text-lagoon hover:bg-white",
  }[tone];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-10 items-center justify-center rounded-lg px-4 text-[14px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-lagoon">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[12px] text-[#9c3b32]">{error}</span> : null}
      {hint && !error ? <span className="mt-1 block text-[12px] text-muted">{hint}</span> : null}
    </label>
  );
}

export const controlClass =
  "h-11 w-full rounded-lg border border-mist bg-white px-3 text-[14px] text-ink outline-none transition placeholder:text-[#94a3b8] focus:border-pine focus:ring-2 focus:ring-pine/15";

const ToastCtx = createContext<(message: string) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const api = useMemo(
    () => (next: string) => {
      setMessage(next);
      window.setTimeout(() => setMessage(""), 2800);
    },
    [],
  );
  return (
    <ToastCtx.Provider value={api}>
      {children}
      {message ? (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13px] text-cream shadow-lg">
          {message}
        </div>
      ) : null}
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 p-3 sm:items-center" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-3xl bg-paper p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-[26px] leading-none text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="text-[13px] text-lagoon">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#d9cbb8] bg-paper px-6 py-12 text-center">
      <h3 className="font-display text-[28px] text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
