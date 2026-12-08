import type { Producto } from '@/content/marketplace';
import { cn } from '@/lib/utils';

/**
 * Ilustración decorativa de un producto: una ventana de aplicación con el icono
 * del sector. No muestra funciones concretas (no hay capturas todavía).
 */
export function ProductoVisual({ producto, className }: { producto: Producto; className?: string }) {
  const Icono = producto.icon;
  return (
    <div className={cn('relative overflow-hidden rounded-card-lg border border-ink-line bg-bg-raise', className)} aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_30%_20%,rgba(63,125,251,0.28),transparent_70%),radial-gradient(60%_60%_at_90%_90%,rgba(124,92,255,0.25),transparent_70%)]" />
      <div className="relative flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="ml-3 h-4 flex-1 rounded-md bg-white/[0.05]" />
      </div>
      <div className="relative grid grid-cols-[30%_1fr] gap-3 p-4">
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={cn('h-3 rounded', i === 0 ? 'bg-white/20' : 'bg-white/[0.06]')} />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-12 rounded-lg border border-white/10 bg-white/[0.04]" />
            ))}
          </div>
          <span className="h-20 rounded-lg border border-white/10 bg-white/[0.03]" />
        </div>
      </div>
      <span className="absolute bottom-5 right-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
        <Icono className="h-8 w-8" />
      </span>
    </div>
  );
}
