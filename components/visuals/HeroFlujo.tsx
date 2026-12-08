'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck, Check, FileText, Globe, MessageCircle, PhoneMissed, Receipt, Send, UserCheck, type LucideIcon } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';

/**
 * Animación de la portada: «Llega a tu empresa → VISAX → Sale resuelto».
 * Cuatro tareas reales entran por la izquierda, pasan por el símbolo de VISAX
 * y salen hechas por la derecha, una detrás de otra y en bucle.
 * Datos de ejemplo, solo ilustrativos.
 */

type Par = {
  entra: { icon: LucideIcon; titulo: string; texto: string };
  sale: { icon: LucideIcon; titulo: string; texto: string };
  /** Qué servicio de VISAX lo resuelve */
  servicio: string;
};

const PARES: Par[] = [
  {
    entra: { icon: MessageCircle, titulo: 'WhatsApp', texto: '¿Tenéis cita el jueves?' },
    sale: { icon: CalendarCheck, titulo: 'Cita reservada', texto: 'Jueves, 17:30' },
    servicio: 'Asistente de WhatsApp',
  },
  {
    entra: { icon: FileText, titulo: 'Factura', texto: 'Suministros Bahía' },
    sale: { icon: Receipt, titulo: 'En contabilidad', texto: 'Leída y guardada' },
    servicio: 'Lectura de facturas',
  },
  {
    entra: { icon: PhoneMissed, titulo: 'Llamada perdida', texto: 'Cliente nuevo' },
    sale: { icon: UserCheck, titulo: 'Cliente atendido', texto: 'Ficha en el CRM' },
    servicio: 'Asistente de voz',
  },
  {
    entra: { icon: Globe, titulo: 'Formulario web', texto: 'Pide un presupuesto' },
    sale: { icon: Send, titulo: 'Presupuesto enviado', texto: 'Con tus precios' },
    servicio: 'Presupuestos automáticos',
  },
];

// Lienzo de escritorio (coordenadas del SVG). Las tarjetas se colocan en % de este lienzo.
const W = 640;
const H = 440;
const CARD_W = 228;
const CARD_H = 74;
const FILAS = [22, 122, 222, 322]; // y de cada tarjeta
const CX = W / 2;
const CY = 210;
const CORE = 100;
const pct = (v: number, total: number) => `${(v / total) * 100}%`;
const yc = (i: number) => FILAS[i] + CARD_H / 2;
const rutaEntrada = (i: number) => `M ${CARD_W} ${yc(i)} C ${CARD_W + 40} ${yc(i)}, ${CX - CORE / 2 - 50} ${CY}, ${CX - CORE / 2} ${CY}`;
const rutaSalida = (i: number) => `M ${CX + CORE / 2} ${CY} C ${CX + CORE / 2 + 50} ${CY}, ${W - CARD_W - 40} ${yc(i)}, ${W - CARD_W} ${yc(i)}`;

const EASE = [0.22, 1, 0.36, 1] as const;
const T_ENTRA = 0.75; // s que tarda en llegar al centro
const T_SALE = 0.75; // s que tarda en salir resuelto

/** Ritmo de la animación: qué tarea se está procesando y cuántas están hechas */
function useCiclo(quieto: boolean) {
  const [paso, setPaso] = useState(-1);
  const [hechas, setHechas] = useState(0);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    if (quieto) {
      setPaso(-1);
      setHechas(PARES.length);
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    const correr = (i: number) => {
      if (i === PARES.length) {
        t = setTimeout(() => {
          setPaso(-1);
          setHechas(0);
          setVuelta((v) => v + 1);
          t = setTimeout(() => correr(0), 700);
        }, 2600);
        return;
      }
      setPaso(i);
      t = setTimeout(() => {
        setHechas(i + 1);
        t = setTimeout(() => correr(i + 1), 650);
      }, (T_ENTRA + 0.25 + T_SALE) * 1000);
    };
    t = setTimeout(() => correr(0), 900);
    return () => clearTimeout(t);
  }, [quieto]);

  return { paso, hechas, vuelta };
}

