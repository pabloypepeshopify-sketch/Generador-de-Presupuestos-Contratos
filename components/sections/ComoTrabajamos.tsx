'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { mensajes, pasos } from '@/content/home';
import { rutas } from '@/lib/nav';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Cómo trabajamos: cuatro pasos numerados, en una fila. */
export function ComoTrabajamos() {
  return (
    <section id="como-trabajamos" aria-labelledby="como-trabajamos-title" className="section scroll-mt-20">
      <div className="container-x">
        <SectionHeading
          id="como-trabajamos-title"
          eyebrow="Cómo trabajamos"
          title="Cuatro pasos."
          accent="El último se repite cada mes."
          size="md"
        />

        <ol className="mt-12 grid border-t border-ink-line sm:grid-cols-2 lg:grid-cols-4">
          {pasos.map((p, i) => (
            <motion.li
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease: EASE, delay: i * 0.08 }}
              className="flex flex-col gap-3 border-b border-ink-line py-8 sm:pr-8 lg:border-b-0 lg:border-r lg:pl-8 lg:first:pl-0 lg:last:border-r-0"
            >
              <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="text-2xl tracking-tight">{p.title}</h3>
              <p className="leading-relaxed text-ink-soft">{p.text}</p>
            </motion.li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button href={rutas.contacto} variant="primary">
            {mensajes.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <p className="text-sm text-ink-faint">El diagnóstico no tiene coste ni compromiso.</p>
        </div>
      </div>
    </section>
  );
}
