// Adaptadores de TPV reales contra imitaciones hechas con la documentación pública de cada fabricante, y el puente con
// cortes de internet. No demuestra que funcionen con el TPV de verdad: solo que cumplimos lo documentado.
import http from 'node:http';
import { crearPuente } from '../puente-tpv/puente.mjs';
import { crear as crearLast } from '../puente-tpv/adaptadores/lastapp.mjs';
import { crear as crearRevo } from '../puente-tpv/adaptadores/revo.mjs';

const ok = (c, m) => { if (!c) throw new Error('FALLO: ' + m); console.log('  ✓ ' + m); };
const falla = async (f) => { try { await f(); } catch (e) { return e; } throw new Error('FALLO: tenía que dar error'); };
const servidores = [];
// manejar(req) → [estado, datos] · null = cortar la conexión sin contestar
async function servidor(manejar) {
  const s = http.createServer(async (req, res) => {
    let t = ''; for await (const x of req) t += x;
    const u = new URL(req.url, 'http://x');
    const r = manejar({ m: req.method, ruta: u.pathname, q: Object.fromEntries(u.searchParams), h: req.headers, d: t ? JSON.parse(t) : null });
    if (!r) return req.socket.destroy();
    res.writeHead(r[0], { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r[1]));
  });
  await new Promise((si) => s.listen(0, '127.0.0.1', si));
  servidores.push(s);
  return `http://127.0.0.1:${s.address().port}`;
}
const pedido = (x = {}) => ({ ref: '11111111-1111-4111-8111-111111111111', numero: 7, nota: null, comprobar: false, mesa: { id: '5', nombre: 'Mesa 5' },
  lineas: [{ articulo_id: '1', nombre: 'Caña', precio: 1.15, cantidad: 3, nota: 'muy fría' }, { articulo_id: '2', nombre: 'Tapa', precio: 3.9, cantidad: 1, nota: null }], ...x });

