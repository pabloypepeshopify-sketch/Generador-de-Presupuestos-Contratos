import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { ProductoCard } from '@/components/sections/Marketplace';
import { marketplaceTextos as T, productos } from '@/content/marketplace';
import { rutas } from '@/lib/nav';

/** Portada: adelanto del marketplace con el primer producto */
export function MarketplaceDestacado() {
  const producto = productos[0];
  if (!producto) return null;
  return (
    <section id="marketplace-destacado" aria-labelledby="marketplace-destacado-title" className="section pt-0">
      <div className="container-x">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading id="marketplace-destacado-title" eyebrow={`Nuevo · ${T.eyebrow}`} title={T.title} accent={T.accent} size="md" />
          <Button href={rutas.marketplace} variant="secondary" className="shrink-0 self-start md:self-end">
            Ver marketplace <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <div className="mt-10">
          <ProductoCard producto={producto} destacado />
        </div>
      </div>
    </section>
  );
}
