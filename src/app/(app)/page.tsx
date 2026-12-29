import Link from "next/link";
import { hasRecoveryCode } from "@/server/auth/recovery";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { Screen } from "../_ui/screen";
import { secondaryButton } from "../_ui/styles";
import { logout } from "./actions";
import { CloseSessionButton } from "./close-session-button";

export default async function HomePage() {
  const { userId } = await requirePageSession();
  const hasCode = await hasRecoveryCode(getDb(), userId);
  return (
    <Screen title="Agenda 2027">
      <p className="text-soft">
        Este dispositivo está conectado. La pantalla Hoy llegará pronto.
      </p>
      <Link
        href="/dispositivos"
        className={`${secondaryButton} mt-6`}
      >
        Dispositivos conectados
      </Link>
      <Link
        href="/codigo"
        className={`${secondaryButton} mt-3`}
      >
        {hasCode ? "Código de recuperación" : "Crea tu código de recuperación"}
      </Link>
      <form action={logout}>
        <CloseSessionButton className="mt-3 w-full" />
      </form>
    </Screen>
  );
}
