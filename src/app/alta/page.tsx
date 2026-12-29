import { EnrollmentForm } from "./enrollment-form";

export default function EnrollmentPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Registrar dispositivo</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Crea una passkey para entrar con Face ID, Touch ID o el PIN de tu dispositivo.
      </p>
      <EnrollmentForm />
    </main>
  );
}
