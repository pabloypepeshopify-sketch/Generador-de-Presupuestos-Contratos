'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { tareas } from '@/content/home';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * ¿Te suena? Tareas reales del día a día. Al entrar en pantalla se van
 * marcando: son las que dejamos resueltas.
 */
export function Problema() {
  return (
    <section id="problema" aria-labelledby="problema-title" className="section">
      <div className="container-x grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <SectionHeading
          id="problema-title"
          eyebrow="El día a día"
          title="¿Te suena alguna"
          accent="de estas tareas?"
          intro="Son horas que tu equipo podría dedicar a los clientes. Todas se pueden automatizar, ordenar o quitar. A eso nos dedicamos."
          size="md"
        />

        <motion.ul
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.35 }}
          className="flex flex-col gap-2.5"
        >
          {tareas.map((t, i) => (
            <motion.li
              key={t}
              variants={{ hidden: { opacity: 0, x: 16 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE, delay: i * 0.07 } } }}
              className="flex items-center gap-4 rounded-2xl border border-ink-line bg-bg-soft/70 px-4 py-3.5 sm:px-5"
            >
              <motion.span
                variants={{
                  hidden: { backgroundColor: 'rgba(255,255,255,0)', borderColor: 'rgba(255,255,255,0.2)' },
                  show: {
                    backgroundColor: 'rgba(63,125,251,1)',
                    borderColor: 'rgba(63,125,251,1)',
                    transition: { duration: 0.3, delay: 0.6 + i * 0.18 },
                  },
                }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border"
              >
                <motion.span
                  variants={{ hidden: { opacity: 0, scale: 0.4 }, show: { opacity: 1, scale: 1, transition: { delay: 0.7 + i * 0.18 } } }}
                >
                  <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} aria-hidden="true" />
                </motion.span>
              </motion.span>
              <span className="text-[15px] leading-snug sm:text-base">{t}</span>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
