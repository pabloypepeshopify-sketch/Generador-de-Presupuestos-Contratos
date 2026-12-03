import {
  BadgeCheck,
  Bot,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  Code2,
  Compass,
  FileClock,
  FileText,
  Gift,
  Handshake,
  Layers,
  LifeBuoy,
  MessageSquareText,
  Network,
  RefreshCw,
  Repeat,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Unlock,
  Unplug,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** Textos de la portada. Los mensajes clave van tal cual los definió el equipo. */

export const mensajes = {
  heroTitle: 'Tu empresa puede funcionar mejor.',
  heroTitleAccent: 'Nosotros nos encargamos de conseguirlo.',
  queSomos:
    'Consultora tecnológica para pymes. Nos encargamos de toda la tecnología de tu empresa por una cuota mensual.',
  apoyo: 'Como tu asesoría, pero de tecnología.',
  sinSaber: 'No necesitas saber qué tecnología necesita tu empresa. Nosotros nos encargamos de encontrarla y aplicarla.',
  /** Botón principal único en toda la web */
  cta: 'Solicita tu diagnóstico gratuito',
  /** Versión corta del mismo botón (cabecera y botón flotante) */
  ctaCorto: 'Diagnóstico gratuito',
  ctaSecundario: 'Ver planes',
} as const;

export type Item = { icon: LucideIcon; title: string; text: string };

/** Problemas que resolvemos: el día a día del empresario */
export const problemas: Item[] = [
  {
    icon: Repeat,
    title: 'Tareas manuales que se repiten',
    text: 'Copiar datos, contestar lo mismo, rehacer documentos. Horas que no hacen crecer la empresa.',
  },
  {
    icon: Unplug,
    title: 'Programas que no se hablan',
    text: 'Correo, agenda, facturación y hojas de cálculo por separado. La información se pierde por el camino.',
  },
  {
    icon: Compass,
    title: 'La IA, sin saber por dónde empezar',
    text: 'Oyes hablar de ella cada día, pero no sabes qué te sirve ni a quién preguntar sin que te vendan humo.',
  },
  {
    icon: Clock,
    title: 'Sin tiempo para mejorar',
    text: 'Entre clientes, equipo y papeles, modernizar la empresa se queda siempre para mañana.',
  },
];

/**
 * Las cuatro áreas. Estos nombres son los únicos que se usan en toda la web
 * (portada, planes, menú, imagen para redes…).
 */
export const areas: Item[] = [
  {
    icon: Bot,
    title: 'Automatización e IA',
    text: 'Tareas que se hacen solas y asistentes que responden, ordenan y resumen.',
  },
  {
    icon: Code2,
    title: 'Webs y software a medida',
    text: 'Tu web, herramientas internas y aplicaciones hechas para tu negocio.',
  },
  {
    icon: Network,
    title: 'Sistemas conectados',
    text: 'Que tus programas (correo, agenda, facturación, CRM) se hablen entre sí.',
  },
  {
    icon: RefreshCw,
    title: 'Seguimiento y mejora continua',
    text: 'Mantenimiento, seguridad, formación y nuevas mejoras cada mes.',
  },
];

/** Cómo trabajamos: cuatro pasos, numerados del 1 al 4 */
export const pasos: Item[] = [
  {
    icon: ClipboardCheck,
    title: 'Diagnóstico gratuito',
    text: 'Nos sentamos contigo (en tu negocio o por videollamada) y vemos cómo trabajáis.',
  },
  {
    icon: FileText,
    title: 'Plan de mejora',
    text: 'Te entregamos por escrito qué vamos a mejorar y en qué orden.',
  },
  {
    icon: Wrench,
    title: 'Implantación',
    text: 'Automatizamos, conectamos y desarrollamos lo que tu empresa necesita.',
  },
  {
    icon: RefreshCw,
    title: 'Mejora continua',
    text: 'Cada mes revisamos resultados y añadimos nuevas mejoras.',
  },
];

/** Bloque «Nos adaptamos a cómo trabajáis» */
export const adaptamos = {
  title: 'Nos adaptamos a cómo trabajáis',
  text: 'No te obligamos a cambiar tu forma de trabajar ni tus programas. Partimos de cómo trabajáis hoy, mejoramos lo que ya funciona y añadimos tecnología donde de verdad ahorra tiempo. Cuanto más completo es el plan, más procesos de tu empresa revisamos y mejoramos.',
};

/** Ventajas de trabajar con nosotros (apoyan el bloque anterior) */
export const razones: Item[] = [
  {
    icon: MessageSquareText,
    title: 'Sin conocimientos técnicos',
    text: 'Te hablamos claro. La parte técnica es cosa nuestra.',
  },
  {
    icon: Layers,
    title: 'Sin buscar herramientas',
    text: 'Elegimos y conectamos lo que encaja contigo.',
  },
  {
    icon: Route,
    title: 'Primero tu negocio',
    text: 'Después la tecnología. Nunca al revés.',
  },
  {
    icon: Sparkles,
    title: 'Hecho a tu medida',
    text: 'Se adapta a tu empresa, no a una plantilla.',
  },
  {
    icon: Handshake,
    title: 'Un único socio',
    text: 'Automatización, IA, webs y sistemas con un solo equipo.',
  },
  {
    icon: LifeBuoy,
    title: 'Siempre al día',
    text: 'No entregamos y desaparecemos: seguimos contigo mes a mes.',
  },
];

/** Compromisos visibles (cerca de los planes y del formulario) */
export const compromisos: Item[] = [
  { icon: Unlock, title: 'Sin permanencia', text: 'Te quedas porque te compensa, no porque te obligue un contrato.' },
  { icon: ShieldCheck, title: 'Tus datos son tuyos y confidenciales', text: 'Solo accedemos a lo necesario para cada mejora.' },
  { icon: Gift, title: 'Primer mes de prueba sin coste', text: 'Mejoras reales durante 30 días antes de pagar nada.' },
  { icon: BadgeCheck, title: 'Trato directo con los fundadores', text: 'Hablas siempre con quien hace el trabajo.' },
];

/** Bloque del mes de prueba (después de los planes) */
export const mesPrueba = {
  title: 'Prueba VISAX un mes sin coste.',
  text: 'Implantamos mejoras reales en tu empresa durante 30 días. Si te convence, sigues con tu plan. Si no, lo retiramos todo y no pagas nada.',
  aviso: 'Plazas limitadas cada mes.',
  cta: 'Quiero mi mes de prueba',
};

/**
 * Tecnología con la que trabajamos. Solo nombres (sin logos de marcas) y sin
 * dar a entender ninguna colaboración oficial.
 */
export const tecnologias = [
  'Inteligencia artificial',
  'Automatización',
  'WhatsApp Business',
  'Google Workspace',
  'CRM',
  'Webs',
  'n8n',
  'Make',
  'Supabase',
  'Vercel',
  'GitHub',
];

/** Portal de clientes (próximamente) */
export const portal = {
  features: [
    { icon: Layers, title: 'Servicios activos', text: 'Qué tienes en marcha y en qué estado está cada cosa.' },
    { icon: LifeBuoy, title: 'Incidencias', text: 'Avísanos de un problema y sigue cómo se resuelve.' },
    { icon: FileClock, title: 'Historial de mejoras', text: 'Todo lo que hemos hecho en tu empresa, mes a mes.' },
    { icon: Search, title: 'Informes', text: 'Los informes de seguimiento, siempre a mano.' },
    { icon: CalendarCheck, title: 'Solicitudes', text: 'Pide una mejora o una visita desde tu espacio.' },
  ],
};
