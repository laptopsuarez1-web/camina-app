'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Globe, ImagePlus, Minus, PartyPopper, Store } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { fileToSmallDataUrl, uploadLogoFromDataUrl } from '@/lib/logo';
import { Puerta } from '@/components/biz/piezas';
import CategoryPicker from '@/components/CategoryPicker';
import { avisarPorCorreo } from '@/lib/email';
import { mensajeError } from '@/lib/errors';
import { UbicacionActual, type Punto } from '@/components/UbicacionActual';
import PasswordInput from '@/components/PasswordInput';
import { CUPO_FUNDADOR_ABIERTO, LANZAMIENTO, PAYMENT_QR, PLANS, comprobanteRegistroLink, type PlanPedido } from '@/lib/plans';

const PREFIJOS = [
  ['+591', 'Bolivia'],
  ['+54', 'Argentina'],
  ['+55', 'Brasil'],
  ['+56', 'Chile'],
  ['+51', 'Perú'],
  ['+595', 'Paraguay'],
  ['+598', 'Uruguay'],
];

const TIPOS = [
  { k: 'commerce' as const, virtual: false, icono: Store, t: 'Mi local', d: 'Atiendo en una dirección' },
  { k: 'commerce' as const, virtual: true, icono: Globe, t: 'Mi tienda online', d: 'Vendo solo por internet' },
  { k: 'events_only' as const, virtual: true, icono: PartyPopper, t: 'Mis eventos', d: 'Soy productora y publico eventos o sorteos' },
];

// Los rubros más comunes, para elegir con un toque. El resto se busca. Tienen que existir en CATEGORIAS.
const COMUNES = ['Café', 'Restaurante', 'Comida rápida', 'Heladería & Postres', 'Panadería', 'Bar', 'Gimnasio', 'Estética & Belleza', 'Barbería', 'Ropa & Accesorios', 'Farmacias', 'Minimarket'];

