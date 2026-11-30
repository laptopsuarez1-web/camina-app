// Quién está detrás de Camina y quién opera el servicio. Se muestra en el pie de la web y en los Términos.
// COMPLETAR (solo lo sabe el dueño): nombre completo o razón social, y NIT si tiene. Mientras estén vacíos,
// la web muestra solo lo confirmado (Tarija, Bolivia, WhatsApp y correo). No inventar datos.
export const OPERADOR = {
  titular: '', // Ej.: 'Marcos Apellido' o 'Camina S.R.L.'
  nit: '', // Ej.: '1234567012' (opcional)
  ciudad: 'Tarija, Bolivia',
};

export function operadorTexto(): string {
  const t = OPERADOR.titular.trim();
  const nit = OPERADOR.nit.trim();
  if (!t) return `Camina es un servicio creado y operado desde ${OPERADOR.ciudad}.`;
  return `Camina es operada por ${t}${nit ? ` (NIT ${nit})` : ''}, ${OPERADOR.ciudad}.`;
}
