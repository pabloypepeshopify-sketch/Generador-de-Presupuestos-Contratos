import type { Metadata } from 'next';
import { site } from '@/lib/site.config';
import { Hero } from '@/components/sections/Hero';
import { Problema } from '@/components/sections/Problema';
import { Metodo } from '@/components/sections/Metodo';
import { Adaptamos } from '@/components/sections/Adaptamos';
import { Planes } from '@/components/sections/Planes';
import { MesPrueba } from '@/components/sections/MesPrueba';
import { Sectores } from '@/components/sections/Sectores';
import { QuienesSomos } from '@/components/sections/QuienesSomos';
import { Confianza } from '@/components/sections/Confianza';
import { Testimonios } from '@/components/sections/Testimonios';
import { PortalPreview } from '@/components/sections/PortalPreview';
import { FAQ } from '@/components/sections/FAQ';
import { Diagnostico } from '@/components/sections/Diagnostico';
import { Visita } from '@/components/sections/Visita';

const titulo = `${site.name} · ${site.seoTitle}`;

export const metadata: Metadata = {
  title: { absolute: titulo },
  description: site.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    siteName: site.name,
    url: site.url,
    title: titulo,
    description: site.description,
  },
  twitter: { card: 'summary_large_image', title: titulo, description: site.description },
};

/**
 * Orden de la portada: titular y qué somos → problemas → 4 áreas y cómo trabajamos →
 * nos adaptamos → planes → mes de prueba → sectores → quiénes somos (y bloques de
 * confianza, ocultos hasta tener datos) → preguntas → contacto.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <Problema />
      <Metodo />
      <Adaptamos />
      <Planes />
      <MesPrueba />
      <Sectores />
      <QuienesSomos />
      <Confianza />
      <Testimonios />
      <PortalPreview />
      <FAQ />
      <Diagnostico />
      <Visita />
    </>
  );
}