export default function RegistroPage() {
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [esVirtual, setEsVirtual] = useState(false);
  const [direccion, setDireccion] = useState('');
  const [punto, setPunto] = useState<Punto | null>(null);
  const [step, setStep] = useState(1);
  // Plan que elige al registrarse: el cupo fundador (mientras esté abierto), el gratis o uno de pago.
  const [plan, setPlan] = useState<PlanPedido>(CUPO_FUNDADOR_ABIERTO ? 'fundador' : 'paso_firme');
  // Los botones de la web llegan con ?plan=paso_firme (o el que eligieron) o ?fundador=1: se marca al pasar al paso del
  // plan (no al cargar, para que la página del servidor y la del navegador coincidan).
  const planDeLaWeb = useRef(false);
  function aplicarPlanDeLaWeb() {
    if (planDeLaWeb.current) return;
    planDeLaWeb.current = true;
    const q = new URLSearchParams(window.location.search);
    const pedido = q.get('plan');
    if (q.get('fundador') === '1' && CUPO_FUNDADOR_ABIERTO) setPlan('fundador');
    else if (pedido === 'paso_firme' || pedido === 'paso_adelante' || pedido === 'primer_paso') setPlan(pedido);
  }
  const [pagoAvisado, setPagoAvisado] = useState(false);
  const [kind, setKind] = useState<'commerce' | 'events_only'>('commerce');
  const [ciudad, setCiudad] = useState('Tarija');
  const [ciudades, setCiudades] = useState<string[]>(['Tarija']);
  const [prefijo, setPrefijo] = useState('+591');
  const [telefono, setTelefono] = useState('');
  const [logo, setLogo] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  // Si ya entró con Google (o tiene sesión), no se le pide correo ni contraseña: la cuenta es esa.
  const [sesionEmail, setSesionEmail] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesionEmail(data.session?.user.email ?? null));
  }, []);

  useEffect(() => {
    supabase
      .from('cities')
      .select('name')
      .eq('active', true)
      .order('sort')
      .then(({ data }) => {
        if (data && data.length > 0) setCiudades(data.map((c) => c.name));
      });
  }, []);

  const soloEventos = kind === 'events_only';
  const conDireccion = !esVirtual && !soloEventos;
  const telefonoOk = telefono.trim() === '' || telefono.replace(/\D/g, '').length >= 6;
  const cuentaOk = Boolean(sesionEmail || (email.trim() && password.length >= 8));
  // El teléfono es opcional: si no lo cargan, se guarda vacío (null en la base).
  const telefonoCompleto = telefono.trim() ? `${prefijo} ${telefono.trim()}` : '';

  // Una pregunta por pantalla. Un comercio elige su plan (y, si es de pago, paga con el QR) antes de cargar sus datos.
  const pagado = plan === 'paso_firme' || plan === 'paso_adelante';
  type Paso = 'tipo' | 'plan' | 'pago' | 'nombre' | 'rubro' | 'donde' | 'contacto' | 'cuenta';
  const pasos: Paso[] = soloEventos
    ? ['tipo', 'nombre', 'donde', 'contacto', 'cuenta']
    : ['tipo', 'plan', ...(pagado ? (['pago'] as const) : []), 'nombre', 'rubro', 'donde', 'contacto', 'cuenta'];
  const actual = pasos[Math.min(step, pasos.length) - 1];
  const listo: Record<Paso, boolean> = {
    tipo: true,
    plan: true,
    pago: pagoAvisado,
    nombre: Boolean(nombre.trim()),
    rubro: Boolean(categoria),
    donde: !conDireccion || Boolean(direccion.trim()),
    contacto: telefonoOk,
    cuenta: cuentaOk,
  };
  const valido = pasos.every((p) => listo[p]);
  const mover = (n: number) => {
    setError(null);
    setStep(n);
    window.scrollTo({ top: 0 });
  };
  const siguiente = () => mover(Math.min(step + 1, pasos.length));
  const anterior = () => mover(Math.max(step - 1, 1));
  const planElegido = PLANS.find((p) => p.id === plan);
  const qr = pagado ? PAYMENT_QR[plan as 'paso_firme' | 'paso_adelante'] : undefined;

  async function pickLogo(file: File) {
    try {
      setLogo(await fileToSmallDataUrl(file));
    } catch {
      setError('No pudimos leer esa imagen. Prueba con otra en PNG o JPG.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (actual !== 'cuenta') {
      if (listo[actual]) siguiente();
      return;
    }
    if (!valido) return;
    setLoading(true);
    setError(null);

    // La cuenta se crea ya confirmada (la persona entra directo) y el correo de verificación le llega después.
    let session = null;
    if (sesionEmail) {
      session = (await supabase.auth.getSession()).data.session;
    } else {
      const { data: alta, error: altaError } = await supabase.functions.invoke('panel-email', {
        body: { action: 'signup', email: email.trim(), password },
      });
      if (altaError) {
        setLoading(false);
        setError('No pudimos crear la cuenta. Revisa el correo y que la contraseña tenga al menos 8 caracteres.');
        return;
      }
      if ((alta as { exists?: boolean } | null)?.exists) {
        // Ese correo ya tiene cuenta (por ejemplo, la de la app): si la contraseña que escribió es la de esa cuenta, entra directo.
        const { data: previa, error: previaError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (previaError || !previa.session) {
          setLoading(false);
          setError('Ese correo ya tiene cuenta en Camina. Escribe la misma contraseña que usas en la app para entrar directo al panel.');
          return;
        }
        session = previa.session;
      } else {
      const { data: entrada, error: entradaError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (entradaError) {
        setLoading(false);
        setError(mensajeError(entradaError));
        return;
      }
        session = entrada.session;
      }
    }
    if (!session) {
      setLoading(false);
      setError('No pudimos entrar a tu cuenta. Intenta de nuevo.');
      return;
    }

    const row = {
      owner_user_id: session.user.id,
      name: nombre.trim(),
      category: kind === 'events_only' ? 'Eventos' : categoria,
      address: esVirtual || kind === 'events_only' ? null : direccion.trim(),
      ...(conDireccion && punto ? { lat: punto.lat, lng: punto.lng } : {}),
      phone: telefonoCompleto || null,
      is_virtual: esVirtual || kind === 'events_only',
      plan: 'primer_paso',
    };
    // Si la base todavía no tiene las columnas nuevas (ciudad / tipo de cuenta), se crea igual sin ellas.
    const pedido = kind === 'commerce' ? { requested_plan: plan, plan_onboarded: true } : {};
    let { data: created, error: businessError } = await supabase
      .from('businesses')
      .insert({ ...row, city: ciudad, account_kind: kind, ...pedido })
      .select('id')
      .single();
    if (businessError && /requested_plan/i.test(businessError.message)) {
      ({ data: created, error: businessError } = await supabase
        .from('businesses')
        .insert({ ...row, city: ciudad, account_kind: kind, plan_onboarded: kind === 'commerce' })
        .select('id')
        .single());
    }
    if (businessError && /city|account_kind/i.test(businessError.message)) {
      ({ data: created, error: businessError } = await supabase.from('businesses').insert(row).select('id').single());
    }
    if (!businessError && created && logo) await uploadLogoFromDataUrl(created.id, logo);
    if (!businessError && created) void avisarPorCorreo('new_business', created.id);
    setLoading(false);
    if (businessError) {
      setError(mensajeError(businessError));
      return;
    }
    router.replace('/inicio');
  }

  function elegirTipo(k: 'commerce' | 'events_only', virtual: boolean) {
    setKind(k);
    setEsVirtual(virtual);
    aplicarPlanDeLaWeb();
    siguiente();
  }

  const rubro = soloEventos ? 'Productora de eventos' : categoria;
  const lugar = soloEventos ? ciudad : esVirtual ? `Tienda online, ${ciudad}` : direccion.trim() ? `${direccion.trim()}, ${ciudad}` : '';
  // El local aparece en el mapa a medida que contesta.
  const lado = (
    <div className="biz-ficha" aria-live="polite">
      <b className={nombre.trim() ? '' : 'es-vacio'}>{nombre.trim() || 'Tu local aquí'}</b>
      <span className={rubro ? '' : 'es-vacio'}>{rubro || 'Qué es tu local'}</span>
      <span className={lugar ? '' : 'es-vacio'}>{lugar || 'Dónde queda'}</span>
    </div>
  );

  const TITULO: Record<Paso, [string, string?]> = {
    tipo: ['¿Qué quieres sumar a Camina?'],
    plan: ['Elige tu plan', 'Lo cambias cuando quieras, sin permanencia.'],
    pago: [`Paga ${planElegido?.name ?? ''}`, 'Escanea el QR con la app de tu banco y manda el comprobante por WhatsApp.'],
    nombre: [soloEventos ? '¿Cómo se llama tu productora?' : '¿Cómo se llama tu local?', 'Así lo va a ver la gente en la app.'],
    rubro: ['¿Qué es tu local?', 'Elige lo que más se parece. Así te encuentran al filtrar.'],
    donde: [conDireccion ? '¿Dónde queda?' : '¿En qué ciudad estás?', conDireccion ? 'Escribe la dirección o usa tu ubicación actual.' : undefined],
    contacto: ['¿A qué WhatsApp te escriben?', 'Es opcional. Lo ven tus clientes en tu ficha.'],
    cuenta: [sesionEmail ? 'Todo listo para crear tu local' : 'Crea tu cuenta', sesionEmail ? undefined : 'Con esto entras al panel. Si ya usas la app, pon el mismo correo y la misma contraseña.'],
  };
  const [titulo, bajada] = TITULO[actual];

  return (
    <Puerta
      lado={lado}
      extra={
        step === 1 ? (
          <Link href="/login" className="text-[15px] font-semibold text-[#cdbfff] hover:text-white min-[1000px]:hidden">
            Ya tengo cuenta
          </Link>
        ) : undefined
      }
      pin={logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" />
      ) : (
        nombre.trim().slice(0, 1).toUpperCase() || <Store size={36} aria-hidden />
      )}
    >
      <form onSubmit={handleSubmit}>
        <div className="biz-progreso" role="progressbar" aria-label="Avance del registro" aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={step} aria-valuetext={`Paso ${step} de ${pasos.length}`}>
          <i style={{ width: `${(step / pasos.length) * 100}%` }} />
        </div>

        <div key={actual} className="biz-paso-in">
          <h1>{titulo}</h1>
          {bajada && <p className="biz-puerta-s">{bajada}</p>}

          <div className="mt-8">
            {actual === 'tipo' && (
              <>
                <div className="biz-elige">
                  {TIPOS.map((o) => {
                    const Icono = o.icono;
                    return (
                      <button type="button" key={o.t} onClick={() => elegirTipo(o.k, o.virtual)} className="biz-op">
                        <span className="biz-op-i"><Icono size={26} aria-hidden /></span>
                        <span className="flex-1">
                          <b>{o.t}</b>
                          <small>{o.d}</small>
                        </span>
                        <ChevronRight size={22} className="text-muted shrink-0" aria-hidden />
                      </button>
                    );
                  })}
                </div>
                <p className="mt-8 text-[16px] max-[999px]:hidden">
                  ¿Ya tienes cuenta?{' '}
                  <Link href="/login" className="biz-enlace !text-[16px]">
                    Inicia sesión
                  </Link>
                </p>
              </>
            )}

            {actual === 'plan' && (
              <div className="biz-elige" role="radiogroup" aria-label="Plan">
                {CUPO_FUNDADOR_ABIERTO && (
                  <button type="button" role="radio" aria-checked={plan === 'fundador'} onClick={() => setPlan('fundador')} className="biz-op">
                    <span className="flex-1">
                      <b>Cupo fundador: 3 meses gratis de Paso Firme</b>
                      <small>Para los primeros 20 comercios. Te creas la cuenta y te lo confirmamos al aprobar tu local.</small>
                    </span>
                  </button>
                )}
                {/* Los de pago primero; el gratis al final. */}
                {[...PLANS.filter((p) => p.id !== 'primer_paso'), ...PLANS.filter((p) => p.id === 'primer_paso')].map((p) => (
                  <button type="button" role="radio" aria-checked={plan === p.id} key={p.id} onClick={() => setPlan(p.id)} className="biz-op !block">
                    <span className="flex items-baseline justify-between gap-3">
                      <b>{p.name}</b>
                      <b className="whitespace-nowrap">{p.price}</b>
                    </span>
                    <small>
                      {p.blurb}
                      {p.id !== 'primer_paso' && ` ${LANZAMIENTO}.`}
                    </small>
                    {plan === p.id && (
                      <span className="mt-3.5 grid gap-2">
                        {p.features.map((f) => {
                          const Icono = f.startsWith('Sin ') ? Minus : Check;
                          return (
                            <span key={f} className="flex gap-2.5 items-start text-[15px] font-medium leading-[1.4]">
                              <Icono size={17} strokeWidth={2.8} className="mt-0.5 shrink-0" aria-hidden style={{ color: 'var(--biz-barra)' }} />
                              {f}
                            </span>
                          );
                        })}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {actual === 'pago' && planElegido && qr && (
              <div className="grid gap-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr.image} alt={`QR de pago de ${planElegido.name}, ${qr.amount}`} className="w-full max-w-[290px] justify-self-center rounded-3xl border border-line" />
                <a
                  href={comprobanteRegistroLink(planElegido.name, qr.amount)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPagoAvisado(true)}
                  className="biz-btn !min-h-[56px] !bg-[#25D366] !text-[#0b2b17]"
                >
                  Mandar el comprobante por WhatsApp
                </a>
                <p className="biz-p">
                  Activamos tu plan cuando revisamos el pago y tu local. Mientras tanto ya puedes armar tu ficha en el panel.
                </p>
              </div>
            )}

            {actual === 'nombre' && (
              <div className="grid gap-6">
                <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus autoComplete="organization" aria-label={titulo} placeholder={soloEventos ? 'Ej: Producciones del Sur' : 'Ej: Café Tarija'} className="!text-[20px] !min-h-[64px]" />
                <div className="flex items-center gap-4">
                  <button type="button" onClick={() => fileRef.current?.click()} aria-label={logo ? 'Cambiar logo' : 'Subir logo'} className="w-[76px] h-[76px] shrink-0 rounded-[22px] bg-purple-light text-purple grid place-items-center overflow-hidden">
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logo} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <ImagePlus size={28} aria-hidden />
                    )}
                  </button>
                  <div>
                    <button type="button" onClick={() => fileRef.current?.click()} className="biz-enlace !text-[17px]">
                      {logo ? 'Cambiar logo' : 'Subir tu logo'}
                    </button>
                    <p className="biz-p">Opcional, lo puedes subir después.</p>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && pickLogo(e.target.files[0])}
                  />
                </div>
              </div>
            )}

            {actual === 'rubro' && (
              <div className="grid gap-6">
                <div className="biz-chips">
                  {COMUNES.map((c) => (
                    <button type="button" key={c} aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
                      {c}
                    </button>
                  ))}
                </div>
                <div>
                  <span className="biz-etq">¿No está? Búscalo</span>
                  <CategoryPicker value={categoria} onChange={setCategoria} />
                </div>
              </div>
            )}

            {actual === 'donde' && (
              <div className="grid gap-5">
                <label>
                  <span>Ciudad</span>
                  <select value={ciudad} onChange={(e) => setCiudad(e.target.value)}>
                    {ciudades.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                {conDireccion && (
                  <>
                  <label>
                    <span>Dirección</span>
                    <input value={direccion} onChange={(e) => setDireccion(e.target.value)} autoFocus autoComplete="street-address" placeholder="Ej: Calle Bolívar 123" />
                  </label>
                    <UbicacionActual punto={punto} onPunto={setPunto} direccion={direccion} onDireccion={setDireccion} />
                  </>
                )}
              </div>
            )}

            {actual === 'contacto' && (
              <div className="flex gap-2.5">
                <select value={prefijo} onChange={(e) => setPrefijo(e.target.value)} aria-label="País" className="!w-[160px] max-sm:!w-[128px] shrink-0">
                  {PREFIJOS.map(([p, n]) => (
                    <option key={p} value={p}>
                      {p} {n}
                    </option>
                  ))}
                </select>
                <input value={telefono} onChange={(e) => setTelefono(e.target.value.replace(/[^\d ]/g, ''))} autoFocus inputMode="tel" autoComplete="tel-national" aria-label="Número de WhatsApp" placeholder="7 000 0000" className="min-w-0" />
              </div>
            )}

            {actual === 'cuenta' && (
              <div className="grid gap-5">
                {sesionEmail ? (
                  <p className="text-[17px] leading-[1.5]">
                    Vas a entrar con <strong>{sesionEmail}</strong>. No hace falta elegir contraseña.
                  </p>
                ) : (
                  <>
                    <label>
                      <span>Correo</span>
                      <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="tucomercio@correo.com" />
                    </label>
                    <label>
                      <span>Contraseña</span>
                      <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" autoComplete="new-password" />
                    </label>
                  </>
                )}
                <p className="biz-p">
                  Revisamos tu comercio antes de que aparezca en la app. Al crear la cuenta aceptas los{' '}
                  <a href="/terminos#comercios" target="_blank" rel="noopener noreferrer" className="biz-enlace underline">
                    Términos para comercios
                  </a>
                  .
                </p>
              </div>
            )}
          </div>
        </div>

        {error && <p className="biz-error mt-5" role="alert">{error}</p>}

        {actual !== 'tipo' && (
          <div className="biz-acciones">
            <button type="button" onClick={anterior} className="biz-btn is-quieto">
              Volver
            </button>
            <button type="submit" disabled={!listo[actual] || loading} className="biz-btn">
              {actual === 'cuenta'
                ? loading ? 'Creando tu local…' : 'Crear mi local'
                : actual === 'plan' && pagado
                  ? 'Continuar al pago'
                  : actual === 'pago'
                    ? 'Ya lo mandé, continuar'
                    : actual === 'contacto' && !telefono.trim()
                      ? 'Seguir sin WhatsApp'
                      : 'Continuar'}
            </button>
          </div>
        )}
        {actual === 'pago' && !pagoAvisado && <p className="biz-p mt-3 text-center">Primero manda el comprobante por WhatsApp.</p>}
      </form>
    </Puerta>
  );
}
