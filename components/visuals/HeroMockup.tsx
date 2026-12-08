'use client';

import { motion } from 'framer-motion';
import { CalendarDays, Check, FileText, Mail, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Etiqueta del servicio que está trabajando en cada tarjeta */
function Etiqueta({ children }: { children: React.ReactNode }) {
  return (
    <span className="absolute -bottom-2.5 left-4 whitespace-nowrap rounded-full border border-brand-blue/40 bg-bg-raise px-2.5 py-0.5 font-mono text-[10px] text-accent">
      {children}
    </span>
  );
}

function Tarjeta({ children, className, i }: { children: React.ReactNode; className?: string; i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE, delay: 0.35 + i * 0.12 }}
      className={cn('relative rounded-2xl border border-white/10 bg-white/[0.035] p-4 pb-5', className)}
    >
      {children}
    </motion.div>
  );
}

function Cabecera({ icon: Icono, titulo, extra }: { icon: typeof Mail; titulo: string; extra?: string }) {
  return (
    <p className="mb-3 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
      <span className="flex items-center gap-1.5">
        <Icono className="h-3.5 w-3.5" /> {titulo}
      </span>
      {extra && <span className="normal-case tracking-normal">{extra}</span>}
    </p>
  );
}

/**
 * Maqueta del día a día de una empresa con VISAX: un asistente contesta por
 * WhatsApp, una factura se pasa sola a contabilidad, la agenda avisa y el
 * presupuesto sale enviado. Datos ficticios, solo ilustrativos.
 */
export function HeroMockup() {
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-8 rounded-[48px] bg-[radial-gradient(60%_60%_at_60%_40%,rgba(63,125,251,0.22),transparent_70%)]" />
      <div className="relative overflow-hidden rounded-card-lg border border-white/10 bg-bg-soft/90 shadow-card backdrop-blur">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <span className="flex items-center gap-2 text-xs text-ink-soft">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.5)]" /> Tu empresa · hoy
          </span>
          <span className="font-mono text-[10px] text-ink-faint">Jue 09:41</span>
        </div>

        <div className="grid gap-4 p-4 sm:grid-cols-2 sm:gap-5 sm:p-5">
          <Tarjeta i={0}>
            <Cabecera icon={MessageCircle} titulo="WhatsApp" extra="ahora" />
            <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white/[0.07] px-3 py-2 text-[13px] leading-snug">
              ¿Tenéis hueco el jueves por la tarde?
            </p>
            <p className="ml-auto mt-2 max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-blue/80 px-3 py-2 text-[13px] leading-snug text-white">
              Sí, a las 17:30. ¿Te la reservo?
            </p>
            <Etiqueta>Asistente de WhatsApp</Etiqueta>
          </Tarjeta>

          <Tarjeta i={1}>
            <Cabecera icon={Mail} titulo="Correo" extra="Factura 0342.pdf" />
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
              <dt className="text-ink-faint">Proveedor</dt>
              <dd className="text-right">Distribuciones Sur</dd>
              <dt className="text-ink-faint">Importe</dt>
              <dd className="text-right">412,60 €</dd>
            </dl>
            <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-emerald-300">
              <Check className="h-3.5 w-3.5" /> Pasada a contabilidad
            </p>
            <Etiqueta>Lectura de facturas</Etiqueta>
          </Tarjeta>

          <Tarjeta i={2} className="hidden sm:block">
            <Cabecera icon={CalendarDays} titulo="Agenda" />
            <ul className="flex flex-col gap-1.5 text-[12px]">
              {[
                ['Jue 17:30', 'Revisión anual', 'Confirmada'],
                ['Vie 10:00', 'Visita en obra', 'Aviso enviado'],
              ].map(([h, t, e]) => (
                <li key={h} className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-ink-faint">{h}</span>
                    <span className="text-[11px] text-accent">{e}</span>
                  </span>
                  <span className="block truncate text-ink">{t}</span>
                </li>
              ))}
            </ul>
            <Etiqueta>Recordatorios automáticos</Etiqueta>
          </Tarjeta>

          <Tarjeta i={3} className="hidden sm:block">
            <Cabecera icon={FileText} titulo="Presupuesto" extra="P-118" />
            <p className="text-[13px] font-medium">Reforma de baño · Calle Ancha</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.span
                className="block h-full rounded-full bg-brand"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 1.4, ease: EASE, delay: 1 }}
              />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-emerald-300">
              <Check className="h-3.5 w-3.5" /> Enviado al cliente
            </p>
            <Etiqueta>Presupuesto automático</Etiqueta>
          </Tarjeta>
        </div>
      </div>
    </div>
  );
}
