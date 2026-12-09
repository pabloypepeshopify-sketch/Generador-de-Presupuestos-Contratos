import { Landmark, type LucideIcon } from 'lucide-react';

/**
 * ─────────────────────────────────────────────────────────────
 *  MARKETPLACE · productos que se venden aparte de los planes
 *  Cada producto tiene su tarjeta en /marketplace y su ficha en
 *  /marketplace/<slug>. Los bloques opcionales que estén vacíos no
 *  se muestran: rellénalos cuando tengas la información.
 *  No inventes funciones, precios, capturas ni cifras.
 * ─────────────────────────────────────────────────────────────
 */

export type EstadoProducto = 'disponible' | 'proximamente';

export type Captura = { src: string; alt: string };
/** Punto con la parte importante en negrita */
export type Punto = { fuerte: string; texto: string };
export type Paso = { titulo: string; texto: string };

export type Modulo = {
  id: string;
  eyebrow: string;
  titulo: string;
  /** Final del titular, con el color de marca */
  acento: string;
  puntos: Punto[];
  capturas: Captura[];
};

export type Producto = {
  slug: string;
  nombre: string;
  /** Para quién es (etiqueta de la tarjeta) */
  categoria: string;
  icon: LucideIcon;
  estado: EstadoProducto;
  /** Una frase para la tarjeta */
  resumen: string;
  /** Texto principal de la ficha */
  descripcion: string;
  /** Precio en texto (p. ej. '49 €/mes + IVA'). null = «Consúltanos» */
  precio: string | null;
  /** Texto del botón principal */
  cta: string;
  /** Captura principal (tarjeta y cabecera de la ficha) */
  portada?: Captura;
  /** Etiquetas cortas bajo la descripción */
  etiquetas?: string[];
  /** Antes y después */
  comparativa?: { antes: Punto[]; despues: Punto[]; nota?: string };
  /** El recorrido completo, paso a paso */
  recorrido?: { titulo: string; acento: string; intro: string; pasos: Paso[]; ventajas: Paso[] };
  /** Bloques con capturas */
  modulos?: Modulo[];
  /** Implantación y seguridad */
  implantacion?: { titulo: string; acento: string; puntos: Paso[]; nota?: string };
  /** Cómo empezar */
  empezar?: { titulo: string; acento: string; intro: string; pasos: Paso[] };
  /** Lo que falta por completar (solo se ve en la vista previa) */
  pendiente?: string;
};

export const marketplaceTextos = {
  eyebrow: 'Marketplace',
  title: 'Software listo para usar.',
  accent: 'Además de nuestros planes.',
  intro:
    'Además de acompañarte cada mes con nuestros planes, vendemos programas propios listos para tu empresa. Los iremos sumando poco a poco.',
  masProductos: 'Más productos en camino',
  masProductosTexto: '¿Necesitas una herramienta para tu sector? Cuéntanoslo y la tenemos en cuenta.',
};

export const estadoTexto: Record<EstadoProducto, string> = {
  disponible: 'Disponible',
  proximamente: 'Próximamente',
};

const IMG = '/marketplace/visax-erp';