try {
  console.log('LAST.APP');
  {
    const tabs = []; let modo = 'ok', posts = 0;
    const url = await servidor(({ m, ruta, q, h, d }) => {
      if (h.authorization !== 'Bearer tk' || h.locationid !== 'loc') return [401, { message: 'no' }];
      if (ruta === '/locations/loc') return [200, { id: 'loc', defaultPosCatalogId: 'cat', brands: [{ id: 'marca' }] }];
      if (ruta === '/catalogs/cat') return [200, { modifierGroups: [{ id: 'punto', min: 1 }, { id: 'extra', min: 0 }], categories: [
        { products: [{ id: '1', name: 'Caña', type: 'PRODUCT', price: 115, modifierGroups: [] }, { id: '2', name: 'Tapa', type: 'PRODUCT', price: 390, modifierGroups: ['extra'] }] },
        { products: [{ id: '1', name: 'Caña', type: 'PRODUCT', price: 115 }, { id: '3', name: 'Solomillo', type: 'PRODUCT', price: 1800, modifierGroups: ['punto'] }, { id: '4', name: 'Menú', type: 'COMBO', price: 1200 }] }] }];
      if (ruta === '/floorplans') return [200, [{ name: 'Salón', tables: [{ id: '5', name: '5' }] }, { name: 'Terraza', tables: [{ id: '6', name: '5' }] }]];
      if (ruta === '/tabs' && m === 'GET') {
        if (!q.startDate || !q.endDate || Number(q.limit) > 100) return [400, {}];
        return [200, tabs.filter((t) => (!q.tableId || t.mesa === q.tableId) && (q.open !== 'true' || t.abierta))
          .slice(Number(q.offset), Number(q.offset) + 5).map(({ id }) => ({ id }))];  // páginas más cortas que lo pedido, a propósito
      }
      if (m === 'GET') return [200, tabs.find((t) => ruta === '/tabs/' + t.id)];
      posts++;
      if (modo === 'rechaza') return [400, { message: 'producto desconocido' }];
      if (modo === 'lleno') return [429, {}];
      let t;
      if (ruta === '/tabs') {
        if (!d.brandId || !d.code || !d.source || !d.products) return [400, { message: 'faltan datos' }];
        t = { id: 't' + (tabs.length + 1), mesa: d.tableId, abierta: true, nota: d.notes, products: [...d.products] }; tabs.push(t);
      } else { t = tabs.find((x) => ruta === `/tabs/${x.id}/products`); t.products.push(...d); }
      return modo === 'mudo' ? null : [201, t];
    });
    const tpv = crearLast({ url, token: 'tk', locationId: 'loc' });
    const c = await tpv.catalogo();
    ok(c.articulos.map((a) => a.nombre + a.precio).join() === 'Caña1.15,Tapa3.9', 'catálogo en euros, sin repetidos, sin menús ni platos que obligan a elegir');
    ok(c.mesas.map((x) => x.nombre).join() === '5 (Salón),5 (Terraza)', 'mesas con su zona: no se confunden dos "5"');
    for (let i = 0; i < 12; i++) tabs.push({ id: 'x' + i, mesa: 'otra' + i, abierta: true, products: [] });
    const id = await tpv.enviar(pedido({ nota: 'alérgico al gluten' }));
    const t = tabs.find((x) => x.id === id);
    ok(t.mesa === '5' && t.nota === 'alérgico al gluten' && t.products[0].price === 115 && t.products[0].quantity === 3 && t.products[0].comments === 'muy fría', 'mesa cerrada: abre cuenta, con céntimos exactos y notas');
    const p2 = pedido({ ref: '22222222-2222-4222-8222-222222222222', nota: 'todo junto' });
    ok(await tpv.enviar(p2) === id && t.products.length === 4 && t.products[2].comments === 'muy fría · todo junto', 'mesa abierta: se añade a la misma cuenta sin perder la nota');
    t.mesa = '99';
    ok(await tpv.buscar(p2.ref, p2) === id, 'lo encuentra aunque hayan cambiado al cliente de mesa y haya varias páginas');
    ok(await tpv.buscar('no-esta', p2) === null, 'uno que no ha entrado: no lo encuentra');
    modo = 'mudo';
    const p3 = pedido({ ref: '33333333-3333-4333-8333-333333333333', mesa: { id: '6', nombre: 'Mesa 6' } });
    ok((await falla(() => tpv.enviar(p3))).dudoso, 'entra pero no contesta: dudoso');
    modo = 'ok'; ok(await tpv.buscar(p3.ref, p3) !== null, '…y al comprobar aparece: no se duplica');
    modo = 'rechaza'; let e = await falla(() => tpv.enviar(pedido()));
    ok(e.definitivo && !e.dudoso && e.message.includes('producto desconocido'), 'rechazo: definitivo y con el motivo');
    modo = 'lleno'; e = await falla(() => tpv.enviar(pedido())); ok(!e.definitivo && !e.dudoso, 'límite de peticiones: se reintenta');
    const antes = posts;
    ok((await falla(() => crearLast({ url, token: 'mal', locationId: 'loc' }).enviar(pedido()))).message === 'sin_permiso' && posts === antes, 'token malo: no manda nada');
  }

  console.log('REVO');
  {
    const mesas = {}; let modo = 'ok', ultimo = null;
    const url = await servidor(({ m, ruta, q, h, d }) => {
      if (h.tenant !== 'bar' || h.authorization !== 'Bearer tk' || h['client-token'] !== 'int') return [401, {}];
      if (ruta === '/api/external/v2/catalog/items') return [200, { current_page: Number(q.page), data: { 1: [
        { id: 1, name: 'Caña', price: '1.15', type: 0, active: 1 }, { id: 9, name: 'Vieja', price: '1', type: 0, active: 0 }, { id: 8, name: 'Menú', price: '12', type: 1 }],
      2: [{ id: 2, name: 'Tapa', price: '3.90', type: '0' }, { id: 7, name: 'Gambas', price: '60', type: 0, usesWeight: 1 }] }[q.page] || [] }];
      if (ruta === '/api/loyalty/tables') return [200, [{ id: 5, name: 'Mesa 5' }]];
      const mesa = ruta.match(/^\/api\/loyalty\/tables\/(\d+)\/order$/);
      if (mesa) return mesas[mesa[1]] ? [200, mesas[mesa[1]]] : [404, {}];
      if (m === 'POST' && ruta === '/api/loyalty/orders') {
        const suma = d.order.contents.reduce((s, l) => s + Math.round(l.itemPrice * 100) * l.quantity, 0);
        if (Math.round(d.order.total * 100) !== suma) return [422, { error: 'total' }];
        ultimo = d.order; mesas[d.order.table_id] ||= { id: 40, extraId: d.order.extraId };
        return modo === 'mudo' ? null : [200, { order_id: 40 }];
      }
      return [404, {}];
    });
    const tpv = crearRevo({ url, usuario: 'bar', token: 'tk', tokenIntegrador: 'int' });
    const c = await tpv.catalogo();
    ok(c.articulos.map((a) => a.nombre + a.precio).join() === 'Caña1.15,Tapa3.9' && c.mesas[0].id === '5', 'catálogo paginado: solo artículos normales y activos');
    ok(await tpv.enviar(pedido({ nota: 'sin prisa' })) === 40 && ultimo.total === 7.35 && ultimo.table_id === 5 && ultimo.notes === 'sin prisa', 'pedido con mesa, nota y total exacto');
    ok(ultimo.contents[0].modifiers[0].name === 'muy fría' && ultimo.contents[0].modifiers[0].price === 0, 'la nota de un plato va como modificador a 0 €');
    ok(await tpv.buscar(pedido().ref, pedido()) === 40, 'comprobar: lo encuentra por nuestra referencia');
    const e = await falla(() => tpv.buscar('otra-ref', pedido()));
    ok(e.dudoso && e.definitivo && e.message === 'mirar_en_el_tpv', 'mesa abierta y sin rastro: rojo para mirarlo, nunca reenvía a ciegas');
    ok(await tpv.buscar('otra-ref', pedido({ mesa: { id: '6' } })) === null, 'mesa sin abrir: no ha entrado, se puede enviar');
    modo = 'mudo'; ok((await falla(() => tpv.enviar(pedido()))).dudoso, 'entra pero no contesta: dudoso');
  }

  console.log('PUENTE CON CORTES DE INTERNET (300 pedidos)');
  {
    // Servidor de mentira con las mismas reglas que carta_tpv_puente: un pedido cada vez; si se queda a medias, vuelve "comprobar".
    const cola = Array.from({ length: 300 }, (_, i) => ({ ref: 'r' + i, estado: 'pendiente', comprobar: false }));
    const dentro = new Map(); let n = 0, cortes = 0, semilla = 7;
    const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
    const url = await servidor(({ d }) => {
      if (azar() < 0.15) { cortes++; return null; }                      // cae antes de llegar
      const x = d.p_datos; const q = cola.find((p) => p.ref === x.ref); let r = { ok: true };
      if (d.p_accion === 'pendientes') {
        const p = cola.find((y) => y.estado !== 'ok');
        if (p) { if (p.estado === 'enviando') p.comprobar = true; p.estado = 'enviando'; }
        r = { tipo: 'falso', activo: true, pedido: p && pedido({ ref: p.ref, numero: ++n, comprobar: p.comprobar }) };
      } else if (d.p_accion === 'confirmar') q.estado = 'ok';
      else if (q.estado === 'enviando') { q.estado = 'pendiente'; q.comprobar = x.dudoso; }
      if (azar() < 0.15) { cortes++; return null; }                      // llega, pero se pierde la respuesta
      return [200, r];
    });
    const { ErrorTpv } = await import('../puente-tpv/adaptadores/base.mjs');
    const falso = { crear: () => ({
      buscar: async (ref) => (dentro.has(ref) ? ref : null),
      enviar: async (p) => {
        if (azar() < 0.1) throw new ErrorTpv('tpv_apagado');
        dentro.set(p.ref, (dentro.get(p.ref) || 0) + 1);
        if (azar() < 0.1) throw new ErrorTpv('sin_respuesta', { dudoso: true });
        return p.ref;
      } }) };
    const verdad = console.log; console.log = () => {};
    const nuevo = () => crearPuente({ supabaseUrl: url, supabaseKey: 'sb_x', token: 't' }, { cargar: async () => falso });
    let puente = nuevo(), reinicios = 0;
    try {
      for (let v = 0; v < 5000 && cola.some((p) => p.estado !== 'ok'); v++) {
        try { await puente.vuelta(); } catch { if (azar() < 0.2) { puente = nuevo(); reinicios++; } }  // a veces, además, se reinicia el PC
      }
    } finally { console.log = verdad; }
    ok(cola.every((p) => p.estado === 'ok') && dentro.size === 300, `entran los 300 (${cortes} cortes, ${reinicios} reinicios del puente)`);
    ok([...dentro.values()].every((v) => v === 1), 'ninguno duplicado');
  }
  console.log('\nTODO OK');
} catch (e) { console.error(e); process.exitCode = 1; } finally { for (const s of servidores) { s.closeAllConnections(); s.close(); } }
