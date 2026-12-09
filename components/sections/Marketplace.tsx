import Link from 'next/link';
import { ArrowRight, PackagePlus } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Pending } from '@/components/ui/Pending';
import { ProductoVisual } from '@/components/visuals/ProductoVisual';
import { CapturaMarco } from '@/components/visuals/CapturaMarco';
import { estadoTexto, marketplaceTextos as T, productos, type Producto } from '@/content/marketplace';
import { rutas } from '@/lib/nav';
import { cn } from '@/lib/utils';

export function EstadoBadge({ producto }: { producto: Producto }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em]',
        producto.estado === 'disponible' ? 'bg-emerald-400/15 text-emerald-300' : 'border border-brand-violet/40 bg-brand-violet/10 text-ink',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', producto.estado === 'disponible' ? 'bg-emerald-300' : 'bg-brand-violet')} />
      {estadoTexto[producto.estado]}
    </span>
  );
}

/** Tarjeta de producto (en el listado y en la portada) */
export function ProductoCard({ producto, destacado = false }: { producto: Producto; destacado?: boolean }) {
  return (
    <Link
      href={`${rutas.marketplace}/${producto.slug}`}
      className={cn(
        'group ring-brand relative grid gap-6 overflow-hidden rounded-card-lg bg-[linear-gradient(160deg,rgba(63,125,251,0.1),rgba(11,11,19,0.95)_50%)] p-5 transition duration-300 hover:shadow-[0_30px_90px_-40px_rgba(124,92,255,0.7)] sm:p-7',
        destacado && 'lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10',
      )}
    >
      {producto.portada ? (
        <CapturaMarco captura={producto.portada} className={cn(destacado && 'lg:order-2')} sizes="(min-width: 1024px) 560px, 100vw" />
      ) : (
        <ProductoVisual producto={producto} className={cn('aspect-[16/10]', destacado && 'lg:order-2')} />
      )}
      <div className="flex flex-col items-start gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <EstadoBadge producto={producto} />
          <span className="eyebrow">{producto.categoria}</span>
        </div>
        <h3 className={cn('tracking-tight', destacado ? 'text-3xl sm:text-4xl' : 'text-2xl')}>{producto.nombre}</h3>
        <p className="leading-relaxed text-ink-soft">{producto.resumen}</p>
        <span className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-accent">
          Ver {producto.nombre} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

/** Página del marketplace: todos los productos */
export function Marketplace({ principal = false }: { principal?: boolean }) {
  const [primero, ...resto] = productos;
  return (
    <section id="marketplace" aria-labelledby="marketplace-title" className="section">
      <div className="container-x">
        <SectionHeading
          as={principal ? 'h1' : 'h2'}
          id="marketplace-title"
          eyebrow={T.eyebrow}
          title={T.title}
          accent={T.accent}
          intro={T.intro}
        />

        <div className="mt-12 flex flex-col gap-5">
          {primero && <ProductoCard producto={primero} destacado />}
          <div className="grid gap-5 md:grid-cols-2">
            {resto.map((p) => (
              <ProductoCard key={p.slug} producto={p} />
            ))}
            <Link
              href={rutas.contacto}
              className="flex flex-col items-start justify-center gap-3 rounded-card-lg border border-dashed border-ink-strong p-6 text-left transition hover:bg-white/[0.02] sm:p-7"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-gradient-soft text-accent">
                <PackagePlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xl font-semibold tracking-tight">{T.masProductos}</span>
              <span className="text-sm leading-relaxed text-ink-soft">{T.masProductosTexto}</span>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent">
                Cuéntanos qué necesitas <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </div>
          {productos.some((p) => p.pendiente) && (
            <div className="flex flex-wrap gap-2 empty:hidden">
              {productos.map((p) => p.pendiente && <Pending key={p.slug}>{`${p.nombre}: ${p.pendiente}`}</Pending>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
