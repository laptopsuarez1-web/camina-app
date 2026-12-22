'use client';

import { useEffect } from 'react';
import { esNavegadorInterno } from '@/lib/in-app';

// Director de movimiento de la portada. Un solo componente cliente que:
// 1) revela titulares (por líneas) y bloques al entrar en pantalla,
// 2) cuenta los números de las reglas de Puntos cuando aparecen,
// 3) adapta la barra superior al fondo de la sección que tiene debajo,
// 4) carga GSAP + ScrollTrigger después de pintar, solo para el parallax moderado de los teléfonos.
// Con "reducir movimiento" no se oculta ni se anima nada: queda todo visible y quieto.
export default function HomeMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.hm');
    if (!root) return;
    const html = document.documentElement;
    html.dataset.hmReady = '1';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Navegador interno de Instagram/Facebook: la barra del visor cambia de alto al hacer scroll y las animaciones
    // atadas al scroll hacen que la página suba y baje de más. Ahí queda todo quieto y simple.
    const interno = esNavegadorInterno();
    if (interno) html.classList.add('hm-inapp');
    if (!reduce) html.classList.add('hm-js');
    const cleanups: (() => void)[] = [];

    // 1) Revelado progresivo.
    const reveal = Array.from(root.querySelectorAll<HTMLElement>('[data-split],[data-reveal],[data-stagger]'));
    const ioReveal = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          ioReveal.unobserve(e.target);
        }),
      { rootMargin: '0px 0px 6% 0px', threshold: 0 },
    );
    reveal.forEach((el) => ioReveal.observe(el));
    cleanups.push(() => ioReveal.disconnect());

    // Listas numeradas: cada paso se enciende en orden al aparecer.
    const ioSeq = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          ioSeq.unobserve(e.target);
          Array.from(e.target.children).forEach((li, i) => setTimeout(() => li.classList.add('is-lit'), reduce ? 0 : i * 260));
          e.target.classList.add('is-lit');
        }),
      { threshold: 0.35 },
    );
    root.querySelectorAll('[data-seq]').forEach((el) => ioSeq.observe(el));
    cleanups.push(() => ioSeq.disconnect());

    // 2) Números que cuentan hasta su valor.
    const fmt = (n: number) => n.toLocaleString('es-BO');
    const ioCount = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          ioCount.unobserve(e.target);
          const el = e.target as HTMLElement;
          const to = Number(el.dataset.count);
          if (reduce) return;
          const t0 = performance.now();
          const tick = (t: number) => {
            const k = Math.min(1, (t - t0) / 1200);
            el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3))));
            if (k < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      { threshold: 0.6 },
    );
    root.querySelectorAll('[data-count]').forEach((el) => ioCount.observe(el));
    cleanups.push(() => ioCount.disconnect());

    // 3) Barra superior: fondo según la sección que tiene debajo y versión compacta al bajar.
    const nav = root.querySelector<HTMLElement>('[data-nav]');
    const secciones = Array.from(root.querySelectorAll<HTMLElement>('[data-theme]'));
    const frases = Array.from(root.querySelectorAll<HTMLElement>('[data-enciende] > *'));
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!nav) return;
        const s = secciones.find((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= 36 && r.bottom > 36;
        });
        nav.dataset.theme = s?.dataset.theme ?? 'light';
        nav.classList.toggle('is-scrolled', window.scrollY > 24);
        // Frases grandes: se enciende la que pasa por el centro y las que ya se leyeron.
        frases.forEach((li) => li.classList.toggle('is-lit', li.getBoundingClientRect().top < window.innerHeight * 0.66));
        // Lo que ya quedó por encima (salto con un enlace) se muestra igual.
        reveal.forEach((el) => {
          if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
        });
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    });

    // Microinteracciones con mouse: botones magnéticos y logos de comercios que se inclinan hacia el puntero.
    if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const move = (e: PointerEvent) => {
        const t = e.target as HTMLElement | null;
        const btn = t?.closest<HTMLElement>('.hm-btn');
        if (btn) {
          const r = btn.getBoundingClientRect();
          btn.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - 0.5) * 8}px`);
          btn.style.setProperty('--my', `${((e.clientY - r.top) / r.height - 0.5) * 6}px`);
          btn.style.setProperty('--sx', `${e.clientX - r.left}px`);
        }
        const shop = t?.closest<HTMLElement>('.hm-shop');
        if (shop) {
          const r = shop.getBoundingClientRect();
          shop.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height - 0.5) * 14).toFixed(2)}deg`);
          shop.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(2)}deg`);
        }
      };
      const leave = (e: PointerEvent) => {
        const t = e.target as HTMLElement | null;
        if (t?.classList.contains('hm-btn')) {
          t.style.setProperty('--mx', '0px');
          t.style.setProperty('--my', '0px');
        }
        if (t?.classList.contains('hm-shop')) {
          t.style.setProperty('--rx', '0deg');
          t.style.setProperty('--ry', '0deg');
        }
      };
      root.addEventListener('pointermove', move, { passive: true });
      root.addEventListener('pointerout', leave, { passive: true });
      cleanups.push(() => {
        root.removeEventListener('pointermove', move);
        root.removeEventListener('pointerout', leave);
      });
    }

    // 4) Parallax moderado de los teléfonos (GSAP, cargado aparte).
    let killed = false;
    let ctx: { revert: () => void } | null = null;
    if (!reduce && !interno) {
      Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
        if (killed) return;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });
        const mm = gsap.matchMedia();
        ctx = mm;
        mm.add('(min-width: 0px)', () => {
          // Parallax moderado de los teléfonos.
          gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
            const v = parseFloat(el.dataset.parallax || '0.05');
            gsap.fromTo(
              el,
              { y: () => window.innerHeight * v },
              { y: () => -window.innerHeight * v, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } },
            );
          });

          // Secciones de color: el color sale desde abajo como un círculo enorme y va llenando la pantalla.
          gsap.utils.toArray<HTMLElement>('.hm-sec.hm-dark, .hm-sec.w-semana').forEach((sec) => {
            gsap.fromTo(
              sec,
              { clipPath: 'ellipse(42% 100% at 50% 100%)' },
              { clipPath: 'ellipse(260% 100% at 50% 100%)', ease: 'power1.in', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 48%', scrub: true }, onComplete: () => void (sec.style.clipPath = 'none') },
            );
          });

          // El panel de comercios se levanta desde el piso hasta quedar de frente.
          gsap.utils.toArray<HTMLElement>('[data-levanta]').forEach((el) => {
            gsap.fromTo(
              el,
              { transformPerspective: 1400, rotateX: 34, scale: 0.86, y: 70, transformOrigin: '50% 100%' },
              { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 30%', scrub: true } },
            );
          });

          // Pasos que se vuelven Puntos: el contador avanza con el scroll (1.000 pasos = 1 Punto).
          const conv = document.querySelector<HTMLElement>('[data-conv]');
          if (conv) {
            const pasos = conv.querySelector<HTMLElement>('[data-conv-pasos]');
            const pts = conv.querySelector<HTMLElement>('[data-conv-pts]');
            let last = -1;
            ScrollTrigger.create({
              trigger: conv,
              start: 'top 85%',
              end: 'top 30%',
              scrub: true,
              onUpdate: (st) => {
                const n = Math.round(st.progress * 10000);
                if (pasos) pasos.textContent = n.toLocaleString('es-BO');
                const p = Math.floor(n / 1000);
                if (pts && p !== last) {
                  pts.textContent = String(p);
                  conv.classList.remove('is-pop');
                  void conv.offsetWidth;
                  if (p > 0) conv.classList.add('is-pop');
                  last = p;
                }
                conv.style.setProperty('--p', st.progress.toFixed(3));
              },
            });
          }
        });
        let t: ReturnType<typeof setTimeout>;
        let lastH = document.body.scrollHeight;
        const ro = new ResizeObserver(() => {
          clearTimeout(t);
          t = setTimeout(() => {
            if (Math.abs(document.body.scrollHeight - lastH) > 40) ScrollTrigger.refresh();
            lastH = document.body.scrollHeight;
          }, 250);
        });
        ro.observe(document.body);
        cleanups.push(() => {
          ro.disconnect();
          clearTimeout(t);
        });
      });
    }

    return () => {
      killed = true;
      ctx?.revert();
      cleanups.forEach((f) => f());
      html.classList.remove('hm-js');
      delete html.dataset.hmReady;
    };
  }, []);
  return null;
}
