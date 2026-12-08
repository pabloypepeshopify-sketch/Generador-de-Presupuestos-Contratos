'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { CalendarDays, MapPin } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SpotlightGroup } from '@/components/ui/Spotlight';
import { ZonaMap } from '@/components/visuals/ZonaMap';
import { comparativa, planes } from '@/config/planes';
import { adaptamos } from '@/content/home';
import { site } from '@/lib/site.config';

const EASE = [0.22, 1, 0.36, 1] as const;
const aparece = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.7, ease: EASE, delay: (i % 4) * 0.08 },
});

// Fila de la tabla de planes que dice cuánto de tu forma de trabajar revisamos
const alcance = comparativa.find((f) => f.label === 'Mejora de cómo ya trabajáis');

/** Nos adaptamos a cómo trabajáis: texto, alcance de cada plan y zona de trabajo. */
export function Adaptamos() {
  return (
    <section id="nos-adaptamos" aria-labelledby="nos-adaptamos-title" className="section">
      <div className="container-x">
        <SectionHeading
          id="nos-adaptamos-title"
          eyebrow="Sin cambiar de programas"
          title="Nos adaptamos"
          accent="a cómo trabajáis."
          intro={adaptamos.text}
          size="md"
        />

        <SpotlightGroup className="mt-12 grid gap-4 lg:grid-cols-2">
          {/* Zona */}
          <motion.article
            {...aparece(0)}
            id="zona"
            className="spot relative flex flex-col overflow-hidden rounded-card-lg border border-ink-line bg-bg-soft/70"
          >
            <div className="relative h-64 sm:h-72">
              <ZonaMap />
            </div>
            <div className="border-t border-ink-line p-6">
              <p className="flex items-start gap-2 text-xl font-semibold tracking-tight">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                Desde {site.zona.base}, en toda la provincia de Cádiz y Sevilla
              </p>
              <Link href="/contacto#visita" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
                <CalendarDays className="h-4 w-4" aria-hidden="true" /> Vamos a tu negocio: reserva una visita
              </Link>
            </div>
          </motion.article>

          {/* Alcance por plan (sale de config/planes.ts) */}
          {alcance && (
            <motion.article
              {...aparece(1)}
              className="spot ring-brand relative flex flex-col gap-5 overflow-hidden rounded-card-lg bg-[linear-gradient(135deg,rgba(51,198,244,0.1),rgba(124,92,255,0.12))] justify-center p-6 sm:p-8"
            >
              <h3 className="text-xl leading-snug tracking-tight sm:text-2xl">Cuanto más completo es el plan, más procesos revisamos y mejoramos.</h3>
              <ul className="flex flex-col gap-3">
                {planes.map((p, i) => (
                  <li key={p.id} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-sm">
                    <span className="font-semibold">{p.name}</span>
                    <span className="relative h-8 overflow-hidden rounded-full bg-white/[0.05]">
                      <motion.span
                        initial={{ width: '0%' }}
                        whileInView={{ width: `${[38, 68, 100][i]}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, ease: EASE, delay: 0.2 + i * 0.15 }}
                        className="absolute inset-y-0 left-0 rounded-full bg-brand opacity-80"
                      />
                      <span className="relative flex h-full items-center whitespace-nowrap px-3 text-xs font-medium text-white">
                        {String(alcance.valores[i])}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </motion.article>
          )}

        </SpotlightGroup>
      </div>
    </section>
  );
}
