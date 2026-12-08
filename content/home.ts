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

/**
 * Textos de la web. Frases cortas y concretas: qué hacemos, con ejemplos reales,
 * sin palabras de anuncio.
 */

export const mensajes = {
  /** Titular de la portada */
  heroTitle: 'Como tu asesoría,',
  heroTitleAccent: 'pero de tecnología.',
  queSomos:
    'Consultora tecnológica para pymes. Nos encargamos de toda la tecnología de tu empresa por una cuota mensual.',
  apoyo:
    'Automatizamos las tareas que os quitan horas, hacemos vuestra web y vuestro software y conectamos los programas que ya usáis. Desde Sanlúcar, para empresas de Cádiz y Sevilla.',
  /** Botón principal único en toda la web */
  cta: 'Solicita tu diagnóstico gratuito',
  /** Versión corta del mismo botón (cabecera y botón flotante) */
  ctaCorto: 'Diagnóstico gratuito',
  ctaSecundario: 'Ver planes',
} as const;

export type Item = { icon: LucideIcon; title: string; text: string };

/** «¿Te suena?»: tareas reales que hacemos desaparecer */
export const tareas = [
  'Pasar a mano las facturas al programa de contabilidad',
  'Contestar por WhatsApp las mismas preguntas cada día',
  'Hacer los presupuestos por la noche, cuando cierras',
  'Buscar un documento entre el correo, el móvil y el ordenador',
  'Pagar varios programas que no se hablan entre ellos',
  'Recordar a cada cliente su cita, su pago o lo que le falta',
];

export type Area = Item & { id: string; servicios: string[] };

/**
 * Las cuatro áreas. Estos nombres son los únicos que se usan en toda la web.
 * «servicios» son ejemplos concretos sacados de lo que incluyen los planes.
 */
export const areas: Area[] = [
  {
    id: 'automatizacion',
    icon: Bot,
    title: 'Automatización e IA',
    text: 'Tareas que se hacen solas y asistentes que responden, ordenan y resumen.',
    servicios: [
      'Automatizaciones entre tus programas',
      'Asistentes para WhatsApp, correo o web',
      'Lectura de facturas y documentos',
      'Recordatorios de citas, pagos y tareas',
      'Asistente de voz que atiende llamadas',
    ],
  },
  {
    id: 'software',
    icon: Code2,
    title: 'Webs y software a medida',
    text: 'Tu web, herramientas internas y aplicaciones hechas para tu negocio.',
    servicios: [
      'Web profesional o tienda online',
      'CRM y gestión de clientes',
      'Pedidos, stock, citas o tareas',
      'Portal privado para tus clientes',
      'Presupuestos y documentos automáticos',
    ],
  },
  {
    id: 'sistemas',
    icon: Network,
    title: 'Sistemas conectados',
    text: 'Que tus programas (correo, agenda, facturación, CRM) se hablen entre sí.',
    servicios: [
      'Correo, agenda y facturación conectados',
      'Hojas de cálculo que se rellenan solas',
      'Panel con los números clave del negocio',
      'Conexión con tu programa de gestión',
    ],
  },
  {
    id: 'seguimiento',
    icon: RefreshCw,
    title: 'Seguimiento y mejora continua',
    text: 'Mantenimiento, seguridad, formación y nuevas mejoras cada mes.',
    servicios: [
      'Mantenimiento de todo lo implantado',
      'Copias de seguridad y revisión de seguridad',
      'Formación para tu equipo',
      'Reunión e informe de seguimiento',
      'Mejoras nuevas cada mes',
    ],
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
  text: 'No te obligamos a cambiar tu forma de trabajar ni tus programas. Partimos de lo que ya usáis, mejoramos lo que funciona y añadimos tecnología solo donde ahorra tiempo.',
};

/** Contacto: qué pasa después de enviar el formulario */
export const despuesDelFormulario = [
  { title: 'Leemos tu solicitud', text: 'Con unas líneas sobre tu empresa nos basta.' },
  { title: 'Te llamamos', text: 'En menos de 24 h laborables, para conocerte y fijar el diagnóstico.' },
  { title: 'Diagnóstico gratuito', text: 'En tu negocio o por videollamada. Te decimos qué mejoraríamos y qué plan encaja.' },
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
