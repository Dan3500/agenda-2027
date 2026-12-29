import { formatLastSeen } from "@/domain/last-seen";
import { browserName, deviceName } from "@/server/auth/device-name";
import { requirePageSession } from "@/server/auth/session-cookie";
import { listSessions } from "@/server/auth/sessions";
import { getDb } from "@/server/db/client";
import { Screen } from "../../_ui/screen";
import { logout } from "../actions";
import { CloseSessionButton } from "../close-session-button";
import { closeDevice } from "./actions";

export default async function DevicesPage() {
  const current = await requirePageSession();
  const now = new Date();
  const devices = await listSessions(getDb(), current.userId, now);

  return (
    <Screen title="Dispositivos" back="/ajustes">
      <p className="text-soft">
        Si no reconoces alguno o lo has perdido, cierra su sesión.
      </p>
      <ul className="mt-4 divide-y divide-fill">
        {devices.map((device) => {
          const isCurrent = device.tokenHash === current.tokenHash;
          const browser = browserName(device.userAgent);
          const name = deviceName(device.userAgent) + (browser ? ` · ${browser}` : "");
          return (
            <li key={device.tokenHash} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="font-medium">{name}</p>
                <p className="text-sm text-soft">
                  {isCurrent ? "Este dispositivo" : `Último uso: ${formatLastSeen(device.lastSeenAt, now)}`}
                </p>
              </div>
              <form action={isCurrent ? logout : closeDevice}>
                <input type="hidden" name="id" value={device.tokenHash} />
                <CloseSessionButton device={name} className="text-sm" />
              </form>
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}
