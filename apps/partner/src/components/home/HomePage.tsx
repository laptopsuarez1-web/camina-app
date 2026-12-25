import Image from 'next/image';
import Link from 'next/link';
import Nav from './Nav';
import Shell from './Shell';
import Footer from './Footer';
import Portada from './Portada';
import Tiendas from './Tiendas';
import LogoScene from './LogoScene';
import Comunidad from './Comunidad';
import Escenas, { Pantallazo, type Escena } from './Escenas';
import MapaLocales from './MapaLocales';
import MapaRuta from './MapaRuta';
import Video from './Video';
import PremiosVivos from './PremiosVivos';
import { Phone, Title } from './ui';
import { CONTACTO, DUDAS, RUTA_PREMIOS, RUTAS, VID_RUTA } from './data';
import { localesPublicos } from '@/lib/locales-publicos';
import { cuentasPublicas, miles } from '@/lib/cuentas-publicas';

export default async function HomePage() {
  const [locales, cuentas] = await Promise.all([localesPublicos(), cuentasPublicas()]);
  return (
    <Shell>
      <Nav />
      <main id="contenido" className="hm-main">
        <Portada>
          <h1 id="hm-h1" className="w-h1">
            Cada paso cuenta.
          </h1>
          <p className="hm-lead">Camina cuenta tus pasos, te muestra cuánto avanzas y te anima a salir también mañana. De regalo, los comercios de tu ciudad te premian.</p>
          <Tiendas lugar="portada" qr />
        </Portada>
        <PrimeraSemana cuentas={cuentas} />
        <AsiFunciona />
        <LogoScene />
        <Habito />
        <Ruta />
        <section className="hm-sec" id="premios" data-theme="light">
          <div className="hm-wrap">
            <header className="w-cab">
              <Title text="Y por el camino, un premio." />
              <p className="hm-lead">El empujón extra: descuentos y regalos de los comercios de Tarija, tal como están hoy en la app.</p>
            </header>
            <PremiosVivos locales={locales} />
          </div>
        </section>
        <section className="hm-dark w-ciudad-sec" id="locales" data-theme="dark">
          <div className="hm-wrap w-ciudad-cab">
            <Title text="Tarija, local por local." />
            <p className="hm-lead">Toca un logo y vuela hasta su puerta. Acerca, gira y recorre las calles.</p>
          </div>
          <MapaLocales locales={locales} />
        </section>
        <Origen />
        <Dudas />
        <Cierre />
      </main>
      <Footer />
    </Shell>
  );
}

// La primera semana de Camina, dibujada: 10 idas de Tarija a La Paz y la número 11 a medio camino.
// Datos de la base del 15 al 21 de diciembre de 2026, sin cuentas de prueba: 12.523.138 pasos x 0,75 m = 9.392 km; 9.392 / 878 = 10,7.
// Las personas son las cuentas de hoy, leídas de la base (lib/cuentas-publicas.ts).
function PrimeraSemana({ cuentas }: { cuentas: number }) {
  return (
    <section className="hm-sec w-semana" data-theme="mint">
      <div className="hm-wrap">
        <Title text="En nuestra primera semana caminamos de Tarija a La Paz 10 veces." />
        <div className="w-vueltas" role="img" aria-label="Diez filas de huellas completas de Tarija a La Paz y una más a medio camino" data-reveal>
          {Array.from({ length: 11 }, (_, i) => (
            <i key={i} style={{ ['--i' as string]: i }} className={i === 10 ? 'is-parcial' : ''} />
          ))}
        </div>
        <div className="w-semana-pie">
          <span>Tarija</span>
          <p>Ya somos {miles(cuentas)} personas. Del 15 al 21 de diciembre dimos 12.523.138 pasos: 9.392 km. La próxima semana puedes sumar los tuyos.</p>
          <span>La Paz</span>
        </div>
      </div>
    </section>
  );
}

const PASOS: Escena[] = [
  {
    id: 'caminar',
    color: 'violeta',
    contenido: (
      <Pantallazo t="Sal a caminar." d="Al trabajo, a clases o a la plaza. Camina lee los pasos de tu celular y cada 1.000 son 1 Punto.">
        <Phone src="/web/v3/inicio.webp" alt="Pantalla Inicio de Camina con los pasos de hoy y los Puntos ganados" className="w-tel" />
      </Pantallazo>
    ),
  },
  {
    id: 'cerca',
    color: 'lila',
    contenido: (
      <Pantallazo t="Mira qué tienes cerca." d="El mapa te muestra los locales de tu zona y lo que ofrece cada uno.">
        <Phone src="/web/v3/mapa.webp" alt="Mapa de Camina con los comercios de Tarija" className="w-tel" />
      </Pantallazo>
    ),
  },
  {
    id: 'canjear',
    color: 'menta',
    contenido: (
      <Pantallazo t="Canjea tus Puntos." d="Elige un premio, ve al local y escribe su código en la app. Listo al instante.">
        <Phone src="/web/v3/premios.webp" alt="Pantalla Premios de Camina con los comercios y sus premios" className="w-tel" />
      </Pantallazo>
    ),
  },
];

