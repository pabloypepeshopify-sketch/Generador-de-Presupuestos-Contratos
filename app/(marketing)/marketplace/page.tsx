import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { Marketplace } from '@/components/sections/Marketplace';

export const metadata: Metadata = {
  title: 'Marketplace',
  description: 'Programas propios listos para tu empresa, además de nuestros planes mensuales. VISAX ERP: el software de gestión para intermediarios hipotecarios.',
  alternates: { canonical: '/marketplace' },
};

export default function MarketplacePage() {
  return (
    <Pagina>
      <Marketplace principal />
    </Pagina>
  );
}
