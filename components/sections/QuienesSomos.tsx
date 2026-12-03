import Image from 'next/image';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Pending } from '@/components/ui/Pending';
import { site } from '@/lib/site.config';

/**
 * Quiénes somos: foto, nombre y función de cada fundador.
 * Oculta hasta que los dos tengan foto real (site.founders[].photo).
 */
export function QuienesSomos() {
  const listo = site.founders.every((f) => f.photo);

  if (!listo) {
    return (
      <div className="container-x flex justify-center empty:hidden">
        <Pending>TODO: «Quiénes somos» oculto hasta tener las fotos de Pablo y Pepe</Pending>
      </div>
    );
  }

  return (
    <section id="nosotros" aria-labelledby="nosotros-title" className="section">
      <div className="container-x grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <SectionHeading
          id="nosotros-title"
          eyebrow="Quiénes somos"
          title="Somos de Sanlúcar y trabajamos"
          accent="cara a cara con cada empresa."
          size="md"
          intro="Un equipo pequeño y local. Hablas siempre con nosotros, los fundadores, y vamos a verte cuando haga falta."
        />
        <ul className="grid gap-4 sm:grid-cols-2">
          {site.founders.map((f) => (
            <li key={f.name} className="overflow-hidden rounded-card-lg border border-ink-line bg-bg-soft/70">
              <div className="relative aspect-[4/5]">
                <Image
                  src={f.photo as string}
                  alt={`Foto de ${f.name}`}
                  fill
                  sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 90vw"
                  className="object-cover"
                />
              </div>
              <div className="p-5">
                <p className="text-lg font-semibold tracking-tight">{f.name}</p>
                <p className="mt-1 text-sm leading-snug text-ink-soft">{f.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
