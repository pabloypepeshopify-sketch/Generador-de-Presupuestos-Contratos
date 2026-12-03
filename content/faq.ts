import { planes, formatEuros } from '@/config/planes';

/**
 * Preguntas frecuentes.
 *  - a: respuesta confirmada (o null si aún no está decidida).
 *  - pending: lo que falta por confirmar. Fuera de producción se ve como
 *    etiqueta «TODO: confirmar»; en producción, una pregunta sin respuesta no sale.
 */
export type Faq = { q: string; a: string | null; pending?: string };

const [esencial, crecimiento, integral] = planes;

export const faqs: Faq[] = [
  {
    q: '¿Necesito saber de tecnología?',
    a: 'No. Tú nos cuentas cómo funciona tu empresa y qué te gustaría mejorar. Nosotros buscamos la tecnología adecuada y la ponemos en marcha. Te lo explicamos todo sin tecnicismos.',
  },
  {
    q: '¿Qué pasa en el diagnóstico gratuito?',
    a: 'Nos sentamos contigo, en tu negocio o por videollamada, y vemos cómo trabajáis: procesos, herramientas, equipo y clientes. Después te contamos qué se puede mejorar, por dónde empezar y qué plan encaja contigo. Es gratis y sin compromiso.',
  },
  {
    q: '¿Qué pasa en el mes de prueba?',
    a: 'Durante 30 días implantamos mejoras reales en tu empresa, sin coste. Si te convence, sigues con tu plan. Si no, lo retiramos todo y no pagas nada. Hay plazas limitadas cada mes.',
  },
  {
    q: '¿Hay permanencia?',
    a: 'No. Te quedas porque te compensa, no porque te obligue un contrato.',
  },
  {
    q: '¿Cuánto cuesta?',
    a: `El plan ${esencial.name} cuesta ${formatEuros(esencial.price)} al mes, el ${crecimiento.name} ${formatEuros(crecimiento.price)} y el ${integral.name} ${formatEuros(integral.price)}. Las cantidades de cada plan se concretan en el diagnóstico según el tamaño de tu empresa. Durante el lanzamiento, el alta no tiene coste.`,
    pending: 'TODO: confirmar si los precios llevan IVA.',
  },
  {
    q: '¿En qué se diferencian los planes?',
    a: 'En cuánto hacemos por tu empresa cada mes: automatizaciones y asistentes de IA, software a medida, web, reuniones, visitas y tiempo de respuesta. Tienes la comparativa completa en el apartado de planes y, en el diagnóstico, te recomendamos el que encaja contigo.',
  },
  {
    q: '¿Tengo que cambiar mis programas?',
    a: 'No. Partimos de lo que ya usáis. Solo te proponemos cambiar algo cuando de verdad te ahorra trabajo o te da algo que ahora no tienes.',
  },
  {
    q: '¿Qué pasa si quiero algo que no entra en mi plan?',
    a: 'Lo valoramos contigo: se puede subir de plan o presupuestarlo aparte. Los desarrollos de gran tamaño siempre se valoran aparte.',
  },
  {
    q: '¿Mis datos están seguros?',
    a: 'Sí. Tus datos son tuyos y confidenciales: solo accedemos a lo necesario para cada mejora y no los usamos para nada más. Además, todos los planes incluyen copias de seguridad automáticas y una revisión de seguridad de contraseñas, doble verificación y correo.',
  },
  {
    q: '¿Trabajáis con mi sector?',
    a: 'Sí. El método sirve para cualquier empresa, porque partimos de cómo funciona la tuya. En el apartado de sectores tienes ejemplos para inmobiliarias, gestorías, clínicas, comercios, construcción y restauración.',
  },
  {
    q: '¿En qué zona trabajáis?',
    a: 'Estamos en Sanlúcar de Barrameda y trabajamos en toda la provincia de Cádiz y Sevilla. Podemos ir a tu negocio: puedes reservar la visita directamente en esta web.',
  },
  {
    q: '¿Puedo cambiar de plan?',
    a: null,
    pending: 'TODO: confirmar condiciones para subir o bajar de plan.',
  },
];
