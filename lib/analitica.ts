import { site } from '@/lib/site.config';

/**
 * La analítica (Google Tag Manager → Google Analytics) solo funciona en la web
 * publicada (visaxai.es) y solo si hay un contenedor configurado en site.config.
 * En las vistas previas y en local no se carga ni se muestra el aviso de cookies.
 */
export const analiticaActiva = () => process.env.VERCEL_ENV === 'production' && Boolean(site.gtmId);
