import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { Diagnostico } from '@/components/sections/Diagnostico';
import { Visita } from '@/components/sections/Visita';

export const metadata: Metadata = {
  title: 'Contacto y diagnóstico gratuito',
  description:
    'Solicita tu diagnóstico gratuito o reserva una visita a tu negocio en Cádiz y Sevilla. Te llamamos en menos de 24 h laborables.',
  alternates: { canonical: '/contacto' },
};

export default function ContactoPage() {
  return (
    <Pagina>
      <Diagnostico principal />
      <Visita />
    </Pagina>
  );
}
