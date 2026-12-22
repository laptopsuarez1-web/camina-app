// Tiempo para alcanzar un premio: se calcula con la meta diaria inicial de la app.
export const PASOS_DIA = 8000;
// Regla real de la app: 1 Punto cada 1.000 pasos, hasta 20 por día.
export const puntosPorDia = (p: number) => Math.min(20, Math.floor(p / 1000));
export const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
