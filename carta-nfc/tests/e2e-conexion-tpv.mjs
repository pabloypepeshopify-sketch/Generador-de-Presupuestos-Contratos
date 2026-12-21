// E2E de la conexión con el TPV: carta del cliente → cola → puente de verdad (proceso aparte) → TPV simulado → panel.
// Cubre: configurar desde Gestión, pedido que entra solo, rechazo, Reintentar, a mano, respuesta perdida sin duplicar,
// puente apagado, sin emparejar, cancelar algo ya enviado y bar sin conexión.
import { chromium, devices } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const BD = 'carta_test_tpv';  // base propia: se puede pasar a la vez que las demás pruebas
const PORT = '8789', PORT_TPV = '8991';
const BASE = `http://localhost:${PORT}`, TPV = `http://127.0.0.1:${PORT_TPV}`;
const SHOTS = process.env.SHOTS || '';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'puente-'));
const psql = (sql) => execSync(`psql -h /tmp -p 54329 -U postgres -d ${BD} -tAq`, { input: sql }).toString().trim();
const ok = (c, m) => { if (!c) throw new Error('FALLO: ' + m); console.log('  ✓ ' + m); };
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true }); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const procesos = [];
const lanzar = (args, env = {}) => { const p = spawn('node', args, { cwd: DIR, env: { ...process.env, ...env }, stdio: 'ignore' }); procesos.push(p); return p; };
const post = (ruta, d) => fetch(TPV + ruta, { method: 'POST', body: JSON.stringify(d) });
const comandas = async () => (await (await fetch(TPV + '/estado')).json()).comandas;

execSync('bash ./db-local.sh', { cwd: DIR, env: { ...process.env, PGDATABASE: BD }, stdio: 'ignore' });
psql(`select carta._alta('Bar Puente', 'bar-puente', 3, 'admin-p', 'cocina-p'); select carta.fijar_clave_plataforma('plataforma-de-pruebas');`);
const admin = (accion, datos) => JSON.parse(psql(`select public.carta_admin('bar-puente', 'admin-p', '${accion}', '${JSON.stringify(datos)}')`));
const cat = admin('categoria', { nombre: 'Tapas' }).id;
const prod = (nombre, precio) => admin('producto', { nombre, precio, categoria_id: cat }).id;
const cana = prod('Caña', '1.5'); const ensa = prod('Ensaladilla rusa · Tapa', '3.9'); const raro = prod('Pavía de bacalao', '4');
const mesa = (n) => psql(`select m.codigo from carta.mesas m join carta.restaurantes r on r.id = m.restaurante_id where r.slug = 'bar-puente' and m.nombre = 'Mesa ${n}'`);
// Pedir por la misma RPC que usa la carta
const pedir = async (n, lineas) => {
  const r = await fetch(`${BASE}/rest/v1/rpc/carta_pedir_mesa`, { method: 'POST', body: JSON.stringify({ p_mesa: mesa(n), p_codigo: null, p_lineas: lineas }) });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
};
const linea = (id, cantidad = 1, nota = null) => ({ producto_id: id, cantidad, nota });

