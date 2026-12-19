//frontend/app/ministerio-infantil/ecv/dashboard/layout.tsx

import type { ReactNode } from "react";

import AuditoriaNavegacion from "./components/AuditoriaNavegacion";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <AuditoriaNavegacion />

      {children}

      <footer className="bg-slate-100 px-4 py-3 text-center text-xs text-slate-500">
        Por seguridad, los accesos y las operaciones
        del sistema quedan registrados.
      </footer>
    </>
  );
}