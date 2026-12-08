'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SpotlightGroup } from '@/components/ui/Spotlight';
import { Button } from '@/components/ui/Button';
import { ChatVisual, DevicesVisual, FlowVisual, GrowthVisual } from '@/components/visuals/Capacidades';
import { areas } from '@/content/home';
import { rutas } from '@/lib/nav';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

// Bento: visual y tamaño de cada área (mismo orden que content/home.ts)
const BENTO = [
  { visual: ChatVisual, span: 'lg:col-span-3' },
  { visual: DevicesVisual, span: 'lg:col-span-3' },
  { visual: FlowVisual, span: 'lg:col-span-4' },
  { visual: GrowthVisual, span: 'lg:col-span-2' },
];

/**
 * Las cuatro áreas (bento animado).
 *  - En /que-hacemos es el titular principal (principal).
 *  - En la portada lleva un enlace para ver cómo trabajamos (enlace).
 */
export function Areas({ principal = false, enlace = false }: { principal?: boolean; enlace?: boolean }) {
  return (
    <section id={principal ? 'que-hacemos' : 'areas'} aria-labelledby="areas-title" className="section">
      <div className="container-x">
        {/* ── Qué hacemos ── */}
        <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <SectionHeading
            as={principal ? 'h1' : 'h2'}
            id="areas-title"
            eyebrow={principal ? 'Qué hacemos y cómo trabajamos' : 'Qué hacemos'}
            title="Cuatro áreas de trabajo."
            accent="Un objetivo: que tu empresa funcione mejor."
          />
          <p className="max-w-md text-base leading-relaxed text-ink-soft lg:pb-3">
            No eliges nada de un catálogo: analizamos tu negocio y combinamos lo que necesita en cada momento.
          </p>
        </div>

        <SpotlightGroup className="mt-12 grid gap-4 lg:grid-cols-6">
          {areas.map((c, i) => {
            const B = BENTO[i];
            return (
              <motion.article
                key={c.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.8, ease: EASE, delay: (i % 2) * 0.1 }}
                className={cn('spot group relative flex flex-col overflow-hidden rounded-card-lg border border-ink-line bg-bg-soft/70 p-6 sm:p-7', B.span)}
              >
                <div className="relative h-36 sm:h-40">
                  <B.visual />
                </div>
                <div className="mt-6 flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient-soft text-accent">
                    <c.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-xl tracking-tight sm:text-2xl">{c.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft sm:text-[15px]">{c.text}</p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </SpotlightGroup>

        {enlace && (
          <div className="mt-10 flex justify-center">
            <Button href={rutas.queHacemos} variant="secondary">
              Ver cómo trabajamos <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
