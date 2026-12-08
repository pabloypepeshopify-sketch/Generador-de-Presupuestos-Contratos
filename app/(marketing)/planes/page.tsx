import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { Planes } from '@/components/sections/Planes';
import { MesPrueba } from '@/components/sections/MesPrueba';

export const metadata: Metadata = {
  title: 'Planes y precios',
  description:
    'Planes Esencial, Profesional y Premium: una cuota mensual, todo incluido y sin permanencia. Primer mes de prueba sin coste.',
  alternates: { canonical: '/planes' },
};

export default function PlanesPage() {
  return (
    <Pagina>
      <Planes principal />
      <MesPrueba />
    </Pagina>
  );
}
