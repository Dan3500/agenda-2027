import { Cover } from "../_ui/cover";
import { EnrollmentForm } from "./enrollment-form";

export default function EnrollmentPage() {
  return (
    <Cover title="Registrar dispositivo">
      <p className="mt-2 text-soft">
        Crea una passkey para entrar con Face ID, Touch ID o el PIN de tu dispositivo.
      </p>
      <EnrollmentForm />
    </Cover>
  );
}
