import Image from 'next/image';
import Link from 'next/link';
import '../home.css';
import './comercios.css';
import Shell from '../Shell';
import Nav from '../Nav';
import Footer from '../Footer';
import Escenas, { Pantallazo, type Escena } from '../Escenas';
import MapaRuta from '../MapaRuta';
import Video from '../Video';
import { Phone, Title } from '../ui';
import { CAP, CONTACTO, RUTAS, VID_RUTA, type Local } from '../data';
import { localesPublicos } from '@/lib/locales-publicos';
import { cuentasPublicas, miles } from '@/lib/cuentas-publicas';
import PanelLive from './PanelLive';
import HeroComercio from './HeroComercio';
import ConNombre from './ConNombre';
import Comercios from '../Comercios';
import { PLANS, LANZAMIENTO, CUPO_FUNDADOR_ABIERTO, WHATSAPP_NUMBER } from '@/lib/plans';

// /comercios con el mismo sistema visual que la portada. Precios, planes y condiciones salen de lib/plans.ts sin cambios.
// Usa "tú", como el panel de comercios.

const WA_DUDA = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola! Tengo una duda sobre cómo sumar mi comercio a Camina.')}`;

const LINKS = [
  ['Cómo funciona', '#como-funciona'],
  ['Ruta del mes', '#ruta'],
  ['Planes', '#planes'],
  ['Preguntas', '#dudas'],
] as const;

// Cómo llega una persona a tu local, con pantallas reales de la app. Cada momento es una pantalla de color.
// Las personas son las cuentas de hoy, leídas de la base (lib/cuentas-publicas.ts); los pasos, de la primera semana (base, 15 al 21 de diciembre de 2026).
const escenas = (cuentas: number): Escena[] => [
  {
    id: 'gente',
    color: 'menta',
    contenido: (
      <div className="hm-wrap w-cifra">
        <b>{miles(cuentas)}</b>
        <h2>personas ya son parte de Camina.</h2>
        <p>En la primera semana sumaron 12.523.138 pasos. Así llegan a tu puerta.</p>
      </div>
    ),
  },
  {
    id: 'encuentran',
    color: 'violeta',
    contenido: (
      <Pantallazo t="Te encuentran." d="Tu local sale en el mapa de la app y en «Locales cerca tuyo», con tu logo. Desde el plan gratis.">
        <Phone src="/web/v3/mapa.webp" alt="Mapa de Camina con los comercios de Tarija" className="w-tel" />
      </Pantallazo>
    ),
  },
  {
    id: 'eligen',
    color: 'lila',
    contenido: (
      <Pantallazo t="Eligen tu premio." d="Ven tus fotos, tu horario, tus redes y los Puntos que cuesta. Tú decides qué ofreces, qué días y a qué hora.">
        <Phone src={CAP.premiosRouss} alt="Ficha de Rouss Cafe en Camina con sus premios" className="w-tel" />
      </Pantallazo>
    ),
  },
  {
    id: 'canjean',
    color: 'menta',
    contenido: (
      <Pantallazo t="Canjean contigo." d="Le dices el código de 4 números de tu local, lo escribe en la app y lo ves al instante en tu panel.">
        <Phone src="/web/v3/premios.webp" alt="Pantalla Premios de Camina con los comercios y sus premios" className="w-tel" />
      </Pantallazo>
    ),
  },
  {
    id: 'vuelven',
    color: 'uva',
    contenido: (
      <Pantallazo t="Y vuelven." d="Pueden canjear otra vez cada 14 días y suben de nivel en tu local: Visitante, Habitual y Fan.">
        <Phone src="/web/v3/insignias.webp" alt="Perfil de Camina con sus insignias por local" className="w-tel" />
      </Pantallazo>
    ),
  },
];

// Textos de esta página para tres puntos de los planes (los mismos de antes). Precios, planes y reglas no cambian.
const TEXTO_PLAN: Record<string, [string, string]> = {
  'Mínimo 3 cupones por día': ['Mínimo 3 cupos por día', 'Cupos disponibles, no clientes garantizados.'],
  '1 premio gratis y, con él, hasta 2 más': ['1 premio gratis y hasta 2 descuentos', 'Primero el gratis, después los descuentos. Máximo 3.'],
  'Tarjeta de fidelidad Camina (próximamente)': ['Tarjeta de fidelidad (próximamente)', 'Tu premio entre las opciones de todos los clientes.'],
};