function AsiFunciona() {
  return (
    <>
      <Escenas escenas={PASOS} id="como-funciona" etiqueta="Cómo funciona Camina" />
      <section className="hm-sec w-reglas-sec" data-theme="light" aria-label="Reglas de los Puntos">
        <div className="hm-wrap">
        <dl className="w-reglas">
          <div>
            <dt>Hasta 20 Puntos por día</dt>
            <dd>Los alcanzas con 20.000 pasos.</dd>
          </div>
          <div>
            <dt>Abre la app cada día</dt>
            <dd>Así los pasos de ese día suman.</dd>
          </div>
          <div>
            <dt>Tus Puntos duran 90 días</dt>
            <dd>Tienes tiempo para elegir bien.</dd>
          </div>
          <div>
            <dt>Vuelve cada 14 días</dt>
            <dd>Es la espera para canjear en el mismo local.</dd>
          </div>
        </dl>
        </div>
      </section>
    </>
  );
}

function Habito() {
  return (
    <section className="hm-sec hm-soft" id="comunidad" data-theme="light">
      <div className="hm-wrap">
        <header className="w-cab">
          <Title text="Lo difícil es volver a salir mañana." />
          <p className="hm-lead">Por eso Camina te da razones para repetir. También hay eventos y desafíos con comercios de la ciudad.</p>
        </header>
        <Comunidad />
        <p className="hm-note">Pantallas de la app con personas de ejemplo.</p>
      </div>
    </section>
  );
}

function Ruta() {
  const pasos = [
    ['Toca Participar', 'Te tocan 3 locales sorpresa y el camino a pie entre ellos.'],
    ['Visítalos', 'En el orden que quieras. Compras lo que quieras, sin usar Puntos.'],
    ['Marca tu visita', 'Al pagar, escribes el código de la Ruta que te da el local.'],
  ] as const;
  return (
    <section className="hm-sec hm-dark" id="ruta" data-theme="dark">
      <div className="hm-wrap">
        <header className="w-cab">
          <Title text="Cada mes, una ruta para salir a explorar." />
          <p className="hm-lead">La Ruta del mes te lleva a pie por 3 locales de tu ciudad que quizás todavía no conoces.</p>
        </header>
        <div className="w-ruta">
          <MapaRuta />
          <Phone className="hm-phone-video w-tel">
            <Video src={VID_RUTA.src} poster={VID_RUTA.poster} label="Video de la app: la Ruta del mes con sus 3 locales y el camino a pie" />
          </Phone>
          <ol className="w-ruta-pasos">
            {pasos.map(([t, d], i) => (
              <li key={t}>
                <span>{i + 1}</span>
                <b>{t}</b>
                {d}
              </li>
            ))}
          </ol>
        </div>
        <div className="w-ruta-gana">
          <h3>Si completas los 3, ganas</h3>
          <ul>
            {RUTA_PREMIOS.map(([, t, d]) => (
              <li key={t}>
                <b>{t}</b>
                {d}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Origen() {
  return (
    <section className="hm-sec hm-soft" id="origen" data-theme="light">
      <div className="hm-wrap w-origen">
        <figure>
          <Image src="/web/tarija.jpg" alt="Letras de Tarija junto al río Guadalquivir" width={700} height={467} sizes="(max-width: 900px) 94vw, 620px" />
          <figcaption>
            <h2>Hecha en Tarija, para caminarla.</h2>
            <p>Camina nace aquí con una idea simple: que salir a caminar sea más fácil y más lindo. Después vienen Santa Cruz, La Paz y Cochabamba.</p>
          </figcaption>
        </figure>
        <div className="w-biz">
          <h2>¿Tienes un comercio?</h2>
          <p>Suma tu local gratis y recibe a la gente que ya camina por tu zona.</p>
          <div className="hm-cta">
            <Link className="hm-btn" href={RUTAS.comercios} data-medir="inicio_ver_comercios">
              Ver cómo sumarme
            </Link>
            <Link className="hm-btn hm-btn-ghost" href={RUTAS.registro} data-medir="registro_comercio_inicio">
              Registrar mi comercio
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Dudas() {
  return (
    <section className="hm-sec" id="dudas" data-theme="light">
      <div className="hm-wrap hm-faq">
        <div>
          <Title text="Preguntas frecuentes" />
          <p className="hm-faq-contact">
            ¿Otra duda? Escríbenos por <a href={CONTACTO.whatsapp}>WhatsApp</a> o a <a href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a>.
          </p>
        </div>
        <div className="hm-faq-list">
          {DUDAS.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <i aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cierre() {
  return (
    <section className="hm-sec hm-dark w-cierre" id="descargar" data-theme="dark">
      <div className="hm-wrap">
        <div className="w-cierre-txt">
          <Title text="Sal a caminar. Siempre es buena idea." />
          <p className="hm-lead">Con Camina o sin Camina, ponte las zapatillas. Y si la llevas contigo, cada paso además suma.</p>
          <Tiendas lugar="cierre" qr />
        </div>
        <Image className="w-cierre-baifo" src="/web/baifo/camina.webp" alt="Baifo, la cabrita de Camina, caminando" width={284} height={420} sizes="(max-width: 900px) 40vw, 300px" />
      </div>
    </section>
  );
}
