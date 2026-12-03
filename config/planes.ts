import {
  Bot,
  BrainCircuit,
  ClipboardList,
  Code2,
  Compass,
  Globe,
  Headset,
  Layers,
  LifeBuoy,
  LockKeyhole,
  Network,
  Settings2,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

/**
 * ─────────────────────────────────────────────────────────────
 *  PLANES DE SUSCRIPCIÓN · ÚNICA FUENTE DE DATOS
 *  Las tarjetas, la tabla comparativa, las preguntas frecuentes y
 *  los datos para Google salen de aquí. Cambia aquí y no toques los
 *  componentes.
 *
 *  - price: cuota mensual en euros.
 *  - priceNote: texto que acompaña al precio («+ IVA»: los precios no llevan IVA).
 *  - Cada categoría lleva su lista completa. Las líneas marcadas con
 *    top('…') son las que se ven en la tarjeta antes de pulsar
 *    «Ver todo lo que incluye» (unas 8-10 por plan).
 * ─────────────────────────────────────────────────────────────
 */

const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const formatEuros = (n: number) => eur.format(n);

export type PlanId = 'esencial' | 'crecimiento' | 'integral';

type Linea = string | { t: string; top: true };
const top = (t: string): Linea => ({ t, top: true });

export const textoLinea = (l: Linea) => (typeof l === 'string' ? l : l.t);
export const esTop = (l: Linea) => typeof l !== 'string';

export type Categoria = { icon: LucideIcon; title: string; items: Linea[] };

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  /** Texto bajo el precio: el coste por día */
  perDay: string;
  /** Para quién es */
  forWho: string;
  /** Los precios son sin IVA */
  priceNote: string | null;
  /** Plan destacado con la etiqueta «Recomendado» */
  recommended?: boolean;
  /** Frase que abre la lista en los planes superiores */
  inherits?: string;
  categories: Categoria[];
};

