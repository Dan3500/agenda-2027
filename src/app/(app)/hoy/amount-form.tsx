import { useState, type FormEvent, type ReactNode } from "react";
import { formatAmount, parseAmount } from "@/domain/money";
import type { SaveStatus } from "./use-entries";

export const panelButton =
  "min-h-12 rounded-2xl bg-inset px-4 font-semibold inset-ring inset-ring-white/15 focus-visible:outline-white disabled:opacity-60";
const field =
  "h-12 w-full rounded-xl border border-white/70 bg-inset px-3.5 text-lg text-white focus-visible:outline-white";

type FormProps = {
  label: string;
  initial: number | null;
  withNote?: boolean;
  onSave: (value: number, note: string) => Promise<boolean>;
  onStatus: (status: SaveStatus) => void;
  onDone: () => void;
};

/** Pide una cantidad y la guarda. Si falla, lo escrito sigue ahí para repetirlo. */
export function AmountForm({ label, initial, withNote, onSave, onStatus, onDone }: FormProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = parseAmount(String(data.get("amount")));
    if (value === null) return setError("Escribe una cantidad, por ejemplo 12,50.");
    setError("");
    setPending(true);
    onStatus("saving");
    const saved = await onSave(value, String(data.get("note") ?? "")).catch(() => false);
    setPending(false);
    onStatus(saved ? "saved" : "error");
    if (saved) onDone();
    else setError("No se ha guardado. Revisa la cantidad y la conexión.");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex items-end gap-2.5">
        <label className="min-w-0 flex-1 text-sm font-medium">
          {label}
          <input
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            required
            defaultValue={initial === null ? "" : formatAmount(initial)}
            className={`${field} mt-1`}
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="h-12 rounded-2xl bg-white px-5 font-bold text-[#2a0d39] focus-visible:outline-white disabled:opacity-60"
        >
          {pending ? "Guardando…" : "Guardar"}
        </button>
      </div>
      {withNote && (
        <label className="text-sm font-medium">
          En qué (opcional)
          <input name="note" maxLength={120} autoComplete="off" className={`${field} mt-1`} />
        </label>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">
        {error}
      </p>
    </form>
  );
}

type RowProps = Omit<FormProps, "onDone"> & {
  title: string;
  /** Qué hace el botón: «Apuntar peso». */
  action: string;
  buttonText: string;
  disabled: boolean;
  children?: ReactNode;
  /** Lo que se añade debajo mientras el formulario está abierto. */
  footer?: ReactNode;
  startsOpen?: boolean;
  onClose?: () => void;
};

/** Un dato con su botón. Al pulsarlo se abre el formulario debajo. */
export function AmountRow({
  title,
  action,
  buttonText,
  disabled,
  children,
  footer,
  startsOpen = false,
  onClose,
  ...form
}: RowProps) {
  const [open, setOpen] = useState(startsOpen);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{title}</h3>
          {children}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? `Cancelar: ${action}` : action}
          disabled={disabled}
          onClick={open ? close : () => setOpen(true)}
          className={`flex-none ${panelButton}`}
        >
          {open ? "Cancelar" : buttonText}
        </button>
      </div>
      {open && <AmountForm {...form} onDone={close} />}
      {open && footer}
    </div>
  );
}
