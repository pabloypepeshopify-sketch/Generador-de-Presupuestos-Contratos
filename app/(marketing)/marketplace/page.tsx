import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { Marketplace } from '@/components/sections/Marketplace';

export const metadata: Metadata = {
  title: 'Marketplace',
  description: 'Productos de software listos para tu empresa, además de nuestros planes mensuales. Próximamente: software para inmobiliarias.',
  alternates: { canonical: '/marketplace' },
};

export default function MarketplacePage() {
  return (
    <Pagina>
      <Marketplace principal />
    </Pagina>
  );
}
