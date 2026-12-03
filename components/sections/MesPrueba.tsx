'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Gift } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { mesPrueba } from '@/content/home';
import { pedirDiagnostico } from '@/lib/intencion';

/** Mes de prueba sin coste (va justo después de los planes). El botón marca la casilla en el formulario. */
export function MesPrueba() {
  return (
    <section id="mes-de-prueba" aria-labelledby="mes-de-prueba-title" className="pb-24 sm:pb-32">
      <div className="container-x">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="ring-spin relative overflow-hidden rounded-card-lg bg-[linear-gradient(120deg,rgba(51,198,244,0.12),rgba(124,92,255,0.16))] p-7 shadow-[0_30px_100px_-30px_rgba(124,92,255,0.5)] sm:p-12"
        >
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(124,92,255,0.35),transparent_70%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
                <Gift className="h-7 w-7" aria-hidden="true" />
              </span>
              <div className="max-w-2xl">
                <h2 id="mes-de-prueba-title" className="text-3xl tracking-tight sm:text-4xl">
                  {mesPrueba.title}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-ink-soft sm:text-lg">{mesPrueba.text}</p>
                <p className="mt-3 inline-flex rounded-full border border-ink-strong px-3 py-1 text-xs font-medium text-ink">{mesPrueba.aviso}</p>
              </div>
            </div>
            <Button href="/#diagnostico" onClick={() => pedirDiagnostico({ mesPrueba: true })} variant="primary" className="shrink-0">
              {mesPrueba.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
