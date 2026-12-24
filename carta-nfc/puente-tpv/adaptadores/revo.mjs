// Revo XEF (TPV en la nube). BORRADOR: escrito con su documentación pública (api.revo.works) y probado contra una
// imitación. Para probarlo de verdad, Revo tiene que darnos un token de integrador (formulario en api.revo.works).
// "tpv" en config.json: { usuario, token, tokenIntegrador }   usuario y token los da el bar desde su Revo
import { ErrorTpv, pedirJson } from './base.mjs';

const lista = (d) => (Array.isArray(d) ? d : d && Array.isArray(d.data) ? d.data : null);

export function crear(tpv) {
  const url = (tpv.url || 'https://revoxef.works').replace(/\/$/, '');
  const cabeceras = { tenant: tpv.usuario, Authorization: 'Bearer ' + tpv.token, 'client-token': tpv.tokenIntegrador };

  async function pedir(ruta, opciones = {}) {
    if (!tpv.usuario || !tpv.token || !tpv.tokenIntegrador) throw new ErrorTpv('falta_configurar', { definitivo: true });
    const { estado, datos } = await pedirJson(url + ruta, { cabeceras, ...opciones });
    if (estado >= 200 && estado < 300 && datos) return datos;
    if (estado === 404 && opciones.vacio) return null;
    if (estado === 401 || estado === 403) throw new ErrorTpv('sin_permiso', { definitivo: true });
    if (estado === 429) throw new ErrorTpv('demasiadas_peticiones');
    if (estado >= 400 && estado < 500) throw new ErrorTpv(`rechazado: ${(datos && (datos.error || datos.message)) || estado}`, { definitivo: true });
    throw new ErrorTpv('respuesta_rara', { dudoso: opciones.metodo === 'POST' });
  }

  return {
    async catalogo() {
      const articulos = [];
      for (let n = 1; ; n++) {
        const pagina = lista(await pedir(`/api/external/v2/catalog/items?pagination=200&page=${n}`));
        if (!pagina) throw new ErrorTpv('respuesta_rara');
        // Solo artículos normales (0): menús (1), formatos de venta (4) y peso necesitan elegir algo más.
        articulos.push(...pagina.filter((a) => Number(a.type) === 0 && Number(a.active ?? 1) && !Number(a.usesWeight || 0)));
        if (!pagina.length) break;
      }
      const mesas = lista(await pedir('/api/loyalty/tables'));
      if (!mesas) throw new ErrorTpv('respuesta_rara');
      return {
        articulos: articulos.map((a) => ({ id: String(a.id), nombre: a.name, precio: Number(a.price) })),
        mesas: mesas.map((m) => ({ id: String(m.id), nombre: m.name })),
      };
    },

    // La documentación no dice si nuestra referencia (extraId) se conserva cuando el pedido se junta con una mesa abierta.
    // Hasta comprobarlo: si la mesa está abierta y no aparece, no se reenvía; sale en rojo para que lo miren en el TPV.
    async buscar(ref, p) {
      const abierto = await pedir(`/api/loyalty/tables/${encodeURIComponent(p.mesa.id)}/order`, { vacio: true });
      if (!abierto) return null;
      if (JSON.stringify(abierto).includes(ref)) return (abierto.order || abierto).id ?? ref;
      throw new ErrorTpv('mirar_en_el_tpv', { definitivo: true, dudoso: true });
    },

    async enviar(p) {
      const total = p.lineas.reduce((s, l) => s + Math.round(Number(l.precio) * 100) * l.cantidad, 0) / 100;
      const r = await pedir('/api/loyalty/orders', { metodo: 'POST', cuerpo: { order: {
        table_id: Number(p.mesa.id), total, extraId: p.ref, ...(p.nota && { notes: p.nota }),
        contents: p.lineas.map((l) => ({
          item_id: Number(l.articulo_id), itemPrice: Number(l.precio), quantity: l.cantidad,
          // Las líneas no tienen nota: va como modificador libre a 0 €, que sí está documentado.
          ...(l.nota && { modifiers: [{ name: l.nota, price: 0 }] }),
        })),
      } } });
      if (!r.order_id) throw new ErrorTpv('respuesta_rara', { dudoso: true });
      return r.order_id;
    },
  };
}
