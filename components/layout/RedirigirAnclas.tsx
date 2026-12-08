'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Enlaces antiguos de la web de una sola página (visaxai.es/#planes…) → páginas nuevas
const ANTIGUAS: Record<string, string> = {
  '#que-hacemos': '/servicios',
  '#como-trabajamos': '/servicios#como-trabajamos',
  '#nos-adaptamos': '/servicios#nos-adaptamos',
  '#zona': '/servicios#zona',
  '#portal': '/acceso',
  '#planes': '/planes',
  '#sectores': '/servicios#sectores',
  '#faq': '/preguntas',
  '#diagnostico': '/contacto',
  '#visita': '/contacto#visita',
};

/** Si alguien llega con un enlace antiguo con #, lo lleva a la página nueva. */
export function RedirigirAnclas() {
  const router = useRouter();
  useEffect(() => {
    const destino = ANTIGUAS[window.location.hash];
    if (destino) router.replace(destino);
  }, [router]);
  return null;
}
