'use client';

import { useEffect, useState } from 'react';
import { Sparkle } from 'lucide-react';

/**
 * Cinta infinita (solo CSS). El HTML trae una sola lista, legible por lectores
 * de pantalla y buscadores; la copia que hace falta para el bucle se añade en
 * el navegador y va oculta para lectores (aria-hidden).
 */
export function Marquee({ items, duration = 40, label }: { items: string[]; duration?: number; label: string }) {
  const [bucle, setBucle] = useState(false);
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setBucle(true);
  }, []);

  const lista = (copia: boolean) => (
    <ul
      className={bucle ? 'flex shrink-0 items-center gap-10 pr-10' : 'flex flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4'}
      aria-hidden={copia || undefined}
    >
      {items.map((t) => (
        <li key={t} className="flex shrink-0 items-center gap-10 whitespace-nowrap text-base font-medium tracking-tight text-ink-soft sm:text-lg">
          {t}
          <Sparkle className="h-3.5 w-3.5 text-brand-violet" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mask-x overflow-hidden" role="region" aria-label={label}>
      <div
        className={bucle ? 'marquee py-5' : 'py-5'}
        style={{ '--marquee-duration': `${duration}s` } as React.CSSProperties}
      >
        {lista(false)}
        {bucle && lista(true)}
      </div>
    </div>
  );
}
