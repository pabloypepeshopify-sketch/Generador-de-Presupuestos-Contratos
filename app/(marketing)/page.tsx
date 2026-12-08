import type { Metadata } from 'next';
import { site } from '@/lib/site.config';
import { Hero } from '@/components/sections/Hero';
import { Problema } from '@/components/sections/Problema';
import { Areas } from '@/components/sections/Areas';
import { ComoTrabajamos } from '@/components/sections/ComoTrabajamos';
import { MesPrueba } from '@/components/sections/MesPrueba';
import { MarketplaceDestacado } from '@/components/sections/MarketplaceDestacado';
import { QuienesSomos } from '@/components/sections/QuienesSomos';
import { Confianza } from '@/components/sections/Confianza';
import { Testimonios } from '@/components/sections/Testimonios';
import { RedirigirAnclas } from '@/components/layout/RedirigirAnclas';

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
 * Portada: solo lo esencial. Cada apartado (planes, sectores, preguntas…) tiene
 * su propia página y se llega desde el menú.
 */
export default function HomePage() {
  return (
    <>
      <RedirigirAnclas />
      <Hero />
      <Problema />
      <Areas />
      <ComoTrabajamos />
      <MesPrueba />
      <MarketplaceDestacado />
      <QuienesSomos />
      <Confianza />
      <Testimonios />
    </>
  );
}
