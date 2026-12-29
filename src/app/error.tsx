"use client";

import { Cover } from "./_ui/cover";
import { primaryButton } from "./_ui/styles";

export default function ErrorPage() {
  return (
    <Cover title="Algo ha fallado">
      <p className="mt-2 text-soft">
        No es culpa tuya. Espera un momento y vuelve a cargar la página.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={`${primaryButton} mt-6`}
      >
        Volver a cargar
      </button>
    </Cover>
  );
}
