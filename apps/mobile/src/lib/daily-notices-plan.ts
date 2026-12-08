// Avisos del teléfono, máximo 3 por día: "entra a caminar" (a la hora en que la persona suele entrar, entre 10:00 y 18:00), racha o avance (20:00)
// y, solo si lleva 2 días o más sin abrir la app, el de reenganche ("Yo no te olvidé"), a las 12:00 o 16:30 según la hora usual.
// Con el aviso de locales del servidor (1 por día, lunes, miércoles, viernes y domingo) lo normal son 2-3 al día y el tope 4.
// Sin dependencias de la app para poder probarlo solo. Los textos rotan según el día, así no se repiten dos días seguidos.
export const DEFAULT_HOUR = 18;
export const MIN_HOUR = 10;
export const MAX_HOUR = 18;
// Se programan solo los próximos días: si la persona no vuelve a abrir la app, los avisos se acaban solos.
export const DAYS_AHEAD = 4;

export type PlannedNotice = { id: string; date: Date; title: string; body: string };
type Copy = { title: string; body: string };

const nf = (n: number) => n.toLocaleString('es');
const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dayNumber(d: Date) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

// Personales y con humor: no dependen de datos.
const ANIMO: Copy[] = [
  { title: 'Una caminata corta ayuda mucho', body: 'Sueles entrar a esta hora. Un ratito afuera y listo.' },
  { title: '¿El perro quiere salir? 🐶', body: 'Y si no tienes perro, sal a caminar igual.' },
  { title: 'Tus piernas te extrañan', body: 'Diez minutos y ya estás sumando.' },
  { title: 'Hora de moverse', body: 'Una vuelta a la manzana también cuenta.' },
  { title: 'El sofá te está ganando', body: 'Gana tú: calza las zapatillas.' },
  { title: 'Aire fresco, Puntos gratis', body: 'Sal un rato y súmalos.' },
  { title: '¿Café y caminata? ☕', body: 'Camina hasta tu lugar favorito y suma pasos.' },
  { title: 'Despeja la cabeza', body: 'Una caminata corta y vuelves como nuevo.' },
  { title: 'Cada paso cuenta', body: 'Empieza con uno. Abre Camina para que cuenten.' },
  { title: 'Hoy es buen día para caminar', body: 'Cumple tu meta y suma Puntos.' },
];

// Reenganche: solo salen si la persona lleva 2 días o más sin abrir la app (al abrirla se reprograman y estos se borran).
const VUELTA: Copy[] = [
  { title: 'Yo no te olvidé 👣', body: 'Una vuelta a la manzana y retomamos donde dejamos.' },
  { title: 'Aquí sigo esperándote', body: 'Camina un ratito y tus pasos vuelven a contar.' },
  { title: 'Te extrañamos por acá', body: 'Unos pasos hoy y retomas tu ritmo.' },
  { title: 'Tus Puntos te esperan', body: 'Sal a caminar y sigue sumando.' },
];

// Hoy, con los pasos que faltan.
const FALTAN = (x: number): Copy[] => [
  { title: 'Todavía puedes sumar', body: `Te faltan ${nf(x)} pasos para tu meta de hoy. Abre Camina para que cuenten.` },
  { title: 'Tu meta está cerca', body: `Solo ${nf(x)} pasos más y la cumples hoy.` },
  { title: '¿Una vueltita antes de dormir?', body: `Con ${nf(x)} pasos más llegas a tu meta.` },
];

// Con racha viva (2 días o más).
const RACHA = (n: number, x: number | null): Copy[] => [
  { title: `Tu racha de ${dias(n)} te espera 🔥`, body: x != null ? `Con ${nf(x)} pasos más la salvas.` : 'Una caminata corta y la mantienes.' },
  { title: 'No dejes que se apague 🔥', body: `Llevas ${dias(n)} seguidos.` },
  { title: `${dias(n)} y contando`, body: 'Hoy puedes sumar uno más. Camina un ratito.' },
  { title: 'Tu racha te necesita', body: x != null ? `${nf(x)} pasos y está a salvo.` : 'Unos pasos y está a salvo.' },
  { title: 'Racha en peligro 🔥', body: 'Sal a caminar antes de que acabe el día.' },
];