export const planes: Plan[] = [
  {
    id: 'esencial',
    name: 'Esencial',
    price: 290,
    perDay: 'menos de 10 € al día',
    forWho: 'Tu primer paso hacia una empresa digital.',
    priceNote: '+ IVA',
    categories: [
      {
        icon: ClipboardList,
        title: 'Diagnóstico y estrategia',
        items: [
          top('Auditoría tecnológica inicial de tu empresa: procesos, herramientas y equipo'),
          'Mapa de tareas repetitivas y puntos donde se pierde tiempo',
          top('Plan de digitalización por escrito con prioridades'),
        ],
      },
      {
        icon: Settings2,
        title: 'Mejoramos cómo ya trabajáis',
        items: ['Revisión y configuración optimizada de las herramientas que ya usáis', top('1 mejora nueva implantada cada mes')],
      },
      {
        icon: Bot,
        title: 'Automatización e inteligencia artificial',
        items: [
          top('Hasta 3 automatizaciones funcionando'),
          top('1 asistente de IA para WhatsApp, correo o web'),
          'Respuestas automáticas a las preguntas frecuentes de tus clientes',
          top('Recordatorios automáticos de citas, pagos o tareas'),
          'Organización automática de correos y documentos',
        ],
      },
      {
        icon: ShieldCheck,
        title: 'Seguridad y mantenimiento',
        items: [
          top('Copias de seguridad automáticas'),
          'Revisión de seguridad básica: contraseñas, doble verificación y correo',
          'Mantenimiento y supervisión de todo lo implantado',
        ],
      },
      {
        icon: LifeBuoy,
        title: 'Seguimiento y soporte',
        items: [
          top('Reunión mensual de seguimiento'),
          top('Informe mensual: qué hemos hecho y cuánto tiempo te ahorra'),
          'Soporte por WhatsApp y correo, respuesta en 48 h laborables',
          'Formación inicial para tu equipo y guías de uso',
        ],
      },
    ],
  },
  {
    id: 'crecimiento',
    name: 'Crecimiento',
    price: 590,
    perDay: 'menos de 20 € al día',
    forWho: 'Moderniza tu empresa por completo, con software hecho para ti.',
    priceNote: '+ IVA',
    recommended: true,
    inherits: 'Todo lo del plan Esencial, y además:',
    categories: [
      {
        icon: Code2,
        title: 'Software a medida',
        items: [
          top('Desarrollo de tu propia herramienta de software adaptada a tu negocio: CRM, gestión de clientes, pedidos, tareas, citas o stock'),
          'Mantenimiento, mejoras y nuevas funciones cada mes',
          'Acceso desde ordenador y móvil',
        ],
      },
      {
        icon: Workflow,
        title: 'Automatización e inteligencia artificial avanzada',
        items: [
          top('Hasta 10 automatizaciones funcionando'),
          top('Hasta 3 asistentes de IA: atención al cliente, ventas y gestión interna'),
          top('Captación y seguimiento automático de clientes potenciales'),
          top('Presupuestos, facturas y documentos generados automáticamente'),
          'Lectura automática de facturas, PDF y formularios con IA',
          'Resúmenes automáticos de correos y reuniones con IA',
          'Agenda online con reservas y recordatorios automáticos',
        ],
      },
      {
        icon: Globe,
        title: 'Web y presencia digital',
        items: [
          top('Web profesional incluida: creación o rediseño completo y mantenimiento'),
          'Formularios inteligentes conectados con tu CRM',
          'Posicionamiento básico en Google y optimización de tu ficha de Google Business',
          'Petición automática de reseñas a tus clientes',
        ],
      },
      {
        icon: Network,
        title: 'Sistemas conectados',
        items: [
          top('Conexión entre tus herramientas: correo, agenda, facturación, CRM y hojas de cálculo'),
          top('Panel de datos con los números clave de tu negocio en tiempo real'),
        ],
      },
      {
        icon: Settings2,
        title: 'Mejoramos cómo ya trabajáis',
        items: ['Rediseño de tus procesos principales para que sean más rápidos y sin errores', top('3 mejoras nuevas implantadas cada mes')],
      },
      {
        icon: LifeBuoy,
        title: 'Seguimiento y soporte',
        items: [
          top('Reunión cada 15 días y 1 visita presencial al mes'),
          'Soporte en 24 h laborables',
          'Formación mensual para tu equipo',
          'Revisión trimestral de nuevas oportunidades de mejora',
        ],
      },
    ],
  },
  {
    id: 'integral',
    name: 'Integral',
    price: 890,
    perDay: 'menos de 30 € al día',
    forWho: 'Tu departamento tecnológico externo. Nos encargamos de todo.',
    priceNote: '+ IVA',
    inherits: 'Todo lo del plan Crecimiento, y además:',
    categories: [
      {
        icon: Compass,
        title: 'Estrategia y dirección tecnológica',
        items: [
          top('Plan tecnológico anual y hoja de ruta trimestral'),
          top('Una persona de VISAX responsable de tu empresa'),
          'Búsqueda de ayudas públicas para digitalización y apoyo con la parte técnica',
        ],
      },
      {
        icon: Layers,
        title: 'Software a medida sin límites',
        items: [
          top('Desarrollo continuo de software a medida: varias herramientas internas, aplicaciones y paneles'),
          top('Portal privado para tus clientes: consultas, documentos, pedidos o citas'),
          'Integración con tus programas de gestión, facturación o contabilidad',
        ],
      },
      {
        icon: BrainCircuit,
        title: 'Inteligencia artificial a medida',
        items: [
          top('IA entrenada con la información de tu empresa: documentos, catálogo y procedimientos'),
          top('Agentes de IA que realizan tareas completas: gestionar pedidos, agendar y hacer seguimiento a clientes'),
          top('Asistente de voz con IA que atiende llamadas y toma reservas o citas'),
          'Asistente interno de IA para que tu equipo resuelva dudas al momento',
          'Informes automáticos semanales con IA sobre la marcha del negocio',
        ],
      },
      {
        icon: Workflow,
        title: 'Automatización total',
        items: [
          top('Automatizaciones sin límite'),
          'Revisión completa de todos los procesos de la empresa y rediseño de los que lo necesiten',
          'Mejoras continuas sin límite fijo, priorizadas contigo cada semana',
        ],
      },
      {
        icon: Globe,
        title: 'Web e imagen digital',
        items: ['Web o tienda online completa con mantenimiento', 'Tarjetas de visita digitales NFC para tu equipo'],
      },
      {
        icon: LockKeyhole,
        title: 'Seguridad avanzada',
        items: ['Gestión de accesos y permisos del equipo', 'Plan de copias y recuperación ante incidencias'],
      },
      {
        icon: Headset,
        title: 'Seguimiento y soporte prioritario',
        items: [
          top('Reunión semanal y visitas presenciales cuando las necesites'),
          top('Atención prioritaria: respuesta el mismo día laborable'),
          'Formación mensual y a demanda',
          'Informe mensual de dirección con resultados y próximos pasos',
        ],
      },
    ],
  },
];

