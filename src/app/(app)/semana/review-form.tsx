"use client";

import { useState, type FormEvent } from "react";
import type { Day } from "@/domain/dates";
import type { Review } from "@/server/agenda/reviews";
import { primaryButton } from "../../_ui/styles";
import { recordReview } from "./actions";
import { MAX_PROJECT, MAX_TEXT } from "./limits";

const label = "flex flex-col gap-1.5 font-semibold";
// 16 px como mínimo: con menos, el iPhone amplía la página al escribir.
const field = "w-full rounded-2xl border border-soft/50 bg-ground/60 px-3.5 py-3 text-base font-normal";

/** La revisión de la semana. Si falla al guardar, lo escrito sigue ahí. */
export function ReviewForm({ week, review }: { week: Day; review: Review | null }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<"saved" | "error" | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setResult(null);
    const saved = await recordReview({ week, ...fields }).catch(() => false);
    setPending(false);
    setResult(saved ? "saved" : "error");
  }

  return (
    <section aria-labelledby="review-title" className="rounded-3xl bg-frost px-4 py-5 glass">
      <h2 id="review-title" className="text-xl font-bold">
        Revisión
      </h2>
      <form onSubmit={submit} onChange={() => setResult(null)} className="mt-4 flex flex-col gap-4">
        <label className={label}>
          Qué fue bien
          <textarea name="wentWell" rows={3} maxLength={MAX_TEXT} defaultValue={review?.wentWell ?? ""} className={field} />
        </label>
        <label className={label}>
          Qué ajustar
          <textarea name="toAdjust" rows={3} maxLength={MAX_TEXT} defaultValue={review?.toAdjust ?? ""} className={field} />
        </label>
        <label className={label}>
          Proyecto principal de la semana siguiente
          <input name="mainProject" maxLength={MAX_PROJECT} autoComplete="off" defaultValue={review?.mainProject ?? ""} className={field} />
        </label>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <p role="status" className="text-center text-sm font-semibold empty:hidden">
          {result === "saved" && "Revisión guardada"}
        </p>
        <p role="alert" className="text-center text-sm font-semibold text-danger empty:hidden">
          {result === "error" && "No se ha guardado. Revisa la conexión y vuelve a intentarlo."}
        </p>
      </form>
    </section>
  );
}
