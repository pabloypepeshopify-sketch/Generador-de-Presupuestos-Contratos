import { compromisos } from '@/content/home';
import { cn } from '@/lib/utils';

/**
 * Nuestros compromisos, con iconos. Se usa junto a los planes (banda) y junto
 * al formulario de diagnóstico (lista compacta).
 */
export function Compromisos({ variant = 'banda', className }: { variant?: 'banda' | 'lista'; className?: string }) {
  if (variant === 'lista') {
    return (
      <ul className={cn('grid gap-3 sm:grid-cols-2', className)} aria-label="Nuestros compromisos">
        {compromisos.map((c) => (
          <li key={c.title} className="flex items-center gap-3 text-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient-soft text-accent">
              <c.icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-medium">{c.title}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul
      className={cn('grid gap-px overflow-hidden rounded-card-lg border border-ink-line bg-ink-line sm:grid-cols-2 lg:grid-cols-4', className)}
      aria-label="Nuestros compromisos"
    >
      {compromisos.map((c) => (
        <li key={c.title} className="flex items-start gap-4 bg-bg-soft p-5 sm:p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient-soft text-accent">
            <c.icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-semibold leading-snug">{c.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{c.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
