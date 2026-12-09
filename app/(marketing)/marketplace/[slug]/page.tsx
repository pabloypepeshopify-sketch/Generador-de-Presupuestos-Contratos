import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Phone, X } from 'lucide-react';
import { Pagina } from '@/components/layout/Pagina';
import { Button } from '@/components/ui/Button';
import { Pending } from '@/components/ui/Pending';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { EstadoBadge } from '@/components/sections/Marketplace';
import { CapturaMarco } from '@/components/visuals/CapturaMarco';
import { ProductoVisual } from '@/components/visuals/ProductoVisual';
import { productoPorSlug, productos, type Producto } from '@/content/marketplace';
import { hrefContacto, rutas } from '@/lib/nav';
import { site } from '@/lib/site.config';
import { cn } from '@/lib/utils';

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return productos.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export function generateMetadata({ params }: Props): Metadata {
  const p = productoPorSlug(params.slug);
  if (!p) return {};
  return {
    title: `${p.nombre} · ${p.categoria}`,
    description: p.resumen,
    alternates: { canonical: `${rutas.marketplace}/${p.slug}` },
    openGraph: p.portada ? { images: [{ url: p.portada.src, alt: p.portada.alt }] } : undefined,
  };
}

const num = (i: number) => String(i + 1).padStart(2, '0');

