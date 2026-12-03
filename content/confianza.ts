/**
 * Bloques de confianza PREPARADOS Y OCULTOS.
 * No inventes nada: rellénalos solo con clientes reales y con su permiso,
 * y después pon mostrar: true.
 */

/** «Confían en nosotros»: logos de clientes (archivos en /public/clientes) */
export type LogoCliente = { name: string; src: string; url?: string };

export const clientes = {
  mostrar: false,
  logos: [] as LogoCliente[],
};

/** Casos de éxito: problema → qué hicimos → resultado */
export type Caso = {
  empresa: string;
  sector: string;
  problema: string;
  hicimos: string;
  resultado: string;
};

export const casos = {
  mostrar: false,
  items: [] as Caso[],
};