lanzar(['servidor-local.mjs'], { PORT, WEB_ROOT: path.resolve(DIR, '../lite'), PGDATABASE: BD });
lanzar(['../puente-tpv/simulador/servidor.mjs'], { PORT: PORT_TPV });
await esperar(1200);
const browser = await chromium.launch();
const errores = [];
const vigilar = (p, q) => {
  p.on('pageerror', (e) => errores.push(`${q}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/400|Failed to load resource|fonts\.g/.test(m.text())) errores.push(`${q}: ${m.text()}`); });
};
const sinScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

try {
  console.log('SIN CONEXIÓN (como siempre)');
  const k = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage();
  vigilar(k, 'panel');
  k.on('dialog', (d) => d.accept());
  await k.goto(`${BASE}/cocina.html?r=bar-puente&k=cocina-p`);
  await k.getByText('Esperando pedidos…').waitFor();
  await pedir(1, [linea(cana)]);
  await k.locator('#k-activar').waitFor();  // el primer toque no se pierde aunque desaparezca el aviso de sonido
  await k.getByRole('button', { name: '✓ Apuntado' }).click();
  await k.locator('#l-apuntados .apuntado').waitFor();
  ok(await k.locator('#k-tpv').isHidden() && psql('select count(*) from carta.tpv_cola') === '0', 'bar sin conexión: se apunta a mano y no hay nada del TPV');

  console.log('GESTIÓN');
  const a = await (await browser.newContext({ viewport: { width: 1100, height: 900 } })).newPage();
  vigilar(a, 'gestión');
  await a.goto(`${BASE}/admin.html?r=bar-puente&k=admin-p`);
  await a.locator('#editor-entrar').waitFor();
  ok(await a.locator('#tab-tpv').isHidden(), 'el dueño no ve "Conexión TPV"');
  a.once('dialog', (d) => d.accept('plataforma-de-pruebas'));
  await a.click('#editor-entrar');
  await a.click('#tab-tpv');
  await a.getByText('○ Apagada').waitFor();
  await a.locator('[data-tpv="token"]').click();
  const token = (await a.locator('.secreto code').innerText()).trim();
  ok(/^vxp_[0-9a-f]{48}$/.test(token), 'token del puente generado');
  const cfg = path.join(TMP, 'config.json');
  fs.writeFileSync(cfg, JSON.stringify({ supabaseUrl: BASE, supabaseKey: 'sb_publishable_local', token, tpv: { url: TPV } }));
  const arrancarPuente = () => lanzar(['../puente-tpv/puente.mjs', cfg]);
  let puente = arrancarPuente();
  await a.locator('[data-tpv="sincronizar"]').click();
  await a.getByText('4 artículos y 10 mesas').waitFor({ timeout: 15000 });
  await a.getByText('Puente conectado').waitFor();
  ok(true, 'el puente conecta y trae la carta del TPV');
  await a.locator('[data-tpv="emparejar"]').click();
  await a.getByText('Sin emparejar: 1 platos, 0 mesas').waitFor();
  ok(true, 'emparejar por nombre: solo falta la Pavía');
  await a.locator('#tpv-form [name="activo"]').check();
  await a.locator('#tpv-form button[type="submit"]').click();
  await a.getByText('● Activa').waitFor();
  await shot(a, 'tpv-01-gestion');
  await k.reload();
  await k.locator('#k-tpv', { hasText: 'TPV conectado' }).waitFor();
  ok(true, 'el panel enseña "TPV conectado"');

  console.log('ENTRA SOLO');
  const m = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  vigilar(m, 'cliente');
  await m.goto(`${BASE}/m/${mesa(2)}`);
  await m.getByRole('button', { name: 'Añadir Caña' }).click();
  await m.locator('.prod', { hasText: 'Ensaladilla' }).getByRole('button', { name: /Añadir/ }).click();
  await m.click('#cart-open');
  await m.fill('input[aria-label="Nota para Caña"]', 'muy fría');
  await m.click('#btn-enviar');
  await m.locator('#dlg-ok[open]').waitFor();
  await m.locator('#dlg-ok [data-cerrar]').click();
  await k.locator('#l-apuntados .apuntado', { hasText: 'en el TPV' }).waitFor({ timeout: 12000 });
  let cs = await comandas();
  ok(cs.length === 1 && cs[0].mesa === '102' && cs[0].lineas.length === 2 && cs[0].lineas[0].nota === 'muy fría', 'el pedido del cliente está en la Mesa 2 del TPV, con su nota');
  ok(await k.locator('#l-nuevos .ped').count() === 0, 'apuntado solo: el camarero no toca nada');
  await m.locator('.estado.preparando').waitFor({ timeout: 12000 });
  ok(true, 'el cliente ve "✓ Apuntado"');
  const t = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  vigilar(t, 'simulador');
  await t.goto(TPV);
  await t.locator('.ticket', { hasText: 'muy fría' }).waitFor();
  await shot(t, 'tpv-02-simulador');

  console.log('RECHAZO');
  await post('/modo', { modo: 'rechaza' });
  await pedir(1, [linea(cana, 2)]);
  await k.locator('.tpv-entrando').waitFor({ timeout: 8000 });
  ok(await k.locator('[data-apuntar]').count() === 0, 'mientras entra: "⏳ Entrando en el TPV…"');
  const roja = k.locator('.ped.tpv-error');
  await roja.waitFor({ timeout: 30000 });
  ok((await roja.innerText()).includes('No ha entrado en el TPV: apúntalo a mano') && (await roja.innerText()).includes('caja cerrada'), 'tras 3 intentos: aviso rojo con el motivo');
  ok(await sinScroll(k), 'aviso rojo sin scroll lateral en el móvil');
  await shot(k, 'tpv-03-rojo');
  await post('/modo', { modo: 'ok' });
  await roja.getByRole('button', { name: 'Reintentar' }).click();
  await roja.waitFor({ state: 'detached', timeout: 12000 });
  await k.locator('#l-apuntados .apuntado', { hasText: '2× Caña' }).waitFor({ timeout: 12000 });
  cs = await comandas();
  ok(cs.length === 2, '↻ Reintentar: entra una sola vez');

  console.log('RESPUESTA PERDIDA');
  await post('/modo', { modo: 'sin_respuesta' });
  await pedir(3, [linea(ensa)]);
  await k.locator('#l-apuntados .apuntado', { hasText: 'Mesa 3' }).waitFor({ timeout: 20000 });
  cs = await comandas();
  ok(cs.filter((c) => c.mesa === '103').length === 1, 'el TPV lo apuntó sin contestar: se comprueba y NO se duplica');
  await post('/modo', { modo: 'ok' });

  console.log('PUENTE CAÍDO A MEDIAS Y APAGADO');
  puente.kill('SIGKILL');
  await esperar(300);
  const p1 = await pedir(1, [linea(cana, 3)]);
  await k.locator('.tpv-entrando').waitFor({ timeout: 8000 });
  psql(`update carta.tpv_cola set caduca = now() where pedido_id = (select id from carta.pedidos where token = '${p1.token}')`);
  await roja.waitFor({ timeout: 8000 });
  ok((await roja.innerText()).includes('El ordenador del TPV no responde'), 'puente apagado: aviso rojo');
  await roja.getByRole('button', { name: 'Ya lo he apuntado' }).click();
  await roja.waitFor({ state: 'detached' });
  puente = arrancarPuente();
  await esperar(4000);
  cs = await comandas();
  ok(cs.filter((c) => c.lineas[0].cantidad === 3).length === 0, 'apuntado a mano: al volver el puente no lo mete otra vez');

  console.log('SIN EMPAREJAR Y CANCELAR');
  await pedir(1, [linea(cana), linea(raro)]);
  await roja.waitFor({ timeout: 12000 });
  ok((await roja.innerText()).includes('Pavía de bacalao') && (await comandas()).length === cs.length, 'plato sin emparejar: no se manda medio pedido y dice cuál es');
  await roja.getByRole('button', { name: 'Ya lo he apuntado' }).click();
  const idCana = psql("select id from carta.pedidos where numero = 2");
  await fetch(`${BASE}/rest/v1/rpc/carta_cocina`, { method: 'POST', body: JSON.stringify({ p_slug: 'bar-puente', p_clave: 'cocina-p', p_accion: 'estado', p_datos: { id: idCana, estado: 'cancelado' } }) });
  const av = k.locator('.aviso.tpv');
  await av.waitFor({ timeout: 8000 });
  ok((await av.innerText()).includes('anúlalo también allí'), 'cancelar algo que ya está en el TPV: aviso');
  await av.getByRole('button', { name: 'Hecho' }).click();
  await av.waitFor({ state: 'detached' });

  console.log('RÁFAGA');
  const antes = (await comandas()).length;
  await Promise.all([1, 2, 3, 1, 2, 3].map((n) => pedir(n, [linea(cana, 5)])));
  for (let i = 0; i < 30 && (await comandas()).length < antes + 6; i++) await esperar(500);
  await esperar(3000);
  cs = await comandas();
  ok(cs.length === antes + 6 && new Set(cs.map((c) => c.ref)).size === cs.length, '6 pedidos a la vez: entran los 6, ninguno repetido');
  ok(psql("select count(*) from carta.tpv_cola where estado in ('pendiente','enviando','error')") === '0', 'cola vacía al terminar');

  ok(errores.length === 0, 'sin errores JS' + (errores.length ? ': ' + errores.join(' | ') : ''));
  console.log('\nE2E CONEXIÓN TPV OK');
} catch (e) {
  console.error(e.message);
  if (errores.length) console.error('Errores consola:', errores);
  process.exitCode = 1;
} finally {
  await browser.close();
  procesos.forEach((p) => p.kill());
  fs.rmSync(TMP, { recursive: true, force: true });
}