// "Entra a caminar" sale todos los días a la hora usual; racha o avance a las 20:00; reenganche desde el 2.º día sin abrir la app.
export const ENTRA_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const RACHA_HOUR = 20;
export const VUELTA_FROM_DAY = 2;

export function vueltaCopy(day: Date): Copy {
  return VUELTA[dayNumber(day) % VUELTA.length];
}

// Hora del reenganche: lejos del aviso de entrar (mínimo 2 horas y media) y del de las 20:00.
export function vueltaTime(hour: number): { h: number; m: number } {
  return hour <= 14 ? { h: 16, m: 30 } : { h: 12, m: 0 };
}

export function rachaCopy(day: Date, streak: number, remaining: number | null): Copy {
  const pool = RACHA(streak, remaining);
  return pool[dayNumber(day) % pool.length];
}

// El aviso de entrar (10:00-18:00) nunca habla del avance de la meta: eso solo sale de noche.
export function entraCopy(day: Date): Copy {
  return ANIMO[dayNumber(day) % ANIMO.length];
}

// Aviso nocturno de avance ("Casi, casi"), a las 20:00.
export function faltanCopy(day: Date, remaining: number): Copy {
  const pool = FALTAN(remaining);
  return pool[dayNumber(day) % pool.length];
}

// Hora más usual de abrir la app (mediana de las últimas aperturas), entre 10 y 18. Con pocos datos, 18:00.
export function usualHour(hours: number[]): number {
  if (hours.length < 3) return DEFAULT_HOUR;
  const s = [...hours].sort((a, b) => a - b);
  const med = s[Math.floor(s.length / 2)];
  return Math.min(MAX_HOUR, Math.max(MIN_HOUR, med));
}

export function planDailyNotices(
  now: Date,
  o: { streak: number; stepsToday: number; goal: number; hour: number; racha?: boolean; aliento?: boolean },
): PlannedNotice[] {
  const out: PlannedNotice[] = [];
  const racha = o.racha !== false;
  const aliento = o.aliento !== false;
  const metToday = o.stepsToday >= o.goal;
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (i === 0 && metToday) continue;
    const remaining = i === 0 ? o.goal - o.stepsToday : null;
    const key = dayKey(base);
    const conRacha = racha && o.streak >= 2;
    if (aliento && ENTRA_DAYS.includes(base.getDay())) {
      // Hoy, si faltan pasos y no hay aviso de racha a las 20:00, el aviso de ese día es el de avance, de noche.
      const faltan = remaining != null && remaining > 0 && !conRacha;
      const date = faltan
        ? new Date(base.getFullYear(), base.getMonth(), base.getDate(), RACHA_HOUR, 0, 0)
        : new Date(base.getFullYear(), base.getMonth(), base.getDate(), o.hour, 0, 0);
      const copy = faltan ? faltanCopy(base, remaining as number) : entraCopy(base);
      if (date.getTime() > now.getTime() + 60_000) out.push({ id: `camina-aviso-${key}-entra`, date, ...copy });
    }
    if (aliento && i >= VUELTA_FROM_DAY) {
      const t = vueltaTime(o.hour);
      const date = new Date(base.getFullYear(), base.getMonth(), base.getDate(), t.h, t.m, 0);
      if (date.getTime() > now.getTime() + 60_000) out.push({ id: `camina-aviso-${key}-vuelta`, date, ...vueltaCopy(base) });
    }
    if (conRacha) {
      const date = new Date(base.getFullYear(), base.getMonth(), base.getDate(), RACHA_HOUR, 0, 0);
      if (date.getTime() > now.getTime() + 60_000) out.push({ id: `camina-aviso-${key}-racha`, date, ...rachaCopy(base, o.streak, remaining) });
    }
  }
  return out;
}
