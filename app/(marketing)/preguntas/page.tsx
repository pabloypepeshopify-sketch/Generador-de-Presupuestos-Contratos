import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { FAQ } from '@/components/sections/FAQ';

export const metadata: Metadata = {
  title: 'Preguntas frecuentes',
  description: 'Diagnóstico gratuito, mes de prueba, permanencia, precios, seguridad de tus datos y zona de trabajo.',
  alternates: { canonical: '/preguntas' },
};

export default function PreguntasPage() {
  return (
    <Pagina>
      <FAQ principal />
    </Pagina>
  );
}
