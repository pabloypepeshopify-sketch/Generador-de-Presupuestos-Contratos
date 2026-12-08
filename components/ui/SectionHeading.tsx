'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Cabecera de sección: antetítulo en mayúsculas pequeñas, titular en dos tonos
 * (la segunda parte con el degradado de marca) y entradilla. El h1 de cada página se pinta
 * sin animación para que se vea desde el primer momento.
 */
export function SectionHeading({
  eyebrow,
  title,
  accent,
  intro,
  align = 'left',
  size = 'lg',
  className,
  id,
  as: Titulo = 'h2',
}: {
  eyebrow?: string;
  title: string;
  /** Continuación del titular, con el degradado de marca */
  accent?: string;
  intro?: ReactNode;
  align?: 'left' | 'center';
  size?: 'lg' | 'md';
  className?: string;
  /** id del titular, para aria-labelledby de la sección */
  id?: string;
  /** h1 cuando es el titular principal de la página */
  as?: 'h1' | 'h2';
}) {
  const contenido = (
    <>
      {eyebrow && <p className="eyebrow text-accent">{eyebrow}</p>}
      <Titulo
        id={id}
        className={cn(
          'max-w-4xl font-semibold leading-[1.05] tracking-tightest',
          size === 'lg' ? 'text-[clamp(2.1rem,4.4vw,3.6rem)]' : 'text-[clamp(1.8rem,3.4vw,2.7rem)]',
        )}
      >
        {title}
        {accent && <span className="text-gradient [-webkit-box-decoration-break:clone] [box-decoration-break:clone]"> {accent}</span>}
      </Titulo>
      {intro && (
        <p className={cn('max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg', align === 'center' && 'mx-auto')}>{intro}</p>
      )}
    </>
  );

  const clases = cn('flex flex-col gap-4', align === 'center' && 'items-center text-center', className);

  if (Titulo === 'h1') return <div className={clases}>{contenido}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.7, ease: EASE }}
      className={clases}
    >
      {contenido}
    </motion.div>
  );
}
