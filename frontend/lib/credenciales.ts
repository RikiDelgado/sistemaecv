const DOMINIO_ECV = "@ecv.com";

export function normalizarCorreoECV(valor: string): string {
  const usuario = valor.trim().toLowerCase();

  if (!usuario) return "";

  const correo = usuario.includes("@")
    ? usuario
    : `${usuario}${DOMINIO_ECV}`;

  if (
    correo.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
  ) {
    return "";
  }

  return correo;
}
