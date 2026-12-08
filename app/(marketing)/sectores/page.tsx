import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { Sectores } from '@/components/sections/Sectores';

export const metadata: Metadata = {
  title: 'Sectores',
  description:
    'Ejemplos de lo que la tecnología puede hacer en inmobiliarias, gestorías, clínicas, comercios, construcción y restauración.',
  alternates: { canonical: '/sectores' },
};

export default function SectoresPage() {
  return (
    <Pagina>
      <Sectores principal />
    </Pagina>
  );
}
