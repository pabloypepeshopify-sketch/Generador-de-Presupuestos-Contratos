import { ImageResponse } from 'next/og';
import { site } from '@/lib/site.config';
import { mensajes } from '@/content/home';
import { logoSvg, LOGO_VIEWBOX } from '@/lib/brand';

export const alt = `${site.name} · ${mensajes.heroTitle} Consultora tecnológica para pymes en Cádiz y Sevilla.`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const [LW, LH] = LOGO_VIEWBOX.stacked;
const LOGO_W = 420;
const logoSrc = `data:image/svg+xml;utf8,${encodeURIComponent(logoSvg('stacked', 'og'))}`;

/** Imagen Open Graph con el logotipo oficial para compartir en redes. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#06060B',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 700,
            height: 700,
            borderRadius: 700,
            background:
              'radial-gradient(circle, rgba(63,125,251,0.32), rgba(124,92,255,0.12) 55%, transparent 70%)',
            top: -140,
            left: 250,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={LOGO_W} height={Math.round((LOGO_W * LH) / LW)} alt="" />
        <div style={{ fontSize: 50, color: '#F5F7FB', marginTop: 40, fontWeight: 700, letterSpacing: -1 }}>{mensajes.heroTitle}</div>
        <div style={{ fontSize: 26, color: '#AEB4C6', marginTop: 16 }}>Consultora tecnológica para pymes · Cádiz y Sevilla</div>
        <div
          style={{
            display: 'flex',
            marginTop: 30,
            padding: '10px 26px',
            borderRadius: 999,
            fontSize: 22,
            color: '#F5F7FB',
            background: 'linear-gradient(120deg, rgba(51,198,244,0.28), rgba(124,92,255,0.32))',
            border: '1px solid rgba(255,255,255,0.18)',
          }}
        >
          Primer mes de prueba sin coste · Sin permanencia
        </div>
      </div>
    ),
    { ...size },
  );
}
