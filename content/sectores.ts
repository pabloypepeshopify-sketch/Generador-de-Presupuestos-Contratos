import { Building2, Calculator, HardHat, Store, Stethoscope, UtensilsCrossed, type LucideIcon } from 'lucide-react';

/**
 * Problemas que resolvemos, por sector.
 * Son EJEMPLOS DE POSIBILIDADES: sin cifras, sin porcentajes y sin clientes reales.
 */
export type Sector = {
  id: string;
  name: string;
  icon: LucideIcon;
  /** Situación de partida, en una frase */
  pain: string;
  examples: string[];
};

export const sectores: Sector[] = [
  {
    id: 'inmobiliarias',
    name: 'Inmobiliarias',
    icon: Building2,
    pain: 'Contactos de varios portales, visitas que coordinar y propietarios que piden noticias.',
    examples: [
      'Los contactos que llegan de los portales reciben respuesta y quedan registrados sin que nadie los copie a mano.',
      'Las visitas a los inmuebles se agendan y se recuerdan solas, al cliente y al agente.',
      'Cada propietario recibe un resumen de cómo va su venta o alquiler sin preparar el informe a mano.',
    ],
  },
  {
    id: 'gestorias',
    name: 'Gestorías y asesorías',
    icon: Calculator,
    pain: 'Papeles que llegan por todas partes, plazos que vigilar y las mismas preguntas cada trimestre.',
    examples: [
      'Los clientes envían sus documentos por WhatsApp o correo y se recogen y ordenan solos en su carpeta.',
      'La IA lee las facturas y extrae los datos para que nadie tenga que teclearlos.',
      'Cada cliente recibe un aviso antes de cada plazo fiscal con los documentos que aún faltan.',
    ],
  },
  {
    id: 'clinicas',
    name: 'Clínicas',
    icon: Stethoscope,
    pain: 'Una recepción que no da abasto entre llamadas, citas, cambios y cancelaciones.',
    examples: [
      'Los pacientes reciben el recordatorio de su cita por WhatsApp y pueden confirmarla o cambiarla.',
      'Un asistente responde al momento las preguntas frecuentes: horarios, precios, preparación de pruebas.',
      'La IA atiende las llamadas que la recepción no puede coger y toma nota de cada cita.',
    ],
  },
  {
    id: 'comercios',
    name: 'Comercios locales',
    icon: Store,
    pain: 'Tienda física, web y redes a la vez, con el mismo equipo de siempre.',
    examples: [
      'Las preguntas de WhatsApp e Instagram reciben respuesta automática a cualquier hora.',
      'El stock se descuenta solo con cada venta y te avisa antes de quedarte sin producto.',
      'Después de cada compra, el cliente recibe un enlace para dejar su reseña en Google.',
    ],
  },
  {
    id: 'construccion',
    name: 'Construcción y reformas',
    icon: HardHat,
    pain: 'Presupuestos que se hacen de noche, obras repartidas y facturas que se cobran tarde.',
    examples: [
      'Los presupuestos salen en minutos con tus precios, tus plantillas y tu imagen.',
      'Cada cliente ve cómo va su obra, con fotos y avances, sin tener que llamarte.',
      'Las horas del equipo y los materiales de cada obra quedan registrados desde el móvil.',
    ],
  },
  {
    id: 'restauracion',
    name: 'Restauración',
    icon: UtensilsCrossed,
    pain: 'Reservas por teléfono, web y redes, una carta que cambia y reseñas que importan.',
    examples: [
      'La IA toma las reservas por teléfono y por la web, y todas acaban en un único calendario.',
      'La carta digital se abre acercando el móvil a una tarjeta NFC en la mesa y se actualiza en un minuto.',
      'Los clientes reciben un recordatorio de su reserva y, después, un enlace para dejar su reseña.',
    ],
  },
];

export const SECTORES_AVISO = 'Ejemplos ilustrativos. Cada solución se diseña tras analizar tu negocio.';
