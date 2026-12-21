// Adaptador del TPV simulado (../simulador/servidor.mjs). Sirve de plantilla para los de verdad.
import { ErrorTpv, pedirJson } from './base.mjs';

export function crear(tpv) {
  const url = (tpv.url || 'http://127.0.0.1:8990').replace(/\/$/, '');
  return {
    async catalogo() {
      const { estado, datos } = await pedirJson(url + '/api/catalogo');
      if (estado !== 200 || !datos) throw new ErrorTpv('respuesta_rara');
      return datos;
    },
    async buscar(ref) {
      const { estado, datos } = await pedirJson(`${url}/api/comandas?ref=${encodeURIComponent(ref)}`);
      if (estado !== 200 || !Array.isArray(datos)) throw new ErrorTpv('respuesta_rara');
      return datos.length ? datos[0].id : null;
    },
    async enviar(p) {
      const { estado, datos } = await pedirJson(url + '/api/comandas', {
        metodo: 'POST',
        cuerpo: {
          ref: p.ref, mesa: p.mesa.id, nota: p.nota,
          lineas: p.lineas.map((l) => ({ articulo: l.articulo_id, cantidad: l.cantidad, precio: l.precio, nota: l.nota })),
        },
      });
      if (estado === 200 && datos && datos.id) return datos.id;
      if (estado >= 400 && estado < 500) throw new ErrorTpv(`rechazado: ${(datos && datos.error) || estado}`, { definitivo: estado === 422 });
      throw new ErrorTpv('respuesta_rara', { dudoso: true });
    },
  };
}
