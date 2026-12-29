import type { ReactNode } from "react";
import { Nav } from "../_ui/nav";

// No comprueba la sesión: Next no repite el layout al cambiar de página. Lo hace cada página.
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Nav />
    </>
  );
}
