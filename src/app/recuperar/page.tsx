import Link from "next/link";
import { Cover } from "../_ui/cover";
import { textLink } from "../_ui/styles";
import { RecoveryForm } from "./recovery-form";

export default function RecoverPage() {
  return (
    <Cover title="Recuperar el acceso">
      <p className="mt-2 text-soft">
        Si has perdido tus passkeys, usa tu código para crear otra. Se cerrará la sesión en los
        demás dispositivos.
      </p>
      <RecoveryForm />
      <Link href="/entrar" className={textLink}>
        Volver a entrar con passkey
      </Link>
    </Cover>
  );
}