function Botones({ p }: { p: Producto }) {
  return (
    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
      <Button href={hrefContacto({ producto: p.slug })} variant="primary">
        {p.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Button href={`tel:${site.phoneRaw}`} variant="secondary">
        <Phone className="h-4 w-4" aria-hidden="true" /> {site.phone}
      </Button>
    </div>
  );
}

/** Ficha de un producto del marketplace. Cada bloque sale solo cuando hay datos. */
export default function ProductoPage({ params }: Props) {
  const p = productoPorSlug(params.slug);
  if (!p) notFound();

  return (
    <Pagina>
      {/* Cabecera */}
      <section className="section pb-12" aria-labelledby="producto-title">
        <div className="container-x">
          <Link href={rutas.marketplace} className="inline-flex items-center gap-2 text-sm text-ink-soft transition hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Marketplace
          </Link>

          <div className="mt-8 grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div className="flex flex-col items-start gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <EstadoBadge producto={p} />
                <span className="eyebrow">Para {p.categoria.toLowerCase()}</span>
              </div>
              <h1 id="producto-title" className="text-[clamp(2.4rem,5vw,4.2rem)] font-semibold leading-[1.02] tracking-tightest">
                {p.nombre}
              </h1>
              <p className="max-w-xl text-xl font-medium leading-snug text-ink">{p.resumen}</p>
              <p className="max-w-xl leading-relaxed text-ink-soft">{p.descripcion}</p>
              {p.etiquetas && (
                <ul className="flex flex-wrap gap-2">
                  {p.etiquetas.map((e) => (
                    <li key={e} className="rounded-full border border-ink-line bg-white/[0.03] px-3 py-1 text-xs text-ink-soft">
                      {e}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-sm text-ink-faint">
                Precio: <span className="font-semibold text-ink">{p.precio ?? 'Consúltanos'}</span>
              </p>
              <Botones p={p} />
              {p.pendiente && <Pending>{p.pendiente}</Pending>}
            </div>
            {p.portada ? <CapturaMarco captura={p.portada} priority /> : <ProductoVisual producto={p} className="aspect-[16/11]" />}
          </div>
        </div>
      </section>

      {/* Antes y después */}
      {p.comparativa && (
        <section className="section pt-12" aria-labelledby="por-que-title">
          <div className="container-x">
            <SectionHeading id="por-que-title" eyebrow="Por qué existe" title="Menos herramientas sueltas," accent="todo en un sitio." size="md" />
            <div className="mt-10 grid gap-4 lg:grid-cols-2">
              <div className="rounded-card-lg border border-ink-line bg-bg-soft/70 p-6 sm:p-8">
                <h3 className="text-xl tracking-tight">Cómo se trabaja hoy</h3>
                <ul className="mt-5 flex flex-col gap-3.5">
                  {p.comparativa.antes.map((x) => (
                    <li key={x.fuerte} className="flex items-start gap-3 text-ink-soft">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-400/15">
                        <X className="h-3 w-3 text-red-300" aria-hidden="true" />
                      </span>
                      <span>
                        <strong className="font-semibold text-ink">{x.fuerte}</strong> {x.texto}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="ring-brand rounded-card-lg bg-[linear-gradient(160deg,rgba(63,125,251,0.14),rgba(11,11,19,0.95)_55%)] p-6 sm:p-8">
                <h3 className="text-xl tracking-tight">Con {p.nombre}</h3>
                <ul className="mt-5 flex flex-col gap-3.5">
                  {p.comparativa.despues.map((x) => (
                    <li key={x.fuerte} className="flex items-start gap-3 text-ink-soft">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand">
                        <Check className="h-3 w-3 text-white" strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span>
                        <strong className="font-semibold text-ink">{x.fuerte}</strong> {x.texto}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {p.comparativa.nota && <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-faint">{p.comparativa.nota}</p>}
          </div>
        </section>
      )}

      {/* Recorrido */}
      {p.recorrido && (
        <section className="section pt-0" aria-labelledby="recorrido-title">
          <div className="container-x">
            <SectionHeading
              id="recorrido-title"
              eyebrow="El recorrido completo"
              title={p.recorrido.titulo}
              accent={p.recorrido.acento}
              intro={p.recorrido.intro}
              size="md"
            />
            <ol className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-6 lg:gap-4">
              <span
                className="absolute left-[8%] right-[8%] top-6 hidden h-px bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-violet lg:block"
                aria-hidden="true"
              />
              {p.recorrido.pasos.map((x, i) => (
                <li key={x.titulo} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
                  <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brand-blue/50 bg-bg font-mono text-sm text-accent">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-semibold">{x.titulo}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{x.texto}</span>
                  </span>
                </li>
              ))}
            </ol>
            <ul className="mt-12 grid gap-4 md:grid-cols-3">
              {p.recorrido.ventajas.map((v) => (
                <li key={v.titulo} className="rounded-card-lg border border-ink-line bg-bg-soft/70 p-6">
                  <p className="font-semibold">{v.titulo}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{v.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Módulos con capturas */}
      {p.modulos?.map((m, i) => (
        <section key={m.id} id={m.id} className="section scroll-mt-20 border-t border-ink-line" aria-labelledby={`${m.id}-title`}>
          <div className="container-x grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
            <div className={cn(i % 2 === 1 && 'lg:order-2')}>
              <p className="font-mono text-sm text-ink-faint">{num(i)}</p>
              <SectionHeading id={`${m.id}-title`} eyebrow={m.eyebrow} title={m.titulo} accent={m.acento} size="md" className="mt-2" />
              <ul className="mt-7 flex flex-col gap-3.5">
                {m.puntos.map((x) => (
                  <li key={x.fuerte} className="flex items-start gap-3 text-ink-soft">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-gradient-soft">
                      <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="font-semibold text-ink">{x.fuerte}</strong> {x.texto}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-4">
              {m.capturas.slice(0, 2).map((c, k) => (
                <CapturaMarco key={c.src} captura={c} className={cn(m.capturas.length > 1 && k === 1 && 'lg:ml-10')} />
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Implantación y seguridad */}
      {p.implantacion && (
        <section className="section border-t border-ink-line" aria-labelledby="implantacion-title">
          <div className="container-x">
            <SectionHeading
              id="implantacion-title"
              eyebrow="Implantación y seguridad"
              title={p.implantacion.titulo}
              accent={p.implantacion.acento}
              size="md"
            />
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {p.implantacion.puntos.map((x, i) => (
                <li key={x.titulo} className="rounded-card-lg border border-ink-line bg-bg-soft/70 p-6">
                  <span className="font-mono text-sm text-accent">{num(i)}</span>
                  <p className="mt-2 text-lg font-semibold tracking-tight">{x.titulo}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{x.texto}</p>
                </li>
              ))}
            </ul>
            {p.implantacion.nota && <p className="mt-6 text-ink-soft">{p.implantacion.nota}</p>}
          </div>
        </section>
      )}

      {/* Cómo empezar */}
      <section className="section pt-0" aria-labelledby="empezar-title">
        <div className="container-x">
          <div className="ring-brand rounded-card-lg bg-[linear-gradient(120deg,rgba(51,198,244,0.08),rgba(124,92,255,0.14))] p-7 sm:p-12">
            <SectionHeading
              id="empezar-title"
              eyebrow="Siguiente paso"
              title={p.empezar?.titulo ?? '¿Te interesa?'}
              accent={p.empezar?.acento}
              intro={p.empezar?.intro ?? 'Déjanos tus datos y te contamos todos los detalles.'}
              size="md"
            />
            {p.empezar && (
              <ol className="mt-10 grid gap-6 md:grid-cols-3">
                {p.empezar.pasos.map((x, i) => (
                  <li key={x.titulo} className="border-t border-brand-blue/40 pt-4">
                    <p className="font-semibold">
                      <span className="mr-2 font-mono text-accent">{i + 1}.</span>
                      {x.titulo}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{x.texto}</p>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-10">
              <Botones p={p} />
            </div>
          </div>
        </div>
      </section>
    </Pagina>
  );
}
