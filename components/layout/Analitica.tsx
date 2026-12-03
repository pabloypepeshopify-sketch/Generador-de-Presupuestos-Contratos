'use client';

import { useEffect, useState } from 'react';
import { CookieBanner } from '@/components/layout/CookieBanner';
import {
  EVENTO_ABRIR_COOKIES,
  EVENTO_CONSENTIMIENTO,
  guardarConsentimiento,
  leerConsentimiento,
  type Consentimiento,
} from '@/lib/consentimiento';

type Ventana = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; __visaxGtm?: boolean };

/** Carga Google Tag Manager (fragmento oficial). Solo se llama tras «Aceptar». */
function cargarGtm(id: string) {
  const w = window as Ventana;
  if (w.__visaxGtm) return;
  w.__visaxGtm = true;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  // Modo de consentimiento: solo analítica; nada de publicidad.
  w.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/** Si retira el consentimiento: se para la medición y se borran las cookies de Google Analytics. */
function revocar() {
  const w = window as Ventana;
  w.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  const dominio = location.hostname.replace(/^www\./, '');
  document.cookie.split(';').forEach((c) => {
    const nombre = c.split('=')[0].trim();
    if (!nombre.startsWith('_ga') && nombre !== '_gid') return;
    for (const d of ['', `; domain=${dominio}`, `; domain=.${dominio}`]) {
      document.cookie = `${nombre}=; Max-Age=0; path=/${d}`;
    }
  });
}

/**
 * Analítica con consentimiento previo: muestra el aviso a quien no ha elegido,
 * carga GTM solo con «Aceptar» y permite cambiar de opinión desde el pie
 * («Configurar cookies») o desde la política de cookies.
 */
export function Analitica({ gtmId }: { gtmId: string }) {
  const [consentimiento, setConsentimiento] = useState<Consentimiento | null | undefined>(undefined);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const actual = leerConsentimiento();
    setConsentimiento(actual);
    setAbierto(actual === null);
    const alCambiar = (e: Event) => setConsentimiento((e as CustomEvent<Consentimiento>).detail);
    const alAbrir = () => setAbierto(true);
    window.addEventListener(EVENTO_CONSENTIMIENTO, alCambiar);
    window.addEventListener(EVENTO_ABRIR_COOKIES, alAbrir);
    return () => {
      window.removeEventListener(EVENTO_CONSENTIMIENTO, alCambiar);
      window.removeEventListener(EVENTO_ABRIR_COOKIES, alAbrir);
    };
  }, []);

  useEffect(() => {
    if (consentimiento === 'aceptadas') cargarGtm(gtmId);
    if (consentimiento === 'rechazadas') revocar();
  }, [consentimiento, gtmId]);

  if (!abierto) return null;
  return (
    <CookieBanner
      onElegir={(v) => {
        guardarConsentimiento(v);
        setAbierto(false);
      }}
    />
  );
}
