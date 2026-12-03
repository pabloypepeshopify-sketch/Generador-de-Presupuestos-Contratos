'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { flags } from '@/config/flags';

const CLAVE = 'visax-cookies';
export type Consentimiento = 'aceptadas' | 'rechazadas';

/** Consentimiento guardado (null si aún no ha elegido). Úsalo antes de cargar analítica. */
export function leerConsentimiento(): Consentimiento | null {
  try {
    const v = localStorage.getItem(CLAVE);
    return v === 'aceptadas' || v === 'rechazadas' ? v : null;
  } catch {
    return null;
  }
}

/**
 * Aviso de cookies PREPARADO Y APAGADO (flags.cookieBanner).
 * Hoy la web no usa cookies, así que no hace falta. Si algún día se añade
 * analítica o publicidad: actívalo, carga esos scripts solo con «aceptadas»
 * y actualiza /cookies. Aceptar y rechazar son igual de fáciles (mismo tamaño
 * y mismo nivel), como pide la AEPD.
 */
export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (flags.cookieBanner && leerConsentimiento() === null) setVisible(true);
  }, []);

  if (!visible) return null;

  const elegir = (v: Consentimiento) => {
    try {
      localStorage.setItem(CLAVE, v);
    } catch {
      /* sin almacenamiento: no pasa nada, se volverá a preguntar */
    }
    setVisible(false);
  };

  const boton =
    'flex-1 rounded-full border border-ink-strong bg-bg-raise px-5 py-3 text-sm font-semibold text-ink transition hover:bg-bg-soft';

  return (
    <div
      role="dialog"
      aria-labelledby="cookies-titulo"
      className="fixed inset-x-4 bottom-4 z-[9999] mx-auto max-w-xl rounded-card-lg border border-ink-line bg-bg-soft/95 p-5 shadow-card backdrop-blur sm:p-6"
    >
      <p id="cookies-titulo" className="font-semibold">
        Cookies
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        Usamos cookies de analítica para saber cómo se usa la web. Puedes aceptarlas o rechazarlas. Más información en la{' '}
        <Link href="/cookies" className="text-ink underline underline-offset-2">
          política de cookies
        </Link>
        .
      </p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => elegir('rechazadas')} className={boton}>
          Rechazar
        </button>
        <button type="button" onClick={() => elegir('aceptadas')} className={boton}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
