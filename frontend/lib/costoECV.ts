export function costoECV(valor: string | number | null | undefined): string {
  if (valor == null || valor === "") return "Costo a confirmar";
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < 0) return "Costo a confirmar";
  if (numero === 0) return "Inscripción gratuita";
  return new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS",
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(numero) + " ARS";
}
