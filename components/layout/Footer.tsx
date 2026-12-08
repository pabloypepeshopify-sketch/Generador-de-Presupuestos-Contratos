import Link from 'next/link';
import { ArrowUpRight, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { areas, mensajes } from '@/content/home';
import { nav, rutas } from '@/lib/nav';
import { site, whatsappHref } from '@/lib/site.config';
import { analiticaActiva } from '@/lib/analitica';
import { BotonCookies } from '@/components/layout/BotonCookies';

const legal = [
  { label: 'Aviso legal', href: '/aviso-legal' },
  { label: 'Privacidad', href: '/privacidad' },
  { label: 'Cookies', href: '/cookies' },
];

const REDES: Record<keyof typeof site.social, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

export function Footer() {
  const year = new Date().getFullYear();
  // Redes: solo salen las que tienen enlace en site.config
  const redes = (Object.keys(REDES) as Array<keyof typeof REDES>).filter((k) => site.social[k]);
  // «@usuario» a partir del enlace (https://www.instagram.com/visax.ai/ → @visax.ai)
  const usuario = (url: string) => '@' + url.replace(/\/+$/, '').split('/').pop()?.replace(/^@/, '');

  return (
    <footer className="relative overflow-hidden border-t border-ink-line pt-20">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[50vh] bg-[radial-gradient(50%_60%_at_50%_0%,rgba(63,125,251,0.12),transparent_70%)]"
        aria-hidden="true"
      />

      <div className="container-x relative">
        {/* Cierre */}
        <div className="flex flex-col items-start justify-between gap-8 pb-16 md:flex-row md:items-center">
          <div>
            <p className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              ¿Hablamos <span className="text-gradient">de tu empresa?</span>
            </p>
            <p className="mt-3 max-w-xl text-ink-soft">
              Cuéntanos qué tareas os quitan más tiempo. Te decimos qué se puede mejorar y cómo lo haríamos. Sin coste.
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
            <Button href={rutas.contacto} variant="primary">
              {mensajes.cta}
            </Button>
            {site.whatsapp && (
              <Button href={whatsappHref()} variant="secondary">
                <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden="true" /> WhatsApp
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-10 border-t border-ink-line py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
          <div className="flex flex-col gap-5 sm:col-span-2 lg:col-span-1">
            <Logo className="h-7" />
            <p className="max-w-xs text-sm leading-relaxed text-ink-soft">{mensajes.queSomos}</p>
            {redes.length > 0 && (
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft" aria-label="Redes sociales">
                {redes.map((k) => (
                  <li key={k}>
                    <a
                      href={site.social[k]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${REDES[k]}: ${usuario(site.social[k])}`}
                      className="inline-flex items-center gap-2 transition hover:text-ink"
                    >
                      {k === 'instagram' && <Instagram className="h-4 w-4 text-accent" aria-hidden="true" />}
                      {usuario(site.social[k])}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Servicios">
            <p className="eyebrow mb-5">Servicios</p>
            <ul className="flex flex-col gap-3 text-sm text-ink-soft">
              {areas.map((a) => (
                <li key={a.id}>
                  <Link href={`${rutas.servicios}#${a.id}`} className="transition hover:text-ink">
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Pie de página">
            <p className="eyebrow mb-5">VISAX AI</p>
            <ul className="flex flex-col gap-3 text-sm text-ink-soft">
              {[...nav.filter((n) => n.href !== rutas.servicios), { label: 'Reservar una visita', href: rutas.visita }].map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="transition hover:text-ink">
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/acceso" className="transition hover:text-ink">
                  Acceso clientes
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <p className="eyebrow mb-5">Contacto</p>
            <ul className="flex flex-col gap-3 text-sm text-ink-soft">
              <li>
                <a href={`tel:${site.phoneRaw}`} className="flex items-center gap-2 transition hover:text-ink">
                  <Phone className="h-4 w-4 text-accent" aria-hidden="true" /> {site.phone}
                </a>
              </li>
              {site.callPhoneOwner && (
                <li>
                  <a href={`tel:${site.callPhoneRaw}`} className="flex items-center gap-2 transition hover:text-ink">
                    <Phone className="h-4 w-4 text-accent" aria-hidden="true" /> {site.callPhone} · {site.callPhoneOwner}
                  </a>
                </li>
              )}
              <li>
                <a href={`mailto:${site.email}`} className="flex items-center gap-2 break-all transition hover:text-ink">
                  <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" /> {site.email}
                </a>
              </li>
              {site.whatsapp && (
                <li>
                  <a
                    href={whatsappHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 transition hover:text-ink"
                  >
                    <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden="true" /> WhatsApp
                  </a>
                </li>
              )}
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  {site.zona.base} (Cádiz)
                  <span className="block text-ink-faint">Trabajamos en las provincias de Cádiz y Sevilla</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Logotipo gigante en fantasma */}
        <div
          className="pointer-events-none select-none pb-4 pt-2 text-white opacity-[0.07] [mask-image:linear-gradient(to_bottom,#000_30%,transparent)]"
          aria-hidden="true"
        >
          <Logo variant="word" className="mx-auto w-[92%]" />
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-ink-line pb-24 pt-8 text-xs text-ink-faint md:flex-row md:pb-8">
          <div className="flex flex-col items-center gap-1 text-center md:items-start md:text-left">
            <p>
              © <span suppressHydrationWarning>{year}</span> {site.name}
            </p>
            <p>
              Titular: {site.legal.holder} · NIF {site.legal.nif} · {site.zona.base} (Cádiz)
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {legal.map((l) => (
              <Link key={l.href} href={l.href} className="transition hover:text-ink">
                {l.label}
              </Link>
            ))}
            {analiticaActiva() && <BotonCookies className="transition hover:text-ink" />}
            <a
              href={site.nfcUrl}
              target="_blank"
              rel="noopener"
              className="flex w-full flex-col items-center gap-0.5 text-center transition hover:text-ink md:w-auto md:flex-row md:gap-1.5"
            >
              <span className="inline-flex items-center gap-1 font-medium text-ink-soft">
                VISAX NFC <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>Nuestra línea de tarjetas y cartas digitales NFC</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