/** Centro: el símbolo de VISAX con su anillo de luz. Late al recibir cada tarea. */
function Nucleo({ paso, vuelta, className }: { paso: number; vuelta: number; className?: string }) {
  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <span className="absolute inset-[-28%] rounded-full bg-[radial-gradient(circle,rgba(63,125,251,0.45),transparent_65%)] blur-md" />
      <motion.span
        className="absolute inset-[-10%] rounded-[30%] border border-brand-violet/30"
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        key={`${vuelta}-${paso}`}
        initial={{ scale: 1 }}
        animate={paso >= 0 ? { scale: [1, 1, 1.12, 1] } : { scale: 1 }}
        transition={{ duration: T_ENTRA + 0.45, times: [0, 0.62, 0.8, 1], ease: 'easeOut' }}
        className="ring-spin relative flex h-full w-full items-center justify-center rounded-[28%] bg-bg-raise shadow-[0_0_60px_-10px_rgba(63,125,251,0.8)]"
      >
        <Logo variant="mark" className="h-[46%]" />
      </motion.div>
    </div>
  );
}

function Entrada({ par, estado }: { par: Par; estado: 'espera' | 'activa' | 'hecha' }) {
  const Icono = par.entra.icon;
  return (
    <motion.div
      animate={{ opacity: estado === 'hecha' ? 0.4 : 1, x: estado === 'activa' ? 6 : 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className={cn(
        'flex h-full items-center gap-3 rounded-2xl border px-3.5 transition-colors duration-300',
        estado === 'activa' ? 'border-brand-blue/70 bg-brand-blue/[0.12] shadow-[0_0_30px_-8px_rgba(63,125,251,0.8)]' : 'border-white/10 bg-white/[0.035]',
      )}
    >
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', estado === 'activa' ? 'bg-brand text-white' : 'bg-white/[0.06] text-ink-soft')}>
        <Icono className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold">{par.entra.titulo}</span>
        <span className="block truncate text-[11.5px] text-ink-faint">{par.entra.texto}</span>
      </span>
    </motion.div>
  );
}

function Salida({ par, hecha }: { par: Par; hecha: boolean }) {
  const Icono = par.sale.icon;
  return (
    <div className="relative h-full">
      <div className="absolute inset-0 rounded-2xl border border-dashed border-white/10" />
      <AnimatePresence>
        {hecha && (
          <motion.div
            initial={{ opacity: 0, x: -14, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: 0.45, ease: EASE }}
            className="absolute inset-0 flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.07] px-3.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
              <Icono className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 truncate text-[13px] font-semibold">
                {par.sale.titulo} <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" strokeWidth={3} />
              </span>
              <span className="block truncate text-[11.5px] text-ink-faint">{par.sale.texto}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Destello que recorre una ruta del SVG (pathLength normalizado a 100) */
function Destello({ d, delay, id }: { d: string; delay: number; id: string }) {
  return (
    <motion.path
      key={id}
      d={d}
      pathLength={100}
      fill="none"
      stroke="url(#hf-luz)"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeDasharray="26 200"
      initial={{ strokeDashoffset: 26 }}
      animate={{ strokeDashoffset: -100 }}
      transition={{ duration: T_ENTRA, delay, ease: 'easeInOut' }}
      style={{ filter: 'drop-shadow(0 0 8px rgba(51,198,244,1))' }}
    />
  );
}

/** Versión de escritorio y tableta: las cuatro tareas a la vista */
function Escritorio({ paso, hechas, vuelta }: ReturnType<typeof useCiclo>) {
  return (
    <div className="relative mx-auto w-full max-w-[640px]" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" fill="none">
        <defs>
          <linearGradient id="hf-luz" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="rgb(51 198 244)" />
            <stop offset="1" stopColor="rgb(124 92 255)" />
          </linearGradient>
        </defs>
        {PARES.map((_, i) => (
          <g key={i} stroke="white" strokeOpacity={0.1} strokeWidth={1.2} strokeDasharray="3 6">
            <path d={rutaEntrada(i)} />
            <path d={rutaSalida(i)} />
          </g>
        ))}
        {paso >= 0 && (
          <>
            <Destello id={`e-${vuelta}-${paso}`} d={rutaEntrada(paso)} delay={0} />
            <Destello id={`s-${vuelta}-${paso}`} d={rutaSalida(paso)} delay={T_ENTRA + 0.25} />
          </>
        )}
      </svg>

      {PARES.map((par, i) => (
        <div key={`e${i}`} className="absolute" style={{ left: 0, top: pct(FILAS[i], H), width: pct(CARD_W, W), height: pct(CARD_H, H) }}>
          <Entrada par={par} estado={i < hechas ? 'hecha' : i === paso ? 'activa' : 'espera'} />
        </div>
      ))}
      {PARES.map((par, i) => (
        <div key={`s${i}`} className="absolute" style={{ right: 0, top: pct(FILAS[i], H), width: pct(CARD_W, W), height: pct(CARD_H, H) }}>
          <Salida par={par} hecha={i < hechas} />
        </div>
      ))}

      <div
        className="absolute"
        style={{ left: pct(CX - CORE / 2, W), top: pct(CY - CORE / 2, H), width: pct(CORE, W), height: pct(CORE, H) }}
      >
        <Nucleo paso={paso} vuelta={vuelta} className="h-full w-full" />
      </div>
      <div className="absolute inset-x-0 flex justify-center" style={{ top: pct(CY + CORE / 2 + 22, H) }}>
        <AnimatePresence mode="wait">
          <motion.span
            key={paso >= 0 ? `${vuelta}-${paso}` : 'nada'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="whitespace-nowrap rounded-full border border-brand-blue/40 bg-bg-raise/90 px-3 py-1 font-mono text-[10.5px] text-accent"
          >
            {paso >= 0 ? PARES[paso].servicio : 'VISAX trabajando'}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Versión de móvil: una tarea cada vez, de arriba abajo */
function Movil({ paso, hechas, vuelta }: ReturnType<typeof useCiclo>) {
  const i = paso >= 0 ? paso : Math.max(0, hechas - 1);
  const par = PARES[i];
  const resuelta = hechas > i;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center">
      <p className="eyebrow mb-2 self-start">Llega a tu empresa</p>
      <div className="h-[72px] w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${vuelta}-${i}`}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.35 }}
            className="h-full"
          >
            <Entrada par={par} estado={resuelta ? 'hecha' : 'activa'} />
          </motion.div>
        </AnimatePresence>
      </div>
      <svg viewBox="0 0 10 60" className="h-12 w-3" fill="none">
        <path d="M5 0 V60" stroke="white" strokeOpacity={0.12} strokeDasharray="3 5" />
        {paso >= 0 && <Destello id={`me-${vuelta}-${paso}`} d="M5 0 V60" delay={0} />}
      </svg>
      <Nucleo paso={paso} vuelta={vuelta} className="h-20 w-20" />
      <span className="mt-3 rounded-full border border-brand-blue/40 bg-bg-raise/90 px-3 py-1 font-mono text-[10.5px] text-accent">{par.servicio}</span>
      <svg viewBox="0 0 10 60" className="h-12 w-3" fill="none">
        <path d="M5 0 V60" stroke="white" strokeOpacity={0.12} strokeDasharray="3 5" />
        {paso >= 0 && <Destello id={`ms-${vuelta}-${paso}`} d="M5 0 V60" delay={T_ENTRA + 0.25} />}
      </svg>
      <p className="eyebrow mb-2 self-start">Sale resuelto</p>
      <div className="h-[72px] w-full">
        <Salida par={par} hecha={resuelta} />
      </div>
      <div className="mt-4 flex gap-1.5">
        {PARES.map((_, k) => (
          <span key={k} className={cn('h-1.5 rounded-full transition-all duration-300', k === i ? 'w-6 bg-brand' : k < hechas ? 'w-1.5 bg-emerald-300/70' : 'w-1.5 bg-white/20')} />
        ))}
      </div>
    </div>
  );
}

export function HeroFlujo() {
  const reducido = useReducedMotion();
  const ciclo = useCiclo(Boolean(reducido));

  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-10 rounded-[60px] bg-[radial-gradient(55%_55%_at_50%_50%,rgba(63,125,251,0.18),transparent_70%)]" />
      <div className="relative hidden sm:block">
        <div className="mb-3 flex justify-between px-1">
          <span className="eyebrow">Llega a tu empresa</span>
          <span className="eyebrow">Sale resuelto</span>
        </div>
        <Escritorio {...ciclo} />
      </div>
      <div className="relative sm:hidden">
        <Movil {...ciclo} />
      </div>
    </div>
  );
}
