// Puente VISAX ↔ TPV. Corre en el ordenador del bar: pregunta al servidor si hay pedidos y los mete en el TPV.
// Solo hace conexiones de salida (no abre puertos). Sin dependencias: Node 18 o superior.
//   node puente.mjs [config.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ErrorTpv } from './adaptadores/base.mjs';

const CADA_MS = 2500;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...x) => console.log(new Date().toLocaleTimeString('es-ES'), ...x);

export function crearPuente(cfg, { cargar = (tipo) => import(`./adaptadores/${tipo}.mjs`) } = {}) {
  const adaptadores = new Map();
  const porAvisar = [];  // resultados que aún no se han podido decir al servidor (se cayó internet)

  async function rpc(accion, datos) {
    const headers = { 'Content-Type': 'application/json', apikey: cfg.supabaseKey };
    if (!cfg.supabaseKey.startsWith('sb_')) headers.Authorization = 'Bearer ' + cfg.supabaseKey;
    const res = await fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/carta_tpv_puente', {
      method: 'POST', headers, signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ p_token: cfg.token, p_accion: accion, p_datos: datos || {} }),
    });
    const r = await res.json();
    if (!res.ok) throw Object.assign(new Error(r.message || 'error'), { delServidor: res.status < 500 });
    return r;
  }

  async function adaptador(tipo) {
    if (!/^[a-z0-9_]+$/.test(tipo) || tipo === 'base') throw new ErrorTpv('tpv_desconocido', { definitivo: true });
    if (!adaptadores.has(tipo)) {
      let mod;
      try { mod = await cargar(tipo); } catch { throw new ErrorTpv('tpv_desconocido', { definitivo: true }); }
      adaptadores.set(tipo, mod.crear(cfg.tpv || {}));
    }
    return adaptadores.get(tipo);
  }

  async function avisar() {
    while (porAvisar.length) {
      try { await rpc(...porAvisar[0]); }
      catch (e) { if (!e.delServidor) throw e; log('el servidor no acepta el aviso:', e.message); }
      porAvisar.shift();
    }
  }

  async function meter(tipo, p) {
    let ref = null;
    let previo = p.comprobar;  // un intento anterior pudo entrar: hasta comprobarlo, sigue la duda
    try {
      const tpv = await adaptador(tipo);
      if (p.comprobar) { ref = await tpv.buscar(p.ref, p); previo = false; }
      if (ref === null) ref = await tpv.enviar(p);
      log(`✓ #${p.numero} ${p.mesa.nombre} → TPV ${ref}`);
      return ['confirmar', { ref: p.ref, tpv_ref: String(ref) }];
    } catch (e) {
      const dudoso = previo || !(e instanceof ErrorTpv) || e.dudoso;
      log(`✗ #${p.numero} ${p.mesa.nombre}: ${e.message}`);
      return ['error', { ref: p.ref, error: e instanceof ErrorTpv ? e.message : 'fallo_puente', definitivo: !!e.definitivo, dudoso }];
    }
  }

  // Una vuelta: primero lo que quedó por avisar; luego, pedidos de uno en uno hasta que no haya más.
  async function vuelta() {
    await avisar();
    for (;;) {
      const r = await rpc('pendientes');
      if (r.sincronizar) {
        try { porAvisar.push(['catalogo', await (await adaptador(r.tipo)).catalogo()]); log('artículos y mesas del TPV leídos'); }
        catch (e) { porAvisar.push(['catalogo', { error: e instanceof ErrorTpv ? e.message : 'fallo_puente' }]); log('TPV:', e.message); }
      }
      if (r.pedido) porAvisar.push(await meter(r.tipo, r.pedido));
      await avisar();
      if (!r.pedido) return;
    }
  }

  return { vuelta };
}

async function principal() {
  const archivo = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'config.json'));
  const cfg = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  for (const k of ['supabaseUrl', 'supabaseKey', 'token']) if (!cfg[k]) throw new Error(`Falta "${k}" en ${archivo}`);
  const puente = crearPuente(cfg);
  log('Puente en marcha');
  let fallos = 0;
  for (;;) {
    try {
      await puente.vuelta();
      if (fallos) log('conexión recuperada');
      fallos = 0;
    } catch (e) {
      if (!fallos++) log(e.message === 'token_no_valido' ? 'TOKEN NO VÁLIDO: genera otro en Gestión → Conexión TPV' : `sin conexión con el servidor (${e.message})`);
    }
    await esperar(Math.min(15000, CADA_MS * (fallos + 1)));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  principal().catch((e) => { console.error(e.message); process.exit(1); });
}
