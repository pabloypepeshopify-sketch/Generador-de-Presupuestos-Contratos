import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Marquee } from '@/components/ui/Marquee';
import { HeroFlujo } from '@/components/visuals/HeroFlujo';
import { mensajes, tecnologias } from '@/content/home';
import { rutas } from '@/lib/nav';

type Delay = React.CSSProperties & { '--delay'?: string };
const delay = (sec: number): Delay => ({ '--delay': `${sec}s` });

const confianza = ['Sin permanencia', 'Primer mes de prueba sin coste', 'Trato directo con los fundadores'];

/** Portada. Entrada en CSS (.hero-in): visible desde el primer pintado. */
export function Hero() {
  return (
    <section id="inicio" aria-labelledby="hero-title" className="relative flex flex-col overflow-hidden pt-28 sm:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="hero-aurora opacity-60" />
        <div className="hero-grid absolute inset-0 opacity-50" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-bg" />
      </div>

      <div className="container-x grid items-center gap-14 pb-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8 lg:pb-24">
        <div className="flex flex-col items-start">
          <p style={delay(0)} className="hero-in eyebrow mb-6 text-accent">
            Consultora tecnológica · Cádiz y Sevilla
          </p>

          <h1 id="hero-title" style={delay(0.05)} className="hero-in text-[clamp(2.6rem,5.6vw,4.8rem)] font-semibold leading-[1.02] tracking-tightest">
            {mensajes.heroTitle} <span className="text-gradient">{mensajes.heroTitleAccent}</span>
          </h1>

          <p className="hero-in mt-7 max-w-xl text-lg font-medium leading-snug text-ink sm:text-xl" style={delay(0.15)}>
            {mensajes.queSomos}
          </p>
          <p className="hero-in mt-3 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg" style={delay(0.2)}>
            {mensajes.apoyo}
          </p>

          <div style={delay(0.28)} className="hero-in mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button href={rutas.contacto} variant="primary">
              {mensajes.cta}
            </Button>
            <Button href={rutas.planes} variant="secondary">
              {mensajes.ctaSecundario}
            </Button>
          </div>

          <ul style={delay(0.36)} className="hero-in mt-8 flex flex-col gap-2 text-sm text-ink-soft sm:flex-row sm:flex-wrap sm:gap-x-6">
            {confianza.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div style={delay(0.2)} className="hero-in w-full">
          <HeroFlujo />
        </div>
      </div>

      {/* Tecnología con la que trabajamos (solo nombres, sin logos de marcas) */}
      <div className="relative border-y border-ink-line">
        <div className="container-x flex flex-col items-center gap-2 md:flex-row md:gap-8">
          <p className="eyebrow shrink-0 pt-4 md:pt-0">Trabajamos con</p>
          <div className="min-w-0 flex-1">
            <Marquee items={tecnologias} duration={50} label="Tecnología con la que trabajamos" />
          </div>
        </div>
      </div>
    </section>
  );
}
