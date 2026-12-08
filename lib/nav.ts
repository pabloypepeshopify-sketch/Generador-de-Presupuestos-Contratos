/**
 * Páginas de la web. La portada ya no lo enseña todo de seguido: cada apartado
 * tiene su propia página y se llega desde el menú.
 */
export const rutas = {
  inicio: '/',
  queHacemos: '/que-hacemos',
  comoTrabajamos: '/que-hacemos#como-trabajamos',
  planes: '/planes',
  marketplace: '/marketplace',
  sectores: '/sectores',
  preguntas: '/preguntas',
  contacto: '/contacto',
  visita: '/contacto#visita',
} as const;

/** Menú principal (cabecera y pie) */
export const nav = [
  { label: 'Qué hacemos y cómo trabajamos', href: rutas.queHacemos },
  { label: 'Planes', href: rutas.planes },
  { label: 'Marketplace', href: rutas.marketplace },
  { label: 'Sectores', href: rutas.sectores },
  { label: 'Preguntas', href: rutas.preguntas },
];

/**
 * Enlace al formulario de diagnóstico con algo ya marcado: el plan que interesa,
 * el mes de prueba o un producto del marketplace. El formulario lo lee de la URL.
 */
export function hrefContacto(opciones: { plan?: string; prueba?: boolean; producto?: string } = {}) {
  const q = new URLSearchParams();
  if (opciones.plan) q.set('plan', opciones.plan);
  if (opciones.prueba) q.set('prueba', '1');
  if (opciones.producto) q.set('producto', opciones.producto);
  const s = q.toString();
  return s ? `${rutas.contacto}?${s}` : rutas.contacto;
}
