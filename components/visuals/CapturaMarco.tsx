import Image from 'next/image';
import type { Captura } from '@/content/marketplace';
import { cn } from '@/lib/utils';

/** Captura real de un programa dentro de una ventana de navegador */
export function CapturaMarco({
  captura,
  className,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority = false,
}: {
  captura: Captura;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <figure className={cn('overflow-hidden rounded-card-lg border border-white/10 bg-bg-raise shadow-card', className)}>
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3.5 py-2.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
      </div>
      <div className="relative aspect-[1568/860] bg-white">
        <Image src={captura.src} alt={captura.alt} fill sizes={sizes} priority={priority} className="object-cover object-top" />
      </div>
    </figure>
  );
}