/* ── Tabla comparativa ─────────────────────────────────────────
 *  Celda: true = incluido · false = no incluido · texto · { si: 'extra' } = incluido + extra
 */
export type Celda = boolean | string | { si: string };
export type Fila = { label: string; valores: [Celda, Celda, Celda] };

export const comparativa: Fila[] = [
  {
    label: 'Precio al mes',
    valores: planes.map((p) => [formatEuros(p.price), p.priceNote].filter(Boolean).join(' ')) as Fila['valores'],
  },
  { label: 'Auditoría y plan de digitalización', valores: [true, true, { si: 'plan anual' }] },
  { label: 'Mejoras nuevas al mes', valores: ['1', '3', 'Sin límite fijo'] },
  { label: 'Mejora de cómo ya trabajáis', valores: ['Herramientas actuales', 'Procesos principales', 'Todos los procesos'] },
  { label: 'Automatizaciones funcionando', valores: ['Hasta 3', 'Hasta 10', 'Sin límite'] },
  { label: 'Asistentes de IA', valores: ['1', 'Hasta 3', 'IA a medida + agentes'] },
  { label: 'Asistente de voz con IA', valores: [false, false, true] },
  { label: 'Software a medida', valores: [false, '1 herramienta', 'Desarrollo continuo'] },
  { label: 'Portal privado para tus clientes', valores: [false, false, true] },
  { label: 'Web profesional', valores: [false, true, 'Web o tienda online'] },
  { label: 'Captación automática de clientes', valores: [false, true, true] },
  { label: 'Documentos y presupuestos automáticos', valores: [false, true, true] },
  { label: 'Panel de datos del negocio', valores: [false, true, { si: 'informes semanales con IA' }] },
  { label: 'Conexión entre herramientas', valores: ['Básica', 'Completa', 'Completa + programas de gestión'] },
  { label: 'Seguridad y copias', valores: ['Básica', 'Básica', 'Avanzada'] },
  { label: 'Tarjetas NFC para el equipo', valores: [false, false, true] },
  { label: 'Reuniones de seguimiento', valores: ['Mensual', 'Cada 15 días', 'Semanal'] },
  { label: 'Visitas presenciales', valores: [false, '1 al mes', 'Cuando las necesites'] },
  { label: 'Tiempo de respuesta', valores: ['48 h', '24 h', 'Mismo día'] },
  { label: 'Formación al equipo', valores: ['Inicial', 'Mensual', 'Mensual + a demanda'] },
  { label: 'Responsable dedicado', valores: [false, false, true] },
  { label: 'Ayudas públicas', valores: [false, false, true] },
];

/** Textos de la sección */
export const planesTextos = {
  title: 'Elige cómo quieres',
  accent: 'transformar tu empresa.',
  subtitle: 'Una cuota mensual. Todo incluido. Sin permanencia.',
  recommended: 'Recomendado',
  verTodo: 'Ver todo lo que incluye',
  verMenos: 'Ver menos',
  tablaTitulo: 'Compara los planes',
  bajoTabla: ['Primer mes de prueba sin coste', 'Sin permanencia', 'Alta sin coste durante el lanzamiento'],
  notaFinal:
    'Las cantidades de cada plan se concretan en el diagnóstico según el tamaño de tu empresa. Los desarrollos de gran tamaño se valoran aparte.',
};
