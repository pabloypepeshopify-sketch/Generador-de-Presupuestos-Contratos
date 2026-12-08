'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { ChatVisual, DevicesVisual, FlowVisual, GrowthVisual } from '@/components/visuals/Capacidades';
import { areas } from '@/content/home';
import { rutas } from '@/lib/nav';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
// Ilustración de cada área (mismo orden que content/home.ts)
const VISUAL = [ChatVisual, DevicesVisual, FlowVisual, GrowthVisual];
const num = (i: number) => String(i + 1).padStart(2, '0');

/** Portada: las cuatro áreas en tarjetas, con ejemplos y enlace a Servicios */
function Resumen() {
  return (
    <div className="mt-12 grid gap-4 md:grid-cols-2">
      {areas.map((a, i) => {
        const Visual = VISUAL[i];
        return (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: EASE, delay: (i % 2) * 0.08 }}
          >
            <Link
              href={`${rutas.servicios}#${a.id}`}
              className="group flex h-full flex-col overflow-hidden rounded-card-lg border border-ink-line bg-bg-soft/70 p-6 transition duration-300 hover:border-ink-strong sm:p-7"
            >
              <div className="relative h-32 sm:h-36">
                <Visual />
              </div>
              <p className="mt-6 font-mono text-xs text-ink-faint">{num(i)}</p>
              <h3 className="mt-1 text-2xl tracking-tight">{a.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{a.text}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {a.servicios.slice(0, 3).map((s) => (
                  <li key={s} className="rounded-full border border-ink-line bg-white/[0.03] px-3 py-1 text-xs text-ink-soft">
                    {s}
                  </li>
                ))}
              </ul>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent">
                Ver el servicio <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

/** Página de Servicios: cada área con todo lo que incluye */
function Completa() {
  return (
    <div className="mt-14 flex flex-col">
      {areas.map((a, i) => {
        const Visual = VISUAL[i];
        return (
          <motion.article
            key={a.id}
            id={a.id}
            aria-labelledby={`${a.id}-title`}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="grid scroll-mt-28 gap-8 border-t border-ink-line py-12 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-16"
          >
            <div className={cn('flex flex-col items-start', i % 2 === 1 && 'lg:order-2')}>
              <p className="font-mono text-sm text-ink-faint">{num(i)}</p>
              <h2 id={`${a.id}-title`} className="mt-2 text-3xl tracking-tight sm:text-4xl">
                {a.title}
              </h2>
              <p className="mt-3 max-w-md text-lg leading-relaxed text-ink-soft">{a.text}</p>
              <ul className="mt-6 flex flex-col gap-2.5">
                {a.servicios.map((s) => (
                  <li key={s} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-gradient-soft">
                      <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
              <Button href={rutas.contacto} variant="secondary" size="sm" className="mt-8">
                Pedir información <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="relative min-h-[220px] rounded-card-lg border border-ink-line bg-bg-soft/70 p-6 sm:p-8">
              <Visual />
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}

/**
 * Las cuatro áreas.
 *  - Portada (resumen): tarjetas con ejemplos que llevan a Servicios.
 *  - Servicios (completa): cada área con todo lo que incluye.
 */
export function Areas({ variante = 'resumen' }: { variante?: 'resumen' | 'completa' }) {
  if (variante === 'completa') return <Completa />;
  return (
    <section id="servicios" aria-labelledby="areas-title" className="section">
      <div className="container-x">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="areas-title"
            eyebrow="Qué hacemos"
            title="Cuatro áreas de trabajo."
            accent="Combinamos las que tu empresa necesita."
          />
          <Button href={rutas.servicios} variant="secondary" className="shrink-0 self-start md:self-end">
            Ver todos los servicios <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <Resumen />
      </div>
    </section>
  );
}