const DUDAS_COM = [
  ['¿Qué es Camina?', 'Una app gratis que cuenta los pasos de las personas y los convierte en Puntos. Esos Puntos se canjean por descuentos o regalos en los comercios aliados de su ciudad.'],
  ['¿Cómo se incorpora mi negocio?', 'Te registras, cargas tu local, tu logo, tus fotos y tu primer descuento o regalo. El equipo de Camina lo revisa y, al aprobarlo, apareces en la app.'],
  ['¿Cuánto cuesta?', 'Primer Paso es gratis. Paso Firme cuesta Bs 99/mes y Paso Adelante Bs 299/mes (precio de lanzamiento). Se paga con QR y mandas el comprobante por WhatsApp.'],
  ['¿Quién define los descuentos?', 'Tú. Eliges si das un descuento o un regalo, cuántos cupones por día y en qué días y horarios vale.'],
  ['¿Cómo se usan los beneficios?', 'La persona canjea en la app y llega a tu local. Tú le dices el código de 4 números de tu local, lo escribe y el canje queda confirmado. Nadie puede volver a canjear en el mismo local hasta pasados 14 días.'],
  ['¿Qué necesito para participar?', 'Los datos de tu local, tu logo, algunas fotos y tu primer descuento o regalo. Todo se hace desde el panel web, sin instalar nada.'],
] as const;

export default async function ComerciosHome() {
  const [locales, cuentas] = await Promise.all([localesPublicos(), cuentasPublicas()]);
  return (
    <Shell className="cx">
      <Nav
        links={[...LINKS]}
        otra={['Para personas', '/']}
        cta={
          <Link className="hm-btn hm-btn-sm hm-nav-cta" href={RUTAS.registro} data-medir="comercios_nav_sumar">
            Sumar mi comercio
          </Link>
        }
        ctaMenu={
          <Link className="hm-btn" href={RUTAS.registro} data-medir="comercios_menu_sumar">
            Sumar mi comercio
          </Link>
        }
      />
      <main id="contenido" className="hm-main">
        <HeroComercio locales={locales} />
        <Escenas escenas={escenas(cuentas)} id="como-funciona" etiqueta="Cómo llega un cliente a tu local" />
        <Beneficios />
        <Ruta />
        <Panel />
        <Planes />
        <Confian locales={locales} />
        <Dudas />
        <Cierre />
      </main>
      <Footer base="/" />
    </Shell>
  );
}

// Lo que gana un comercio con Camina. Todo sale de cómo funciona la app y el panel hoy.
const BENEFICIOS = [
  ['Clientes nuevos, caminando.', 'Gente de tu zona que junta Puntos y busca dónde usarlos.'],
  ['Un lugar en el mapa, gratis.', 'Con tu logo, tus fotos, tu horario y cómo llegar.'],
  ['Tus propias reglas.', 'Tú eliges el premio, los días, el horario y los cupos. Lo pausas cuando quieras.'],
  ['Visitas sin dar descuento.', 'Con la Ruta del mes te llega gente que compra como cualquier cliente.'],
  ['Más reseñas y menciones.', 'Después del canje, la app invita a calificarte en Google y a subir una historia.'],
] as const;

// Comercios que ya están en Camina.
function Confian({ locales }: { locales: Local[] }) {
  return (
    <section className="hm-sec" id="comercios-camina" data-theme="light">
      <div className="hm-wrap">
        <div className="hm-shops-head" data-reveal>
          <h3>Comercios que confían en nosotros</h3>
          <p>Toca uno para ver sus premios.</p>
        </div>
        <Comercios locales={locales} />
      </div>
    </section>
  );
}

