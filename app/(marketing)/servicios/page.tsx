import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { Areas } from '@/components/sections/Areas';
import { ComoTrabajamos } from '@/components/sections/ComoTrabajamos';
import { Sectores } from '@/components/sections/Sectores';
import { Adaptamos } from '@/components/sections/Adaptamos';
import { mensajes } from '@/content/home';
import { rutas } from '@/lib/nav';

export const metadata: Metadata = {
  title: 'Servicios',
  description:
    'Automatización e IA, webs y software a medida, sistemas conectados y mejora continua para pymes de Cádiz y Sevilla. Diagnóstico gratuito.',
  alternates: { canonical: '/servicios' },
};

// Datos reales del servicio (sin cifras de resultados)
const datos = [
  { valor: '4', texto: 'áreas de trabajo' },
  { valor: '2', texto: 'fundadores que te atienden' },
  { valor: '0 €', texto: 'el diagnóstico' },
  { valor: '30', texto: 'días de prueba sin coste' },
];

export default function ServiciosPage() {
  return (
    <Pagina>
      <section className="section pb-0" aria-labelledby="servicios-title">
        <div className="container-x">
          <SectionHeading
            as="h1"
            id="servicios-title"
            eyebrow="Servicios"
            title="Lo que hacemos"
            accent="por tu empresa."
            intro="Trabajamos sobre las herramientas que ya usáis. Si algo no os va a servir, te lo decimos antes de empezar."
          />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href={rutas.contacto} variant="primary">
              {mensajes.cta}
            </Button>
            <Button href={rutas.planes} variant="secondary">
              {mensajes.ctaSecundario}
            </Button>
          </div>
          <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-card-lg border border-ink-line bg-ink-line lg:grid-cols-4">
            {datos.map((d) => (
              <div key={d.texto} className="flex flex-col gap-1 bg-bg-soft p-5 sm:p-6">
                <dt className="order-2 text-sm text-ink-soft">{d.texto}</dt>
                <dd className="order-1 text-4xl font-semibold tracking-tightest">{d.valor}</dd>
              </div>
            ))}
          </dl>
          <Areas variante="completa" />
        </div>
      </section>
      <ComoTrabajamos />
      <Sectores />
      <Adaptamos />
    </Pagina>
  );
}
