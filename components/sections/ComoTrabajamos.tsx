'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { PhaseRing } from '@/components/visuals/PhaseRing';
import { mensajes, pasos } from '@/content/home';
import { cn } from '@/lib/utils';

/** Cómo trabajamos: los cuatro pasos, guiados por el scroll. */
export function ComoTrabajamos() {
  const [activo, setActivo] = useState(0);
  const pasosRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: pasosRef, offset: ['start 70%', 'end 60%'] });
  const linea = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  // El paso activo es el que cruza el centro de la pantalla
  useEffect(() => {
    const items = pasosRef.current?.querySelectorAll<HTMLElement>('[data-paso]');
    if (!items?.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActivo(Number((e.target as HTMLElement).dataset.paso));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section aria-label="Cómo trabajamos" className="pb-24 sm:pb-32">
      <div className="container-x">
        <div id="como-trabajamos" className="scroll-mt-24">
          <SectionHeading
            eyebrow="Cómo trabajamos"
            title="Un método claro."
            accent="Una mejora que no se detiene."
            intro="Cuatro pasos claros. El último se repite cada mes, para que tu empresa no se quede atrás."
            size="md"
          />

          <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="hidden lg:block">
              <div className="sticky top-28">
                <PhaseRing active={activo} />
              </div>
            </div>

            <ol ref={pasosRef} className="relative flex flex-col gap-5 lg:gap-0">
              {/* Línea de progreso (se llena con el scroll) */}
              <span className="absolute bottom-6 left-[23px] top-6 w-px bg-white/10 lg:left-[27px]" aria-hidden="true" />
              <motion.span
                style={{ scaleY: linea }}
                className="absolute bottom-6 left-[23px] top-6 w-px origin-top bg-gradient-to-b from-brand-cyan via-brand-blue to-brand-violet lg:left-[27px]"
                aria-hidden="true"
              />
              {pasos.map((p, i) => {
                const on = activo === i;
                return (
                  <li key={p.title} data-paso={i} className="relative flex gap-5 lg:min-h-[42vh] lg:items-center">
                    <span
                      className={cn(
                        'relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-all duration-500 lg:h-14 lg:w-14',
                        on ? 'border-transparent bg-brand text-white shadow-[0_0_30px_2px_rgba(63,125,251,0.55)]' : 'border-white/10 bg-bg-raise text-ink-faint',
                      )}
                    >
                      <p.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className={cn('pb-2 transition-opacity duration-500 lg:opacity-40', on && 'lg:opacity-100')}>
                      <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
                        Paso {i + 1}
                      </p>
                      <h3 className="mt-1.5 text-2xl tracking-tight sm:text-3xl">{p.title}</h3>
                      <p className="mt-2 max-w-md leading-relaxed text-ink-soft">{p.text}</p>
                      {i === 0 && (
                        <Button href="/contacto" variant="secondary" size="sm" className="mt-5">
                          {mensajes.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
