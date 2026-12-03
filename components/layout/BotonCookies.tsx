'use client';

import { abrirPreferenciasCookies } from '@/lib/consentimiento';

/** Vuelve a abrir el aviso de cookies para aceptar o rechazar de nuevo. */
export function BotonCookies({ className, children = 'Configurar cookies' }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={abrirPreferenciasCookies} className={className}>
      {children}
    </button>
  );
}
