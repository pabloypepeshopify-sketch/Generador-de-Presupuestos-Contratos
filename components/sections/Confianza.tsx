import Image from 'next/image';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Pending } from '@/components/ui/Pending';
import { casos, clientes } from '@/content/confianza';

/**
 * «Confían en nosotros» (logos) y casos de éxito. Preparados pero ocultos:
 * solo se pintan con datos reales y mostrar: true en content/confianza.ts.
 * Fuera de producción se ve un aviso de que faltan datos.
 */
export function Confianza() {
  const verLogos = clientes.mostrar && clientes.logos.length > 0;
  const verCasos = casos.mostrar && casos.items.length > 0;

  if (!verLogos && !verCasos) {
    return (
      <div className="container-x flex flex-wrap justify-center gap-2 empty:hidden">
        <Pending>TODO: «Confían en nosotros» oculto hasta tener logos reales de clientes</Pending>
        <Pending>TODO: casos de éxito ocultos hasta tener casos reales</Pending>
      </div>
    );
  }

  return (
    <section id="clientes" aria-labelledby="clientes-title" className="section">
      <div className="container-x">
        <SectionHeading id="clientes-title" eyebrow="Clientes" title="Confían en nosotros" size="md" align="center" />

        {verLogos && (
          <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
            {clientes.logos.map((l) => (
              <li key={l.name}>
                <Image src={l.src} alt={l.name} width={140} height={48} className="h-10 w-auto opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
              </li>
            ))}
          </ul>
        )}

        {verCasos && (
          <div className="mt-14 grid gap-4 lg:grid-cols-3">
            {casos.items.map((c) => (
              <article key={c.empresa} className="flex flex-col gap-4 rounded-card-lg border border-ink-line bg-bg-soft/70 p-6 sm:p-7">
                <p className="eyebrow">{c.sector}</p>
                <h3 className="text-xl tracking-tight">{c.empresa}</h3>
                <dl className="flex flex-col gap-3 text-sm">
                  <div>
                    <dt className="font-semibold text-ink">El problema</dt>
                    <dd className="mt-1 text-ink-soft">{c.problema}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">Qué hicimos</dt>
                    <dd className="mt-1 text-ink-soft">{c.hicimos}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-accent">Resultado</dt>
                    <dd className="mt-1 text-ink">{c.resultado}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
