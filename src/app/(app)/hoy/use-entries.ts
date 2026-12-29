import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { HabitEntry } from "@/domain/progress";
import { recordEntry } from "./actions";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

const keyOf = (entry: Pick<HabitEntry, "habitId" | "day">) => `${entry.habitId} ${entry.day}`;

/**
 * Registros de la semana. Un cambio se ve al momento y se guarda después; si falla,
 * vuelve a lo que había. Con varios toques seguidos solo se envía el último valor.
 */
export function useEntries(fromServer: HabitEntry[]) {
  const router = useRouter();
  const [changes, setChanges] = useState<Record<string, HabitEntry>>({});
  const [status, setStatus] = useState<SaveStatus>("idle");
  const queue = useRef(new Map<string, HabitEntry>());
  const saving = useRef(false);

  // Al volver a la app puede ser otro día, o haber cambios de otro dispositivo.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible" || saving.current) return;
      setChanges({});
      setStatus("idle");
      router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  async function flush() {
    saving.current = true;
    setStatus("saving");
    let failed = false;
    for (let next = queue.current.entries().next(); !next.done; next = queue.current.entries().next()) {
      const [key, entry] = next.value;
      queue.current.delete(key);
      const saved = await recordEntry(entry).catch(() => false);
      if (saved) continue;
      failed = true;
      if (!queue.current.has(key)) {
        setChanges((current) => {
          const rest = { ...current };
          delete rest[key];
          return rest;
        });
      }
    }
    saving.current = false;
    setStatus(failed ? "error" : "saved");
  }

  function save(entry: HabitEntry) {
    const key = keyOf(entry);
    setChanges((current) => ({ ...current, [key]: entry }));
    queue.current.set(key, entry);
    if (!saving.current) void flush();
  }

  const entries = [
    ...fromServer.filter((entry) => !(keyOf(entry) in changes)),
    ...Object.values(changes),
  ];
  return { entries, save, status, setStatus };
}
