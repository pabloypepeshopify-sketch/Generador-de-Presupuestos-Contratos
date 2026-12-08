import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Phone } from 'lucide-react';
import { Pagina } from '@/components/layout/Pagina';
import { Button } from '@/components/ui/Button';
import { Pending } from '@/components/ui/Pending';
import { EstadoBadge } from '@/components/sections/Marketplace';
import { ProductoVisual } from '@/components/visuals/ProductoVisual';
import { productoPorSlug, productos } from '@/content/marketplace';
import { hrefContacto, rutas } from '@/lib/nav';
import { site } from '@/lib/site.config';

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return productos.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export function generateMetadata({ params }: Props): Metadata {
  const p = productoPorSlug(params.slug);
  if (!p) return {};
  return {
    title: p.nombre,
    description: p.resumen,
    alternates: { canonical: `${rutas.marketplace}/${p.slug}` },
  };
}

/** Ficha de un producto del marketplace. Cada bloque sale solo cuando hay datos. */
export default function ProductoPage({ params }: Props) {
  const p = productoPorSlug(params.slug);
  if (!p) notFound();
  const disponible = p.estado === 'disponible';

  return (
    <Pagina>
      <section className="section" aria-labelledby="producto-title">
        <div className="container-x">
          <Link href={rutas.marketplace} className="inline-flex items-center gap-2 text-sm text-ink-soft transition hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Marketplace
          </Link>

          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div className="flex flex-col items-start gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <EstadoBadge producto={p} />
                <span className="eyebrow">{p.categoria}</span>
              </div>
              <h1 id="producto-title" className="text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1.02] tracking-tightest">
                {p.nombre}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-ink-soft">{p.descripcion}</p>
              <p className="text-sm text-ink-faint">
                Precio: <span className="font-semibold text-ink">{p.precio ?? 'Consúltanos'}</span>
              </p>
              <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Button href={hrefContacto({ producto: p.slug })} variant="primary">
                  {disponible ? 'Lo quiero' : 'Quiero más información'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button href={`tel:${site.phoneRaw}`} variant="secondary">
                  <Phone className="h-4 w-4" aria-hidden="true" /> {site.phone}
                </Button>
              </div>
              {p.pendiente && <Pending>{p.pendiente}</Pending>}
            </div>
            <ProductoVisual producto={p} className="aspect-[16/11]" />
          </div>

          {p.funciones.length > 0 && (
            <div className="mt-20">
              <h2 className="text-3xl tracking-tight">Qué incluye</h2>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {p.funciones.map((f) => (
                  <li key={f.title} className="rounded-card-lg border border-ink-line bg-bg-soft/70 p-6">
                    <Check className="h-5 w-5 text-accent" aria-hidden="true" />
                    <h3 className="mt-3 text-lg tracking-tight">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{f.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {p.paraQuien.length > 0 && (
            <div className="mt-20">
              <h2 className="text-3xl tracking-tight">Para quién es</h2>
              <ul className="mt-6 flex flex-col gap-3">
                {p.paraQuien.map((t) => (
                  <li key={t} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" /> {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {p.capturas.length > 0 && (
            <div className="mt-20 grid gap-4 md:grid-cols-2">
              {p.capturas.map((c) => (
                <div key={c.src} className="relative aspect-[16/10] overflow-hidden rounded-card-lg border border-ink-line">
                  <Image src={c.src} alt={c.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Cierre */}
          <div className="ring-brand mt-20 flex flex-col items-start gap-6 rounded-card-lg bg-[linear-gradient(120deg,rgba(51,198,244,0.08),rgba(124,92,255,0.12))] p-7 sm:p-10 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl tracking-tight sm:text-3xl">
                {disponible ? '¿Te lo enseñamos?' : 'Te avisamos los primeros.'}
              </h2>
              <p className="mt-2 max-w-xl text-ink-soft">
                {disponible
                  ? 'Te lo mostramos funcionando y lo adaptamos a tu forma de trabajar.'
                  : 'Déjanos tus datos y te contamos todos los detalles en cuanto esté listo.'}
              </p>
            </div>
            <Button href={hrefContacto({ producto: p.slug })} variant="primary" className="shrink-0">
              {disponible ? 'Lo quiero' : 'Quiero más información'}
            </Button>
          </div>
        </div>
      </section>
    </Pagina>
  );
}
