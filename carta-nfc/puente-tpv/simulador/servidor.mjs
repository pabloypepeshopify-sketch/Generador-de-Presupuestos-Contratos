// TPV de mentira para montar y enseñar la conexión sin tener ninguno real. Pantalla: http://localhost:8990
// A propósito NO evita duplicados: si le llega dos veces el mismo pedido, lo apunta dos veces (el caso peor).
// Botones de fallo: rechaza · apagado (corta sin apuntar) · sin respuesta (apunta el pedido pero no contesta).
import http from 'node:http';
import fs from 'node:fs';

const PORT = Number(process.env.PORT || 8990);
const MODOS = ['ok', 'rechaza', 'apagado', 'sin_respuesta'];
// Carta y mesas del TPV: JSON { articulos, mesas } en la ruta CATALOGO, o esta de muestra.
const catalogo = process.env.CATALOGO ? JSON.parse(fs.readFileSync(process.env.CATALOGO, 'utf8')) : {
  articulos: [['1', 'CAÑA', 1.5], ['2', 'REFRESCO', 2.2], ['3', 'ENSALADILLA RUSA TAPA', 3.9], ['4', 'SERRANITO', 7.5]]
    .map(([id, nombre, precio]) => ({ id, nombre, precio })),
  mesas: Array.from({ length: 10 }, (_, i) => ({ id: String(101 + i), nombre: `MESA ${i + 1}` })),
};
let modo = 'ok';
let comandas = [];
let n = 0;

const json = (res, estado, datos) => { res.writeHead(estado, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(datos)); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const ruta = `${req.method} ${url.pathname}`;
  let cuerpo = {};
  if (req.method === 'POST') {
    let t = '';
    for await (const c of req) t += c;
    try { cuerpo = JSON.parse(t || '{}'); } catch { return json(res, 400, { error: 'json' }); }
  }
  if (ruta === 'GET /') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(new URL('./pantalla.html', import.meta.url))); }
  if (ruta === 'GET /estado') return json(res, 200, { modo, comandas, catalogo });
  if (ruta === 'POST /modo') { if (MODOS.includes(cuerpo.modo)) modo = cuerpo.modo; return json(res, 200, { modo }); }
  if (ruta === 'POST /cobrar') { comandas = comandas.filter((c) => c.mesa !== cuerpo.mesa); return json(res, 200, { ok: true }); }

  // Lo que usa el adaptador
  if (!url.pathname.startsWith('/api/')) return json(res, 404, { error: 'no_existe' });
  if (modo === 'apagado') return req.socket.destroy();
  if (ruta === 'GET /api/catalogo') return json(res, 200, catalogo);
  if (ruta === 'GET /api/comandas') return json(res, 200, comandas.filter((c) => c.ref === url.searchParams.get('ref')));
  if (ruta === 'POST /api/comandas') {
    if (modo === 'rechaza') return json(res, 409, { error: 'caja cerrada' });
    const mesa = catalogo.mesas.find((m) => m.id === cuerpo.mesa);
    if (!mesa) return json(res, 422, { error: 'mesa desconocida' });
    const lineas = (cuerpo.lineas || []).map((l) => ({ ...l, nombre: (catalogo.articulos.find((a) => a.id === l.articulo) || {}).nombre }));
    if (!lineas.length || lineas.some((l) => !l.nombre)) return json(res, 422, { error: 'artículo desconocido' });
    const c = { id: `SIM-${++n}`, ref: cuerpo.ref, mesa: mesa.id, nota: cuerpo.nota, lineas, hora: new Date().toISOString() };
    comandas.push(c);
    if (modo === 'sin_respuesta') return req.socket.destroy();
    return json(res, 200, { id: c.id });
  }
  return json(res, 404, { error: 'no_existe' });
}).listen(PORT, '127.0.0.1', () => console.log(`TPV simulado: http://localhost:${PORT}`));
