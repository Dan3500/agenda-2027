import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session-cookie";
import { Cover } from "../_ui/cover";
import { textLink } from "../_ui/styles";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <Cover title="Agenda 2027">
      <p className="mt-2 text-soft">
        Entra con Face ID, Touch ID o el PIN de tu dispositivo.
      </p>
      <LoginForm />
      <Link href="/recuperar" className={textLink}>
        He perdido mis passkeys
      </Link>
    </Cover>
  );
}
