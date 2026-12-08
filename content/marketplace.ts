import { Building2, type LucideIcon } from 'lucide-react';

/**
 * ─────────────────────────────────────────────────────────────
 *  MARKETPLACE · productos que se venden aparte de los planes
 *  Cada producto tiene su tarjeta en /marketplace y su ficha en
 *  /marketplace/<slug>. Lo que esté vacío no se muestra: rellénalo
 *  cuando tengas la información y aparece solo.
 *  No inventes funciones, precios ni capturas.
 * ─────────────────────────────────────────────────────────────
 */

export type EstadoProducto = 'disponible' | 'proximamente';

export type Funcion = { title: string; text: string };

export type Producto = {
  slug: string;
  nombre: string;
  /** Sector o tipo de producto (etiqueta de la tarjeta) */
  categoria: string;
  icon: LucideIcon;
  estado: EstadoProducto;
  /** Una frase para la tarjeta */
  resumen: string;
  /** Texto de la ficha */
  descripcion: string;
  /** Precio en texto (p. ej. '49 €/mes + IVA'). null = «Consúltanos» */
  precio: string | null;
  /** Qué hace el producto (vacío = no se muestra) */
  funciones: Funcion[];
  /** Para quién es (vacío = no se muestra) */
  paraQuien: string[];
  /** Capturas en /public/marketplace (vacío = no se muestra) */
  capturas: { src: string; alt: string }[];
  /** Lo que falta por completar (solo se ve en la vista previa) */
  pendiente?: string;
};

export const marketplaceTextos = {
  eyebrow: 'Marketplace',
  title: 'Software listo para usar.',
  accent: 'Además de nuestros planes.',
  intro:
    'Además de acompañarte cada mes con nuestros planes, vendemos productos de software listos para tu empresa. Los iremos sumando poco a poco.',
  masProductos: 'Más productos en camino',
  masProductosTexto: '¿Necesitas una herramienta para tu sector? Cuéntanoslo y la tenemos en cuenta.',
};

export const estadoTexto: Record<EstadoProducto, string> = {
  disponible: 'Disponible',
  proximamente: 'Próximamente',
};

export const productos: Producto[] = [
  {
    slug: 'software-inmobiliaria',
    nombre: 'Software para inmobiliarias',
    categoria: 'Inmobiliarias',
    icon: Building2,
    estado: 'proximamente',
    resumen: 'Un software muy completo para gestionar tu inmobiliaria desde un solo sitio.',
    descripcion:
      'Estamos preparando un software muy completo para inmobiliarias. Muy pronto tendrás aquí todos los detalles: qué incluye, cómo funciona y cuánto cuesta. Si te interesa, déjanos tus datos y te avisamos los primeros.',
    precio: null,
    funciones: [],
    paraQuien: [],
    capturas: [],
    pendiente: 'TODO: funciones, para quién es, precio y capturas del software',
  },
];

export const productoPorSlug = (slug: string) => productos.find((p) => p.slug === slug);
