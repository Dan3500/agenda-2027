import type { ReactNode } from "react";
import { hasRecoveryCode } from "@/server/auth/recovery";
import { requirePageSession } from "@/server/auth/session-cookie";
import { listSessions } from "@/server/auth/sessions";
import { getDb } from "@/server/db/client";
import { Screen } from "../../_ui/screen";
import { logout } from "../actions";
import { CloseSessionButton } from "../close-session-button";
import { SettingsLink } from "./settings-link";

export default async function SettingsPage() {
  const { userId } = await requirePageSession();
  const db = getDb();
  const [hasCode, sessions] = await Promise.all([
    hasRecoveryCode(db, userId),
    listSessions(db, userId, new Date()),
  ]);
  return (
    <Screen title="Ajustes" bare>
      <Group title="Acceso">
        <ul className="divide-y divide-ink/10">
          <li>
            <SettingsLink
              href="/dispositivos"
              name="Dispositivos conectados"
              detail={sessions.length === 1 ? "Solo este" : `${sessions.length} con la sesión abierta`}
              color="bg-[#325fcf]"
              icon={
                <>
                  <rect x="7" y="3" width="10" height="18" rx="2.5" />
                  <path d="M11 17.5h2" />
                </>
              }
            />
          </li>
          <li>
            <SettingsLink
              href="/codigo"
              name={hasCode ? "Código de recuperación" : "Crea tu código de recuperación"}
              detail={hasCode ? "Creado" : "Para entrar si pierdes tus dispositivos"}
              color="bg-[#8f12a3]"
              icon={
                <>
                  <circle cx="8" cy="15" r="4" />
                  <path d="M11 12l8-8M16 7l3 3" />
                </>
              }
            />
          </li>
        </ul>
      </Group>
      <Group title="Sesión">
        <form action={logout} className="py-3">
          <CloseSessionButton className="w-full text-danger" />
        </form>
      </Group>
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 px-2 font-semibold text-white">{title}</h2>
      <div className="rounded-3xl bg-frost px-4 glass">{children}</div>
    </section>
  );
}
