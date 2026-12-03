'use client';

import Link from 'next/link';
import type { Consentimiento } from '@/lib/consentimiento';

/**
 * Aviso de cookies. «Rechazar» y «Aceptar» tienen el mismo tamaño, el mismo
 * estilo y están al mismo nivel, como pide la AEPD. Nada de analítica se
 * carga hasta que la persona pulsa «Aceptar».
 */
export function CookieBanner({ onElegir }: { onElegir: (v: Consentimiento) => void }) {
  const boton =
    'flex-1 rounded-full border border-ink-strong bg-bg-raise px-5 py-3 text-sm font-semibold text-ink transition hover:bg-bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

  return (
    <div
      role="dialog"
      aria-labelledby="cookies-titulo"
      aria-describedby="cookies-texto"
      className="fixed inset-x-3 bottom-3 z-[9999] mx-auto max-w-xl rounded-card-lg border border-ink-line bg-bg-soft/95 p-5 shadow-card backdrop-blur sm:inset-x-4 sm:bottom-4 sm:p-6"
    >
      <p id="cookies-titulo" className="font-semibold">
        ¿Nos dejas medir las visitas?
      </p>
      <p id="cookies-texto" className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        Usamos cookies de analítica (Google Analytics) para saber cuánta gente visita la web y qué le interesa. Solo se
        activan si las aceptas. Más información en la{' '}
        <Link href="/cookies" className="text-ink underline underline-offset-2">
          política de cookies
        </Link>
        .
      </p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => onElegir('rechazadas')} className={boton}>
          Rechazar
        </button>
        <button type="button" onClick={() => onElegir('aceptadas')} className={boton}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
