// Contenido de la guía para comercios. Lo usan el panel (/guia) y la versión
// imprimible (/guia/imprimir) que se convierte en PDF.

const PASOS = [
  { t: 'La persona elige el premio en la app', d: 'En tu local toca Canjear y la app le pide el código de 4 números de tu local.' },
  { t: 'Le dices tu código', d: 'Dile el código de tu local (lo ves en Canjes, arriba). No hace falta que abras el panel ni el celular.' },
  { t: 'La app confirma al instante', d: 'La persona escribe el código estando en tu local y ve "Canje confirmado". El canje queda registrado en Canjes con su premio.' },
  { t: 'Entregas el premio', d: 'Entrega lo prometido. Cada persona puede canjear una vez cada 14 días (dos semanas) en tu local.' },
];

const SI_FALLA = [
  ['La app dice "Ese código no es"', 'Revisa en Canjes cuál es el código actual de tu local (son 4 números) y vuelve a decírselo.'],
  ['La app dice que está lejos', 'La persona tiene que estar a menos de 300 m de tu local. Pídele que active la ubicación; si tu local aparece mal en el mapa, escríbenos por WhatsApp.'],
  ['Se filtró tu código', 'En Canjes toca "Cambiar código": el anterior deja de servir. Avísale el nuevo a tu equipo.'],
  ['Quiere canjear otra vez', 'Cada persona puede canjear en tu local una vez cada 14 días (dos semanas). La app se lo avisa.'],
];

const REGLAS = [
  ['Lo que publicas es lo que entregas', 'El premio tiene que ser real, vigente y como está descrito (horario, días, condiciones). Si algo cambia, edítalo o páusalo en "Mis premios".'],
  ['Sin consumo extra obligatorio', 'Un premio "Gratis" no puede pedir que la persona compre otra cosa. Si quieres pedir una compra, elige "Regalo con compra": la app lo muestra claro (por ejemplo, «De regalo llevando 2 salchipapas»).'],
  ['Un canje, una entrega', 'Cada canje se entrega una sola vez. No des tu código a quien no esté en tu local.'],
  ['El código es de tu local', 'Tu código de 4 números sirve solo en tu comercio. Cámbialo desde Canjes cuando quieras.'],
  ['Una vez cada 14 días por comercio', 'Cada persona puede canjear en tu local una vez cada 14 días (dos semanas). Así el premio alcanza para más gente.'],
  ['Tarjeta de fidelidad (Paso Firme y Paso Adelante)', 'Próximamente. Camina tendrá una tarjeta de fidelidad general: cada canje confirmado en cualquier comercio suma un sello. Con 10 sellos la persona elige un premio gratis entre los comercios que participan. Tú eliges en la sección Tarjeta de fidelidad el premio que ofreces: aparece entre las opciones que ven todos los clientes de Camina (más visibilidad para tu local). La persona tiene 30 días para canjearlo en tu local con tu código del local, y no se le descuentan Puntos. El premio lo pones tú.'],
  ['Premios para clientes nuevos', 'Si marcas «Solo para clientes nuevos», ese premio lo canjea solo quien nunca canjeó en tu local. La app se lo avisa a quien ya vino.'],
  ['Cupones por día', 'Eliges cuántos cupones das por día, o ilimitados. Cuando se agotan, el premio aparece como agotado hasta el día siguiente.'],
  ['Puntos justos', 'Como guía: 2,5 Puntos equivalen a Bs 1, o sea que algo de Bs 10 ronda los 25 Puntos. En la app se gana 1 Punto cada 1.000 pasos, con un máximo de 20 por día.'],
  ['Fotos para publicarte', 'Para aparecer en la app necesitamos tu logo y una foto de portada. Cada premio necesita su propia foto para poder guardarse.'],
  ['Avisos cercanos (Paso Adelante)', 'Hasta 3 por mes. Los revisamos antes de enviarlos, salen entre 8:00 y 21:00 y cada persona recibe como máximo 1 por semana. Nada de mensajes engañosos.'],
  ['Trato respetuoso', 'Las personas que canjean son clientes tuyos: atiéndelas como a cualquiera. Camina puede pausar comercios con quejas repetidas.'],
];

const FAQ = [
  ['¿Cómo cambio mi horario?', 'Mi local → paso 4, Horarios. Marcas los días que abres y la hora de apertura y cierre.'],
  ['¿Cómo subo o pauso un premio?', 'Mis premios → eliges el premio → "Activo" para pausarlo o reactivarlo.'],
  ['¿Puedo cambiar de plan?', 'Sí, cuando quieras desde Plan. Empiezas gratis en Primer Paso.'],
  ['¿Dónde veo cuánta gente canjeó?', 'En Inicio y en Estadísticas (según tu plan).'],
  ['¿Y los premios online (WhatsApp y redes)?', 'Esos canjes generan un código de 6 números que dura 7 días. La persona te lo manda y lo confirmas en Canjes → "Confirmar código".'],
  ['Necesito ayuda', 'Escríbenos por WhatsApp al +591 627 14286.'],
];

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-8 break-inside-avoid-page">
      <h2 className="font-extrabold text-[18px] mb-3.5 text-text">{title}</h2>
      {children}
    </section>
  );
}

export function GuiaContent() {
  return (
    <div>
      <Section id="canje" title="Cómo validar un canje">
        <ol className="flex flex-col gap-2.5 list-none p-0 m-0">
          {PASOS.map((p, i) => (
            <li key={p.t} className="flex gap-3 bg-white border border-line rounded-xl p-3.5 break-inside-avoid">
              <span
                className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-[15.5px]"
                style={{ background: 'var(--c-btn-bg, #200a52)', color: 'var(--c-btn-text, #fff)' }}
              >
                {i + 1}
              </span>
              <div>
                <p className="font-bold text-[15.5px]">{p.t}</p>
                <p className="text-muted text-[14.5px] leading-[1.5] mt-0.5">{p.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="font-bold text-[15.5px] mt-5 mb-2">Si algo no sale</p>
        <div className="flex flex-col gap-2">
          {SI_FALLA.map(([t, d]) => (
            <div key={t} className="bg-white border border-line rounded-xl px-3.5 py-3 break-inside-avoid">
              <p className="font-semibold text-[15px]">{t}</p>
              <p className="text-muted text-[14px] leading-[1.5]">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="reglas" title="Reglas a considerar">
        <ul className="flex flex-col gap-2 list-none p-0 m-0">
          {REGLAS.map(([t, d]) => (
            <li key={t} className="bg-white border border-line rounded-xl px-3.5 py-3 break-inside-avoid">
              <p className="font-semibold text-[15px]">{t}</p>
              <p className="text-muted text-[14px] leading-[1.5]">{d}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="preguntas" title="Preguntas frecuentes">
        <div className="flex flex-col gap-2">
          {FAQ.map(([t, d]) => (
            <div key={t} className="bg-white border border-line rounded-xl px-3.5 py-3 break-inside-avoid">
              <p className="font-semibold text-[15px]">{t}</p>
              <p className="text-muted text-[14px] leading-[1.5]">{d}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
