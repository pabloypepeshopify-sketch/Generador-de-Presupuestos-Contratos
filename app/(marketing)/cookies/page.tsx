import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/layout/LegalPage';
import { BotonCookies } from '@/components/layout/BotonCookies';
import { Pending } from '@/components/ui/Pending';
import { site } from '@/lib/site.config';

export const metadata: Metadata = {
  title: 'Política de cookies',
  description: `Qué cookies usa la web de ${site.name} y cómo aceptarlas o rechazarlas.`,
  alternates: { canonical: '/cookies' },
  robots: { index: false, follow: true },
};

export default function CookiesPage() {
  const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;
  return (
    <LegalPage title="Política de cookies" updated="diciembre de 2026">
      <Pending>TODO: confirmar · revisar los textos legales con vuestra asesoría</Pending>
      <section>
        <h2>1. ¿Qué son las cookies?</h2>
        <p>
          Son pequeños archivos que una web guarda en tu navegador para recordar información sobre tu visita. Algunas son
          necesarias para que la web funcione y otras, como las de analítica, solo se usan si tú lo aceptas.
        </p>
      </section>
      <section>
        <h2>2. Qué cookies usamos</h2>
        <ul>
          <li>
            <strong>Tu elección sobre las cookies</strong> (técnica, propia): guardamos en tu navegador si has aceptado o
            rechazado la analítica, para no preguntarte en cada página. No necesita consentimiento.
          </li>
          <li>
            <strong>Analítica: Google Analytics</strong> (de terceros, solo si pulsas «Aceptar»): la cargamos a través de
            Google Tag Manager, servicio de Google Ireland Limited. Nos dice, de forma estadística, cuánta gente visita la
            web, qué páginas ve, desde qué tipo de dispositivo y cómo ha llegado. Usa las cookies <code>_ga</code> (distingue
            visitantes, dura 2 años) y <code>_ga_*</code> (mantiene el estado de la visita, dura 2 años).
          </li>
        </ul>
        <p>No usamos cookies de publicidad ni de redes sociales.</p>
      </section>
      <section>
        <h2>3. Cómo aceptar, rechazar o cambiar de opinión</h2>
        <p>
          La primera vez que entras te preguntamos. Rechazar es igual de fácil que aceptar y, si rechazas, la web funciona
          exactamente igual. Puedes cambiar tu elección cuando quieras con el botón «Configurar cookies» del pie de página o
          aquí mismo:
        </p>
        <p>
          <BotonCookies className="rounded-full border border-ink-strong px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-bg-soft">
            Cambiar mis preferencias de cookies
          </BotonCookies>
        </p>
        <p>También puedes borrar las cookies desde la configuración de tu navegador.</p>
      </section>
      <section>
        <h2>4. Transferencias internacionales</h2>
        <p>
          Google puede tratar los datos de analítica fuera del Espacio Económico Europeo con las garantías que exige el RGPD
          (Marco de Privacidad de Datos UE-EE. UU.). Más información en la{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            política de privacidad de Google
          </a>
          .
        </p>
      </section>
      <section>
        <h2>5. Servicios de terceros</h2>
        <p>
          Si pulsas en el botón de WhatsApp o en un enlace a otra web, saldrás de este sitio y se aplicarán las políticas de
          ese servicio.
        </p>
      </section>
      <section>
        <h2>6. Más información</h2>
        <p>
          Para cualquier duda sobre tus datos, consulta la <Link href="/privacidad">política de privacidad</Link> o
          escríbenos a {mail}.
        </p>
      </section>
    </LegalPage>
  );
}
