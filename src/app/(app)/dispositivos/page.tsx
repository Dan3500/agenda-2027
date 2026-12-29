import Link from "next/link";
import { formatLastSeen } from "@/domain/last-seen";
import { browserName, deviceName } from "@/server/auth/device-name";
import { requirePageSession } from "@/server/auth/session-cookie";
import { listSessions } from "@/server/auth/sessions";
import { getDb } from "@/server/db/client";
import { logout } from "../actions";
import { closeDevice } from "./actions";

export default async function DevicesPage() {
  const current = await requirePageSession();
  const now = new Date();
  const devices = await listSessions(getDb(), current.userId, now);

  return (
    <main className="mx-auto min-h-dvh max-w-md p-6">
      <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
        Volver
      </Link>
      <h1 className="mt-2 text-3xl font-semibold">Dispositivos</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Si no reconoces alguno o lo has perdido, cierra su sesión.
      </p>
      <ul className="mt-6 divide-y divide-neutral-200 dark:divide-neutral-800">
        {devices.map((device) => {
          const isCurrent = device.tokenHash === current.tokenHash;
          const browser = browserName(device.userAgent);
          const name = deviceName(device.userAgent) + (browser ? ` · ${browser}` : "");
          return (
            <li key={device.tokenHash} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="font-medium">{name}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {isCurrent ? "Este dispositivo" : `Último uso: ${formatLastSeen(device.lastSeenAt, now)}`}
                </p>
              </div>
              <form action={isCurrent ? logout : closeDevice}>
                <input type="hidden" name="id" value={device.tokenHash} />
                <button
                  type="submit"
                  aria-label={`Cerrar sesión en ${name}`}
                  className="min-h-11 rounded-xl border border-neutral-300 px-4 text-sm font-medium dark:border-neutral-700"
                >
                  Cerrar sesión
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
