import { hasRecoveryCode } from "@/server/auth/recovery";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { Screen } from "../../_ui/screen";
import { CodeForm } from "./code-form";

export default async function CodePage() {
  const { userId } = await requirePageSession();
  const hasCode = await hasRecoveryCode(getDb(), userId);
  return (
    <Screen title="Código de recuperación" back="/ajustes">
      <p className="text-soft">
        Sirve para entrar una vez si pierdes todas tus passkeys. Guárdalo en tu gestor de
        contraseñas o en papel.
      </p>
      <CodeForm hasCode={hasCode} />
    </Screen>
  );
}
