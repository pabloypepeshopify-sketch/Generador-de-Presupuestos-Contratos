// Renderiza un vídeo 3D de VISAX: node video/render.mjs <id> [--fps 30] [--muestras 0.5,3,8]
// Necesita: voces/<id>.mp3 + voces/<id>.json (python video/alinear.py), salvo vídeos sin voz (redes).
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, access, rename } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright'))); }

const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const id = args[0];
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const FPS = Number(opt('--fps', 30));
const muestras = opt('--muestras', null);
const SALIDA = path.join(DIR, '..', 'salida', 'videos');
const existe = async p => access(p).then(() => true, () => false);

// three.js local (se descarga una vez)
const three = path.join(DIR, 'vendor', 'three.module.js');
if (!(await existe(three))) {
  await mkdir(path.dirname(three), { recursive: true });
  execFileSync('curl', ['-sSfL', '-o', three, 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js']);
}
for (const f of ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js', 'geometries/RoundedBoxGeometry.js']) {
  const d = path.join(DIR, 'vendor', 'addons', f);
  if (!(await existe(d))) { await mkdir(path.dirname(d), { recursive: true }); execFileSync('curl', ['-sSfL', '-o', d, `https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/${f}`]); }
}

// efectos de sonido generados con ffmpeg (sin licencias)
const SFX = {
  tap: ['aevalsrc=0.7*sin(2*PI*1500*t)*exp(-70*t):d=0.12'],
  pop: ['aevalsrc=0.55*sin(2*PI*(500+1400*t)*t)*exp(-22*t):d=0.25'],
  ding: ['aevalsrc=0.32*(sin(2*PI*1320*t)+0.5*sin(2*PI*1980*t)+0.25*sin(2*PI*2640*t))*exp(-5*t):d=0.9'],
  whoosh: ['anoisesrc=c=pink:d=0.55:a=0.5', 'bandpass=f=1800:width_type=h:w=1600,afade=t=in:d=0.28,afade=t=out:st=0.28:d=0.27,volume=1.8'],
  tick: ['aevalsrc=0.5*sin(2*PI*2600*t)*exp(-120*t):d=0.06'],
  buzz: ['aevalsrc=0.45*sin(2*PI*160*t)*(0.5+0.5*sgn(sin(2*PI*9*t))):d=0.9', 'afade=t=out:st=0.7:d=0.2'],
  hit: ['aevalsrc=0.9*sin(2*PI*(42+90*exp(-14*t))*t)*exp(-4.5*t):d=0.9'],
  chorro: ['anoisesrc=c=pink:d=2.0:a=0.5', 'lowpass=f=1400,highpass=f=250,afade=t=in:d=0.08,afade=t=out:st=1.75:d=0.25,volume=0.55'],
  chorro_corto: ['anoisesrc=c=pink:d=0.55:a=0.5', 'lowpass=f=1500,highpass=f=300,afade=t=in:d=0.05,afade=t=out:st=0.4:d=0.15,volume=0.45'],
  clink: ['aevalsrc=0.35*(sin(2*PI*3150*t)+0.6*sin(2*PI*4720*t)+0.3*sin(2*PI*6300*t))*exp(-9*t):d=0.6'],
  murmullo1: ['anoisesrc=c=pink:d=2.0:a=0.4', 'bandpass=f=600:width_type=h:w=500,tremolo=f=5:d=0.4,afade=t=in:d=0.3,afade=t=out:st=1.6:d=0.4,volume=0.35'],
  murmullo2: ['anoisesrc=c=pink:d=2.4:a=0.5', 'bandpass=f=700:width_type=h:w=700,tremolo=f=7:d=0.5,afade=t=in:d=0.2,afade=t=out:st=2.0:d=0.4,volume=0.6'],
  murmullo3: ['anoisesrc=c=pink:d=3.8:a=0.6', 'bandpass=f=800:width_type=h:w=900,tremolo=f=9:d=0.5,afade=t=in:d=0.2,afade=t=out:st=3.3:d=0.5,volume=0.8'],
  fuego: ['anoisesrc=c=brown:d=1.4:a=0.6', 'highpass=f=300,lowpass=f=3500,tremolo=f=13:d=0.6,afade=t=in:d=0.1,afade=t=out:st=1.0:d=0.4,volume=0.8'],
  miau: ['aevalsrc=0.5*(sin(2*PI*(520+380*sin(PI*t/0.55))*t)+0.35*sin(4*PI*(520+380*sin(PI*t/0.55))*t))*sin(PI*t/0.55):d=0.55', 'lowpass=f=3500,volume=0.9'],
  bocina: ['aevalsrc=0.3*(sgn(sin(2*PI*98*t))+0.9*sgn(sin(2*PI*123.5*t))+0.6*sgn(sin(2*PI*147*t)))*min(1\\,t*12):d=1.7', 'lowpass=f=1400,afade=t=out:st=1.35:d=0.35,volume=1.1'],
  cristales: ['anoisesrc=c=white:d=0.8:a=0.7', 'highpass=f=2500,afade=t=out:st=0.05:d=0.75:curve=exp,volume=0.9'],
  pip: ['aevalsrc=0.35*sgn(sin(2*PI*620*t))*exp(-6*t):d=0.3', 'lowpass=f=2500'],
  redoble: ['anoisesrc=c=white:d=0.85:a=0.6', 'bandpass=f=2200:width_type=h:w=2500,tremolo=f=28:d=0.9,afade=t=in:d=0.7:curve=exp,afade=t=out:st=0.8:d=0.05,volume=0.7'],
  impresora: ['anoisesrc=c=white:d=0.6:a=0.5', 'bandpass=f=3000:width_type=h:w=2500,tremolo=f=38:d=0.95,afade=t=in:d=0.03,afade=t=out:st=0.5:d=0.1,volume=0.45'],
  moneda: ['aevalsrc=0.3*sgn(sin(2*PI*(if(lt(t\\,0.07)\\,988\\,1319))*t))*exp(-4*t):d=0.45', 'lowpass=f=6000'],
  miss: ['aevalsrc=0.3*sgn(sin(2*PI*(600-500*t)*t))*exp(-3*t):d=0.45', 'lowpass=f=4000'],
  xp: ['aevalsrc=0.25*sgn(sin(2*PI*(523*pow(2\\,floor(t*20)/4))*t))*exp(-3*t):d=0.35', 'lowpass=f=6000'],
  alarma: ['aevalsrc=0.28*sgn(sin(2*PI*(if(lt(mod(t\\,0.5)\\,0.25)\\,880\\,660))*t)):d=1.0', 'lowpass=f=3500,afade=t=out:st=0.8:d=0.2'],
  cofre: ['aevalsrc=0.22*(sin(2*PI*1568*t)+sin(2*PI*2093*t)+sin(2*PI*2637*t))*exp(-2*t)*(0.6+0.4*sin(2*PI*14*t)):d=1.2', 'highpass=f=800'],
  critico: ['anoisesrc=c=white:d=0.7:a=0.8', 'lowpass=f=1800,afade=t=out:st=0.05:d=0.65:curve=exp,volume=1.0'],
  silbido: ['aevalsrc=0.4*sin(2*PI*(if(lt(t\\,0.28)\\,1500+2600*t\\,2400-1400*(t-0.32)))*t)*if(between(t\\,0.28\\,0.34)\\,0\\,1):d=0.75', 'afade=t=out:st=0.6:d=0.15,volume=0.8'],
  rayado: ['anoisesrc=c=white:d=0.5:a=0.8', 'bandpass=f=900:width_type=h:w=700,vibrato=f=9:d=0.9,afade=t=out:st=0.25:d=0.25,volume=1.2'],
  latido: ['aevalsrc=0.9*sin(2*PI*55*t)*(exp(-30*t)+0.7*exp(-30*(t-0.18))*gt(t\\,0.18)):d=0.5', 'lowpass=f=200,volume=1.3'],
  camara: ['aevalsrc=0.6*(random(0)-0.5)*exp(-40*t)+0.3*sin(2*PI*3000*t)*exp(-30*(t-0.08))*gt(t\\,0.08):d=0.35', 'highpass=f=800,volume=1.0'],
  puerta: ['aevalsrc=0.8*sin(2*PI*(90+60*exp(-20*t))*t)*exp(-14*t)+0.5*(random(0)-0.5)*exp(-35*t)+0.15*sin(2*PI*700*t)*exp(-8*t)*gt(t\\,0.02):d=0.5', 'lowpass=f=3000,volume=1.1'],
  caja: ['aevalsrc=0.5*(random(0)-0.5)*exp(-30*t)+0.3*(sin(2*PI*2093*t)+0.6*sin(2*PI*2637*t))*exp(-5*(t-0.08))*gt(t\\,0.08):d=0.8', 'volume=1.0'],
  sello: ['aevalsrc=0.9*sin(2*PI*(60+120*exp(-25*t))*t)*exp(-12*t)+0.4*(random(0)-0.5)*exp(-30*t):d=0.4', 'lowpass=f=2500,volume=1.2'],
  arrullo: ['aevalsrc=0.45*sin(2*PI*(400+60*sin(PI*t/0.62))*t+2.2*sin(2*PI*27*t))*pow(sin(PI*t/0.62)\\,0.7):d=0.62', 'lowpass=f=1500,volume=1.0'],
  mordisco: ['aevalsrc=0.9*(random(0)-0.5)*(exp(-55*t)+0.8*exp(-60*(t-0.05))*gt(t\\,0.05)+0.6*exp(-45*(t-0.1))*gt(t\\,0.1)):d=0.24', 'highpass=f=700,lowpass=f=3800,volume=2.2'],
  trago: ['aevalsrc=0.6*sin(2*PI*(230-150*t/0.16+300*gt(t\\,0.1)*(t-0.1)/0.1)*t)*sin(PI*min(1\\,t/0.2)):d=0.2', 'lowpass=f=900,volume=1.0'],
  aleteo: ['anoisesrc=c=pink:d=0.8:a=0.9', 'highpass=f=250,lowpass=f=1800,tremolo=f=13:d=0.98,afade=t=in:d=0.05,afade=t=out:st=0.45:d=0.35,volume=1.6'],
  zas: ['anoisesrc=c=pink:d=0.34:a=0.9', 'highpass=f=500,lowpass=f=5000,afade=t=in:d=0.16:curve=exp,afade=t=out:st=0.17:d=0.17,volume=1.1'],
  tripas: ['aevalsrc=0.7*sin(2*PI*(70+25*sin(2*PI*3.1*t)+18*sin(2*PI*7.7*t))*t+1.8*sin(2*PI*19*t))*sin(PI*t/0.8):d=0.8', 'lowpass=f=420,volume=1.2'],
  grillo: ['aevalsrc=0.16*sin(2*PI*4300*t)*gt(sin(2*PI*28*t)\\,0)*lt(mod(t\\,0.36)\\,0.2):d=0.75', 'afade=t=out:st=0.6:d=0.15'],
  rueda: ['aevalsrc=0.5*(random(0)-0.5)*(0.55+0.45*sin(2*PI*17*t))+0.16*sin(2*PI*(150+20*sin(2*PI*17*t))*t):d=1.6', 'lowpass=f=900,highpass=f=90,afade=t=in:d=0.1,afade=t=out:st=1.2:d=0.4,volume=1.5'],
  boing: ['aevalsrc=0.5*sin(2*PI*(190+230*t)*t+3.2*sin(2*PI*17*t)*exp(-4*t))*exp(-5*t):d=0.6', 'volume=1.0'],
  copa1: ['aevalsrc=0.34*(sin(2*PI*1568*t)+0.5*sin(2*PI*4390*t))*exp(-6*t):d=0.8'],
  copa2: ['aevalsrc=0.34*(sin(2*PI*1976*t)+0.5*sin(2*PI*5530*t))*exp(-6*t):d=0.8'],
  copa3: ['aevalsrc=0.34*(sin(2*PI*2349*t)+0.5*sin(2*PI*6570*t))*exp(-6*t):d=0.8'],
  matasuegras: ['aevalsrc=0.3*sgn(sin(2*PI*(310+190*min(1\\,t*3.2))*t+1.6*sin(2*PI*31*t)))*min(1\\,t*30):d=0.75', 'highpass=f=350,lowpass=f=2600,afade=t=out:st=0.6:d=0.15,volume=1.0'],
  ptu: ['aevalsrc=0.8*(random(0)-0.5)*exp(-28*t)+0.6*sin(2*PI*(170+500*exp(-30*t))*t)*exp(-22*t):d=0.28', 'highpass=f=150,lowpass=f=4200,volume=1.4'],
  eructo: ['aevalsrc=0.6*sgn(sin(2*PI*(74+16*sin(2*PI*2.1*t))*t))*(0.6+0.4*sin(2*PI*23*t))*sin(PI*t/0.95):d=0.95', 'lowpass=f=620,volume=1.3'],
  campanada: ['aevalsrc=0.34*(sin(2*PI*196*t)*exp(-1.5*t)+0.7*sin(2*PI*392*t)*exp(-2.2*t)+0.55*sin(2*PI*466*t)*exp(-2.6*t)+0.5*sin(2*PI*588*t)*exp(-3.2*t)+0.35*sin(2*PI*784*t)*exp(-4*t)+0.25*sin(2*PI*1061*t)*exp(-6*t)):d=2.2', 'volume=1.4'],
  petardo: ['aevalsrc=0.9*(random(0)-0.5)*exp(-24*t)+0.5*sin(2*PI*(90+300*exp(-40*t))*t)*exp(-20*t):d=0.3', 'highpass=f=120,volume=1.3'],
  riser: ['anoisesrc=c=white:d=1.0:a=0.35', 'highpass=f=600,afade=t=in:d=0.95:curve=exp,afade=t=out:st=0.95:d=0.05,volume=0.6'],
};
const dirSfx = path.join(DIR, '.sfx'); await mkdir(dirSfx, { recursive: true });
for (const [n, [src, filtro]] of Object.entries(SFX)) {
  const f = path.join(dirSfx, `${n}.wav`);
  if (!(await existe(f))) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', src, ...(filtro ? ['-af', filtro] : []), '-ar', '44100', '-ac', '2', f]);
}

// servidor estático para el motor
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = createServer(async (req, res) => {
  try { const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0])); res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); res.end(await readFile(p)); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const puerto = srv.address().port;

const voz = path.join(DIR, 'voces', `${id}.mp3`);
const conVoz = await existe(voz);
const palabras = conVoz ? JSON.parse(await readFile(path.join(DIR, 'voces', `${id}.json`), 'utf8')) : [];
const durVoz = conVoz ? Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voz]).toString()) : 0;

const navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pag = await navegador.newPage();
pag.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[motor]', m.text()); });
pag.on('pageerror', e => console.error('[motor]', e.message));
await pag.goto(`http://127.0.0.1:${puerto}/motor.html?escala=${opt('--escala', '0.667')}&estilo=${opt('--estilo', '')}&limpio=${args.includes('--limpio') ? 1 : ''}`);
await pag.waitForFunction(() => window.listo === true, null, { timeout: 120000 });
const info = await pag.evaluate(([i, p, d]) => window.init(i, p, d), [id, palabras, durVoz ? durVoz + 0.8 : 0]);
const dur = info.duracion;
await mkdir(SALIDA, { recursive: true });

if (muestras) {
  for (const t of muestras.split(',').map(Number)) {
    const url = await pag.evaluate(tt => window.frame(tt), t);
    const f = path.join(SALIDA, `${id}_t${t}.jpg`); await writeFile(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
  await navegador.close(); srv.close(); process.exit(0);
}

// audio: voz + música (baja cuando habla la voz) + efectos colocados en su segundo, todo normalizado a -14 LUFS
// entrada 0 = fotogramas; 1 = voz (o silencio); 2 = música (si hay); luego efectos
const entradas = conVoz ? ['-i', voz] : ['-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=44100:cl=stereo'];
const filtros = [`[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur=${dur},asplit=2[voz][vozsc]`];
const etiquetas = ['[voz]']; let idx = 2;
const musica = info.musica ? path.join(DIR, 'musica', `${info.musica}.mp3`) : null;
if (musica && await existe(musica)) {
  entradas.push('-stream_loop', '-1', '-t', String(dur), '-i', musica);
  filtros.push(`[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${info.volMusica ?? 0.5}${info.silencioMusica ? `,volume='if(between(t,${info.silencioMusica[0].toFixed(2)},${info.silencioMusica[1].toFixed(2)}),0,1)':eval=frame` : ''},afade=t=in:d=0.2,afade=t=out:st=${(dur - 0.4).toFixed(2)}:d=0.4[mus0]`,
    '[mus0][vozsc]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=350[mus]');
  etiquetas.push('[mus]'); idx = 3;
} else filtros[0] = '[1:a]aformat=sample_rates=44100:channel_layouts=stereo[voz]';
// ambiente de fondo (sala, gente) en bucle, constante y bajo
const ambiente = info.ambiente ? path.join(DIR, 'musica', `${info.ambiente}.mp3`) : null;
if (ambiente && await existe(ambiente)) {
  entradas.push('-stream_loop', '-1', '-t', String(dur), '-i', ambiente);
  filtros.push(`[${idx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${info.volAmbiente ?? 0.3},afade=t=in:d=0.3,afade=t=out:st=${(dur - 1.0).toFixed(2)}:d=1.0[amb]`); etiquetas.push('[amb]'); idx++;
}
info.efectos.forEach(([n, t, g = 1], i) => { // g = volumen de ese efecto (para no tapar la voz)
  if (!(t >= 0 && t < dur)) return;
  entradas.push('-i', path.join(dirSfx, `${n}.wav`)); const ms = Math.round(t * 1000);
  filtros.push(`[${idx}:a]volume=${g},adelay=${ms}|${ms}[s${i}]`); etiquetas.push(`[s${i}]`); idx++;
});
filtros.push(`${etiquetas.join('')}amix=inputs=${etiquetas.length}:normalize=0:duration=first,apad,atrim=0:${dur},loudnorm=I=-14:TP=-1.5:LRA=11[a]`);

const mp4 = path.join(SALIDA, `${id}.parcial.mp4`); // se renombra al terminar
if (args.includes('--sonido')) { // rehace solo el sonido sobre el vídeo ya renderizado
  const hecho = path.join(SALIDA, `${id}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', hecho, ...entradas, '-filter_complex', filtros.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(dur), mp4]);
  await navegador.close(); srv.close(); await rename(mp4, hecho); console.error(`→ sonido nuevo en ${hecho}`); process.exit(0);
}
const tramo = opt('--tramo', ''); // «a,b» (fotogramas): solo imagen de ese trozo, para renderizar varios a la vez y luego unirlos (render-tramos.sh)
if (tramo) {
  const [a, b] = tramo.split(',').map(Number), sale = path.join(SALIDA, `${id}.tramo${String(a).padStart(5, '0')}.mp4`), g = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), sale], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < Math.min(b, Math.ceil(dur * FPS)); f++) { const u = await pag.evaluate(tt => window.frame(tt), f / FPS); if (!g.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise(r => g.stdin.once('drain', r)); if ((f - a) % 60 === 0) console.error(`${id}: ${f}`); }
  g.stdin.end(); await new Promise(r => g.on('close', r)); await navegador.close(); srv.close(); process.exit(0);
}
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  ...entradas, '-filter_complex', filtros.join(';'), '-map', '0:v', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(dur), mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
ff.stdin.on('error', () => {});

const total = Math.ceil(dur * FPS); const t0 = Date.now();
for (let f = 0; f < total; f++) {
  const url = await pag.evaluate(tt => window.frame(tt), f / FPS);
  const buf = Buffer.from(url.split(',')[1], 'base64');
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 60 === 0) process.stderr.write(`\r${id}: ${f}/${total} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await navegador.close(); srv.close();
const final = path.join(SALIDA, `${id}.mp4`); await rename(mp4, final);
console.error(`\n→ ${final}`);
