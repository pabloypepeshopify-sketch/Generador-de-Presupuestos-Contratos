import type { MetadataRoute } from 'next';
import { site } from '@/lib/site.config';
import { rutas } from '@/lib/nav';
import { productos } from '@/content/marketplace';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pagina = (ruta: string, priority: number, changeFrequency: 'monthly' | 'yearly' = 'monthly') => ({
    url: `${site.url}${ruta === '/' ? '' : ruta}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    pagina(rutas.inicio, 1),
    pagina(rutas.queHacemos, 0.9),
    pagina(rutas.planes, 0.9),
    pagina(rutas.marketplace, 0.8),
    ...productos.map((p) => pagina(`${rutas.marketplace}/${p.slug}`, 0.7)),
    pagina(rutas.sectores, 0.7),
    pagina(rutas.preguntas, 0.6),
    pagina(rutas.contacto, 0.8),
    pagina('/aviso-legal', 0.2, 'yearly'),
    pagina('/privacidad', 0.2, 'yearly'),
    pagina('/cookies', 0.2, 'yearly'),
  ];
}
