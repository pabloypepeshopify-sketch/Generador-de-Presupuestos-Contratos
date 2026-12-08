'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Gem, Minus } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { Compromisos } from '@/components/sections/Compromisos';
import { comparativa, esTop, formatEuros, planes, planesTextos as T, textoLinea, type Celda, type Plan } from '@/config/planes';
import { mensajes } from '@/content/home';
import { hrefContacto, rutas } from '@/lib/nav';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const INICIAL = Math.max(0, planes.findIndex((p) => p.recommended));

function Tarjeta({ plan, i }: { plan: Plan; i: number }) {
  const [abierto, setAbierto] = useState(false);
  const listaId = `plan-${plan.id}-lista`;
  const total = plan.categories.reduce((n, c) => n + c.items.length, 0);

  return (
    <motion.article
      data-plan={i}
      aria-labelledby={`plan-${plan.id}`}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0 }}
      transition={{ duration: 0.7, ease: EASE, delay: i * 0.1 }}
      className={cn(
        'relative flex w-[86%] shrink-0 snap-center flex-col rounded-card-lg p-6 sm:w-[62%] sm:p-8 lg:w-auto',
        plan.recommended
          ? 'ring-spin bg-[linear-gradient(180deg,rgba(63,125,251,0.14),rgba(17,17,27,0.92)_35%)] shadow-[0_30px_100px_-30px_rgba(124,92,255,0.55)] lg:-mt-5 lg:px-9 lg:pb-10 lg:pt-12'
          : plan.premium
            ? 'ring-brand bg-[linear-gradient(160deg,rgba(124,92,255,0.16),rgba(11,11,19,0.96)_45%)] shadow-[0_30px_90px_-40px_rgba(139,92,246,0.6)]'
            : 'border border-ink-line bg-bg-soft/80',
      )}
    >
      {plan.recommended && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-white shadow-glow">
          {T.recommended}
        </span>
      )}

      <h3
        id={`plan-${plan.id}`}
        className={cn('flex items-center gap-2.5 tracking-tightest', plan.recommended ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl')}
      >
        <span className={cn(plan.premium && 'text-gradient')}>{plan.name}</span>
        {plan.premium && <Gem className="h-6 w-6 text-brand-violet" aria-hidden="true" />}
      </h3>

      <div className="mt-6">
        <p className="flex items-baseline gap-1.5">
          <span className={cn('font-semibold tracking-tightest', plan.recommended ? 'text-6xl' : 'text-5xl')}>{formatEuros(plan.price)}</span>
          <span className="text-base text-ink-soft">
            /mes{plan.priceNote && <span className="whitespace-nowrap"> {plan.priceNote}</span>}
          </span>
        </p>
        <p className="mt-1 text-sm font-medium text-accent">{plan.perDay}</p>
      </div>

      <Button
        href={hrefContacto({ plan: plan.name })}
        variant={plan.recommended ? 'primary' : 'secondary'}
        className="mt-6 w-full whitespace-nowrap !px-3"
        ariaLabel={`${mensajes.cta} (plan ${plan.name})`}
      >
        {mensajes.cta}
      </Button>

      <div className="mt-7 flex flex-1 flex-col border-t border-ink-line pt-6">
        {plan.inherits && <p className="mb-4 text-sm font-semibold text-ink">{plan.inherits}</p>}

        <div id={listaId} className="flex flex-col gap-5">
          {plan.categories.map((cat) => {
            const visible = abierto || cat.items.some(esTop);
            return (
              <div key={cat.title} className={cn(!visible && 'hidden')}>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  <cat.icon className="h-4 w-4 text-accent" aria-hidden="true" />
                  {cat.title}
                </p>
                <ul className="mt-2.5 flex flex-col gap-2">
                  {cat.items.map((l) => (
                    <li key={textoLinea(l)} className={cn('flex items-start gap-2.5 text-sm leading-snug', !abierto && !esTop(l) && 'hidden')}>
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-gradient-soft">
                        <Check className="h-3 w-3 text-accent" aria-hidden="true" />
                      </span>
                      {textoLinea(l)}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          aria-expanded={abierto}
          aria-controls={listaId}
          onClick={() => setAbierto((v) => !v)}
          className="mt-6 inline-flex items-center gap-1.5 self-start rounded-full border border-ink-line px-4 py-2 text-sm font-medium text-ink-soft transition hover:border-ink-strong hover:text-ink"
        >
          {abierto ? T.verMenos : `${T.verTodo} (${total})`}
          <ChevronDown className={cn('h-4 w-4 transition-transform', abierto && 'rotate-180')} aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
}

function ValorCelda({ v }: { v: Celda }) {
  if (v === true)
    return (
      <>
        <Check className="mx-auto h-5 w-5 text-accent" aria-hidden="true" />
        <span className="sr-only">Incluido</span>
      </>
    );
  if (v === false)
    return (
      <>
        <Minus className="mx-auto h-4 w-4 text-ink-faint/60" aria-hidden="true" />
        <span className="sr-only">No incluido</span>
      </>
    );
  if (typeof v === 'string') return <>{v}</>;
  return (
    <span className="inline-flex items-center justify-center gap-1">
      <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
      <span className="sr-only">Incluido</span>+ {v.si}
    </span>
  );
}

function Comparativa() {
  return (
    <div className="mt-20">
      <h3 className="text-center text-2xl tracking-tight sm:text-3xl">{T.tablaTitulo}</h3>
      <p className="mt-2 text-center text-sm text-ink-faint md:hidden">Desliza la tabla para ver los tres planes.</p>
      <div className="mt-8 overflow-x-auto rounded-card-lg border border-ink-line bg-bg-soft/60" tabIndex={0} role="region" aria-label={T.tablaTitulo}>
        <table className="w-full min-w-[560px] table-fixed border-collapse text-sm">
          <caption className="sr-only">Qué incluye cada plan</caption>
          <thead>
            <tr className="border-b border-ink-line">
              <th scope="col" className="sticky left-0 z-10 w-[30%] bg-bg-soft p-3 text-left font-semibold text-ink-soft sm:p-4">
                Qué incluye
              </th>
              {planes.map((p) => (
                <th
                  key={p.id}
                  scope="col"
                  className={cn('w-[23%] p-3 text-center align-bottom sm:p-4', p.recommended && 'bg-brand-blue/[0.08]')}
                >
                  {p.recommended && (
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-accent">{T.recommended}</span>
                  )}
                  <span className={cn('text-base font-semibold', p.premium ? 'text-gradient' : 'text-ink')}>{p.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparativa.map((f, r) => (
              <tr key={f.label} className={cn('border-b border-ink-line last:border-0', r === 0 && 'text-base font-semibold')}>
                <th scope="row" className="sticky left-0 z-10 bg-bg-soft p-3 text-left font-medium text-ink sm:p-4">
                  {f.label}
                </th>
                {f.valores.map((v, c) => (
                  <td
                    key={c}
                    className={cn('p-3 text-center text-ink-soft sm:p-4', planes[c].recommended && 'bg-brand-blue/[0.08] text-ink')}
                  >
                    <ValorCelda v={v} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-6 flex flex-col items-center gap-x-3 gap-y-1.5 text-center text-sm font-medium text-ink sm:flex-row sm:flex-wrap sm:justify-center">
        {T.bajoTabla.map((t, i) => (
          <span key={t} className="inline-flex items-center gap-3">
            {i > 0 && <span className="hidden text-ink-faint sm:inline" aria-hidden="true">·</span>}
            {t}
          </span>
        ))}
      </p>
      <p className="mx-auto mt-3 max-w-2xl text-center text-xs leading-relaxed text-ink-faint">{T.notaFinal}</p>
    </div>
  );
}

/** Planes: tarjetas y tabla salen de config/planes.ts. */
export function Planes({ principal = false }: { principal?: boolean }) {
  const carril = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState(INICIAL);

  // En móvil, el carril empieza centrado en el plan recomendado
  useEffect(() => {
    const el = carril.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const card = el.querySelector<HTMLElement>(`[data-plan="${INICIAL}"]`);
    if (card) el.scrollLeft = card.offsetLeft - (el.clientWidth - card.clientWidth) / 2;
  }, []);

  const onScroll = () => {
    const el = carril.current;
    if (!el) return;
    const centro = el.scrollLeft + el.clientWidth / 2;
    let mejor = 0;
    let dist = Infinity;
    el.querySelectorAll<HTMLElement>('[data-plan]').forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - centro);
      if (d < dist) {
        dist = d;
        mejor = i;
      }
    });
    setActivo(mejor);
  };

  const irA = (i: number) => {
    const el = carril.current;
    const card = el?.querySelector<HTMLElement>(`[data-plan="${i}"]`);
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: 'smooth' });
  };

  return (
    <section id="planes" aria-labelledby="planes-title" className="section relative overflow-hidden">
      <div
        className="pointer-events-none absolute left-1/2 top-40 -z-10 h-[60vh] w-[80vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.16),transparent)]"
        aria-hidden="true"
      />
      <div className="container-x">
        <SectionHeading as={principal ? 'h1' : 'h2'} id="planes-title" eyebrow="Planes" align="center" title={T.title} accent={T.accent} intro={T.subtitle} />

        {/* Móvil y tableta: carril horizontal · Escritorio: tres columnas */}
        <div
          ref={carril}
          onScroll={onScroll}
          className="-mx-[clamp(1rem,5vw,3rem)] mt-12 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-[clamp(1rem,5vw,3rem)] pb-4 pt-5 [scrollbar-width:none] lg:mx-0 lg:mt-16 lg:grid lg:snap-none lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {planes.map((plan, i) => (
            <Tarjeta key={plan.id} plan={plan} i={i} />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 lg:hidden">
          {planes.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => irA(i)}
              aria-label={`Ver plan ${p.name}`}
              aria-current={activo === i || undefined}
              className="flex h-8 items-center px-1"
            >
              <span className={cn('block h-1.5 rounded-full transition-all', activo === i ? 'w-6 bg-brand' : 'w-1.5 bg-white/25')} />
            </button>
          ))}
        </div>

        <Compromisos className="mt-14" />

        <Comparativa />

        <div className="mt-10 flex justify-center">
          <Button href={rutas.contacto} variant="primary">
            {mensajes.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