export const productos: Producto[] = [
  {
    slug: 'visax-erp',
    nombre: 'VISAX ERP',
    categoria: 'Intermediarios hipotecarios',
    icon: Landmark,
    estado: 'disponible',
    resumen:
      'El software de gestión para intermediarios hipotecarios. Del primer contacto a la factura cobrada, en un solo sitio.',
    descripcion:
      'Leads, estudios de viabilidad, expedientes, documentación, tareas y facturación en un solo programa. Diseñado junto a un intermediario hipotecario en activo, a partir de su forma real de trabajar.',
    precio: null,
    cta: 'Pide una demo',
    portada: { src: `${IMG}/viabilidad.jpg`, alt: 'VISAX ERP: estudio de viabilidad de una operación' },
    etiquetas: ['Estudio de viabilidad automático', 'Expedientes con checklist', 'Facturación y comisiones', 'Web conectada', 'Con tu marca'],
    comparativa: {
      antes: [
        { fuerte: 'Excel', texto: 'para calcular la viabilidad de cada cliente.' },
        { fuerte: 'WhatsApp y correo', texto: 'para pedir y recibir documentos.' },
        { fuerte: 'Carpetas', texto: 'para saber en qué punto está cada operación.' },
        { fuerte: 'Notas y memoria', texto: 'para acordarse de llamar, reclamar o firmar.' },
        { fuerte: 'Otro programa', texto: 'para facturar y otra hoja para las comisiones.' },
      ],
      despues: [
        { fuerte: 'La hoja de viabilidad calcula sola', texto: 'mientras escribes: cuota, ratios, gastos y fondos.' },
        { fuerte: 'Cada expediente genera su checklist', texto: 'de documentos según el perfil de cada titular.' },
        { fuerte: 'Los estados quedan registrados', texto: 'con fecha, hora y comentario.' },
        { fuerte: 'El sistema te avisa', texto: 'de tareas vencidas, expedientes parados y documentos por revisar.' },
        { fuerte: 'Facturas, cobros y comisiones', texto: 'salen del propio expediente.' },
      ],
      nota: 'Diseñado junto a un intermediario hipotecario en activo, a partir de su forma real de trabajar: sus cálculos, sus documentos, sus estados y su forma de facturar.',
    },
    recorrido: {
      titulo: 'Toda la operación,',
      acento: 'de principio a fin.',
      intro: 'Cada paso hereda los datos del anterior. Lo que escribes una vez ya no lo vuelves a escribir.',
      pasos: [
        { titulo: 'Lead', texto: 'Entra el contacto: a mano, por un colaborador o desde tu web.' },
        { titulo: 'Viabilidad', texto: 'Estudio financiero con cálculo automático y PDF para el cliente.' },
        { titulo: 'Expediente', texto: 'Se abre con un clic, con los titulares y el importe ya rellenos.' },
        { titulo: 'Documentación', texto: 'Checklist automática: subir, validar o rechazar.' },
        { titulo: 'Firma', texto: 'Aprobación, FEIN, acta y escritura, con historial de cada paso.' },
        { titulo: 'Factura y cobro', texto: 'Factura numerada, comisión del colaborador y cierre del expediente.' },
      ],
      ventajas: [
        { titulo: 'Un solo sitio', texto: 'Clientes, bancos, colaboradores y operaciones conectados entre sí.' },
        { titulo: 'Sin duplicar datos', texto: 'Lead → estudio → expediente → cliente → factura, sin volver a teclear.' },
        { titulo: 'Siempre al día', texto: 'El panel de control te enseña qué necesita tu atención hoy.' },
      ],
    },
    modulos: [
      {
        id: 'captacion',
        eyebrow: 'Captación',
        titulo: 'Ningún contacto',
        acento: 'se queda por el camino.',
        puntos: [
          { fuerte: 'Leads numerados', texto: 'automáticamente, con su origen: web, referido, llamada, publicidad o colaborador.' },
          { fuerte: 'Colaboradores de origen:', texto: 'sabes qué inmobiliaria o agente te trae cada operación.' },
          { fuerte: 'Estado de cada lead:', texto: 'pendiente, en seguimiento o descartado, con un clic.' },
          { fuerte: 'Web conectada (opcional):', texto: 'lo que rellena un cliente en tu página entra solo como lead, con una tarea para llamarle al día siguiente.' },
          { fuerte: 'Simulador hipotecario', texto: 'para tu web, con las mismas fórmulas que el estudio de viabilidad.' },
        ],
        capturas: [
          { src: `${IMG}/leads.jpg`, alt: 'Listado de leads con su origen y estado' },
          { src: `${IMG}/web-conectada.jpg`, alt: 'Formulario de la web conectado al programa' },
        ],
      },
      {
        id: 'viabilidad',
        eyebrow: 'Estudio de viabilidad',
        titulo: 'Tu Excel de viabilidad,',
        acento: 'pero sin errores.',
        puntos: [
          { fuerte: 'Hasta 2 titulares y 2 avalistas,', texto: 'con ingresos, pagas, edad y contrato.' },
          { fuerte: 'Deudas actuales,', texto: 'marcando las que se cancelan con la hipoteca.' },
          { fuerte: 'Ratio de la operación y ratio del cliente,', texto: 'con el límite que tú decidas.' },
          { fuerte: 'Edad al terminar', texto: 'y plazo máximo posible.' },
          { fuerte: 'Provisión de fondos:', texto: 'ITP, notaría, registro, gestoría, tasación, seguros y honorarios.' },
          { fuerte: 'Préstamo, cuota, préstamo máximo', texto: 'y si faltan o sobran fondos.' },
          { fuerte: 'Dos PDF con un clic:', texto: 'el estudio para el cliente y el informe de viabilidad para la inmobiliaria.' },
        ],
        capturas: [{ src: `${IMG}/viabilidad.jpg`, alt: 'Estudio de viabilidad con ratios, fondos y préstamo' }],
      },
      {
        id: 'expedientes',
        eyebrow: 'Expedientes',
        titulo: 'El corazón de la operación,',
        acento: 'ordenado.',
        puntos: [
          { fuerte: 'Apertura en un clic', texto: 'desde un estudio viable: titulares, avalistas e importe ya rellenos.' },
          { fuerte: 'Ficha de cliente automática.', texto: 'Si el cliente vuelve, se reconoce por su DNI.' },
          { fuerte: 'Checklist de documentos', texto: 'generada según la situación laboral de cada titular: nóminas, vida laboral, renta, movimientos…' },
          { fuerte: 'Estados del expediente', texto: '(gestión documental, análisis, aprobación, FEIN, acta, escritura, cobrado) con historial completo.' },
          { fuerte: 'Pestañas', texto: 'de garantía hipotecaria (incluida doble garantía), datos de escrituración y datos económicos.' },
        ],
        capturas: [
          { src: `${IMG}/expediente-documentos.jpg`, alt: 'Checklist de documentos de un expediente' },
          { src: `${IMG}/expediente-estados.jpg`, alt: 'Estados e historial de un expediente' },
          { src: `${IMG}/nuevo-expediente.jpg`, alt: 'Apertura de un expediente nuevo' },
        ],
      },
      {
        id: 'dia-a-dia',
        eyebrow: 'El día a día',
        titulo: 'Abres el programa',
        acento: 'y sabes qué toca hoy.',
        puntos: [
          { fuerte: 'Centro de Operaciones:', texto: 'tareas vencidas, tareas de los próximos 7 días, expedientes parados y documentos por validar.' },
          { fuerte: 'Tareas recurrentes:', texto: 'define una vez los pasos de siempre («firma de compraventa», «contacto con entidad»…) y créalos en cada expediente con un botón.' },
          { fuerte: 'Prioridades y fechas límite,', texto: 'con aviso de lo vencido.' },
          { fuerte: 'Dashboard', texto: 'con los leads pendientes, expedientes activos, volumen solicitado y el embudo del negocio.' },
        ],
        capturas: [
          { src: `${IMG}/centro-operaciones.jpg`, alt: 'Centro de Operaciones con tareas y expedientes parados' },
          { src: `${IMG}/dashboard.jpg`, alt: 'Dashboard con el embudo del negocio' },
        ],
      },
      {
        id: 'facturacion',
        eyebrow: 'Facturación y producción',
        titulo: 'Facturas, cobros y comisiones',
        acento: 'sin hojas aparte.',
        puntos: [
          { fuerte: 'Factura desde el expediente', texto: 'escriturado, con varias líneas (honorarios, gastos repercutidos…).' },
          { fuerte: 'Numeración automática', texto: 'e IVA configurable. Las facturas anuladas quedan registradas y su número no se reutiliza.' },
          { fuerte: 'Seguimiento:', texto: 'emitida, enviada al cliente y cobrada. Al cobrarla, el expediente se cierra solo.' },
          { fuerte: 'Cobros en efectivo', texto: 'sin factura, que también cuentan como ingreso.' },
          { fuerte: 'Comisión del colaborador', texto: 'calculada sola: importe fijo o porcentaje.' },
          { fuerte: 'Producción:', texto: 'ingresos, cobros y pendiente por año, semestre o trimestre, comparado con el año anterior y con gráficos.' },
        ],
        capturas: [
          { src: `${IMG}/facturacion.jpg`, alt: 'Facturación y cobros' },
          { src: `${IMG}/cobros.jpg`, alt: 'Cobros sin factura dentro de un expediente' },
        ],
      },
    ],
    implantacion: {
      titulo: 'Listo para trabajar,',
      acento: 'con tu marca.',
      puntos: [
        { titulo: 'Con tu imagen', texto: 'Tu logo en la aplicación y en tu dominio. Tus valores por defecto: honorarios, ratio máximo, IVA, tareas recurrentes.' },
        { titulo: 'Sin instalar nada', texto: 'Funciona en el navegador, desde la oficina o desde casa.' },
        { titulo: 'Tus datos, separados', texto: 'Cada empresa tiene su propia instalación y su propia base de datos. Nadie más ve tus clientes.' },
        { titulo: 'Usuarios y permisos', texto: 'Rol Administrador y rol Gestor. Altas y bajas de usuarios, cada uno con su contraseña.' },
        { titulo: 'Acceso seguro', texto: 'Conexión cifrada (HTTPS), recuperación de contraseña por correo y bloqueo temporal ante intentos repetidos.' },
        { titulo: 'Copias de seguridad', texto: 'Copia cada noche de la base de datos y los documentos, guardada 14 días.' },
      ],
      nota: 'Incluye guía de usuario con vídeos de cada pantalla, para que tu equipo empiece a trabajar desde el primer día.',
    },
    empezar: {
      titulo: 'Velo funcionando',
      acento: 'con un caso tuyo.',
      intro: 'Te lo enseñamos en una videollamada de 30 minutos con una operación como las que haces cada semana.',
      pasos: [
        { titulo: 'Demo', texto: '30 minutos por videollamada, sin compromiso.' },
        { titulo: 'Puesta en marcha', texto: 'Tu marca, tus valores por defecto y tus usuarios.' },
        { titulo: 'A trabajar', texto: 'Con la guía de usuario y soporte directo con quien lo ha desarrollado.' },
      ],
    },
    pendiente: 'TODO: precio de VISAX ERP',
  },
];

export const productoPorSlug = (slug: string) => productos.find((p) => p.slug === slug);
