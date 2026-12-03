import { Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Marquee } from '@/components/ui/Marquee';
import { HeroOrb } from '@/components/visuals/HeroOrb';
import { mensajes, tecnologias } from '@/content/home';
import { site } from '@/lib/site.config';

type Delay = React.CSSProperties & { '--delay'?: string };
const delay = (sec: number): Delay => ({ '--delay': `${sec}s` });

const confianza = ['Sin permanencia', 'Primer mes de prueba sin coste', `Equipo local en ${site.zona.base}`];

/** Portada a pantalla completa. Entrada en CSS (.hero-in): visible desde el primer pintado. */
export function Hero() {
  return (
    <section id="inicio" aria-labelledby="hero-title" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="hero-aurora" />
        <div className="hero-grid absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-bg" />
      </div>

      <div className="container-x grid flex-1 items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="flex flex-col items-start">
          <p
            style={delay(0)}
            className="hero-in mb-6 inline-flex items-center gap-2 rounded-full border border-ink-line bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-ink-soft backdrop-blur"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Consultora tecnológica · Cádiz y Sevilla
          </p>

          <h1 id="hero-title" className="text-[clamp(2.3rem,4.9vw,4.5rem)] font-semibold leading-[1.02] tracking-tightest">
            <span style={delay(0.05)} className="hero-in block">
              {mensajes.heroTitle}
            </span>{' '}
            <span style={delay(0.18)} className="hero-in block pb-[0.08em] text-shimmer">
              {mensajes.heroTitleAccent}
            </span>
          </h1>

          {/* Qué somos: visible desde el primer pintado (LCP en móvil) */}
          <p className="hero-in mt-6 max-w-xl text-lg font-medium leading-snug text-ink sm:text-xl" style={delay(0.26)}>
            {mensajes.queSomos}
          </p>
          <p className="hero-in mt-2 text-base text-ink-soft sm:text-lg" style={delay(0.3)}>
            {mensajes.apoyo}
          </p>

          <div style={delay(0.36)} className="hero-in mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button href="/#diagnostico" variant="primary">
              {mensajes.cta}
            </Button>
            <Button href="/#planes" variant="secondary">
              {mensajes.ctaSecundario}
            </Button>
          </div>

          <ul style={delay(0.44)} className="hero-in mt-7 flex flex-col gap-2 text-sm text-ink-soft sm:flex-row sm:flex-wrap sm:gap-x-6">
            {confianza.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div style={delay(0.2)} className="hero-in w-full pb-6 lg:pb-0">
          <HeroOrb />
        </div>
      </div>

      {/* Tecnología con la que trabajamos (solo nombres, sin logos de marcas) */}
      <div className="relative mt-6 border-y border-ink-line bg-white/[0.015]">
        <p className="eyebrow pt-4 text-center">Tecnología con la que trabajamos</p>
        <Marquee items={tecnologias} duration={45} label="Tecnología con la que trabajamos" />
      </div>
    </section>
  );
}
