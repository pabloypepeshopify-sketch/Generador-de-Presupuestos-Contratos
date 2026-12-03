/**
 * ─────────────────────────────────────────────────────────────
 *  CONFIGURACIÓN CENTRAL DE VISAX AI
 *  Cambia aquí TODO lo personalizable: teléfono, email,
 *  redes sociales, textos de marca y URL del sitio.
 * ─────────────────────────────────────────────────────────────
 */
export const site = {
  name: 'VISAX AI',
  legalName: 'VISAX AI',
  // Lema de marca. VISAX AI se presenta como consultora tecnológica, no como empresa de IA.
  tagline: 'Tu socio tecnológico. Tu empresa, en constante evolución.',
  // Título corto para Google (title por defecto)
  seoTitle: 'Consultora tecnológica para pymes en Sanlúcar, Cádiz y Sevilla',
  // Unos 150 caracteres (lo que enseña Google)
  description:
    'Consultora tecnológica para pymes: nos encargamos de toda la tecnología de tu empresa por una cuota mensual. Primer mes de prueba sin coste. Cádiz y Sevilla.',

  // URL pública (dominio propio conectado en Vercel)
  url: 'https://visaxai.es',

  // Tienda de NFC de la misma casa (enlace del menú y de la sección "VISAX NFC")
  nfcUrl: 'https://visaxnfc.es',

  // ── TITULAR (aviso legal y privacidad) ─────────────────────
  // VISAX es el nombre comercial; el titular legal es la persona dada de alta.
  legal: {
    holder: 'Manuel Villegas Rosa',
    nif: '79252530G',
    address: 'C/ Juan de Arratia, 5, 11540 Sanlúcar de Barrameda (Cádiz)',
  },

  // ── ZONA DE TRABAJO (sección "Dónde trabajamos", Google) ───
  zona: {
    base: 'Sanlúcar de Barrameda',
    provincias: [
      {
        nombre: 'Cádiz',
        pueblos: ['Sanlúcar de Barrameda', 'Jerez de la Frontera', 'Cádiz', 'El Puerto de Santa María', 'Chipiona', 'Rota', 'Chiclana', 'San Fernando', 'Algeciras'],
      },
      {
        nombre: 'Sevilla',
        pueblos: ['Sevilla', 'Dos Hermanas', 'Lebrija', 'Utrera', 'Alcalá de Guadaíra', 'Los Palacios', 'Écija'],
      },
    ],
  },

  // ── FUNDADORES (sección "Quiénes somos") ───────────────────
  // photo: ruta en /public (p. ej. '/equipo/pablo.jpg'). La sección «Quiénes somos»
  // no se muestra hasta que los dos tengan foto real.
  founders: [
    {
      name: 'Pablo Villegas Becerra',
      initials: 'PV',
      role: 'Cofundador · Software, automatizaciones e IA para empresas',
      photo: null as string | null,
    },
    {
      name: 'Pepe Sánchez Ortiz',
      initials: 'PS',
      role: 'Cofundador · Soluciones digitales y NFC',
      photo: null as string | null,
    },
  ],

  // ── CONTACTO ────────────────────────────────────────────────
  phone: '656 999 241',
  phoneRaw: '+34656999241', // formato para enlaces tel:
  email: 'contactovisaxai@gmail.com',
  // Segundo teléfono. Solo se muestra cuando se indica de quién es (callPhoneOwner).
  // TODO: confirmar a nombre de quién está para mostrarlo.
  callPhone: '622 29 34 36',
  callPhoneRaw: '+34622293436',
  callPhoneOwner: null as string | null,
  // Número de WhatsApp en formato internacional sin signos (déjalo vacío para ocultar el botón)
  whatsapp: '34656999241',
  // Mensaje que aparece ya escrito al abrir WhatsApp desde la web
  whatsappMensaje: 'Hola, quiero información sobre VISAX AI',

  // ── ANALÍTICA ───────────────────────────────────────────────
  // Contenedor de Google Tag Manager (Google Analytics se configura dentro).
  // Solo se carga en visaxai.es y después de que la persona acepte las cookies.
  // Déjalo vacío para quitar la analítica y el aviso de cookies.
  gtmId: 'GTM-MVFN4M5P',

  // Horario de atención
  schedule: {
    weekdays: 'Lunes a Viernes',
    hours: '9:00 – 19:00',
    timezone: 'CET (España)',
    note: 'Visitas presenciales con cita previa.',
  },

  // Zona horaria del negocio (IANA): calendario de visitas
  businessTimezone: 'Europe/Madrid',

  // ── REDES SOCIALES (deja vacío para ocultar) ────────────────
  social: {
    instagram: 'https://www.instagram.com/visax.ai/',
    linkedin: '',
    x: '',
    youtube: '',
    tiktok: '',
  },

  // Ruta del logo (SVG vectorizado del logotipo oficial; geometría en lib/brand.ts)
  logo: '/logo.svg',
} as const;

export type SiteConfig = typeof site;

/** Enlace a WhatsApp con el mensaje ya escrito */
export const whatsappHref = () => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappMensaje)}`;