// 2. Lo que gana tu local: frases grandes que se encienden al pasar por el centro de la pantalla.
function Beneficios() {
  return (
    <section className="hm-sec" id="beneficios" data-theme="light">
      <div className="hm-wrap">
        <h2 className="w-sub w-frases-t">Lo que gana tu local</h2>
        <ul className="w-frases" data-enciende>
          {BENEFICIOS.map(([t, d]) => (
            <li key={t}>
              <b>{t}</b>
              <p>{d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// 3. Tu panel: cada canje, en el momento.
function Panel() {
  return (
    <section className="hm-sec hm-soft" id="panel" data-theme="light">
      <div className="hm-wrap cx-panel-sec">
        <div className="cx-panel-copy">
          <Title text="Todo, desde|tu panel." />
          <p className="hm-lead" data-reveal>
            Ves cada canje en el momento, tu código del local y cuánta gente te trajo Camina este mes. Sin instalar nada: entras desde el celular o la computadora.
          </p>
        </div>
        <div className="cx-hero-panel" data-levanta>
          <PanelLive />
          <p className="hm-note">Tu panel de comercio, con datos de ejemplo.</p>
        </div>
      </div>
    </section>
  );
}

// 3. Ruta del mes, vista desde el local.
function Ruta() {
  return (
    <section className="hm-sec hm-dark" id="ruta" data-theme="dark">
      <div className="hm-wrap">
        <header className="hm-head hm-head-split">
          <Title text="Tu local, entre|los 3 sorpresa." />
          <p className="hm-lead" data-reveal>
            Cada mes, Camina le da a cada persona 3 locales sorpresa y el camino a pie para visitarlos. Tu local puede ser uno, <b>sin pagar plan y sin dar descuento.</b>
          </p>
        </header>
        <div className="hm-ruta">
          <div className="hm-ruta-main" data-reveal>
            <MapaRuta />
            <ol className="hm-ruta-pasos hm-seq" data-seq>
              {[
                ['Te toca en su Ruta', 'La persona ve tu local en su mapa del mes, con el camino a pie.'],
                ['Viene y compra', 'Compra lo que quiera, como cualquier cliente. En la Ruta no se usan Puntos.'],
                ['Le das tu código de la Ruta', 'Lo escribe al pagar y tú confirmas la visita desde tu panel.'],
              ].map(([t, d], i) => (
                <li key={t}>
                  <span>{i + 1}</span>
                  <div>
                    <b>{t}</b>
                    {d}
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="hm-ruta-phone" data-reveal>
            <Phone className="hm-phone-video">
              <Video src={VID_RUTA.src} poster={VID_RUTA.poster} label="Video de la app: la Ruta del mes con sus 3 locales y el camino a pie" />
            </Phone>
            <p className="hm-note">Grabación de la app real.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// 4. Planes: precios y beneficios tal cual lib/plans.ts.
function Planes() {
  return (
    <section className="hm-sec" id="planes" data-theme="light">
      <div className="hm-wrap">
        <header className="hm-head">
          <Title text="Empieza|gratis." />
          <p className="hm-lead" data-reveal>
            Aparecer en Camina no cuesta. Los planes de pago suman herramientas y beneficios extra.
          </p>
        </header>
        {CUPO_FUNDADOR_ABIERTO && (
          <div className="cx-fund" data-reveal>
            <div>
              <b>Los primeros 20 comercios tienen 3 meses gratis de Paso Firme.</b>
              <span>Desde que salga la app. Te lo confirmamos cuando aprobamos tu local.</span>
            </div>
            <Link className="hm-btn" href="/registro?fundador=1" data-medir="comercios_fundador">
              Pedir mi cupo fundador
            </Link>
          </div>
        )}
        <div className="cx-plans" data-stagger>
          {PLANS.map((p) => (
            <article key={p.id} className={`cx-plan${p.featured ? ' is-feat' : ''}${p.id === 'paso_adelante' ? ' is-gold' : ''}`}>
              <h3>{p.name}</h3>
              <p className="cx-price">{p.price}</p>
              {p.id !== 'primer_paso' ? <p className="cx-launch">{LANZAMIENTO}</p> : <p className="cx-launch">Sin costo fijo</p>}
              <p className="cx-blurb">{p.blurb}</p>
              <ul>
                {p.features.map((f) => {
                  const [t, e] = TEXTO_PLAN[f] ?? [f, ''];
                  return (
                    <li key={f}>
                      {t}
                      {e ? <small>{e}</small> : null}
                    </li>
                  );
                })}
              </ul>
              <Link className={`hm-btn${p.id === 'primer_paso' ? ' hm-btn-ghost' : ''}`} href={`/registro?plan=${p.id}`} data-medir={`comercios_plan_${p.id}`}>
                {p.id === 'primer_paso' ? 'Registrarme gratis' : 'Registrarme con este plan'}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Dudas() {
  return (
    <section className="hm-sec hm-soft" id="dudas" data-theme="light">
      <div className="hm-wrap hm-faq">
        <div>
          <Title text="Lo que todos|preguntan." />
          <p className="hm-faq-contact">
            ¿Otra duda? Escríbenos por <a href={WA_DUDA}>WhatsApp</a> o a <a href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a>.
          </p>
        </div>
        <div className="hm-faq-list">
          {DUDAS_COM.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <i aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
          <details>
            <summary>
              ¿Cómo puedo registrarme?
              <i aria-hidden="true" />
            </summary>
            <p>
              Toca «Sumar mi comercio», crea tu cuenta y arma tu ficha. Si te queda una duda, <a href={WA_DUDA}>escríbenos por WhatsApp</a>.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}

function Cierre() {
  return (
    <section className="hm-sec w-semana hm-final" id="sumar" data-theme="mint">
      <div className="hm-wrap hm-final-in">
        <div className="hm-final-baifo" data-reveal>
          <Image src="/web/baifo/camina.webp" alt="Baifo, la cabrita de Camina, caminando" width={284} height={420} sizes="150px" />
        </div>
        <h2 className="hm-title hm-final-title">
          <ConNombre si="{n}, en el mapa de Tarija." no="Tu local, en el mapa de Tarija." />
        </h2>
        <p className="hm-lead" data-reveal>
          Empieza gratis y elige tu plan cuando quieras. Todo se hace desde el panel web, sin instalar nada.
        </p>
        <div className="hm-cta hm-cta-center" data-reveal>
          <Link className="hm-btn" href={RUTAS.registro} data-medir="comercios_cierre_sumar">
            Sumar mi comercio
          </Link>
          <a className="hm-btn hm-btn-ghost" href={WA_DUDA} data-medir="comercios_cierre_whatsapp">
            Escribir por WhatsApp
          </a>
        </div>
        <p className="hm-final-mail">
          ¿Ya tienes cuenta? <Link href={RUTAS.login}>Ingresa a tu panel</Link>
        </p>
      </div>
    </section>
  );
}
