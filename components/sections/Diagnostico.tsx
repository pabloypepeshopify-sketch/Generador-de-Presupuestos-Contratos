import { CalendarDays, Mail, MessageCircle, Phone } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { DiagnosticoForm } from '@/components/sections/DiagnosticoForm';
import { Compromisos } from '@/components/sections/Compromisos';
import { site, whatsappHref } from '@/lib/site.config';
import { despuesDelFormulario } from '@/content/home';

/** Contacto principal: solicitar el diagnóstico gratuito (llega por correo vía n8n). */
export function Diagnostico({ principal = false }: { principal?: boolean }) {
  // El segundo teléfono solo sale cuando se indica de quién es (site.callPhoneOwner)
  const telefonos = [
    { label: 'Llámanos', num: site.phone, raw: site.phoneRaw },
    ...(site.callPhoneOwner ? [{ label: site.callPhoneOwner, num: site.callPhone, raw: site.callPhoneRaw }] : []),
  ];
  return (
    <section id="diagnostico" aria-labelledby="diagnostico-title" className="section relative overflow-hidden">
      <div
        className="pointer-events-none absolute right-0 top-1/4 -z-10 h-[50vh] w-[50vh] rounded-full bg-[radial-gradient(circle,rgba(63,125,251,0.14),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="container-x grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <SectionHeading
            as={principal ? 'h1' : 'h2'}
            id="diagnostico-title"
            eyebrow="Contacto"
            title="Solicita tu"
            accent="diagnóstico gratuito."
            size="md"
            intro="Cuéntanos qué tareas os quitan más tiempo. Te decimos qué se puede mejorar y cómo lo haríamos."
          />

          {/* Qué pasa después */}
          <div className="mt-10">
            <p className="eyebrow">Qué pasa después</p>
            <ol className="mt-4 flex flex-col">
              {despuesDelFormulario.map((p, i) => (
                <li key={p.title} className="flex gap-4 border-t border-ink-line py-4 last:border-b">
                  <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, '0')}</span>
                  <span>
                    <span className="block font-semibold">{p.title}</span>
                    <span className="mt-0.5 block text-sm text-ink-soft">{p.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <ul className="mt-8 grid gap-3">
            {telefonos.map((t) => (
              <li key={t.raw}>
                <a
                  href={`tel:${t.raw}`}
                  className="card-fx flex items-center gap-4 rounded-card border border-ink-line bg-bg-soft/60 p-4"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs uppercase tracking-widest text-ink-faint">{t.label}</span>
                    <span className="block text-2xl font-semibold tracking-tight">{t.num}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <a
              href={`mailto:${site.email}`}
              className="flex min-w-0 items-center gap-3 rounded-card border border-ink-line bg-bg-soft/60 p-4 text-sm text-ink-soft transition hover:text-ink"
            >
              <Mail className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate">{site.email}</span>
            </a>
            {site.whatsapp && (
              <a
                href={whatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-card border border-ink-line bg-bg-soft/60 p-4 text-sm text-ink-soft transition hover:text-ink"
              >
                <MessageCircle className="h-5 w-5 shrink-0 text-[#25D366]" aria-hidden="true" /> Escríbenos por WhatsApp
              </a>
            )}
          </div>

          <a
            href="/contacto#visita"
            className="mt-3 flex items-center gap-3 rounded-card border border-dashed border-ink-strong p-4 text-sm text-ink-soft transition hover:text-ink"
          >
            <CalendarDays className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <span>
              ¿Prefieres que vayamos a verte? <strong className="font-semibold text-ink">Reserva una visita</strong>
            </span>
          </a>

          <Compromisos variant="lista" className="mt-8 border-t border-ink-line pt-8" />
        </div>

        <DiagnosticoForm />
      </div>
    </section>
  );
}
