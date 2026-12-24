// Last.app (TPV en la nube). BORRADOR: escrito con su documentación pública (developers.last.app, API v2) y probado
// contra una imitación. Falta probarlo con el local de pruebas gratuito de su portal de desarrolladores.
// "tpv" en config.json: { token, locationId, brandId?, catalogoId? }
import { ErrorTpv, pedirJson } from './base.mjs';

const centimos = (euros) => Math.round(Number(euros) * 100);
const DIA = 24 * 3600 * 1000;

export function crear(tpv) {
  const url = (tpv.url || 'https://api.last.app/v2').replace(/\/$/, '');
  const cabeceras = { Authorization: 'Bearer ' + tpv.token, locationID: tpv.locationId };

  async function pedir(ruta, opciones = {}) {
    if (!tpv.token || !tpv.locationId) throw new ErrorTpv('falta_configurar', { definitivo: true });
    const { estado, datos } = await pedirJson(url + ruta, { cabeceras, ...opciones });
    if (estado >= 200 && estado < 300 && datos) return datos;
    if (estado === 401 || estado === 403) throw new ErrorTpv('sin_permiso', { definitivo: true });
    if (estado === 429) throw new ErrorTpv('demasiadas_peticiones');
    if (estado >= 400 && estado < 500) throw new ErrorTpv(`rechazado: ${(datos && (datos.message || datos.error)) || estado}`, { definitivo: true });
    throw new ErrorTpv('respuesta_rara', { dudoso: opciones.metodo === 'POST' });
  }

  // Cuentas ("tabs") de las últimas 24 h. Se pagina hasta una página vacía: dar por buena una lista corta duplicaría pedidos.
  async function cuentas(filtro) {
    const todas = [];
    const fechas = { startDate: new Date(Date.now() - DIA).toISOString(), endDate: new Date(Date.now() + 60000).toISOString() };
    for (;;) {
      const q = new URLSearchParams({ locationId: tpv.locationId, ...fechas, limit: 100, offset: todas.length, ...filtro });
      const pagina = await pedir('/tabs?' + q);
      if (!Array.isArray(pagina)) throw new ErrorTpv('respuesta_rara');
      if (!pagina.length) return todas;
      todas.push(...pagina);
    }
  }

  return {
    async catalogo() {
      const local = await pedir('/locations/' + tpv.locationId);
      const carta = await pedir('/catalogs/' + (tpv.catalogoId || local.defaultPosCatalogId));
      const planos = await pedir('/floorplans?' + new URLSearchParams({ locationId: tpv.locationId }));
      // Fuera los menús y lo que obliga a elegir (punto de la carne…): la carta no manda esa elección.
      const obliga = new Set((carta.modifierGroups || []).filter((g) => g.min > 0).map((g) => g.id));
      const articulos = new Map();
      for (const c of carta.categories || []) for (const p of c.products || []) {
        if (p.type === 'PRODUCT' && !(p.modifierGroups || []).some((g) => obliga.has(g))) {
          articulos.set(p.id, { id: p.id, nombre: p.name, precio: p.price / 100 });
        }
      }
      return {
        articulos: [...articulos.values()],
        mesas: planos.flatMap((s) => (s.tables || []).map((m) => ({ id: m.id, nombre: planos.length > 1 ? `${m.name} (${s.name})` : m.name }))),
      };
    },

    // Nuestra referencia va en cada línea (externalId): en una mesa ya abierta es lo único que queda del pedido.
    // Se mira la mesa y también las demás cuentas abiertas, por si han cambiado al cliente de mesa.
    async buscar(ref, p) {
      const ids = new Set([...await cuentas({ tableId: p.mesa.id }), ...await cuentas({ open: true })].map((c) => c.id));
      for (const id of ids) {
        const cuenta = await pedir('/tabs/' + id);
        if ((cuenta.products || []).some((l) => l.externalId === ref)) return id;
      }
      return null;
    },

    async enviar(p) {
      const products = p.lineas.map((l) => ({
        type: 'PRODUCT', id: l.articulo_id, name: l.nombre, quantity: l.cantidad, price: centimos(l.precio),
        externalId: p.ref, ...(l.nota && { comments: l.nota }),
      }));
      const [abierta] = await cuentas({ tableId: p.mesa.id, open: true });
      if (abierta) {
        // Al añadir a una cuenta no hay nota general: va con la primera línea.
        if (p.nota) products[0].comments = [products[0].comments, p.nota].filter(Boolean).join(' · ');
        await pedir(`/tabs/${abierta.id}/products`, { metodo: 'POST', cuerpo: products });
        return abierta.id;
      }
      let marca = tpv.brandId;
      if (!marca) {
        const { brands = [] } = await pedir('/locations/' + tpv.locationId);
        if (brands.length !== 1) throw new ErrorTpv('falta_marca', { definitivo: true });
        marca = brands[0].id;
      }
      const nueva = await pedir('/tabs', { metodo: 'POST', cuerpo: {
        brandId: marca, tableId: p.mesa.id, source: 'VISAX', code: String(p.numero), externalId: p.ref, products, ...(p.nota && { notes: p.nota }),
      } });
      if (!nueva.id) throw new ErrorTpv('respuesta_rara', { dudoso: true });
      return nueva.id;
    },
  };
}
