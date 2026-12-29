"use client";

export default function ErrorPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Algo ha fallado</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        No es culpa tuya. Espera un momento y vuelve a cargar la página.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 min-h-12 w-full rounded-xl bg-neutral-900 px-4 font-medium text-white dark:bg-white dark:text-neutral-900"
      >
        Volver a cargar
      </button>
    </main>
  );
}
