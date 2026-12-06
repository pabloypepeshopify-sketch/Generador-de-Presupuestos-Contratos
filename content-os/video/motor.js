// Motor 3D de los vídeos VISAX NFC: escena de bar, tarjetas, móvil, ondas NFC, antena, cocina y personajes.
// Se renderiza fotograma a fotograma (window.frame(t)) desde render.mjs. 1080×1920, vertical.
import * as THREE from 'three';
import { construirBar, persona as personaGL } from './bar.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { aplicarEstilo, dibujar3D } from './estilos.js';
import { construirRestaurante, poblar, manosPOV, cana, bravas, caja, muneco, mat as matJ } from './juguete.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { construirMaqueta, recorrido, distanciaRecorrida, P } from './diorama.js';
let ESTILO = null;

const W = 1080, H = 1920;
const FUENTE = 'Inter, "Inter Display", "DejaVu Sans", Arial, sans-serif';
const VX = { cian: '#33C6F4', azul: '#3F7DFB', violeta: '#7C5CFF', morado: '#6D28D9', amarillo: '#FFD400', naranja: '#FF7A1A' };

// ---------- utilidades ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const prog = (t, a, b) => ease(clamp((t - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;
const entre = (t, a, b) => t >= a && t < b;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');

function rr(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}
function grad(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
const DEGRADADO = [VX.cian, VX.azul, VX.violeta, VX.morado];

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); if (dibujar) dibujar(x, w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, c, x, w, h, clave: null, pintar(clave, fn) { if (clave === this.clave) return; this.clave = clave; x.clearRect(0, 0, w, h); fn(x, w, h); tex.needsUpdate = true; } };
}

// Logo VISAX (paths del marca.svg) escalado a (X,Y,ancho)
function logoVisax(x, X, Y, ancho) {
  const s = ancho / 526; x.save(); x.translate(X, Y); x.scale(s, s);
  const g2 = grad(x, 0, 0, 253, 357, DEGRADADO);
  x.fillStyle = '#F6F7FB'; x.fill(new Path2D('M320 130H436L317 298H208Z')); x.fill(new Path2D('M425 202L526 356H408L363 290Z'));
  x.fillStyle = g2; x.fill(new Path2D('M0.4 1H107Q121.5 1 128.8 13L314 292C320 303 288 357 253 357C238 357 226 352 219.9 343Z'));
  x.fillStyle = grad(x, 300, 98, 525, 1, [VX.azul, VX.violeta]); x.fill(new Path2D('M300 98L361 11Q368 1 380 1H525L458 98Z'));
  x.restore();
}
function iconoNFC(x, cx, cy, s, color) {
  x.save(); x.strokeStyle = color; x.lineWidth = s * 0.09; x.lineCap = 'round';
  for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(cx - s * 0.35, cy, s * (0.18 + i * 0.17), -0.75, 0.75); x.stroke(); }
  x.restore();
}
function estrellas(x, cx, cy, s, n, llenas, color = '#FFC300') {
  for (let i = 0; i < n; i++) {
    const X = cx + (i - (n - 1) / 2) * s * 1.15; x.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.22 : s * 0.5, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(X + r * Math.cos(a), cy + r * Math.sin(a)); }
    x.closePath(); x.fillStyle = i < llenas ? color : 'rgba(255,255,255,0.25)'; x.fill();
  }
}
function texto(x, t, X, Y, tam, color, peso = 800, al = 'center') { x.font = `${peso} ${tam}px ${FUENTE}`; x.fillStyle = color; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, X, Y); }

// ---------- renderer y escena base ----------
const Q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: Q.get('aa') !== '0', preserveDrawingBuffer: true });
const ESC = Number(Q.get('escala') || 0.667);
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * ESC), Math.round(H * ESC), false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = Q.get('sombras') !== '0'; renderer.shadowMap.type = THREE.PCFShadowMap;
const salida = document.createElement('canvas'); salida.width = W; salida.height = H;
const C = salida.getContext('2d');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0a0f1f'); scene.fog = new THREE.Fog('#0a0f1f', 7, 20);
const cam = new THREE.PerspectiveCamera(32, W / H, 0.01, 60);
const hemi = new THREE.HemisphereLight('#9fb2ff', '#3a2414', 0.9); scene.add(hemi);
const foco = new THREE.SpotLight('#ffd9a8', 140, 18, 0.55, 0.7, 1.4);
foco.position.set(1.6, 5.5, 3.2); foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -0.0004;
scene.add(foco, foco.target);
const relleno = new THREE.PointLight(VX.azul, 14, 12, 1.6); relleno.position.set(-3, 1.8, 2.2); scene.add(relleno);
const lampara = new THREE.PointLight('#ffb35c', 18, 10, 1.5); lampara.position.set(1.8, 2.4, -2); scene.add(lampara);
const contra = new THREE.PointLight(VX.violeta, 10, 10, 1.6); contra.position.set(-1.5, 1.5, -2.5); scene.add(contra);

// pared del fondo con luces desenfocadas (bokeh) de bar
const texBokeh = lienzo(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const bokeh = new THREE.Group(); scene.add(bokeh);
{
  let s = 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cols = ['#ffb35c', '#ffd28a', '#ff8f4a', VX.cian, VX.violeta, '#ffe3b0'];
  for (let i = 0; i < 46; i++) {
    const m = new THREE.SpriteMaterial({ map: texBokeh.tex, color: cols[i % cols.length], transparent: true, opacity: 0.25 + rnd() * 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(m); const k = 0.3 + rnd() * 1.1; sp.scale.set(k, k, 1);
    sp.position.set((rnd() - 0.5) * 16, 0.2 + rnd() * 5, -6 - rnd() * 6); bokeh.add(sp);
  }
}
const pared = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshStandardMaterial({ color: '#141a2e', roughness: 1 }));
pared.position.set(0, 4, -12.5); scene.add(pared);
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.9 }));
suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.78; suelo.receiveShadow = true; scene.add(suelo);

const texMadera = lienzo(1024, 512, (x, w, h) => {
  x.fillStyle = '#7a4a2a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${40 + (i * 37) % 50},${20 + (i * 13) % 25},10,${0.12 + (i % 5) * 0.04})`; x.lineWidth = 1 + (i % 4); x.beginPath(); const y = (i * 53) % h; x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 8, w * 0.6, y - 8, w, y + 3); x.stroke(); }
});
const matMadera = new THREE.MeshStandardMaterial({ map: texMadera.tex, roughness: 0.55, metalness: 0.05 });

function mesaGrande() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 3), matMadera); top.position.y = -0.05; top.receiveShadow = true; g.add(top);
  return g;
}
function mesaRedonda(num) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 48), matMadera); top.position.y = -0.03; top.receiveShadow = true; top.castShadow = true; g.add(top);
  const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 12), new THREE.MeshStandardMaterial({ color: '#222', metalness: 0.7, roughness: 0.3 })); pata.position.y = -0.4; g.add(pata);
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 32), pata.material); pie.position.y = -0.76; g.add(pie);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.74, 64), new THREE.MeshBasicMaterial({ color: VX.cian, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.005; g.add(halo); g.userData.halo = halo; g.userData.num = num;
  return g;
}

// ---------- tarjeta NFC VISAX ----------
const TIPOS = {
  carta: { titulo: 'La carta', sub: 'Toca con tu móvil', dibujo: (x, w) => iconoNFC(x, w / 2 + 30, 470, 210, '#fff') },
  resenas: { titulo: '¿Qué tal todo?', sub: 'Toca y déjanos tu reseña', dibujo: (x, w) => estrellas(x, w / 2, 470, 92, 5, 5) },
  redes: { titulo: 'Síguenos', sub: 'Instagram · TikTok · Facebook', dibujo: (x, w) => { for (let i = 0; i < 3; i++) { rr(x, w / 2 - 190 + i * 135, 400, 110, 110, 30); x.lineWidth = 9; x.strokeStyle = '#fff'; x.stroke(); x.beginPath(); x.arc(w / 2 - 135 + i * 135, 455, 26, 0, 7); x.stroke(); } } },
  camarero: { titulo: 'Llamar al camarero', sub: 'Pedir · La cuenta', dibujo: (x, w) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, 500, 120, Math.PI, 0); x.lineTo(w / 2 + 140, 520); x.lineTo(w / 2 - 140, 520); x.fill(); x.fillRect(w / 2 - 18, 345, 36, 40); x.beginPath(); x.arc(w / 2, 540, 22, 0, 7); x.fill(); } },
};
function tarjeta(tipo = 'carta', mesa = 4) {
  const g = new THREE.Group();
  const cara = lienzo(620, 920, (x, w, h) => {
    x.fillStyle = grad(x, 0, 0, w, h, ['#0d1430', '#1a1f4a', '#2a1a5e']); rr(x, 0, 0, w, h, 40); x.fill();
    x.strokeStyle = grad(x, 0, 0, w, h, DEGRADADO); x.lineWidth = 14; rr(x, 7, 7, w - 14, h - 14, 34); x.stroke();
    logoVisax(x, w / 2 - 55, 60, 110);
    const T = TIPOS[tipo]; texto(x, T.titulo, w / 2, 250, T.titulo.length > 14 ? 50 : 64, '#fff', 900);
    T.dibujo(x, w);
    texto(x, T.sub, w / 2, 690, 36, 'rgba(255,255,255,0.85)', 600);
    if (mesa) { x.fillStyle = grad(x, 150, 0, 470, 0, [VX.cian, VX.violeta]); rr(x, 160, 760, 300, 96, 48); x.fill(); texto(x, `MESA ${mesa}`, w / 2, 810, 50, '#fff', 900); }
  });
  const lado = new THREE.MeshStandardMaterial({ color: '#dfe3f2', roughness: 0.3, transparent: true });
  const frente = new THREE.MeshStandardMaterial({ map: cara.tex, roughness: 0.35, transparent: true });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.02), [lado, lado, lado, lado, frente, lado]);
  card.castShadow = true; card.position.y = 0.53; card.rotation.x = -0.1; g.add(card);
  const peana = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.26), new THREE.MeshStandardMaterial({ color: '#cfe8ff', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.55 }));
  peana.position.y = 0.035; peana.castShadow = true; g.add(peana);

  // interior: antena en espiral + chip (se ve en rayos X)
  const pts = []; let w2 = 0.25, h2 = 0.38; const vueltas = 6;
  for (let v = 0; v < vueltas; v++) { const d = v * 0.028; pts.push(new THREE.Vector3(-w2 + d, h2 - d, 0), new THREE.Vector3(w2 - d, h2 - d, 0), new THREE.Vector3(w2 - d, -h2 + d, 0), new THREE.Vector3(-w2 + d + 0.028, -h2 + d, 0)); }
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.02);
  const geoAnt = new THREE.TubeGeometry(curva, 900, 0.0045, 6, false);
  const matAnt = new THREE.MeshStandardMaterial({ color: '#d98a3a', emissive: '#ff9a3c', emissiveIntensity: 0, metalness: 0.9, roughness: 0.25, transparent: true, opacity: 0 });
  const antena = new THREE.Mesh(geoAnt, matAnt); antena.position.set(0, 0, 0.004); card.add(antena);
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.012), new THREE.MeshStandardMaterial({ color: '#111', emissive: VX.cian, emissiveIntensity: 0, metalness: 0.5, roughness: 0.3, transparent: true, opacity: 0 }));
  chip.position.set(0, -0.12, 0.006); card.add(chip);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: VX.cian, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  brillo.scale.set(0.45, 0.45, 1); chip.add(brillo);
  const nIdx = geoAnt.index.count;
  g.userData = {
    card, chip, antena,
    rayosX(k, dibujo = 1, glowChip = 0) {
      lado.opacity = 1 - 0.85 * k; frente.opacity = 1 - 0.82 * k; lado.depthWrite = frente.depthWrite = k < 0.5;
      matAnt.opacity = k; matAnt.emissiveIntensity = 0.4 + 2.2 * glowChip; geoAnt.setDrawRange(0, Math.floor(nIdx * dibujo / 6) * 6);
      chip.material.opacity = k; chip.material.emissiveIntensity = 3 * glowChip; brillo.material.opacity = 0.9 * glowChip * k;
    },
    centro() { return card.localToWorld(new THREE.Vector3(0, 0, 0.02)); },
    chipMundo() { return chip.getWorldPosition(new THREE.Vector3()); },
  };
  g.userData.rayosX(0);
  return g;
}

// ---------- móvil con pantallas ----------
const PANT = {
  negro: (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); },
  bloqueo: (x, w, h, s) => {
    x.fillStyle = grad(x, 0, 0, w, h, ['#1b2a6b', '#4a2a8a', '#12122e']); x.fillRect(0, 0, w, h);
    texto(x, s.dia || 'sábado, 14 de noviembre', w / 2, 190, 26, 'rgba(255,255,255,0.85)', 600);
    texto(x, s.hora || '21:30', w / 2, 290, 140, '#fff', 300);
  },
  carta: (x, w, h, s) => {
    x.fillStyle = '#f6f4ef'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a1f4a'; x.fillRect(0, 0, w, 210); texto(x, 'Bar La Esquina', 40, 105, 40, '#fff', 900, 'left');
    x.fillStyle = VX.naranja; rr(x, w - 190, 70, 160, 70, 35); x.fill(); texto(x, `Mesa ${s.mesa || 4}`, w - 110, 106, 32, '#fff', 900);
    const platos = [['Patatas bravas', '6,50 €', '#e0a24a'], ['Croquetas caseras', '8,00 €', '#c9864a'], ['Calamares', '9,50 €', '#e8c27a'], ['Caña', '2,50 €', '#f2c94c'], ['Tarta de queso', '5,50 €', '#f3e2b8']];
    platos.forEach(([n, p, c], i) => {
      const y = 250 + i * 150; x.fillStyle = '#fff'; rr(x, 24, y, w - 48, 130, 22); x.fill();
      x.fillStyle = c; rr(x, 40, y + 15, 100, 100, 18); x.fill();
      texto(x, n, 160, y + 48, 30, '#1a1a1a', 800, 'left'); texto(x, p, 160, y + 92, 26, '#777', 600, 'left');
      const sel = (s.sel || 0) > i && i < 2; x.fillStyle = sel ? VX.azul : '#e8e8ee'; x.beginPath(); x.arc(w - 80, y + 65, 32, 0, 7); x.fill(); texto(x, sel ? '✓' : '+', w - 80, y + 66, 38, sel ? '#fff' : '#333', 900);
    });
    if (s.sel) { x.fillStyle = VX.azul; rr(x, 30, h - 140, w - 60, 100, 50); x.fill(); texto(x, `Pedir (${Math.min(2, s.sel)})`, w / 2, h - 90, 38, '#fff', 900); }
  },
  pedido: (x, w, h) => {
    x.fillStyle = '#f6f4ef'; x.fillRect(0, 0, w, h); x.fillStyle = '#22c55e'; x.beginPath(); x.arc(w / 2, 430, 120, 0, 7); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.moveTo(w / 2 - 55, 430); x.lineTo(w / 2 - 10, 475); x.lineTo(w / 2 + 60, 385); x.stroke();
    texto(x, '¡Pedido enviado!', w / 2, 640, 46, '#1a1a1a', 900); texto(x, 'Mesa 4 · ya está en cocina', w / 2, 710, 30, '#555', 600);
  },
  cuenta: (x, w, h) => {
    x.fillStyle = '#f6f4ef'; x.fillRect(0, 0, w, h); texto(x, 'Mesa 4', w / 2, 260, 44, '#1a1a1a', 900);
    x.fillStyle = '#fff'; rr(x, 40, 340, w - 80, 380, 26); x.fill();
    [['2× Patatas bravas', '13,00 €'], ['1× Croquetas', '8,00 €'], ['3× Caña', '7,50 €']].forEach(([a, b], i) => { texto(x, a, 70, 400 + i * 80, 30, '#333', 600, 'left'); texto(x, b, w - 70, 400 + i * 80, 30, '#333', 700, 'right'); });
    texto(x, 'Total', 70, 660, 36, '#111', 900, 'left'); texto(x, '28,50 €', w - 70, 660, 36, '#111', 900, 'right');
    x.fillStyle = VX.azul; rr(x, 30, h - 160, w - 60, 100, 50); x.fill(); texto(x, 'Cuenta pedida ✓', w / 2, h - 110, 36, '#fff', 900);
  },
  resena: (x, w, h, s) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); texto(x, 'Bar La Esquina', w / 2, 220, 42, '#111', 900); texto(x, 'Valora tu visita', w / 2, 290, 30, '#666', 600);
    estrellas(x, w / 2, 420, 78, 5, s.llenas ?? 5);
    x.strokeStyle = '#ccc'; x.lineWidth = 3; rr(x, 40, 540, w - 80, 260, 20); x.stroke(); texto(x, 'Escribe tu reseña…', 70, 590, 28, '#999', 500, 'left');
    x.fillStyle = '#1a73e8'; rr(x, w - 250, 850, 210, 80, 40); x.fill(); texto(x, 'Publicar', w - 145, 890, 30, '#fff', 800);
  },
  instagram: (x, w, h, s) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); texto(x, 'barlaesquina', 40, 110, 36, '#111', 900, 'left');
    x.fillStyle = grad(x, 40, 160, 190, 310, ['#feda75', '#d62976', '#4f5bd5']); x.beginPath(); x.arc(115, 235, 78, 0, 7); x.fill();
    x.fillStyle = '#7a4a2a'; x.beginPath(); x.arc(115, 235, 66, 0, 7); x.fill(); texto(x, 'LE', 115, 237, 44, '#fff', 900);
    [['312', 'posts'], [s.siguiendo ? '2.481' : '2.480', 'seguidores'], ['180', 'seguidos']].forEach(([a, b], i) => { texto(x, a, 270 + i * 110, 215, 32, '#111', 900); texto(x, b, 270 + i * 110, 255, 20, '#555', 500); });
    x.fillStyle = s.siguiendo ? '#efefef' : '#0095f6'; rr(x, 40, 350, w - 80, 76, 16); x.fill(); texto(x, s.siguiendo ? 'Siguiendo ✓' : 'Seguir', w / 2, 389, 32, s.siguiendo ? '#111' : '#fff', 800);
    if (s.onda) { x.fillStyle = `rgba(255,255,255,${0.5 * (1 - s.onda)})`; x.beginPath(); x.arc(w / 2, 389, 40 + s.onda * 240, 0, 7); x.fill(); }
    const cols = ['#e0a24a', '#8d5a3b', '#f2c94c', '#c0392b', '#e8c27a', '#6b8e23', '#d35400', '#f3e2b8', '#a0522d'];
    cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(4 + (i % 3) * 178, 470 + Math.floor(i / 3) * 178, 174, 174); });
  },
  panel: (x, w, h, s) => {
    x.fillStyle = '#10131c'; x.fillRect(0, 0, w, h); texto(x, '21:30', 40, 90, 44, '#fff', 300, 'left');
    const tiles = ['Wi-Fi', 'Bluetooth', 'Linterna', 'Avión', 'Datos', 'NFC', 'Ubicación', 'Rotación', 'Ahorro', 'No molestar', 'Modo oscuro', 'Hotspot'];
    tiles.forEach((n, i) => {
      const X = 30 + (i % 3) * 165, Y = 180 + Math.floor(i / 3) * 200, on = n === 'NFC' ? s.nfc !== false : i % 4 === 0;
      x.fillStyle = on ? VX.azul : '#2a2f3c'; rr(x, X, Y, 150, 150, 40); x.fill();
      if (n === 'NFC') { texto(x, 'N', X + 75, Y + 66, 70, '#fff', 900); } else { x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.arc(X + 75, Y + 66, 26, 0, 7); x.fill(); }
      texto(x, n, X + 75, Y + 128, 22, '#fff', 600);
      if (n === 'NFC' && s.marca) { x.strokeStyle = '#ff2b2b'; x.lineWidth = 12; x.beginPath(); x.ellipse(X + 75, Y + 75, 110 * s.marca, 105 * s.marca, -0.1, 0, Math.PI * 2 * s.marca); x.stroke(); }
    });
  },
  pago: (x, w, h) => {
    x.fillStyle = '#0f172a'; x.fillRect(0, 0, w, h); x.fillStyle = grad(x, 60, 200, w - 60, 520, ['#1f2a44', '#3b4a7a']); rr(x, 60, 200, w - 120, 300, 30); x.fill();
    texto(x, '•••• 4821', 100, 450, 34, '#fff', 700, 'left'); x.fillStyle = '#22c55e'; x.beginPath(); x.arc(w / 2, 700, 90, 0, 7); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(w / 2 - 40, 700); x.lineTo(w / 2 - 8, 734); x.lineTo(w / 2 + 45, 668); x.stroke(); texto(x, 'Pago completado', w / 2, 860, 40, '#fff', 800);
  },
  aviso: (x, w, h, s) => {
    PANT.bloqueo(x, w, h, { hora: '21:47' });
    if (s.k) { const y = 430 - 40 * (1 - s.k); x.globalAlpha = s.k; x.fillStyle = 'rgba(255,255,255,0.95)'; rr(x, 24, y, w - 48, 200, 34); x.fill();
      x.fillStyle = grad(x, 50, y + 40, 150, y + 140, [VX.cian, VX.violeta]); rr(x, 50, y + 40, 100, 100, 24); x.fill(); texto(x, '🔔', 100, y + 92, 50, '#fff', 400);
      texto(x, 'VISAX · ahora', 175, y + 62, 24, '#666', 600, 'left'); texto(x, 'Mesa 7 te llama', 175, y + 112, 40, '#111', 900, 'left'); texto(x, 'Quieren pedir', 175, y + 158, 26, '#444', 500, 'left'); x.globalAlpha = 1; }
  },
};
function movil(color = '#16181f') {
  const g = new THREE.Group();
  const matCuerpo = new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.3, transparent: true });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.94, 0.05), matCuerpo); cuerpo.castShadow = true; g.add(cuerpo);
  const ui = lienzo(540, 1144);
  const matPant = new THREE.MeshBasicMaterial({ map: ui.tex, transparent: true, toneMapped: false });
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.89), matPant); pant.position.z = 0.0255; g.add(pant);
  const camara = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.012), new THREE.MeshStandardMaterial({ color: '#0b0c10', metalness: 0.8, roughness: 0.2, transparent: true }));
  camara.position.set(-0.13, 0.35, -0.03); g.add(camara);
  g.userData = {
    pantalla(nombre, est = {}) { ui.pintar(nombre + JSON.stringify(est), (x, w, h) => { PANT[nombre](x, w, h, est); }); },
    opacidad(k) { matCuerpo.opacity = k; matPant.opacity = k; camara.material.opacity = k; matCuerpo.depthWrite = k > 0.5; },
    detras() { return g.localToWorld(new THREE.Vector3(0, 0.1, -0.03)); },
  };
  g.userData.pantalla('bloqueo'); return g;
}

// ---------- ondas NFC y paquete de datos ----------
function ondas() {
  const g = new THREE.Group(); const aros = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.006, 8, 64), new THREE.MeshBasicMaterial({ color: VX.cian, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    g.add(m); aros.push(m);
  }
  g.userData.actualizar = (t, activo, desde, hasta) => {
    aros.forEach((a, i) => {
      const f = (t * 1.3 + i / 4) % 1; a.position.lerpVectors(desde, hasta, f); a.lookAt(hasta.clone().add(hasta.clone().sub(desde)));
      const k = 0.6 + f * 1.4; a.scale.set(k, k, k); a.material.opacity = Math.sin(Math.PI * f) * 0.9 * activo;
    });
  };
  scene.add(g); return g;
}
function etiqueta3D(txt, color = VX.cian) {
  const l = lienzo(512, 128, (x, w, h) => { x.fillStyle = 'rgba(10,15,31,0.85)'; rr(x, 4, 4, w - 8, h - 8, 60); x.fill(); x.strokeStyle = color; x.lineWidth = 6; rr(x, 4, 4, w - 8, h - 8, 60); x.stroke(); texto(x, txt, w / 2, h / 2 + 2, 46, '#fff', 800); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.tex, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(0.34, 0.085, 1); s.renderOrder = 10; return s;
}
function paquete(txt) {
  const g = new THREE.Group();
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 24), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: VX.cian, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(0.35, 0.35, 1);
  const et = etiqueta3D(txt); et.position.y = 0.14; g.add(bola, halo, et); g.visible = false; scene.add(g);
  g.userData.mover = (k, desde, hasta, alto = 0.25) => { g.visible = k > 0 && k < 1; const p = new THREE.Vector3().lerpVectors(desde, hasta, k); p.y += Math.sin(Math.PI * k) * alto; g.position.copy(p); };
  return g;
}

// ---------- cocina ----------
function cocina() {
  const g = new THREE.Group();
  const muro = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.2), new THREE.MeshStandardMaterial({ color: '#1c2238', roughness: 0.9 })); muro.position.set(0, 0.4, 0); g.add(muro);
  const ui = lienzo(800, 500);
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.8), new THREE.MeshBasicMaterial({ map: ui.tex, toneMapped: false })); pant.position.set(0, 0.75, 0.11); g.add(pant);
  const marco = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.88, 0.04), new THREE.MeshStandardMaterial({ color: '#0b0c10', metalness: 0.6 })); marco.position.set(0, 0.75, 0.09); g.add(marco);
  texto; // (nada)
  const cartel = lienzo(600, 140, (x, w, h) => { texto(x, 'COCINA', w / 2, h / 2, 80, '#ffb35c', 900); });
  const c2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.21), new THREE.MeshBasicMaterial({ map: cartel.tex, transparent: true, toneMapped: false })); c2.position.set(0, 1.4, 0.11); g.add(c2);
  g.userData.pantalla = (nueva, pulso, mesa = 'MESA 4', det = '2× Bravas · 1× Croquetas') => ui.pintar(`${nueva}|${Math.round(pulso * 10)}|${mesa}`, (x, w, h) => {
    x.fillStyle = '#0f1424'; x.fillRect(0, 0, w, h); texto(x, 'PEDIDOS', 30, 40, 32, '#9aa4c7', 800, 'left');
    const tickets = [['Mesa 2', '1× Calamares'], ['Mesa 9', '2× Caña']]; if (nueva) tickets.unshift([mesa, det]);
    tickets.forEach(([m, d], i) => { const y = 80 + i * 135; const nv = nueva && i === 0;
      x.fillStyle = nv ? `rgba(63,125,251,${0.75 + 0.25 * pulso})` : '#1d2440'; rr(x, 24, y, w - 48, 115, 18); x.fill();
      texto(x, m, 50, y + 40, nv ? 46 : 38, '#fff', 900, 'left'); texto(x, d, 50, y + 86, 28, nv ? '#fff' : '#9aa4c7', 600, 'left');
      if (nv) texto(x, 'NUEVO', w - 60, y + 40, 28, VX.amarillo, 900, 'right'); });
  });
  g.userData.pantalla(false, 0); return g;
}

// ---------- personaje low-poly ----------
function persona(camiseta = '#3F7DFB', piel = '#e0ac69', delantal = false) {
  const g = new THREE.Group(); const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 16), m(camiseta)); torso.position.y = 1.05; torso.castShadow = true; g.add(torso);
  if (delantal) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.02), m('#111')); d.position.set(0, 0.92, 0.17); g.add(d); }
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 24), m(piel)); cabeza.position.y = 1.52; cabeza.castShadow = true; g.add(cabeza);
  const pelo = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), m('#2b1d14')); pelo.position.y = 1.54; g.add(pelo);
  const ojoM = new THREE.MeshBasicMaterial({ color: '#111' }); for (const lx of [-0.05, 0.05]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), ojoM); o.position.set(lx, 1.54, 0.138); g.add(o); }
  const brazo = (lado) => { const piv = new THREE.Group(); piv.position.set(0.22 * lado, 1.3, 0); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.38, 4, 10), m(camiseta)); b.position.y = -0.22; b.castShadow = true; piv.add(b); const mano = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), m(piel)); mano.position.y = -0.46; piv.add(mano); g.add(piv); return piv; };
  const pierna = (lado) => { const piv = new THREE.Group(); piv.position.set(0.09 * lado, 0.72, 0); const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.5, 4, 10), m('#1d2333')); p.position.y = -0.33; p.castShadow = true; piv.add(p); g.add(piv); return piv; };
  const bI = brazo(-1), bD = brazo(1), pI = pierna(-1), pD = pierna(1);
  g.userData.pose = ({ brazoD = 0, brazoI = 0, paso = null, sentado = false } = {}) => {
    bD.rotation.z = brazoD; bI.rotation.z = -brazoI;
    if (paso !== null) { const a = Math.sin(paso) * 0.5; pI.rotation.x = a; pD.rotation.x = -a; bI.rotation.x = -a * 0.6; bD.rotation.x = a * 0.6; }
    if (sentado) { pI.rotation.x = pD.rotation.x = -Math.PI / 2; }
  };
  return g;
}

// ---------- capa 2D: títulos, subtítulos, etiquetas ----------
function contorno(t, X, Y, tam, relleno, peso = 900, borde = 12) {
  C.font = `${peso} ${tam}px ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
  C.lineJoin = 'round'; C.lineWidth = borde; C.strokeStyle = 'rgba(0,0,0,0.85)'; C.strokeText(t, X, Y); C.fillStyle = relleno; C.fillText(t, X, Y);
}
function partir(t, max, tam, peso = 900) {
  C.font = `${peso} ${tam}px ${FUENTE}`; const pal = t.split(' '); const l = []; let a = '';
  for (const p of pal) { const prueba = a ? a + ' ' + p : p; if (C.measureText(prueba).width > max && a) { l.push(a); a = p; } else a = prueba; }
  if (a) l.push(a); return l;
}
function titulo(t, k = 1, estilo = 'normal') {
  if (k <= 0) return; C.save(); C.globalAlpha = k; const tam = 78;
  const lineas = partir(t, 940, tam);
  lineas.forEach((l, i) => {
    const Y = 250 + i * (tam * 1.18) - (1 - k) * 30;
    if (estilo === 'pegatina') {
      C.font = `900 ${tam}px ${FUENTE}`; const w = C.measureText(l).width + 50; const cols = ['#ff3b5c', VX.azul, '#22c55e'];
      C.save(); C.translate(W / 2, Y); C.rotate((i % 2 ? 1 : -1) * 0.025); C.fillStyle = cols[i % 3]; rr(C, -w / 2, -tam * 0.62, w, tam * 1.2, 18); C.fill();
      C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(l, 0, 4); C.restore();
    } else contorno(l, W / 2, Y, tam, '#fff', 900, 14);
  });
  C.restore();
}
function etiqueta(t, k, color = VX.azul, Y = 560) {
  if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 1.5);
  const tam = 54; C.font = `900 ${tam}px ${FUENTE}`; const w = Math.min(1000, C.measureText(t).width + 80);
  const s = 0.85 + 0.15 * ease(clamp(k)); C.translate(W / 2, Y); C.scale(s, s);
  C.fillStyle = color === 'degradado' ? grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]) : color;
  C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 30; rr(C, -w / 2, -48, w, 96, 48); C.fill(); C.shadowBlur = 0;
  C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(t, 0, 3); C.restore();
}
function reloj(txt) {
  C.save(); C.font = `800 44px ${FUENTE}`; const w = C.measureText(txt).width + 60; C.fillStyle = 'rgba(10,15,31,0.8)'; rr(C, W - w - 50, 110, w, 76, 38); C.fill();
  C.strokeStyle = VX.naranja; C.lineWidth = 4; rr(C, W - w - 50, 110, w, 76, 38); C.stroke(); C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(txt, W - w / 2 - 50, 150); C.restore();
}
function burbuja(usuario, t, k) {
  if (k <= 0) return; C.save(); C.globalAlpha = k; const Y = 300 - (1 - k) * 40; C.fillStyle = '#fff'; C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 30;
  rr(C, 90, Y, W - 180, 230, 40); C.fill(); C.shadowBlur = 0;
  C.fillStyle = grad(C, 120, Y + 30, 220, Y + 130, [VX.naranja, '#ff3b5c']); C.beginPath(); C.arc(170, Y + 85, 50, 0, 7); C.fill();
  C.font = `600 32px ${FUENTE}`; C.fillStyle = '#666'; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(`Responder a ${usuario}`, 245, Y + 62);
  C.font = `900 54px ${FUENTE}`; C.fillStyle = '#111'; C.fillText(t, 245, Y + 130); C.restore();
}
function marcaAgua() { C.save(); C.globalAlpha = 0.7; logoVisax(C, W / 2 - 150, 1792, 52); C.font = `800 34px ${FUENTE}`; C.fillStyle = '#fff'; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText('visaxnfc.es', W / 2 - 80, 1812); C.restore(); }
function vineta() { const g = C.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); C.fillStyle = g; C.fillRect(0, 0, W, H); }

let trozos = [];
function prepararSubtitulos(palabras) {
  trozos = []; let a = [];
  palabras.forEach((p, i) => {
    a.push(p); const sig = palabras[i + 1];
    if (/[.,?!…:]$/.test(p.p) || a.length >= 3 || !sig || sig.t - p.fin > 0.35 || sig.q !== p.q) { trozos.push(a); a = []; }
  });
}
function subtitulos(t) {
  const i = trozos.findIndex((tr, k) => t >= tr[0].t - 0.05 && t < (trozos[k + 1] ? trozos[k + 1][0].t - 0.05 : tr[tr.length - 1].fin + 0.6));
  if (i < 0) return; const tr = trozos[i]; const tam = 92; C.font = `900 ${tam}px ${FUENTE}`;
  const limpias = tr.map(p => p.p.replace(/[,.…:]$/, '').toUpperCase());
  const anchos = limpias.map(s => C.measureText(s + ' ').width); const total = anchos.reduce((a, b) => a + b, 0);
  let X = W / 2 - total / 2; const Y = 1430; const pop = prog(t, tr[0].t - 0.05, tr[0].t + 0.1);
  C.save(); C.translate(W / 2, Y); C.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop); C.translate(-W / 2, -Y);
  limpias.forEach((s, k) => {
    const activa = t >= tr[k].t - 0.03; const color = activa && (k === limpias.length - 1 || t < tr[k + 1].t) ? VX.amarillo : '#fff';
    C.textAlign = 'left'; C.textBaseline = 'middle'; C.lineJoin = 'round'; C.lineWidth = 16; C.strokeStyle = 'rgba(0,0,0,0.9)'; C.strokeText(s, X, Y); C.fillStyle = activa ? color : 'rgba(255,255,255,0.55)'; C.fillText(s, X, Y); X += anchos[k];
  });
  C.restore();
}

// ---------- cámara ----------
function camara(t, tomas) {
  let T = tomas[0]; for (const x of tomas) if (t >= x.a) T = x;
  const k = T.b ? prog(t, T.a, T.b) : 0; const de = T.de, a = T.a2 || T.de;
  const p = new THREE.Vector3(lerp(de[0], a[0], k), lerp(de[1], a[1], k), lerp(de[2], a[2], k));
  const l = new THREE.Vector3(lerp(de[3], a[3], k), lerp(de[4], a[4], k), lerp(de[5], a[5], k));
  // los planos cercanos se alejan para que quepan móvil y tarjeta en el vertical
  const d = p.distanceTo(l); const nd = d < 3 ? d * 1.8 : d + 2.4;
  p.sub(l).setLength(nd).add(l);
  cam.position.copy(p); cam.lookAt(l);
  if (T.fov) { cam.fov = T.fov; cam.updateProjectionMatrix(); } else if (cam.fov !== 32) { cam.fov = 32; cam.updateProjectionMatrix(); }
}

// ---------- vídeos ----------
const V = {};
let palabras = [], cue = () => 0, duracion = 0, efectos = [];
const mundo = new THREE.Group(); scene.add(mundo);

V['que-pasa'] = {
  montar() {
    mundo.add(mesaGrande()); this.tj = tarjeta('carta', 4); mundo.add(this.tj); this.mv = movil(); mundo.add(this.mv);
    this.on = ondas(); this.pk = paquete('carta · mesa 4');
    const c = this.c = { tu: cue('tu'), esp: cue('espiral'), chip: cue('chip'), pilas: cue('pilas'), dir: cue('direccion'), carta: cue('carta'), todo: cue('todo'), alejas: cue('alejas'), com: cue('comenta') };
    efectos = [['tap', c.tu + 0.35], ['whoosh', c.esp - 0.2], ['ding', c.chip], ['whoosh', c.dir], ['pop', c.carta], ['whoosh', c.alejas]];
    this.tomas = [
      { a: 0, b: c.tu, de: [1.05, 0.85, 1.75, 0.02, 0.52, 0.05], a2: [0.9, 0.78, 1.45, 0.02, 0.52, 0.05] },
      { a: c.tu, b: c.esp, de: [0.9, 0.78, 1.45, 0.02, 0.52, 0.05], a2: [0.75, 0.7, 1.15, 0, 0.5, 0.05] },
      { a: c.esp - 0.2, b: c.esp + 0.8, de: [0.75, 0.7, 1.15, 0, 0.5, 0.05], a2: [0.22, 0.48, 0.78, 0, 0.42, 0] },
      { a: c.pilas, b: c.dir, de: [0.22, 0.48, 0.78, 0, 0.42, 0], a2: [0.3, 0.52, 0.86, 0, 0.45, 0] },
      { a: c.dir, b: c.carta, de: [0.55, 0.62, 0.95, 0, 0.5, 0.05], a2: [0.45, 0.7, 1.05, 0, 0.6, 0.06] },
      { a: c.carta - 0.15, b: c.alejas, de: [0.12, 0.62, 1.25, 0, 0.56, 0.06], a2: [0.08, 0.6, 1.05, 0, 0.56, 0.06] },
      { a: c.alejas, b: c.alejas + 0.8, de: [0.08, 0.6, 1.05, 0, 0.56, 0.06], a2: [0.9, 0.95, 2.1, 0, 0.6, 0.1] },
    ];
  },
  actualizar(t) {
    const c = this.c, mv = this.mv, tj = this.tj;
    const z = t < c.tu ? 0.13 : t < c.alejas ? lerp(0.13, 0.065, prog(t, c.tu, c.tu + 0.35)) : lerp(0.065, 0.75, prog(t, c.alejas, c.alejas + 0.7));
    const al = t >= c.alejas ? prog(t, c.alejas, c.alejas + 0.7) : 0;
    mv.position.set(0.2 + 0.25 * al, 0.66 + 0.45 * al, t >= c.alejas ? 0.065 + 0.25 * al : z); mv.rotation.set(-0.1, -0.15, -0.08);
    const xr = prog(t, c.esp - 0.2, c.esp + 0.5) * (1 - prog(t, c.carta - 0.4, c.carta));
    tj.userData.rayosX(xr, prog(t, c.esp, c.chip + 0.2), t > c.chip ? 0.6 + 0.4 * Math.sin((t - c.chip) * 9) : 0);
    mv.userData.opacidad(1 - 0.8 * xr);
    mv.userData.pantalla(t >= c.carta && t < c.alejas ? 'carta' : 'bloqueo');
    const activo = t > c.tu + 0.2 && t < c.alejas ? 1 : 0;
    this.on.userData.actualizar(t, activo * (1 - 0.5 * xr), mv.userData.detras(), tj.userData.centro());
    this.pk.userData.mover(clamp((t - c.dir) / 1.1), tj.userData.chipMundo(), mv.localToWorld(new THREE.Vector3(0, 0, 0.03)), 0.12);
    camara(t, this.tomas);
  },
  capa(t) {
    const c = this.c;
    titulo('¿Qué pasa en este segundo?', 1 - prog(t, c.tu - 0.2, c.tu + 0.1));
    if (entre(t, c.tu, c.esp)) etiqueta('① tu móvil crea un campo', prog(t, c.tu, c.tu + 0.3));
    if (entre(t, c.esp, c.pilas)) etiqueta('② la espiral lo recoge', prog(t, c.esp, c.esp + 0.3));
    if (entre(t, c.pilas, c.dir)) etiqueta('SIN PILAS 🔋✕', prog(t, c.pilas, c.pilas + 0.25), '#ff3b5c');
    if (entre(t, c.dir, c.carta)) etiqueta('③ le dice: carta + MESA 4', prog(t, c.dir, c.dir + 0.3));
    if (entre(t, c.carta, c.todo)) etiqueta('y se abre la carta', prog(t, c.carta, c.carta + 0.3), 'degradado');
    if (entre(t, c.todo, c.alejas)) etiqueta('menos de 1 segundo ⚡', prog(t, c.todo, c.todo + 0.3), 'degradado');
    if (entre(t, c.alejas, c.com)) etiqueta('a 10 cm… nada', prog(t, c.alejas, c.alejas + 0.3), '#444b66');
    if (t >= c.com) etiqueta('Comenta MESA 👇', prog(t, c.com, c.com + 0.3), 'degradado', 360);
  },
};

V['mesa4'] = {
  montar() {
    this.mesas = {}; const pos = { 1: [-1.6, -1.4], 2: [1.6, -1.4], 3: [-1.6, 1.3], 4: [1.6, 1.3] };
    for (const n of [1, 2, 3, 4]) { const m = mesaRedonda(n); m.position.set(pos[n][0], 0, pos[n][1]); const tj = tarjeta('carta', n); tj.scale.setScalar(0.42); m.add(tj); m.userData.tj = tj; mundo.add(m); this.mesas[n] = m; }
    this.coc = cocina(); this.coc.position.set(0, 0, -3.6); mundo.add(this.coc);
    this.mv = movil(); mundo.add(this.mv); this.on = ondas(); this.pk = paquete('MESA 4 · pedido');
    const c = this.c = { toca: cue('toca'), carta: cue('carta'), sabe: cue('sabe'), piden: cue('piden'), cocina: cue('cocina'), nadie: cue('nadie'), cuando: cue('cuando'), cuenta: cue('cuenta'), todo: cue('todo'), cuantas: cue('cuantas') };
    efectos = [['tap', c.toca + 0.3], ['pop', c.carta], ['tap', c.piden + 0.3], ['whoosh', c.piden + 0.7], ['ding', c.cocina + 0.6], ['tap', c.cuenta], ['ding', c.todo + 0.3]];
    const m4 = [1.6, 0, 1.3];
    this.tomas = [
      { a: 0, b: c.toca, de: [0.2, 5.2, 6.4, 0.2, 0, -0.4], a2: [1.2, 2.2, 4.2, 1.5, 0.2, 1.2] },
      { a: c.toca - 0.2, b: c.carta, de: [1.2, 2.2, 4.2, 1.5, 0.2, 1.2], a2: [2.05, 0.62, 2.35, m4[0], 0.3, m4[2]] },
      { a: c.carta, b: c.piden, de: [1.85, 0.5, 2.05, 1.6, 0.36, 1.48], a2: [1.75, 0.45, 1.95, 1.6, 0.36, 1.48] },
      { a: c.piden + 0.6, b: c.cocina + 0.6, de: [2.4, 1.6, 3.4, 1.0, 0.6, -0.5], a2: [0.25, 1.05, -1.2, 0, 0.75, -3.5] },
      { a: c.cuando, b: c.cuenta + 0.3, de: [2.05, 0.62, 2.35, m4[0], 0.3, m4[2]], a2: [1.8, 0.48, 1.98, 1.6, 0.36, 1.48] },
      { a: c.todo - 0.3, b: c.todo + 1.6, de: [1.2, 2.2, 4.2, 1.0, 0.2, 0.5], a2: [0, 5.6, 6.6, 0, 0, -0.6] },
    ];
  },
  actualizar(t) {
    const c = this.c, mv = this.mv, m4 = this.mesas[4], tj = m4.userData.tj;
    const base = new THREE.Vector3(1.6, 0.37, 1.3 + 0.09);
    const toque = t < c.toca ? 0.4 : lerp(0.4, 0.035, prog(t, c.toca, c.toca + 0.35));
    const lejos = t > c.cocina ? prog(t, c.cocina, c.cocina + 0.3) * (1 - prog(t, c.cuando, c.cuando + 0.3)) : 0;
    mv.position.set(base.x, base.y + 0.05 + lejos * 0.1, base.z + toque + lejos * 0.12); mv.rotation.set(-0.15, 0, 0); mv.scale.setScalar(0.62);
    mv.visible = t > c.toca - 1.2;
    const sel = t > c.piden ? Math.min(3, 1 + Math.floor((t - c.piden) / 0.35)) : 0;
    mv.userData.pantalla(t < c.carta ? 'bloqueo' : t < c.cocina ? 'carta' : t < c.cuenta ? 'pedido' : 'cuenta', { sel, hora: '21:30' });
    this.on.userData.actualizar(t, t > c.toca + 0.2 && t < c.carta + 0.6 ? 1 : 0, mv.userData.detras(), tj.userData.centro());
    const pantCoc = this.coc.localToWorld(new THREE.Vector3(0, 0.75, 0.15));
    this.pk.userData.mover(clamp((t - c.piden - 0.6) / 1.4), mv.getWorldPosition(new THREE.Vector3()), pantCoc, 1.2);
    this.coc.userData.pantalla(t > c.piden + 2.0, t > c.piden + 2.0 ? 0.5 + 0.5 * Math.sin(t * 8) : 0);
    for (const n of [1, 2, 3, 4]) { const h = this.mesas[n].userData.halo; const k0 = c.todo + (n - 1) * 0.3; h.material.opacity = n === 4 && t < c.todo ? 0.9 * prog(t, 0.3, 1.0) : 0.9 * prog(t, k0, k0 + 0.3); }
    camara(t, this.tomas);
  },
  capa(t) {
    const c = this.c;
    reloj(t < c.piden ? 'SÁB 21:30' : t < c.cuando ? 'SÁB 21:32' : 'SÁB 22:38');
    titulo('Sábado 21:30. La mesa 4 toca la tarjeta.', 1 - prog(t, c.carta - 0.3, c.carta));
    if (entre(t, c.carta, c.piden)) etiqueta('① la carta ya sabe qué mesa es', prog(t, c.carta, c.carta + 0.3));
    if (entre(t, c.piden, c.nadie)) etiqueta('② llega a cocina: MESA 4', prog(t, c.piden, c.piden + 0.3));
    if (entre(t, c.nadie, c.cuando)) etiqueta('nadie lo apuntó ✍️✕', prog(t, c.nadie, c.nadie + 0.3), '#ff3b5c');
    if (entre(t, c.cuenta, c.todo)) etiqueta('③ la cuenta, igual', prog(t, c.cuenta, c.cuenta + 0.3));
    if (entre(t, c.todo, c.cuantas)) etiqueta('un toque en cada mesa', prog(t, c.todo, c.todo + 0.3), 'degradado');
    if (t >= c.cuantas) etiqueta('¿y en tu bar? 👇', prog(t, c.cuantas, c.cuantas + 0.3), 'degradado', 360);
  },
};

V['boton'] = {
  montar() {
    mundo.add(mesaGrande());
    this.tjs = { carta: tarjeta('carta', 4), resenas: tarjeta('resenas', 0), redes: tarjeta('redes', 0) };
    this.tjs.carta.position.x = -0.85; this.tjs.redes.position.x = 0.85; Object.values(this.tjs).forEach(x => mundo.add(x));
    this.datafono = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.62), new THREE.MeshStandardMaterial({ color: '#e9ecf3', roughness: 0.4 })); b.position.y = 0.06; b.castShadow = true;
      const p = lienzo(256, 160, (x, w, h) => { x.fillStyle = '#0f172a'; x.fillRect(0, 0, w, h); texto(x, '12,40 €', w / 2, 60, 40, '#fff', 800); iconoNFC(x, w / 2 + 12, 120, 50, VX.cian); });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), new THREE.MeshBasicMaterial({ map: p.tex, toneMapped: false })); s.rotation.x = -Math.PI / 2 + 0.25; s.position.set(0, 0.125, -0.12); this.datafono.add(b, s); }
    this.datafono.position.set(1.75, 0, 0.7); mundo.add(this.datafono);
    this.mv = movil(); mundo.add(this.mv); this.ip = movil('#e8e6e1'); mundo.add(this.ip); this.on = ondas();
    const c = this.c = { lo: cue('lo'), pagas: cue('pagas'), si: cue('si'), iphone: cue('iphone'), sirve2: cue('sirve', 2), esto: cue('esto'), carta: cue('carta'), toque: cue('toque'), resenas: cue('resenas'), otro2: cue('otro', 2), insta: cue('instagram'), que: cue('que', 3) };
    efectos = [['pop', 0.3], ['tap', c.pagas + 0.2], ['ding', c.pagas + 0.5], ['whoosh', c.si], ['tap', c.esto + 0.3], ['tap', c.toque], ['tap', c.otro2], ['whoosh', c.que]];
    this.tomas = [
      { a: 0, b: c.lo, de: [0.25, 0.85, 1.55, 0, 0.7, 0.3], a2: [0.15, 0.8, 1.35, 0, 0.7, 0.3] },
      { a: c.lo, b: c.pagas + 0.3, de: [1.0, 1.0, 1.9, 1.5, 0.3, 0.6], a2: [2.3, 0.75, 1.8, 1.75, 0.2, 0.7] },
      { a: c.si, b: c.sirve2, de: [-0.25, 0.85, 1.55, 0, 0.7, 0.3], a2: [-0.15, 0.8, 1.35, 0, 0.7, 0.3] },
      { a: c.sirve2 + 0.2, b: c.esto + 0.6, de: [0.2, 1.2, 2.6, 0, 0.4, 0], a2: [-0.4, 0.78, 1.5, -0.85, 0.5, 0.1] },
      { a: c.toque - 0.25, b: c.toque + 0.4, de: [-0.4, 0.78, 1.5, -0.85, 0.5, 0.1], a2: [0.3, 0.78, 1.5, 0, 0.5, 0.1] },
      { a: c.otro2 - 0.25, b: c.otro2 + 0.4, de: [0.3, 0.78, 1.5, 0, 0.5, 0.1], a2: [1.1, 0.78, 1.5, 0.85, 0.5, 0.1] },
      { a: c.que - 0.1, b: c.que + 0.6, de: [0.25, 0.85, 1.55, 0, 0.7, 0.3], a2: [0.15, 0.8, 1.35, 0, 0.7, 0.3] },
    ];
  },
  actualizar(t) {
    const c = this.c, mv = this.mv, ip = this.ip; let objetivo = null;
    ip.visible = entre(t, c.si, c.sirve2 + 0.2); ip.position.set(0, 0.7, 0.3 + 0.0 * t); ip.userData.pantalla('bloqueo', { hora: '21:31' });
    if (t < c.lo || (t >= c.que - 0.1)) { mv.position.set(0, 0.7, 0.3); mv.rotation.set(0, 0, 0); mv.userData.pantalla('panel', { marca: prog(t < c.lo ? t : t - c.que + 0.6, 0.4, 1.2) }); }
    else if (t < c.si) { const k = prog(t, c.lo, c.pagas); const d = this.datafono.position; mv.position.set(lerp(0.6, d.x, k), lerp(0.7, 0.19, k), lerp(0.9, d.z - 0.05, k)); mv.rotation.set(-Math.PI / 2 * k, 0, 0); mv.userData.pantalla(t > c.pagas + 0.4 ? 'pago' : 'bloqueo'); objetivo = t > c.pagas ? this.datafono.localToWorld(new THREE.Vector3(0, 0.15, 0)) : null; }
    else if (t < c.sirve2 + 0.2) { mv.position.set(5, 0, 0); }
    else {
      const paso = t < c.toque ? ['carta', 'carta', -0.85] : t < c.otro2 ? ['resenas', 'resena', 0] : ['redes', 'instagram', 0.85];
      const ini = t < c.toque ? c.esto : t < c.otro2 ? c.toque : c.otro2; const k = prog(t, ini - 0.1, ini + 0.35);
      mv.position.set(paso[2], 0.56, lerp(0.45, 0.075, k)); mv.rotation.set(-0.1, 0, 0);
      mv.userData.pantalla(k > 0.8 ? paso[1] : 'bloqueo', { llenas: 5 }); objetivo = k > 0.6 ? this.tjs[paso[0]].userData.centro() : null;
    }
    this.on.userData.actualizar(t, objetivo ? 1 : 0, mv.userData.detras(), objetivo || new THREE.Vector3());
    camara(t, this.tomas);
  },
  capa(t) {
    const c = this.c;
    titulo('¿Sabes para qué sirve este BOTÓN?', 1 - prog(t, c.lo - 0.2, c.lo + 0.1), 'pegatina');
    if (entre(t, c.lo, c.si)) etiqueta('ya lo usas para PAGAR 💳', prog(t, c.lo, c.lo + 0.3));
    if (entre(t, c.si, c.sirve2)) etiqueta('iPhone: siempre activado', prog(t, c.si, c.si + 0.3), '#444b66');
    if (entre(t, c.sirve2, c.carta)) etiqueta('y sirve para ESTO 👇', prog(t, c.sirve2, c.sirve2 + 0.3), 'degradado');
    if (entre(t, c.carta, c.toque)) etiqueta('① la carta del bar', prog(t, c.carta, c.carta + 0.3));
    if (entre(t, c.toque, c.otro2)) etiqueta('② las reseñas ⭐', prog(t, c.toque, c.toque + 0.3));
    if (entre(t, c.otro2, c.que)) etiqueta('③ el Instagram del bar', prog(t, c.otro2, c.otro2 + 0.3));
    if (t >= c.que) etiqueta('¿Qué móvil tienes? 👇', prog(t, c.que, c.que + 0.3), 'degradado', 360);
  },
};

V['redes'] = {
  montar() {
    duracion = 10; mundo.add(mesaGrande()); this.tj = tarjeta('redes', 0); mundo.add(this.tj); this.mv = movil(); mundo.add(this.mv); this.on = ondas();
    efectos = [['tap', 0.15], ['pop', 0.5], ['tap', 3.2], ['ding', 3.3], ['whoosh', 6.2], ['tap', 9.85]];
    this.tomas = [{ a: 0, b: 10, de: [0.55, 0.85, 1.75, 0.1, 0.62, 0.06], a2: [0.4, 0.8, 1.55, 0.1, 0.62, 0.06] }];
  },
  actualizar(t) {
    const mv = this.mv; const fuera = prog(t, 6.0, 6.9) * (1 - prog(t, 8.8, 9.85));
    mv.position.set(0.2 + 0.25 * fuera, 0.66 + 0.45 * fuera, 0.065 + 0.25 * fuera); mv.rotation.set(-0.1, -0.15, -0.08);
    const sig = t > 3.2 && t < 9.0;
    mv.userData.pantalla(t > 0.4 && t < 6.6 ? 'instagram' : 'bloqueo', { siguiendo: sig, onda: entre(t, 3.2, 3.8) ? Math.round(prog(t, 3.2, 3.8) * 10) / 10 : 0 });
    this.on.userData.actualizar(t, fuera < 0.2 ? 1 : 0, mv.userData.detras(), this.tj.userData.centro());
    camara(t, this.tomas);
  },
  capa(t) {
    titulo('Así se ve cuando tocas la tarjeta de este bar', 1);
    if (entre(t, 3.2, 6.2)) etiqueta('1 toque = 1 seguidor', prog(t, 3.2, 3.5), 'degradado', 1430);
    if (entre(t, 6.2, 9.6)) etiqueta('sin buscar el nombre del bar', prog(t, 6.2, 6.5), VX.azul, 1430);
  },
};

V['camarero'] = {
  montar() {
    const m7 = mesaRedonda(7); mundo.add(m7); this.m7 = m7; const tj = tarjeta('camarero', 7); tj.scale.setScalar(0.42); tj.position.set(0, 0, 0.2); m7.add(tj); this.tj = tj;
    const m2 = mesaRedonda(2); m2.position.set(-2.4, 0, -2); mundo.add(m2);
    this.cli = persona('#ff7a59', '#e0ac69'); this.cli.position.set(0, -0.78, 0.95); this.cli.rotation.y = Math.PI; mundo.add(this.cli);
    this.cam = persona('#1d2333', '#c68642', true); mundo.add(this.cam);
    this.mv = movil(); mundo.add(this.mv); this.mvc = movil(); mundo.add(this.mvc); this.on = ondas();
    const c = this.c = { en: cue('en'), tocas: cue('tocas'), aviso: cue('aviso'), sin: cue('sin'), para: cue('para'), en2: cue('en', 2) };
    efectos = [['tap', c.tocas + 0.4], ['ding', c.aviso], ['whoosh', c.sin], ['pop', c.para]];
    this.tomas = [
      { a: 0, b: c.en, de: [1.6, 1.4, 3.6, -0.3, 0.6, -0.5], a2: [1.4, 1.3, 3.2, -0.3, 0.6, -0.5] },
      { a: c.en, b: c.tocas + 0.3, de: [1.4, 1.3, 3.2, -0.3, 0.6, -0.5], a2: [0.95, 0.62, 0.75, 0, 0.3, 0.2] },
      { a: c.aviso - 0.1, b: c.sin, de: [-1.55, 1.55, -0.7, -1.9, 1.2, -1.9], a2: [-1.65, 1.42, -1.15, -1.9, 1.2, -1.9] },
      { a: c.sin, b: c.para, de: [1.8, 1.6, 3.8, -0.6, 0.7, -0.6], a2: [1.5, 1.4, 3.2, -0.2, 0.6, 0] },
      { a: c.para, b: c.en2, de: [0.72, 0.45, 0.62, 0, 0.27, 0.2], a2: [0.6, 0.42, 0.55, 0, 0.27, 0.2] },
      { a: c.en2, b: c.en2 + 1.5, de: [1.4, 1.3, 3.2, -0.3, 0.6, -0.5], a2: [2.2, 2.4, 5, -0.3, 0.4, -0.5] },
    ];
  },
  actualizar(t) {
    const c = this.c;
    const mano = t < c.en ? 2.9 : lerp(2.9, 0.3, prog(t, c.en, c.en + 0.6));
    this.cli.userData.pose({ brazoD: mano, sentado: true });
    // camarero: de espaldas paseando al fondo; tras «sin» se gira y va a la mesa 7
    let px, pz, ry, paso = null;
    if (t < c.sin) { px = -1.9 + Math.sin(t * 0.5) * 0.6; pz = -1.9; ry = Math.PI; paso = t * 7; }
    else { const k = prog(t, c.sin, c.para + 0.6); px = lerp(-1.9, -0.75, k); pz = lerp(-1.9, 0.2, k); ry = lerp(Math.PI, Math.PI * 1.75, prog(t, c.sin, c.sin + 0.4)); paso = k < 1 ? t * 9 : null; }
    this.cam.position.set(px, -0.78, pz); this.cam.rotation.y = ry; this.cam.userData.pose({ brazoD: 0.15, brazoI: 0.15, paso });
    // móvil del cliente
    const k = prog(t, c.tocas - 0.2, c.tocas + 0.35); const cen = this.tj.userData.centro();
    this.mv.visible = t > c.tocas - 0.6 && t < c.sin; this.mv.scale.setScalar(0.6);
    this.mv.position.set(cen.x, cen.y + 0.02, cen.z + lerp(0.3, 0.035, k)); this.mv.rotation.set(-0.1, 0, 0);
    this.on.userData.actualizar(t, entre(t, c.tocas + 0.2, c.aviso) ? 1 : 0, this.mv.userData.detras(), cen);
    // móvil del camarero (aviso)
    this.mvc.visible = entre(t, c.aviso - 0.2, c.sin); this.mvc.position.set(-1.9, 1.2, -1.75); this.mvc.rotation.set(0, Math.PI * 0.08, 0); this.mvc.scale.setScalar(0.7);
    this.mvc.userData.pantalla('aviso', { k: Math.round(prog(t, c.aviso, c.aviso + 0.4) * 10) / 10 });
    camara(t, this.tomas);
  },
  capa(t) {
    const c = this.c;
    titulo('Nadie levanta la mano en este bar', 1 - prog(t, c.tocas - 0.3, c.tocas));
    if (entre(t, c.tocas, c.aviso)) etiqueta('① toca la tarjeta', prog(t, c.tocas, c.tocas + 0.3));
    if (entre(t, c.aviso, c.sin)) etiqueta('② aviso: MESA 7 🔔', prog(t, c.aviso, c.aviso + 0.3));
    if (entre(t, c.sin, c.para)) etiqueta('③ va directo', prog(t, c.sin, c.sin + 0.3));
    if (entre(t, c.para, c.en2)) etiqueta('pedir · la cuenta', prog(t, c.para, c.para + 0.3), 'degradado');
    if (t >= c.en2) etiqueta('¿Cuánto tardan en verte? 👇', prog(t, c.en2, c.en2 + 0.3), 'degradado', 360);
  },
};

V['pilas'] = {
  montar() {
    mundo.add(mesaGrande()); this.tj = tarjeta('carta', 4); mundo.add(this.tj); this.mv = movil(); mundo.add(this.mv); this.on = ondas();
    const c = this.c = { mira: cue('mira'), espiral: cue('espiral'), chip: cue('chip'), energia: cue('energia'), como: cue('como'), abrir: cue('abrir'), cargarla: cue('cargarla'), otra: cue('otra') };
    efectos = [['pop', 0.2], ['whoosh', c.mira], ['ding', c.chip], ['tap', c.energia + 0.5], ['pop', c.abrir + 0.3], ['whoosh', c.otra]];
    this.tomas = [
      { a: 0, b: c.mira, de: [0.9, 0.9, 1.9, 0, 0.55, 0], a2: [0.6, 0.75, 1.5, 0, 0.55, 0] },
      { a: c.mira, b: c.espiral + 0.5, de: [0.6, 0.75, 1.5, 0, 0.55, 0], a2: [0.15, 0.5, 0.8, 0, 0.45, 0] },
      { a: c.energia, b: c.abrir, de: [0.7, 0.68, 1.15, 0, 0.5, 0.05], a2: [0.55, 0.64, 1.0, 0, 0.5, 0.05] },
      { a: c.abrir, b: c.cargarla, de: [0.12, 0.62, 1.2, 0, 0.56, 0.06], a2: [0.08, 0.6, 1.02, 0, 0.56, 0.06] },
      { a: c.cargarla, b: c.otra + 1, de: [0.9, 0.95, 2.0, 0, 0.5, 0], a2: [1.2, 1.2, 2.6, 0, 0.45, 0] },
    ];
  },
  actualizar(t) {
    const c = this.c, tj = this.tj, mv = this.mv;
    tj.rotation.y = t < c.mira ? Math.sin(t * 1.4) * 0.35 : lerp(Math.sin(c.mira * 1.4) * 0.35, 0, prog(t, c.mira, c.mira + 0.5));
    const xr = prog(t, c.mira, c.mira + 0.5) * (1 - prog(t, c.abrir - 0.3, c.abrir + 0.1));
    const pulso = t > c.energia + 0.4 ? 0.7 + 0.3 * Math.sin(t * 10) : t > c.chip ? 0.6 : 0;
    tj.userData.rayosX(xr, prog(t, c.espiral - 0.2, c.chip), pulso);
    const vis = t > c.energia - 0.2; mv.visible = vis;
    const al = t >= c.cargarla ? prog(t, c.cargarla, c.cargarla + 0.6) : 0; mv.position.set(0.2 + 0.25 * al, 0.66 + 0.45 * al, t < c.cargarla ? lerp(0.6, 0.065, prog(t, c.energia, c.energia + 0.5)) : 0.065 + 0.25 * al); mv.rotation.set(-0.1, -0.15, -0.08);
    mv.userData.opacidad(1 - 0.75 * xr); mv.userData.pantalla(t > c.abrir && t < c.cargarla + 0.3 ? 'carta' : 'bloqueo');
    this.on.userData.actualizar(t, entre(t, c.energia + 0.3, c.cargarla) ? 1 : 0, mv.userData.detras(), tj.userData.centro());
    camara(t, this.tomas);
  },
  capa(t) {
    const c = this.c;
    burbuja('@dueño_de_bar', '¿Y eso no lleva pilas?', 1 - prog(t, c.mira - 0.3, c.mira));
    if (entre(t, c.espiral, c.chip)) etiqueta('una ESPIRAL (antena)', prog(t, c.espiral, c.espiral + 0.3));
    if (entre(t, c.chip, c.energia)) etiqueta('y un CHIP', prog(t, c.chip, c.chip + 0.3));
    if (entre(t, c.energia, c.como)) etiqueta('la enciende TU MÓVIL ⚡', prog(t, c.energia, c.energia + 0.3), 'degradado');
    if (entre(t, c.como, c.abrir)) etiqueta('como carga inalámbrica (mínima)', prog(t, c.como, c.como + 0.3), '#444b66');
    if (entre(t, c.abrir, c.cargarla)) etiqueta('y abre la carta', prog(t, c.abrir, c.abrir + 0.3), 'degradado');
    if (entre(t, c.cargarla, c.otra)) etiqueta('nada que cargar 🔋✕', prog(t, c.cargarla, c.cargarla + 0.3), '#ff3b5c');
    if (t >= c.otra) etiqueta('¿Otra pregunta? Déjala 👇', prog(t, c.otra, c.otra + 0.3), 'degradado', 360);
  },
};

// =====================================================================
// ESTILO 2 («más dopamina»): bar lleno, cámara siempre en movimiento, barridos con desenfoque,
// móvil 2D que entra deslizando, pastillas, contadores, capítulos arriba y subtítulos con palabra clave.
// =====================================================================

// carta con botones de mesa (pedir, camarero, cuenta)
PANT.carta2 = (x, w, h, s) => {
  x.fillStyle = '#f6f4ef'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#1a1f4a'; x.fillRect(0, 0, w, 190); texto(x, 'Bar La Esquina', 36, 95, 38, '#fff', 900, 'left');
  x.fillStyle = VX.naranja; rr(x, w - 180, 58, 150, 70, 35); x.fill(); texto(x, `Mesa ${s.mesa || 7}`, w - 105, 94, 32, '#fff', 900);
  const platos = [['Caña', '2,50 €', '#f2c94c'], ['Patatas bravas', '6,50 €', '#e0a24a'], ['Croquetas', '8,00 €', '#c9864a'], ['Calamares', '9,50 €', '#e8c27a']];
  platos.forEach(([n, p, c], i) => {
    const y = 220 + i * 140; x.fillStyle = '#fff'; rr(x, 22, y, w - 44, 120, 22); x.fill();
    x.fillStyle = c; rr(x, 38, y + 14, 92, 92, 18); x.fill();
    texto(x, n, 150, y + 44, 30, '#1a1a1a', 800, 'left'); texto(x, p, 150, y + 86, 26, '#777', 600, 'left');
    const sel = (s.sel || 0) > i && i < 3; x.fillStyle = sel ? VX.azul : '#e8e8ee'; x.beginPath(); x.arc(w - 76, y + 60, 32, 0, 7); x.fill(); texto(x, sel ? '✓' : '+', w - 76, y + 61, 38, sel ? '#fff' : '#333', 900);
  });
  const by = 800;
  [['🔔  Llamar al camarero', 'camarero', VX.naranja], ['Pedir la cuenta', 'cuenta', '#1a1f4a']].forEach(([l, k, col], i) => {
    const y = by + i * 112; const on = s.pulsado === k;
    x.fillStyle = on ? '#22c55e' : col; rr(x, 30, y, w - 60, 92, 46); x.fill(); texto(x, on ? (k === 'camarero' ? '✓ Avisado: viene ya' : '✓ Cuenta pedida') : l, w / 2, y + 47, 32, '#fff', 900);
  });
  if (s.sel) { x.fillStyle = VX.azul; rr(x, 30, h - 120, w - 60, 90, 45); x.fill(); texto(x, s.enviado ? '✓ Pedido en cocina' : `Pedir · ${s.total || ''}`, w / 2, h - 75, 34, '#fff', 900); }
};

// móvil plano 2D (encima del 3D), con su propia pantalla
const pantalla2D = lienzo(540, 1144);
function movil2D(cx, cy, esc, rot, nombre, est = {}, alfa = 1) {
  if (alfa <= 0) return;
  pantalla2D.pintar(nombre + JSON.stringify(est), (x, w, h) => PANT[nombre](x, w, h, est));
  const w = 540 * esc, h = 1144 * esc, b = 22 * esc;
  C.save(); C.globalAlpha = alfa; C.translate(cx, cy); C.rotate(rot);
  C.shadowColor = 'rgba(0,0,0,0.6)'; C.shadowBlur = 60; C.shadowOffsetY = 20;
  C.fillStyle = '#0d0f14'; rr(C, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, 70 * esc); C.fill(); C.shadowBlur = 0; C.shadowOffsetY = 0;
  C.save(); rr(C, -w / 2, -h / 2, w, h, 52 * esc); C.clip(); C.drawImage(pantalla2D.c, -w / 2, -h / 2, w, h); C.restore();
  C.fillStyle = '#0d0f14'; rr(C, -60 * esc, -h / 2 + 14 * esc, 120 * esc, 34 * esc, 17 * esc); C.fill();
  C.restore();
}
const rebote = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const entra = (t, a, d = 0.45) => rebote(clamp((t - a) / d));

function pastilla(t, X, Y, k, color = VX.azul, tam = 40) {
  if (k <= 0) return; C.save(); C.font = `900 ${tam}px ${FUENTE}`; const w = C.measureText(t).width + tam * 1.2;
  C.translate(X, Y); C.scale(k, k); C.fillStyle = color === 'degradado' ? grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]) : color;
  C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 24; rr(C, -w / 2, -tam * 0.85, w, tam * 1.7, tam * 0.85); C.fill(); C.shadowBlur = 0;
  C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(t, 0, 2); C.restore();
}
function contador(icono, valor, X, Y, color = '#fff', borde = VX.naranja) {
  C.save(); C.font = `900 44px ${FUENTE}`; const txt = `${icono} ${valor}`; const w = C.measureText(txt).width + 56;
  C.fillStyle = 'rgba(8,10,22,0.82)'; rr(C, X - w, Y, w, 78, 39); C.fill(); C.strokeStyle = borde; C.lineWidth = 4; rr(C, X - w, Y, w, 78, 39); C.stroke();
  C.fillStyle = color; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(txt, X - w / 2, Y + 41); C.restore();
}
function capitulos(nombres, actual) {
  const Y = 96, total = 960, x0 = (W - total) / 2, seg = total / nombres.length;
  nombres.forEach((n, i) => {
    const X = x0 + i * seg; const on = i === actual, hecho = i < actual;
    C.fillStyle = on ? grad(C, X, 0, X + seg, 0, [VX.cian, VX.violeta]) : hecho ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.18)';
    rr(C, X + 4, Y, seg - 8, 10, 5); C.fill();
    C.font = `800 26px ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = on ? '#fff' : 'rgba(255,255,255,0.55)'; C.fillText(n, X + seg / 2, Y + 40);
  });
}
function golpe(t, X, Y, k, tam = 150, color = '#fff') {
  if (k <= 0) return; const s = k < 1 ? lerp(2.2, 1, ease(k)) : 1; C.save(); C.globalAlpha = clamp(k * 3);
  C.translate(X, Y); C.scale(s, s); contorno(t, 0, 0, tam, color, 900, 22); C.restore();
}
const CLAVES = new Set(['mano', 'camarero', 'carta', 'cocina', 'mesa', 'cero', 'toque', 'cuenta', 'problema', 'movil', 'lleno', 'solo', 'vibra', 'descargar', 'siete', '7', '10', 'nada', 'barra', 'pedido', 'confirma', 'caja', 'comida', 'bebidas']);
function subtitulosArriba(t) {
  const i = trozos.findIndex((tr, k) => t >= tr[0].t - 0.05 && t < (trozos[k + 1] ? trozos[k + 1][0].t - 0.05 : tr[tr.length - 1].fin + 0.6));
  if (i < 0) return; const tr = trozos[i]; const tam = 70; C.font = `900 ${tam}px ${FUENTE}`;
  const pal = tr.map(p => p.p.replace(/[,.…:]$/, ''));
  const anchos = pal.map(s => C.measureText(s + ' ').width); const total = anchos.reduce((a, b) => a + b, 0);
  let X = W / 2 - total / 2; const Y = S.y || 300;
  pal.forEach((s, k) => {
    const dicha = t >= tr[k].t - 0.03; const pop = prog(t, tr[k].t - 0.05, tr[k].t + 0.12);
    const clave = CLAVES.has(norm(s)); const w = C.measureText(s).width;
    C.save(); C.translate(X + w / 2, Y); const sc = dicha ? 0.85 + 0.15 * pop : 0.85; C.scale(sc, sc);
    if (clave && dicha) { C.fillStyle = grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]); rr(C, -w / 2 - 14, -tam * 0.62, w + 28, tam * 1.22, 16); C.fill(); }
    C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineJoin = 'round';
    if (!(clave && dicha)) { C.lineWidth = 14; C.strokeStyle = 'rgba(0,0,0,0.85)'; C.strokeText(s, 0, 2); }
    C.fillStyle = dicha ? '#fff' : 'rgba(255,255,255,0.45)'; C.fillText(s, 0, 2); C.restore(); X += anchos[k];
  });
}
function cajaComentario(texto, k, cursor) {
  const Y = 1500; C.save(); C.globalAlpha = k; C.fillStyle = 'rgba(255,255,255,0.12)'; rr(C, 80, Y, W - 160, 110, 55); C.fill();
  C.strokeStyle = 'rgba(255,255,255,0.35)'; C.lineWidth = 3; rr(C, 80, Y, W - 160, 110, 55); C.stroke();
  C.font = `700 44px ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillStyle = texto ? '#fff' : 'rgba(255,255,255,0.5)';
  C.fillText(texto || 'Añade un comentario…', 130, Y + 57); if (cursor && texto) { const w = C.measureText(texto).width; C.fillRect(134 + w, Y + 30, 4, 54); }
  C.fillStyle = grad(C, W - 190, 0, W - 100, 0, [VX.cian, VX.violeta]); C.beginPath(); C.arc(W - 140, Y + 55, 38, 0, 7); C.fill();
  C.fillStyle = '#fff'; C.beginPath(); C.moveTo(W - 156, Y + 38); C.lineTo(W - 120, Y + 55); C.lineTo(W - 156, Y + 72); C.closePath(); C.fill(); C.restore();
}

// cámara con vuelo continuo, barridos rápidos (desenfoque) y temblor
function camara2(t, tomas) {
  let i = 0; for (let k = 0; k < tomas.length; k++) if (t >= tomas[k].a) i = k;
  const T = tomas[i], fin = tomas[i + 1] ? tomas[i + 1].a : T.a + 4;
  const barrido = T.barrido ?? 0.28; // primeros segundos de la toma: viene volando desde la anterior
  const k = clamp((t - T.a) / Math.max(0.01, fin - T.a));
  let p = new THREE.Vector3().fromArray(T.de).lerp(new THREE.Vector3().fromArray(T.a2 || T.de), ease(k));
  let l = new THREE.Vector3().fromArray(T.mira).lerp(new THREE.Vector3().fromArray(T.mira2 || T.mira), ease(k));
  let desenfoque = 0;
  if (i > 0 && t - T.a < barrido) {
    const P = tomas[i - 1]; const kb = ease(clamp((t - T.a) / barrido));
    const pp = new THREE.Vector3().fromArray(P.a2 || P.de), lp = new THREE.Vector3().fromArray(P.mira2 || P.mira);
    p = pp.lerp(p, kb); l = lp.lerp(l, kb); desenfoque = Math.sin(Math.PI * kb) * 14;
  }
  let fov = T.fov || 38; const tele = ESTILO?.tele || 1;
  if (tele !== 1) { p = l.clone().add(p.clone().sub(l).multiplyScalar(tele)); fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / tele) * 180 / Math.PI; }
  cam.up.fromArray(T.up || [0, 1, 0]); cam.position.copy(p); cam.lookAt(l);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  return desenfoque;
}

// ---------- estilo iOS: iconos vectoriales, pastillas de cristal, subtítulos limpios ----------
function icono(n, x, y, s, color = '#fff') {
  C.save(); C.translate(x, y); C.scale(s / 24, s / 24); C.strokeStyle = color; C.fillStyle = color; C.lineWidth = 2.2; C.lineCap = 'round'; C.lineJoin = 'round';
  const P = d => C.stroke(new Path2D(d)), F = d => C.fill(new Path2D(d));
  switch (n) {
    case 'reloj': C.beginPath(); C.arc(0, 0, 10, 0, 7); C.stroke(); P('M0 -6 L0 0 L4.5 3'); break;
    case 'crono': C.beginPath(); C.arc(0, 2, 9, 0, 7); C.stroke(); P('M0 2 L0 -3 M-3 -10 L3 -10 M7 -5 L9 -7'); break;
    case 'recibo': P('M-7 -10 L7 -10 L7 10 L4.5 8 L2 10 L-0.5 8 L-3 10 L-5 8 L-7 10 Z M-3.5 -5 L3.5 -5 M-3.5 -1 L3.5 -1 M-3.5 3 L1 3'); break;
    case 'mano': P('M-4 9 Q-8 6 -8 0 L-8 -3 Q-8 -5 -6 -5 Q-4 -5 -4 -3 L-4 -9 Q-4 -11 -2 -11 Q0 -11 0 -9 L0 -10 Q0 -12 2 -12 Q4 -12 4 -10 L4 -8 Q4 -10 6 -10 Q8 -10 8 -8 L8 2 Q8 9 1 10 Z'); break;
    case 'campana': P('M-7 5 L-7 -1 Q-7 -8 0 -8 Q7 -8 7 -1 L7 5 L9 7 L-9 7 Z M-2 10 Q0 12 2 10 M0 -8 L0 -10'); break;
    case 'vibra': C.beginPath(); rr(C, -5, -9, 10, 18, 2.5); C.stroke(); P('M-9 -4 L-11 -2 L-9 0 L-11 2 L-9 4 M9 -4 L11 -2 L9 0 L11 2 L9 4'); break;
    case 'check': P('M-7 0 L-2 5 L8 -6'); break;
    case 'cocina': P('M-7 4 L7 4 L7 9 L-7 9 Z M-7 4 Q-11 -2 -6 -5 Q-4 -11 0 -9 Q4 -11 6 -5 Q11 -2 7 4'); break;
    case 'nfc': for (let i = 0; i < 3; i++) { C.beginPath(); C.arc(-4, 0, 4 + i * 4, -0.8, 0.8); C.stroke(); } break;
    case 'usuario': C.beginPath(); C.arc(0, -4, 4.5, 0, 7); C.stroke(); P('M-8 10 Q-8 2 0 2 Q8 2 8 10'); break;
  }
  C.restore();
}
const TONOS = { oscuro: ['rgba(16,18,30,0.78)', 'rgba(255,255,255,0.16)'], rojo: ['rgba(214,40,57,0.92)', 'rgba(255,255,255,0.25)'], verde: ['rgba(22,163,74,0.92)', 'rgba(255,255,255,0.25)'], azul: ['rgba(63,125,251,0.92)', 'rgba(255,255,255,0.25)'], marca: ['marca', 'rgba(255,255,255,0.3)'], claro: ['rgba(255,255,255,0.92)', 'rgba(0,0,0,0.06)'] };
function pildora(txt, X, Y, k, { icono: ic = null, tono = 'oscuro', tam = 42 } = {}) {
  if (k <= 0) return; const [fondo, borde] = TONOS[tono]; const tx = tono === 'claro' ? '#111' : '#fff';
  C.save(); C.font = `700 ${tam}px Inter, ${FUENTE}`; const tw = C.measureText(txt).width; const pad = tam * 0.62, isz = ic ? tam * 0.95 : 0, gap = ic ? tam * 0.35 : 0;
  const w = tw + pad * 2 + isz + gap, h = tam * 1.75;
  C.translate(X, Y); C.scale(k, k); C.globalAlpha = clamp(k * 1.4);
  C.shadowColor = 'rgba(0,0,0,0.35)'; C.shadowBlur = 30; C.shadowOffsetY = 8;
  C.fillStyle = fondo === 'marca' ? grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]) : fondo; rr(C, -w / 2, -h / 2, w, h, h / 2); C.fill();
  C.shadowBlur = 0; C.shadowOffsetY = 0; C.strokeStyle = borde; C.lineWidth = 2; rr(C, -w / 2, -h / 2, w, h, h / 2); C.stroke();
  let x0 = -w / 2 + pad; if (ic) { icono(ic, x0 + isz / 2, 0, isz, tx); x0 += isz + gap; }
  C.fillStyle = tx; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(txt, x0, 2); C.restore();
}
function contadorIOS(ic, txt, Xder, Y, tono = 'oscuro') { C.save(); C.font = `700 40px Inter, ${FUENTE}`; const w = C.measureText(txt).width + 40 * 0.62 * 2 + 38 + 14; C.restore(); pildora(txt, Xder - w / 2, Y, 1, { icono: ic, tono, tam: 40 }); }
function golpeIOS(t, X, Y, k, tam = 140, marca = false) {
  if (k <= 0) return; const s = k < 1 ? lerp(1.9, 1, ease(k)) : 1; C.save(); C.globalAlpha = clamp(k * 3); C.translate(X, Y); C.scale(s, s);
  C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w = C.measureText(t).width;
  C.shadowColor = 'rgba(0,0,0,0.55)'; C.shadowBlur = 40; C.shadowOffsetY = 10;
  C.fillStyle = marca ? grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]) : '#fff'; C.fillText(t, 0, 0); C.restore();
}
function subtitulosIOS(t) {
  const i = trozos.findIndex((tr, k) => t >= tr[0].t - 0.05 && t < (trozos[k + 1] ? trozos[k + 1][0].t - 0.05 : tr[tr.length - 1].fin + 0.6));
  if (i < 0) return; const tr = trozos[i];
  const S = Object.assign({ voces: { k: '#FFD84D' }, tam: 66, fuente: (tam) => `800 ${tam}px Inter, ${FUENTE}`, pill: [VX.cian, VX.azul, VX.violeta], texto: '#fff', textoClave: '#fff', sombra: 'rgba(0,0,0,0.75)', borde: 0, mayus: false, giro: 0 }, ESTILO?.subs || {});
  const tam = S.tam; C.font = S.fuente(tam);
  const pal = tr.map(p => { const x = p.p.replace(/[,.…:]$/, ''); return S.mayus ? x.toUpperCase() : x; });
  const esp = C.measureText(' ').width; const anchos = pal.map(s => C.measureText(s).width); const total = anchos.reduce((a, b) => a + b, 0) + esp * (pal.length - 1) + 30;
  let X = W / 2 - total / 2; const Y = S.y || 300;
  pal.forEach((s, k) => {
    const dicha = t >= tr[k].t - 0.03; const pop = prog(t, tr[k].t - 0.05, tr[k].t + 0.12); const clave = CLAVES.has(norm(s)) && dicha; const w = anchos[k];
    C.save(); C.translate(X + w / 2, Y); const sc = dicha ? 0.9 + 0.1 * pop : 0.9; C.scale(sc, sc); if (clave && S.giro) C.rotate(S.giro);
    if (clave) { C.shadowColor = S.brilloPill || 'rgba(0,0,0,0.35)'; C.shadowBlur = 24; C.fillStyle = grad(C, -w / 2, 0, w / 2, 0, S.pill); rr(C, -w / 2 - 16, -tam * 0.66, w + 32, tam * 1.3, S.radio ?? tam * 0.65); C.fill(); C.shadowBlur = 0;
      if (S.bordePill) { C.lineWidth = S.bordePill; C.strokeStyle = S.colorBorde || '#111'; rr(C, -w / 2 - 16, -tam * 0.66, w + 32, tam * 1.3, S.radio ?? tam * 0.65); C.stroke(); } }
    C.textAlign = 'center'; C.textBaseline = 'middle';
    if (!clave) { C.shadowColor = S.sombra; C.shadowBlur = 22; C.shadowOffsetY = 4; }
    if (S.borde) { C.save(); C.shadowBlur = 0; C.lineJoin = 'round'; C.lineWidth = S.borde; C.strokeStyle = '#111'; C.strokeText(s, 0, 3); C.restore(); }
    C.fillStyle = clave ? S.textoClave : dicha ? ((S.voces || {})[tr[k].q] || S.texto) : (S.textoApagado || 'rgba(255,255,255,0.55)'); C.fillText(s, 0, 3); C.restore(); X += w + esp + (clave ? 10 : 0);
  });
}
function capitulosIOS(nombres, actual) {
  const Y = 104, total = 940, x0 = (W - total) / 2, seg = total / nombres.length;
  C.save(); C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 12;
  nombres.forEach((n, i) => { const X = x0 + i * seg; const on = i === actual, hecho = i < actual;
    C.fillStyle = on ? grad(C, X, 0, X + seg, 0, [VX.cian, VX.violeta]) : hecho ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.3)'; rr(C, X + 5, Y, seg - 10, 8, 4); C.fill();
    C.font = `${on ? 800 : 600} 25px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = on ? '#fff' : 'rgba(255,255,255,0.7)'; C.fillText(n, X + seg / 2, Y + 36); });
  C.restore();
}
const proyectar = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1]; };
function etiquetaPlano(txt, v, k, tono = 'oscuro', ic = null) { const [x, y, vis] = proyectar(v); if (vis) pildora(txt, x, y, k, { tono, tam: 34, icono: ic }); }
function rutaPlano(puntos, k, color = VX.cian) {
  if (k <= 0) return; const pts = puntos.map(proyectar); let largo = 0; const tramos = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); tramos.push(d); largo += d; }
  let resta = largo * k; C.save(); C.lineCap = 'round'; C.lineJoin = 'round';
  for (const [ancho, alfa] of [[26, 0.25], [10, 1]]) {
    C.strokeStyle = color; C.globalAlpha = alfa; C.lineWidth = ancho; C.setLineDash(ancho > 20 ? [] : [26, 16]); C.lineDashOffset = -k * 200;
    C.beginPath(); C.moveTo(pts[0][0], pts[0][1]); let r = resta; let fin = pts[0];
    for (let i = 1; i < pts.length && r > 0; i++) { const f = Math.min(1, r / tramos[i - 1]); fin = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; C.lineTo(fin[0], fin[1]); r -= tramos[i - 1]; }
    C.stroke(); if (ancho < 20) { C.setLineDash([]); C.globalAlpha = 1; C.fillStyle = '#fff'; C.beginPath(); C.arc(fin[0], fin[1], 16, 0, 7); C.fill(); C.fillStyle = color; C.beginPath(); C.arc(fin[0], fin[1], 9, 0, 7); C.fill(); }
  }
  C.restore();
}
function ticketCocina(k, t) {
  if (k <= 0) return; const s = rebote(clamp(k)); C.save(); C.translate(W / 2, 1080); C.scale(s, s); C.globalAlpha = clamp(k * 2);
  const w = 760, h = 380; C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 50; C.shadowOffsetY = 16; C.fillStyle = 'rgba(255,255,255,0.97)'; rr(C, -w / 2, -h / 2, w, h, 44); C.fill(); C.shadowBlur = 0; C.shadowOffsetY = 0;
  C.fillStyle = '#111'; C.textAlign = 'left'; C.textBaseline = 'middle'; icono('cocina', -w / 2 + 70, -h / 2 + 70, 52, '#111');
  C.font = `800 40px Inter, ${FUENTE}`; C.fillText('Cocina', -w / 2 + 120, -h / 2 + 72);
  C.fillStyle = VX.naranja; rr(C, w / 2 - 230, -h / 2 + 40, 190, 64, 32); C.fill(); C.fillStyle = '#fff'; C.font = `900 34px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillText('MESA 7', w / 2 - 135, -h / 2 + 74);
  C.textAlign = 'left'; C.font = `600 36px Inter, ${FUENTE}`; C.fillStyle = '#333';
  ['1 × Patatas bravas', '1 × Croquetas'].forEach((l, i) => { const a = clamp((t - i * 0.15) * 3); C.globalAlpha = a; C.fillText(l, -w / 2 + 70, -h / 2 + 160 + i * 62); });
  C.globalAlpha = 1; C.restore();
}

// ---------- diseño VISAX NFC real: tarjeta «Toca para ver MENÚ» y pantallas del sistema de pedidos ----------
const SERIF = 'Fraunces, Georgia, serif', SANS = `Inter, ${FUENTE}`;
function cubiertos(x, cx, cy, r, fondo = '#fff', trazo = '#1b1714') {
  x.save(); x.fillStyle = fondo; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = trazo;
  const s = r / 100;
  // tenedor
  x.fillRect(cx - 42 * s, cy - 55 * s, 7 * s, 40 * s); x.fillRect(cx - 30 * s, cy - 55 * s, 7 * s, 40 * s); x.fillRect(cx - 18 * s, cy - 55 * s, 7 * s, 40 * s);
  rr(x, cx - 44 * s, cy - 20 * s, 35 * s, 16 * s, 8 * s); x.fill(); rr(x, cx - 31 * s, cy - 8 * s, 10 * s, 70 * s, 5 * s); x.fill();
  // cuchillo
  x.beginPath(); x.moveTo(cx + 22 * s, cy - 58 * s); x.quadraticCurveTo(cx + 48 * s, cy - 40 * s, cx + 42 * s, cy + 2 * s); x.lineTo(cx + 22 * s, cy + 2 * s); x.closePath(); x.fill();
  rr(x, cx + 22 * s, cy - 2 * s, 12 * s, 64 * s, 6 * s); x.fill(); x.restore();
}
function manoMovil(x, cx, cy, s, color = '#fff') {
  x.save(); x.translate(cx, cy); x.rotate(-0.35); x.strokeStyle = color; x.lineWidth = 6 * s; x.lineJoin = 'round'; x.lineCap = 'round';
  rr(x, -22 * s, -40 * s, 44 * s, 76 * s, 9 * s); x.stroke(); x.font = `800 ${13 * s}px ${SANS}`; x.fillStyle = color; x.textAlign = 'center'; x.fillText('NFC', 0, 0);
  x.beginPath(); x.moveTo(-22 * s, 18 * s); x.quadraticCurveTo(-46 * s, 30 * s, -30 * s, 58 * s); x.lineTo(30 * s, 58 * s); x.stroke(); x.restore();
  x.save(); x.strokeStyle = color; x.lineWidth = 5 * s; x.lineCap = 'round';
  for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx - 70 * s, cy - 18 * s, (14 + i * 13) * s, Math.PI * 0.75, Math.PI * 1.25); x.stroke(); }
  x.restore();
}
function tarjetaMenu() {
  const g = new THREE.Group();
  const cara = lienzo(620, 920, (x, w, h) => {
    x.fillStyle = '#1d1916'; rr(x, 0, 0, w, h, 26); x.fill();
    const v = x.createRadialGradient(w / 2, h * 0.35, 40, w / 2, h / 2, h * 0.7); v.addColorStop(0, 'rgba(255,255,255,0.06)'); v.addColorStop(1, 'rgba(0,0,0,0.25)'); x.fillStyle = v; rr(x, 0, 0, w, h, 26); x.fill();
    cubiertos(x, w / 2, 230, 118);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 40px ${SANS}`; x.letterSpacing = '4px'; x.fillText('TOCA PARA VER', w / 2, 440);
    x.font = `900 150px ${SANS}`; x.letterSpacing = '8px'; x.fillText('MENÚ', w / 2, 560); x.letterSpacing = '0px';
    manoMovil(x, w / 2 + 30, 760, 1.25);
  });
  const lado = new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.5 });
  const frente = new THREE.MeshStandardMaterial({ map: cara.tex, roughness: 0.4 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.02), [lado, lado, lado, lado, frente, lado]);
  card.castShadow = true; card.position.y = 0.53; card.rotation.x = -0.1; g.add(card);
  const peana = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.26), new THREE.MeshStandardMaterial({ color: '#d7ecff', roughness: 0.1, transparent: true, opacity: 0.55 }));
  peana.position.y = 0.035; g.add(peana);
  g.userData = { card, centro() { return card.localToWorld(new THREE.Vector3(0, 0, 0.02)); }, rayosX() {} };
  return g;
}

// pantallas (lienzo 540×1144 del móvil; 1024×640 de tablet/monitor)
const PLATOS = [['Caña', '2,50 €', 'bebida', ['#f6c453', '#e09a2b']], ['Patatas bravas', '6,50 €', 'comida', ['#e8873a', '#b9481f']], ['Croquetas', '8,00 €', 'comida', ['#d9a066', '#9c5b2e']], ['Tinto de verano', '3,00 €', 'bebida', ['#c2304a', '#7d1630']]];
function check(x, cx, cy, s, color = '#fff') { x.save(); x.strokeStyle = color; x.lineWidth = 6 * s; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - 10 * s, cy); x.lineTo(cx - 3 * s, cy + 8 * s); x.lineTo(cx + 12 * s, cy - 9 * s); x.stroke(); x.restore(); }
PANT.cartaV = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h);
  const gl = x.createRadialGradient(w * 0.2, 60, 10, w * 0.2, 60, 420); gl.addColorStop(0, 'rgba(63,125,251,0.35)'); gl.addColorStop(1, 'rgba(63,125,251,0)'); x.fillStyle = gl; x.fillRect(0, 0, w, 500);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `600 46px ${SERIF}`; x.fillText('Bar La Esquina', 34, 120);
  x.font = `italic 600 30px ${SERIF}`; x.fillStyle = '#7fb2ff'; x.fillText('nuestra carta', 34, 162);
  x.fillStyle = grad(x, w - 190, 0, w - 34, 0, [VX.cian, VX.violeta]); rr(x, w - 190, 86, 156, 58, 29); x.fill(); x.fillStyle = '#fff'; x.font = `800 28px ${SANS}`; x.textAlign = 'center'; x.fillText(`Mesa ${s.mesa || 7}`, w - 112, 125);
  ['Bebidas', 'Para picar', 'Raciones'].forEach((t, i) => { const X = 34 + i * 165; x.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,0.08)'; rr(x, X, 200, 150, 56, 28); x.fill(); x.fillStyle = i === 0 ? '#0a0c16' : 'rgba(255,255,255,0.75)'; x.font = `700 24px ${SANS}`; x.fillText(t, X + 75, 236); });
  const sel = s.sel || 0;
  PLATOS.slice(0, 4).forEach(([n, p, , cols], i) => {
    const y = 290 + i * 150; x.fillStyle = 'rgba(255,255,255,0.05)'; rr(x, 24, y, w - 48, 134, 26); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 2; rr(x, 24, y, w - 48, 134, 26); x.stroke();
    x.fillStyle = grad(x, 40, y + 16, 140, y + 116, cols); rr(x, 40, y + 16, 102, 102, 20); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(76, y + 50, 18, 0, 7); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `700 30px ${SANS}`; x.fillText(n, 164, y + 58); x.fillStyle = 'rgba(255,255,255,0.6)'; x.font = `500 26px ${SANS}`; x.fillText(p, 164, y + 98);
    const on = sel > i && i < 3; x.fillStyle = on ? grad(x, w - 110, 0, w - 46, 0, [VX.cian, VX.violeta]) : 'rgba(255,255,255,0.12)'; x.beginPath(); x.arc(w - 78, y + 67, 32, 0, 7); x.fill();
    if (on) check(x, w - 78, y + 67, 1.3); else { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(w - 92, y + 67); x.lineTo(w - 64, y + 67); x.moveTo(w - 78, y + 53); x.lineTo(w - 78, y + 81); x.stroke(); }
  });
  if (sel) {
    const env = s.enviado; x.fillStyle = env ? '#16a34a' : grad(x, 30, 0, w - 30, 0, [VX.cian, VX.azul, VX.violeta]); rr(x, 30, h - 150, w - 60, 104, 52); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 32px ${SANS}`;
    if (env) { check(x, w / 2 - 150, h - 98, 1.4); x.fillText('Pedido enviado', w / 2 + 20, h - 87); } else x.fillText(`Pedir · ${Math.min(sel, 3)} · ${['', '2,50', '9,00', '17,00'][Math.min(sel, 3)]} €`, w / 2, h - 87);
    if (s.onda) { x.fillStyle = `rgba(255,255,255,${0.45 * (1 - s.onda)})`; x.beginPath(); x.arc(w / 2, h - 98, 40 + s.onda * 260, 0, 7); x.fill(); }
  }
};
function lineasPedido(x, X, Y, w, filtro, tam = 30, paso = 66, conEtiqueta = true) {
  PLATOS.slice(0, 3).filter(p => !filtro || p[2] === filtro).forEach(([n, , tipo], i) => {
    const y = Y + i * paso; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `700 ${tam}px ${SANS}`; x.fillText(`1 × ${n}`, X, y);
    if (conEtiqueta) { const et = tipo === 'bebida' ? 'Barra' : 'Cocina'; x.font = `800 ${tam * 0.72}px ${SANS}`; const ew = x.measureText(et).width + 28;
      x.fillStyle = tipo === 'bebida' ? 'rgba(51,198,244,0.2)' : 'rgba(255,122,26,0.22)'; rr(x, X + w - ew, y - tam * 0.85, ew, tam * 1.2, tam * 0.6); x.fill();
      x.fillStyle = tipo === 'bebida' ? '#7fdcff' : '#ffb27a'; x.textAlign = 'center'; x.fillText(et, X + w - ew / 2, y - tam * 0.12); }
  });
}
PANT.pedidoCamarero = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = `600 24px ${SANS}`; x.textAlign = 'left'; x.fillText('VISAX · Pedidos', 34, 70);
  x.fillStyle = '#fff'; x.font = `600 50px ${SERIF}`; x.fillText(s.confirmado ? 'Pedido confirmado' : 'Nuevo pedido', 34, 150);
  x.fillStyle = grad(x, 34, 0, 300, 0, [VX.cian, VX.violeta]); rr(x, 34, 190, 230, 90, 26); x.fill(); x.fillStyle = '#fff'; x.font = `900 48px ${SANS}`; x.textAlign = 'center'; x.fillText(`Mesa ${s.mesa || 7}`, 149, 252);
  x.textAlign = 'left'; x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = `600 24px ${SANS}`; x.fillText(s.resumen || 'hace 5 s · 3 productos · 17,00 €', 34, 330);
  x.fillStyle = 'rgba(255,255,255,0.05)'; rr(x, 24, 370, w - 48, 260, 26); x.fill(); if (s.lineas) s.lineas.forEach(([n, tipo], i) => { const y = 440 + i * 72; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `700 30px ${SANS}`; x.fillText(n, 50, y); const et = tipo === 'bebida' ? 'Barra' : 'Cocina'; x.font = `800 22px ${SANS}`; const ew = x.measureText(et).width + 28; x.fillStyle = tipo === 'bebida' ? 'rgba(51,198,244,0.2)' : 'rgba(255,122,26,0.22)'; rr(x, w - 50 - ew, y - 26, ew, 36, 18); x.fill(); x.fillStyle = tipo === 'bebida' ? '#7fdcff' : '#ffb27a'; x.textAlign = 'center'; x.fillText(et, w - 50 - ew / 2, y - 4); }); else lineasPedido(x, 50, 440, w - 100, null, 30, 72);
  const on = s.confirmado; x.fillStyle = on ? '#16a34a' : grad(x, 30, 0, w - 30, 0, [VX.cian, VX.azul, VX.violeta]); rr(x, 30, h - 170, w - 60, 112, 56); x.fill();
  x.fillStyle = '#fff'; x.font = `800 36px ${SANS}`; x.textAlign = 'center'; if (on) { check(x, w / 2 - 110, h - 114, 1.5); x.fillText('Confirmado', w / 2 + 20, h - 101); } else x.fillText('Confirmar', w / 2, h - 101);
  if (s.onda) { x.fillStyle = `rgba(255,255,255,${0.45 * (1 - s.onda)})`; x.beginPath(); x.arc(w / 2, h - 114, 40 + s.onda * 260, 0, 7); x.fill(); }
};
function pantallaLocal(titulo, colorTitulo) {
  return (x, w, h, s) => {
    x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = colorTitulo; x.font = `900 46px ${SANS}`; x.textAlign = 'left'; x.fillText(titulo, 40, 74);
    x.fillStyle = 'rgba(255,255,255,0.45)'; x.font = `600 26px ${SANS}`; x.textAlign = 'right'; x.fillText('VISAX · pedidos', w - 40, 72);
    const viejos = titulo === 'COCINA' ? [['Mesa 2', '1 × Calamares'], ['Mesa 5', '2 × Hamburguesa']] : [['Mesa 3', '2 × Caña'], [s.mesa === 8 ? 'Mesa 1' : 'Mesa 8', '1 × Agua']];
    const lista = s.nuevo ? [[`MESA ${s.mesa || 7}`, s.detalle]].concat(viejos) : viejos;
    lista.forEach(([m, d], i) => { const y = 120 + i * 168; const nv = s.nuevo && i === 0;
      x.fillStyle = nv ? `rgba(63,125,251,${0.75 + 0.25 * (s.pulso || 0)})` : 'rgba(255,255,255,0.06)'; rr(x, 30, y, w - 60, 146, 22); x.fill();
      x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `900 ${nv ? 50 : 40}px ${SANS}`; x.fillText(m, 60, y + 62); x.font = `600 30px ${SANS}`; x.fillStyle = nv ? '#fff' : 'rgba(255,255,255,0.6)'; x.fillText(d, 60, y + 112);
      if (nv) { x.textAlign = 'right'; x.font = `900 30px ${SANS}`; x.fillStyle = VX.amarillo; x.fillText(s.estado || 'NUEVO', w - 60, y + 60); } });
  };
}
PANT.barra = pantallaLocal('BARRA', '#7fdcff');
PANT.cocina = pantallaLocal('COCINA', '#ffb27a');
function pantalla3D(ancho, alto, marco = 0.05) {
  const g = new THREE.Group(); const ui = lienzo(1024, 640);
  const caja = new THREE.Mesh(new THREE.BoxGeometry(ancho + marco * 2, alto + marco * 2, 0.06), new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.4, metalness: 0.4 })); caja.castShadow = true; g.add(caja);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: ui.tex, toneMapped: false })); p.position.z = 0.031; g.add(p);
  g.userData.pintar = (nombre, est) => ui.pintar(nombre + JSON.stringify(est), (x, w, h) => PANT[nombre](x, w, h, est)); return g;
}
function tpv() {
  const g = new THREE.Group(); const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.4), m('#e9ebf0')); base.position.y = 0.06; base.castShadow = true;
  const pie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), m('#cfd3dc')); pie.position.set(0, 0.28, -0.05);
  const pant = pantalla3D(0.62, 0.4, 0.03); pant.position.set(0, 0.55, 0); pant.rotation.x = -0.3;
  const ui = lienzo(1024, 640, (x, w, h) => { x.fillStyle = '#f3f4f7'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1f4a'; x.fillRect(0, 0, w, 90); x.fillStyle = '#fff'; x.font = `800 44px ${SANS}`; x.fillText('Caja', 30, 60);
    for (let i = 0; i < 12; i++) { x.fillStyle = ['#ffd27a', '#ffb27a', '#9ad7ff', '#c8b6ff'][i % 4]; rr(x, 30 + (i % 4) * 240, 120 + Math.floor(i / 4) * 170, 220, 150, 18); x.fill(); } });
  pant.children[1].material.map = ui.tex;
  g.add(base, pie, pant); return g;
}

// ---------- vídeo: el sistema VISAX como funciona de verdad ----------
V['mesa7'] = {
  arriba: true,
  async montar() {
    duracion = duracion || 28;
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) {
      const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff);
    }
    scene.background = new THREE.Color('#2b2118'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff3e3'); hemi.groundColor.set('#9c7b5c'); hemi.intensity = 1.55;
    const sol = new THREE.DirectionalLight('#ffe0b5', 2.3); sol.position.set(-7, 15, 10); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 }); sol.shadow.bias = -0.0006; scene.add(sol);
    const calida = new THREE.PointLight('#ffb36b', 25, 14, 1.6); calida.position.set(-5, 4.2, 3.5); scene.add(calida);
    renderer.toneMappingExposure = 1.1;

    const { mesas } = await construirBar(mundo, () => tarjetaMenu()); this.mesas = mesas;
    const ropa = ['Male_Casual_2', 'Female_Casual', 'Female_Formal', 'Male_Beach', 'Female_Casual', 'Male_Casual_2', 'Female_Formal'];
    this.gente = []; let k = 0;
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) for (const [j, silla] of mesas[n].sillas.entries()) {
      if (n === 7 && j === 1) continue;
      const p = await personaGL(n === 7 ? 'Male_Casual_Hoodie' : ropa[k++ % ropa.length], { sentada: true, anim: n === 7 ? 'Wave' : 'Idle', desfase: k * 0.41 });
      const wp = silla.getWorldPosition(new THREE.Vector3()); p.sentar(wp.x, wp.z + (j === 0 ? -0.15 : 0.15), j === 0 ? Math.PI : 0);
      mundo.add(p.holder); this.gente.push(p); if (n === 7) this.cliente = p;
    }
    for (const [x, nom] of [[-5.0, 'Female_Formal'], [-3.4, 'Male_Casual_2']]) { const p = await personaGL(nom, { sentada: true, desfase: x }); p.sentar(x, -2.75, Math.PI, 0.5); mundo.add(p.holder); this.gente.push(p); }
    this.camarero = await personaGL('Male_Suit', { anim: 'Run' }); mundo.add(this.camarero.holder);
    this.cocinero = await personaGL('Female_Casual', { anim: 'Interact' }); this.cocinero.holder.position.set(3, 0, -3.85); this.cocinero.holder.rotation.y = Math.PI; mundo.add(this.cocinero.holder);
    this.barman = await personaGL('Male_Casual_2', { anim: 'Idle', desfase: 1.3 }); this.barman.holder.position.set(-5.2, 0, -5.4); mundo.add(this.barman.holder);
    this.gente.push(this.cocinero, this.barman);

    // sistema: tablet de barra + caja (TPV) en el extremo de la barra, pantalla de cocina en la pared
    this.tablet = pantalla3D(0.9, 0.56); this.tablet.position.set(-3.0, 1.55, -4.15); this.tablet.rotation.x = -0.35; mundo.add(this.tablet);
    const soporte = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: '#cfd3dc' })); soporte.position.set(-3.0, 1.2, -4.25); mundo.add(soporte);
    this.caja = tpv(); this.caja.position.set(-1.9, 1.0, -4.15); mundo.add(this.caja);
    this.pantCocina = pantalla3D(1.6, 1.0); this.pantCocina.position.set(5.6, 2.75, -5.55); mundo.add(this.pantCocina);

    this.mv = movil(); this.mv.scale.setScalar(0.38); mundo.add(this.mv); this.on = ondas();
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.42, 64), new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
    this.anillo.rotation.x = -Math.PI / 2; this.anillo.position.set(-5, 0.03, 3.3); mundo.add(this.anillo);
    this.halos = [1, 2, 3, 4, 5, 6, 7, 8].map(n => { const h = this.anillo.clone(); h.material = this.anillo.material.clone(); h.material.color.set(VX.cian); const p = mesas[n].g.position; h.position.set(p.x, 0.03, p.z); mundo.add(h); return h; });

    const c = this.c = {
      lleno: cue('lleno'), mesa: cue('mesa'), problema: cue('problema'), mano: cue('mano', 2), ahora: cue('ahora'), tocan: cue('tocan'), carta: cue('carta'), piden: cue('piden'),
      pedido: cue('pedido'), caja: cue('caja'), revisa: cue('revisa'), confirma: cue('confirma'), bebidas: cue('bebidas'), comida: cue('comida'), mismo: cue('mismo'), cero: cue('cero'), comenta: cue('comenta'),
    };
    efectos = [['whoosh', 0.05], ['whoosh', c.lleno - 0.1], ['whoosh', c.mesa - 0.1], ['hit', c.problema], ['pop', c.mano], ['whoosh', c.ahora - 0.1], ['tap', c.tocan + 0.3], ['whoosh', c.carta - 0.15],
      ['tick', c.carta + 0.4], ['tick', c.carta + 0.75], ['tap', c.piden + 0.5], ['whoosh', c.pedido - 0.1], ['ding', c.pedido + 0.4], ['buzz', c.caja - 0.6], ['tap', c.confirma + 0.15], ['ding', c.confirma + 0.4],
      ['pop', c.bebidas + 0.1], ['whoosh', c.comida - 0.15], ['ding', c.comida + 0.6], ['riser', c.mismo - 1.0], ['whoosh', c.mismo], ['hit', c.cero], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.42;
    const tj = mesas[7].tj.userData.centro().toArray();
    this.tomas = [
      { a: 0, de: [0.3, 30, 0.01], a2: [9, 13, 14], mira: [0, 0, 0], mira2: [-0.5, 0, 0.6], fov: 40 },
      { a: c.lleno - 0.1, de: [7.5, 4.2, 6.8], a2: [6.0, 3.8, 6.2], mira: [2.0, 1.3, 1.5], mira2: [0.5, 1.3, 1.5], fov: 40 },
      { a: c.mesa - 0.1, de: [-2.4, 3.4, 0.4], a2: [-3.2, 2.9, 1.1], mira: [-5, 1.5, 3.9], mira2: [-5, 1.6, 4.0] },
      { a: c.problema, de: [-3.6, 2.4, 1.9], a2: [-3.9, 2.2, 2.3], mira: [-5, 2.0, 4.2], mira2: [-5, 2.05, 4.2], fov: 36 },
      { a: c.ahora - 0.1, de: [tj[0] + 0.9, tj[1] + 1.1, tj[2] + 1.9], a2: [tj[0] + 0.55, tj[1] + 0.75, tj[2] + 1.35], mira: tj, mira2: tj, fov: 34 },
      { a: c.piden + 0.4, de: [0, 36, 0.01], a2: [0, 33, 0.01], mira: [0, 0, 0], mira2: [0, 0, 0], up: [1, 0, 0], fov: 38, barrido: 0.35 },
      { a: c.pedido + 0.5, de: [0.6, 3.0, -0.6], a2: [-0.2, 2.7, -1.3], mira: [-2.5, 1.5, -4.2], mira2: [-2.5, 1.5, -4.2], fov: 36 },
      { a: c.bebidas - 0.1, de: [-1.8, 2.3, -2.4], a2: [-2.2, 2.1, -2.8], mira: [-3.0, 1.55, -4.15], mira2: [-3.0, 1.55, -4.15], fov: 34 },
      { a: c.comida - 0.1, de: [7.7, 3.95, -2.4], a2: [7.5, 3.8, -2.7], mira: [4.3, 1.7, -4.9], mira2: [4.4, 1.7, -5.0], fov: 52 },
      { a: c.mismo, de: [10, 11, 13], a2: [11.5, 15, 15.5], mira: [0, 0, 0], mira2: [0, 0, 0], fov: 38 },
    ];
  },
  actualizar(t) {
    const c = this.c;
    this.cliente.animar(t < c.ahora + 0.2 ? 'Wave' : 'Idle');
    // camarero: corre entre mesas; cuando salta el pedido va a la caja (extremo de la barra) y lo confirma
    const f0 = (t * 0.22) % 2, ida = f0 < 1 ? f0 : 2 - f0;
    if (t < c.pedido) { this.camarero.holder.position.set(lerp(5.5, -0.5, ease(ida)), 0, 1.55); this.camarero.holder.rotation.y = f0 < 1 ? -Math.PI / 2 : Math.PI / 2; this.camarero.animar('Run'); }
    else { const tp = c.pedido, fp = (tp * 0.22) % 2, xp = lerp(5.5, -0.5, ease(fp < 1 ? fp : 2 - fp)); const k = prog(t, tp, tp + 1.3);
      this.camarero.holder.position.set(lerp(xp, -1.9, k), 0, lerp(1.55, -3.35, k)); this.camarero.holder.rotation.y = k < 1 ? Math.atan2(-1.9 - xp, -4.9) : Math.PI; this.camarero.animar(k < 1 ? 'Walk' : 'Interact'); }
    for (const p of this.gente) p.actualizar(t); this.camarero.actualizar(t); this.cliente.actualizar(t);
    const cen = this.mesas[7].tj.userData.centro(); const k = prog(t, c.tocan - 0.1, c.tocan + 0.3);
    this.mv.visible = entre(t, c.ahora, c.carta + 0.25);
    this.mv.position.set(cen.x + 0.03, cen.y + 0.03, cen.z + lerp(0.45, 0.06, k)); this.mv.rotation.set(-0.1, 0.35, 0); this.mv.userData.pantalla(t > c.tocan + 0.3 ? 'cartaV' : 'bloqueo', {});
    this.on.userData.actualizar(t, entre(t, c.tocan + 0.15, c.carta + 0.2) ? 1 : 0, this.mv.userData.detras(), cen);
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    const confirmado = t > c.confirma + 0.2;
    this.tablet.userData.pintar('barra', t > c.pedido + 0.3 ? { nuevo: true, detalle: confirmado ? '1 × Caña' : '1 × Caña · 1 × Bravas · 1 × Croquetas', estado: confirmado ? 'A SERVIR' : 'NUEVO', pulso } : { nuevo: false });
    this.pantCocina.userData.pintar('cocina', t > c.comida + 0.3 ? { nuevo: true, detalle: '1 × Patatas bravas · 1 × Croquetas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    this.anillo.material.opacity = t < c.ahora ? (0.55 + 0.45 * Math.sin(t * 8)) * prog(t, c.mesa - 0.2, c.mesa + 0.3) : 0;
    this.halos.forEach((h, i) => { h.material.opacity = t > c.mismo ? 0.85 * prog(t, c.mismo + i * 0.1, c.mismo + i * 0.1 + 0.25) : 0; });
    this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) {
    const c = this.c; let temblor = 0, flash = 0;
    for (const g of [c.problema, c.cero]) { const d = t - g; if (d >= 0 && d < 0.45) { temblor = Math.max(temblor, (1 - d / 0.45) * 18); flash = Math.max(flash, 1 - d / 0.25); } }
    if (entre(t, c.caja - 0.6, c.caja + 0.4)) temblor = Math.max(temblor, 4);
    return { desenfoque: this.desenfoque, temblor, flash: clamp(flash) * 0.3 };
  },
  capa(t) {
    const c = this.c;
    const g1 = C.createLinearGradient(0, 0, 0, 520); g1.addColorStop(0, 'rgba(0,0,0,0.55)'); g1.addColorStop(1, 'rgba(0,0,0,0)'); C.fillStyle = g1; C.fillRect(0, 0, W, 520);
    const g2 = C.createLinearGradient(0, H - 560, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.5)'); C.fillStyle = g2; C.fillRect(0, H - 560, W, 560);
    if (entre(t, 0.2, c.mesa)) contadorIOS('reloj', 'Vie · 22:00', W - 50, 1620);
    if (entre(t, c.mesa, c.ahora)) { const s = Math.floor(lerp(9 * 60 + 52, 10 * 60 + 4, prog(t, c.mesa, c.ahora))); contadorIOS('crono', `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} esperando`, W - 50, 1620, 'rojo'); }
    if (entre(t, c.mismo, c.comenta)) contadorIOS('mano', `Manos levantadas: ${t < c.cero ? 1 : 0}`, W - 50, 1620, t < c.cero ? 'oscuro' : 'verde');
    if (entre(t, c.lleno, c.mesa)) pildora('Un solo camarero', W / 2, 1460, entra(t, c.lleno + 0.15), { icono: 'usuario', tono: 'rojo' });
    if (entre(t, c.problema, c.ahora)) golpeIOS('¿El problema?', W / 2, 1180, prog(t, c.problema, c.problema + 0.18), 118);
    if (entre(t, c.mano, c.ahora)) pildora('La mano', W / 2, 1380, entra(t, c.mano), { icono: 'mano', tono: 'rojo', tam: 60 });
    if (entre(t, c.ahora, c.tocan)) pildora('En cada mesa', W / 2, 1460, entra(t, c.ahora), { icono: 'nfc', tono: 'marca', tam: 48 });
    // carta del cliente (2D) mientras elige y pide
    if (entre(t, c.carta - 0.1, c.piden + 0.6)) {
      const kin = entra(t, c.carta - 0.1, 0.5), kout = prog(t, c.piden + 0.3, c.piden + 0.6);
      const sel = t > c.carta + 0.35 ? Math.min(3, 1 + Math.floor((t - c.carta - 0.35) / 0.35)) : 0;
      movil2D(lerp(W + 400, 730, kin) + kout * 700, 1040, 0.6, lerp(0.22, 0.05, clamp(kin)), 'cartaV', { sel, enviado: t > c.piden + 0.5, onda: entre(t, c.piden + 0.4, c.piden + 0.8) ? Math.round(prog(t, c.piden + 0.4, c.piden + 0.8) * 8) / 8 : 0 });
      if (t > c.carta + 0.2) pildora('Sin app · sin descargar nada', W / 2 - 120, 1660, entra(t, c.carta + 0.2), { icono: 'check', tono: 'azul', tam: 36 });
    }
    // plano: el pedido viaja de la mesa 7 a la barra
    if (entre(t, c.piden + 0.4, c.pedido + 0.5)) {
      const k = prog(t, c.piden + 0.5, c.piden + 0.8);
      etiquetaPlano('Cocina', new THREE.Vector3(5, 1, -4), k, 'claro', 'cocina'); etiquetaPlano('Barra', new THREE.Vector3(-4.5, 1.5, -3.6), k, 'claro');
      etiquetaPlano('Sala', new THREE.Vector3(0, 1, 5.3), k, 'claro'); etiquetaPlano('Mesa 7', new THREE.Vector3(-5, 2.2, 3.3), k, 'marca');
      rutaPlano([[-5, 1.2, 3.3], [-3.2, 1.2, 1.55], [-2.2, 1.2, -1.2], [-2.6, 1.2, -3.6]].map(a => new THREE.Vector3(...a)), prog(t, c.piden + 0.6, c.pedido + 0.4));
    }
    if (entre(t, c.pedido + 0.5, c.bebidas - 0.1)) pildora('Pantalla de barra + móvil del camarero', W / 2, 1460, entra(t, c.pedido + 0.6), { icono: 'vibra', tono: 'marca', tam: 38 });
    // móvil del camarero junto a la caja: nuevo pedido → confirmar
    if (entre(t, c.caja - 0.7, c.bebidas)) {
      const kin = entra(t, c.caja - 0.7, 0.45), kout = prog(t, c.bebidas - 0.3, c.bebidas), vib = entre(t, c.caja - 0.6, c.caja + 0.4) ? Math.sin(t * 90) * 0.03 : 0;
      movil2D(lerp(-400, 330, kin) - kout * 700, 1040, 0.6, -0.06 + vib, 'pedidoCamarero', { confirmado: t > c.confirma + 0.2, onda: entre(t, c.confirma + 0.1, c.confirma + 0.5) ? Math.round(prog(t, c.confirma + 0.1, c.confirma + 0.5) * 8) / 8 : 0 });
    }
    // reparto: bebidas → barra, comida → cocina
    if (entre(t, c.bebidas, c.comida)) pildora('Bebidas → barra', W / 2, 1460, entra(t, c.bebidas), { icono: 'check', tono: 'azul', tam: 50 });
    if (entre(t, c.comida, c.mismo)) { pildora('Comida → cocina', W / 2, 1460, entra(t, c.comida), { icono: 'cocina', tono: 'marca', tam: 50 }); ticketCocina(prog(t, c.comida + 0.5, c.comida + 0.85), t - c.comida - 0.5); }
    if (t >= c.cero && t < c.comenta) golpeIOS('CERO', W / 2, 1180, prog(t, c.cero, c.cero + 0.18), 200, true);
    if (t >= c.comenta) {
      const k = prog(t, c.comenta - 0.2, c.comenta + 0.3); C.fillStyle = `rgba(8,10,20,${0.88 * k})`; C.fillRect(0, 0, W, H);
      logoVisax(C, W / 2 - 70, 540, 140);
      C.save(); C.globalAlpha = k; C.fillStyle = '#fff'; C.textAlign = 'center'; C.font = `600 92px ${SERIF}`; C.fillText('Comenta', W / 2, 880); C.restore();
      if (t > c.comenta + 0.25) { C.save(); const s = rebote(clamp((t - c.comenta - 0.25) / 0.4)); C.translate(W / 2, 1030); C.scale(s, s);
        C.font = `900 150px ${SANS}`; const w = C.measureText('MESA').width + 90; C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 40;
        C.fillStyle = grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]); rr(C, -w / 2, -100, w, 200, 100); C.fill(); C.shadowBlur = 0;
        C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('MESA', 0, 8); C.restore(); }
      C.save(); C.font = `italic 600 50px ${SERIF}`; C.fillStyle = '#7fb2ff'; C.textAlign = 'center'; C.globalAlpha = k; C.fillText('y te lo enseñamos en tu bar', W / 2, 1240); C.restore();
      const letras = Math.floor(clamp((t - c.comenta - 0.6) / 0.6) * 4);
      cajaComentario('MESA'.slice(0, letras), prog(t, c.comenta + 0.3, c.comenta + 0.6), Math.floor(t * 3) % 2 === 0);
    }
  },
  subtitulos: subtitulosIOS,
};

// =====================================================================
// BASE COMÚN para los vídeos del bar (mismo bar, gente, sistema y cierre)
// =====================================================================
function placaCuadrada(icono) {
  const g = new THREE.Group();
  const cara = lienzo(620, 620, (x, w, h) => {
    x.fillStyle = grad(x, 0, 0, w, h, ['#24356a', '#2c2a6e', '#3a2f86']); rr(x, 0, 0, w, h, 120); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 6; rr(x, 6, 6, w - 12, h - 12, 116); x.stroke();
    x.strokeStyle = '#5fd6ff'; x.lineCap = 'round'; x.lineWidth = 26;
    if (icono === 'wifi') { for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(w / 2, h * 0.66, 60 + i * 70, Math.PI * 1.22, Math.PI * 1.78); x.stroke(); } x.fillStyle = '#5fd6ff'; x.beginPath(); x.arc(w / 2, h * 0.66, 20, 0, 7); x.fill(); }
    else { x.lineWidth = 22; x.beginPath(); x.moveTo(w / 2 - 120, h * 0.66); x.lineTo(w / 2 - 120, h * 0.42); x.quadraticCurveTo(w / 2 - 120, h * 0.22, w / 2, h * 0.22); x.quadraticCurveTo(w / 2 + 120, h * 0.22, w / 2 + 120, h * 0.42); x.lineTo(w / 2 + 120, h * 0.66); x.lineTo(w / 2 + 150, h * 0.72); x.lineTo(w / 2 - 150, h * 0.72); x.closePath(); x.stroke();
      x.beginPath(); x.arc(w / 2, h * 0.8, 26, 0, Math.PI); x.stroke(); x.beginPath(); x.arc(w / 2 - 175, h * 0.36, 60, Math.PI * 0.85, Math.PI * 1.25); x.stroke(); x.beginPath(); x.arc(w / 2 + 175, h * 0.36, 60, -Math.PI * 0.25, Math.PI * 0.15); x.stroke(); }
    x.lineWidth = 10; x.strokeStyle = '#8fd8ff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(w - 150, 130, 22 + i * 22, -0.75, 0.75); x.stroke(); }
  });
  const lado = new THREE.MeshStandardMaterial({ color: '#1e2552', roughness: 0.4 });
  const frente = new THREE.MeshStandardMaterial({ map: cara.tex, roughness: 0.35 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.025), [lado, lado, lado, lado, frente, lado]); card.position.y = 0.38; card.rotation.x = -0.12; card.castShadow = true; g.add(card);
  const peana = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.26), new THREE.MeshStandardMaterial({ color: '#d7ecff', roughness: 0.1, transparent: true, opacity: 0.55 })); peana.position.y = 0.035; g.add(peana);
  g.userData = { card, centro() { return card.localToWorld(new THREE.Vector3(0, 0, 0.02)); }, rayosX() {} }; return g;
}
function expositorL(tipo) {
  const g = new THREE.Group();
  const cara = lienzo(620, 920, (x, w, h) => {
    if (tipo === 'instagram') {
      x.fillStyle = grad(x, 0, 0, w * 0.4, h, ['#6a2cc0', '#c1357e', '#e8483f', '#f57b2c']); rr(x, 0, 0, w, h, 34); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 30; rr(x, w / 2 - 125, 120, 250, 250, 72); x.stroke(); x.beginPath(); x.arc(w / 2, 245, 62, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2 + 80, 170, 17, 0, 7); x.fill();
      x.textAlign = 'center'; x.font = `600 52px ${SANS}`; x.fillText('Follow us on', w / 2, 500); x.font = `italic 800 92px ${SERIF}`; x.fillText('Instagram', w / 2, 610);
      manoMovil(x, w / 2 + 30, 770, 1.0);
    } else {
      x.fillStyle = '#1b1d22'; rr(x, 0, 0, w, h, 34); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `700 62px ${SANS}`; x.fillText('Review Us On', w / 2, 120);
      const cols = ['#4285F4', '#EA4335', '#FBBC05', '#34A853']; for (let i = 0; i < 4; i++) { x.strokeStyle = cols[i]; x.lineWidth = 18; x.beginPath(); x.arc(w / 2, 380, 190, i * Math.PI / 2 - 0.2, (i + 1) * Math.PI / 2 - 0.25); x.stroke(); }
      manoMovil(x, w / 2 + 20, 330, 0.9); x.font = `800 34px ${SANS}`; x.fillStyle = '#fff'; x.fillText('TAP HERE', w / 2, 420);
      const letras = 'Google'.split(''), cl = ['#4285F4', '#EA4335', '#FBBC05', '#4285F4', '#34A853', '#EA4335']; x.font = `700 84px ${SANS}`; let tw = x.measureText('Google').width, xx = w / 2 - tw / 2;
      letras.forEach((l, i) => { x.fillStyle = cl[i]; x.textAlign = 'left'; x.fillText(l, xx, 520); xx += x.measureText(l).width; });
      estrellas(x, w / 2, 700, 92, 5, 5, '#FBBC05'); for (let i = 0; i < 4; i++) { x.fillStyle = cols[i]; x.fillRect(60 + i * (w - 120) / 4, 820, (w - 120) / 4, 14); }
    }
  });
  const lado = new THREE.MeshStandardMaterial({ color: tipo === 'instagram' ? '#d84a3a' : '#16181d', roughness: 0.3 });
  const frente = new THREE.MeshStandardMaterial({ map: cara.tex, roughness: 0.3 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.02), [lado, lado, lado, lado, frente, lado]); card.position.set(0, 0.47, -0.04); card.rotation.x = -0.18; card.castShadow = true; g.add(card);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.32), lado); base.position.set(0, 0.01, 0.06); g.add(base);
  g.userData = { card, centro() { return card.localToWorld(new THREE.Vector3(0, 0, 0.02)); }, rayosX() {} }; return g;
}
// pantallas nuevas
PANT.wifiAndroid = (x, w, h, s) => {
  x.fillStyle = '#101317'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `500 44px ${SANS}`; x.textAlign = 'left'; x.fillText('Wi-Fi', 40, 130);
  [['BarLaEsquina_WiFi', s.conectado ? 'Conectado' : 'Conectando…', true], ['MOVISTAR_8A21', 'Guardada', false], ['vodafone4F2C', '', false]].forEach(([n, e, top], i) => {
    const y = 200 + i * 130; x.fillStyle = top ? 'rgba(77,163,255,0.16)' : 'rgba(255,255,255,0.04)'; rr(x, 24, y, w - 48, 112, 24); x.fill();
    x.strokeStyle = top ? '#4da3ff' : '#9aa0a6'; x.lineWidth = 6; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(78, y + 76, 10 + k * 13, Math.PI * 1.25, Math.PI * 1.75); x.stroke(); }
    x.fillStyle = '#fff'; x.font = `600 30px ${SANS}`; x.fillText(n, 130, y + 52); x.fillStyle = top ? '#4da3ff' : '#9aa0a6'; x.font = `500 24px ${SANS}`; x.fillText(e, 130, y + 88);
  });
  if (s.conectado) { x.fillStyle = '#2b2f36'; rr(x, 40, h - 200, w - 80, 110, 55); x.fill(); check(x, 100, h - 145, 1.4, '#4ade80'); x.fillStyle = '#fff'; x.font = `600 28px ${SANS}`; x.fillText('Conectado a BarLaEsquina_WiFi', 140, h - 134); }
};
PANT.wifiIphone = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `600 46px ${SERIF}`; x.fillText('WiFi de', 40, 150); x.fillText('Bar La Esquina', 40, 206);
  x.fillStyle = 'rgba(255,255,255,0.06)'; rr(x, 30, 260, w - 60, 230, 26); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.font = `600 24px ${SANS}`; x.fillText('Red', 60, 310); x.fillText('Contraseña', 60, 410);
  x.fillStyle = '#fff'; x.font = `700 32px ${SANS}`; x.fillText('BarLaEsquina_WiFi', 60, 352); x.fillText('••••••••••', 60, 452);
  const ok = s.copiada; x.fillStyle = ok ? '#16a34a' : grad(x, 30, 0, w - 30, 0, [VX.cian, VX.azul, VX.violeta]); rr(x, 30, 540, w - 60, 104, 52); x.fill(); x.fillStyle = '#fff'; x.font = `800 32px ${SANS}`; x.textAlign = 'center';
  if (ok) { check(x, w / 2 - 120, 592, 1.4); x.fillText('Contraseña copiada', w / 2 + 20, 603); } else x.fillText('Copiar contraseña', w / 2, 603);
  x.fillStyle = 'rgba(255,255,255,0.5)'; x.font = `500 24px ${SANS}`; x.fillText('Pégala en Ajustes › Wi-Fi', w / 2, 700);
};
PANT.avisos = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb27a'; x.font = `900 46px ${SANS}`; x.textAlign = 'left'; x.fillText('AVISOS', 40, 74);
  x.fillStyle = 'rgba(255,255,255,0.45)'; x.font = `600 26px ${SANS}`; x.textAlign = 'right'; x.fillText('VISAX · sala', w - 40, 72);
  if (s.mesa) { x.fillStyle = `rgba(255,122,26,${0.8 + 0.2 * (s.pulso || 0)})`; rr(x, 30, 120, w - 60, 300, 30); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 120px ${SANS}`; x.fillText(`Mesa ${s.mesa}`, w / 2, 280); x.font = `800 56px ${SANS}`; x.fillText('LLAMA', w / 2, 370); }
  else { x.fillStyle = 'rgba(255,255,255,0.35)'; x.textAlign = 'center'; x.font = `600 40px ${SANS}`; x.fillText('Sin avisos', w / 2, 300); }
  x.fillStyle = 'rgba(255,255,255,0.06)'; rr(x, 30, 450, w - 60, 150, 24); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.textAlign = 'left'; x.font = `600 32px ${SANS}`; x.fillText('Mesa 2 · atendida', 60, 540);
};
PANT.resenaG = (x, w, h, s) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); const cl = ['#4285F4', '#EA4335', '#FBBC05', '#4285F4', '#34A853', '#EA4335']; let xx = 40; x.font = `700 36px ${SANS}`; x.textAlign = 'left';
  'Google'.split('').forEach((l, i) => { x.fillStyle = cl[i]; x.fillText(l, xx, 100); xx += x.measureText(l).width; });
  x.fillStyle = '#111'; x.font = `700 40px ${SANS}`; x.fillText('Bar La Esquina', 40, 200); x.fillStyle = '#5f6368'; x.font = `500 26px ${SANS}`; x.fillText('Publicar con tu cuenta', 40, 244);
  estrellas(x, w / 2, 360, 82, 5, s.llenas ?? 0, '#FBBC05'); x.strokeStyle = '#dadce0'; x.lineWidth = 3; rr(x, 40, 460, w - 80, 240, 20); x.stroke();
  x.fillStyle = s.texto ? '#111' : '#80868b'; x.font = `500 28px ${SANS}`; x.fillText(s.texto || 'Comparte detalles de tu experiencia', 70, 510);
  x.fillStyle = '#1a73e8'; rr(x, w - 250, 760, 210, 84, 42); x.fill(); x.fillStyle = '#fff'; x.font = `700 30px ${SANS}`; x.textAlign = 'center'; x.fillText('Publicar', w - 145, 812);
};
PANT.buscarIG = (x, w, h, s) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#efefef'; rr(x, 30, 90, w - 60, 76, 18); x.fill(); x.fillStyle = '#111'; x.font = `500 32px ${SANS}`; x.textAlign = 'left'; x.fillText((s.txt || '') + '|', 70, 140);
  x.fillStyle = '#8e8e8e'; x.font = `500 28px ${SANS}`; x.fillText('Sin resultados', 40, 260); x.fillText('Prueba con otro nombre', 40, 304);
};
PANT.cartaCafe = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `600 46px ${SERIF}`; x.fillText('Bar La Esquina', 34, 120); x.font = `italic 600 30px ${SERIF}`; x.fillStyle = '#7fb2ff'; x.fillText('desayunos', 34, 162);
  [['Café con leche', s.precio || '1,30 €', ['#c89b6d', '#7a4b2a'], 'Lactosa'], ['Tostada con tomate', '2,50 €', ['#e0a24a', '#b9481f'], 'Gluten'], ['Zumo de naranja', '3,00 €', ['#ffb347', '#f57b2c'], ''], ['Croissant', '1,80 €', ['#e8c27a', '#b9822e'], 'Gluten · Huevo']].forEach(([n, p, cols, al], i) => {
    const y = 210 + i * 170; x.fillStyle = 'rgba(255,255,255,0.05)'; rr(x, 24, y, w - 48, 150, 26); x.fill(); x.fillStyle = grad(x, 40, y + 18, 150, y + 128, cols); rr(x, 40, y + 18, 112, 112, 20); x.fill();
    x.fillStyle = '#fff'; x.font = `700 30px ${SANS}`; x.fillText(n, 172, y + 56); const nuevo = i === 0 && s.nuevo; x.fillStyle = nuevo ? '#7fdcff' : 'rgba(255,255,255,0.7)'; x.font = `${nuevo ? 800 : 500} 28px ${SANS}`; x.fillText(p, 172, y + 96);
    if (al) { x.fillStyle = 'rgba(255,255,255,0.4)'; x.font = `500 22px ${SANS}`; x.fillText(`Alérgenos: ${al}`, 172, y + 130); }
  });
};

async function montarBarBase(v, { mesaCliente = 7, ropaCliente = 'Male_Casual_Hoodie', tarjeta = () => tarjetaMenu(), extraMesa = null } = {}) {
  for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) {
    const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff);
  }
  scene.background = new THREE.Color('#2b2118'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
  foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
  hemi.color.set('#fff3e3'); hemi.groundColor.set('#9c7b5c'); hemi.intensity = 1.55;
  const sol = new THREE.DirectionalLight('#ffe0b5', 2.3); sol.position.set(-7, 15, 10); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 }); sol.shadow.bias = -0.0006; scene.add(sol);
  const calida = new THREE.PointLight('#ffb36b', 25, 14, 1.6); calida.position.set(-1, 4.2, 2.5); scene.add(calida);
  renderer.toneMappingExposure = 1.1;
  const { mesas } = await construirBar(mundo, n => (extraMesa && extraMesa(n)) || tarjeta(n)); v.mesas = mesas;
  const ropa = ['Male_Casual_2', 'Female_Casual', 'Female_Formal', 'Male_Beach', 'Female_Casual', 'Male_Casual_2', 'Female_Formal'];
  v.gente = []; let k = 0;
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) for (const [j, silla] of mesas[n].sillas.entries()) {
    if (n === mesaCliente && j === 1) continue;
    const p = await personaGL(n === mesaCliente ? ropaCliente : ropa[k++ % ropa.length], { sentada: true, anim: 'Idle', desfase: k * 0.41 });
    const wp = silla.getWorldPosition(new THREE.Vector3()); p.sentar(wp.x, wp.z + (j === 0 ? -0.15 : 0.15), j === 0 ? Math.PI : 0);
    mundo.add(p.holder); v.gente.push(p); if (n === mesaCliente) v.cliente = p;
  }
  for (const [x, nom] of [[-5.0, 'Female_Formal'], [-3.4, 'Male_Casual_2']]) { const p = await personaGL(nom, { sentada: true, desfase: x }); p.sentar(x, -2.75, Math.PI, 0.5); mundo.add(p.holder); v.gente.push(p); }
  v.camarero = await personaGL('Male_Suit', { anim: 'Run' }); mundo.add(v.camarero.holder);
  v.cocinero = await personaGL('Female_Casual', { anim: 'Interact' }); v.cocinero.holder.position.set(3, 0, -3.85); v.cocinero.holder.rotation.y = Math.PI; mundo.add(v.cocinero.holder);
  v.barman = await personaGL('Male_Casual_2', { anim: 'Idle', desfase: 1.3 }); v.barman.holder.position.set(-5.2, 0, -5.4); mundo.add(v.barman.holder);
  v.gente.push(v.cocinero, v.barman);
  v.tablet = pantalla3D(0.9, 0.56); v.tablet.position.set(-3.0, 1.55, -4.15); v.tablet.rotation.x = -0.35; mundo.add(v.tablet);
  const soporte = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: '#cfd3dc' })); soporte.position.set(-3.0, 1.2, -4.25); mundo.add(soporte);
  v.caja = tpv(); v.caja.position.set(-1.9, 1.0, -4.15); mundo.add(v.caja);
  v.pantCocina = pantalla3D(1.6, 1.0); v.pantCocina.position.set(5.6, 2.75, -5.55); mundo.add(v.pantCocina);
  v.mv = movil(); v.mv.scale.setScalar(0.38); mundo.add(v.mv); v.on = ondas();
  const pc = mesas[mesaCliente].g.position;
  v.anillo = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.42, 64), new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  v.anillo.rotation.x = -Math.PI / 2; v.anillo.position.set(pc.x, 0.03, pc.z); mundo.add(v.anillo);
  v.halos = [1, 2, 3, 4, 5, 6, 7, 8].map(n => { const h = v.anillo.clone(); h.material = v.anillo.material.clone(); h.material.color.set(VX.cian); const p = mesas[n].g.position; h.position.set(p.x, 0.03, p.z); mundo.add(h); return h; });
  v.tablet.userData.pintar('barra', { nuevo: false }); v.pantCocina.userData.pintar('cocina', { nuevo: false });
  v.musica = 'beat';
}
// el camarero corre de un lado a otro por el pasillo central
function camareroCorre(v, t) { const f = (t * 0.22) % 2, ida = f < 1 ? f : 2 - f; v.camarero.holder.position.set(lerp(5.5, -0.5, ease(ida)), 0, 1.55); v.camarero.holder.rotation.y = f < 1 ? -Math.PI / 2 : Math.PI / 2; v.camarero.animar('Run'); return v.camarero.holder.position.x; }
function camareroVa(v, t, t0, dur, destino, rotFinal = Math.PI, animFinal = 'Idle') {
  const f = (t0 * 0.22) % 2, x0 = lerp(5.5, -0.5, ease(f < 1 ? f : 2 - f)); const k = prog(t, t0, t0 + dur);
  v.camarero.holder.position.set(lerp(x0, destino[0], k), 0, lerp(1.55, destino[1], k)); v.camarero.holder.rotation.y = k < 1 ? Math.atan2(destino[0] - x0, destino[1] - 1.55) : rotFinal; v.camarero.animar(k < 1 ? 'Walk' : animFinal);
}
function actualizarGente(v, t) { for (const p of v.gente) p.actualizar(t); v.camarero.actualizar(t); }
function movilEnTarjeta(v, t, tj, tToque, visibleDesde, visibleHasta, pantallaAntes, pantallaDespues, est = {}) {
  const cen = tj.userData.centro(); const k = prog(t, tToque - 0.1, tToque + 0.3);
  v.mv.visible = entre(t, visibleDesde, visibleHasta);
  v.mv.position.set(cen.x + 0.03, cen.y + 0.03, cen.z + lerp(0.45, 0.06, k)); v.mv.rotation.set(-0.1, 0.35, 0); v.mv.userData.pantalla(t > tToque + 0.3 ? pantallaDespues : pantallaAntes, est);
  v.on.userData.actualizar(t, entre(t, tToque + 0.15, visibleHasta) ? 1 : 0, v.mv.userData.detras(), cen);
}
function fxBase(v, t, golpes, vibra = []) {
  let temblor = 0, flash = 0;
  for (const g of golpes) { const d = t - g; if (d >= 0 && d < 0.45) { temblor = Math.max(temblor, (1 - d / 0.45) * 18); flash = Math.max(flash, 1 - d / 0.25); } }
  for (const [a, b] of vibra) if (entre(t, a, b)) temblor = Math.max(temblor, 4);
  return { desenfoque: v.desenfoque, temblor, flash: clamp(flash) * 0.3 };
}
function velos() {
  const g1 = C.createLinearGradient(0, 0, 0, 520); g1.addColorStop(0, 'rgba(0,0,0,0.55)'); g1.addColorStop(1, 'rgba(0,0,0,0)'); C.fillStyle = g1; C.fillRect(0, 0, W, 520);
  const g2 = C.createLinearGradient(0, H - 560, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.5)'); C.fillStyle = g2; C.fillRect(0, H - 560, W, 560);
}
function cierreComenta(t, t0, palabra, sub = 'y te lo enseñamos en tu bar') {
  if (t < t0) return;
  const k = prog(t, t0 - 0.2, t0 + 0.3); C.fillStyle = `rgba(8,10,20,${0.88 * k})`; C.fillRect(0, 0, W, H);
  logoVisax(C, W / 2 - 70, 540, 140);
  C.save(); C.globalAlpha = k; C.fillStyle = '#fff'; C.textAlign = 'center'; C.font = `600 92px ${SERIF}`; C.fillText('Comenta', W / 2, 880); C.restore();
  if (t > t0 + 0.25) { C.save(); const s = rebote(clamp((t - t0 - 0.25) / 0.4)); C.translate(W / 2, 1030); C.scale(s, s);
    const tam = palabra.length > 7 ? 104 : 140; C.font = `900 ${tam}px ${SANS}`; const w = C.measureText(palabra).width + 90; C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 40;
    C.fillStyle = grad(C, -w / 2, 0, w / 2, 0, [VX.cian, VX.azul, VX.violeta]); rr(C, -w / 2, -100, w, 200, 100); C.fill(); C.shadowBlur = 0;
    C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(palabra, 0, 8); C.restore(); }
  C.save(); C.font = `italic 600 50px ${SERIF}`; C.fillStyle = '#7fb2ff'; C.textAlign = 'center'; C.globalAlpha = k; C.fillText(sub, W / 2, 1240); C.restore();
  const letras = Math.floor(clamp((t - t0 - 0.6) / 0.7) * palabra.length);
  cajaComentario(palabra.slice(0, letras), prog(t, t0 + 0.3, t0 + 0.6), Math.floor(t * 3) % 2 === 0);
}
function bocadillo(txt, X, Y, k, cola = 'abajo') {
  if (k <= 0) return; const s = rebote(clamp(k)); C.save(); C.translate(X, Y); C.scale(s, s); C.font = `700 40px ${SANS}`;
  const w = C.measureText(txt).width + 70, h = 96; C.shadowColor = 'rgba(0,0,0,0.35)'; C.shadowBlur = 28; C.fillStyle = '#fff'; rr(C, -w / 2, -h / 2, w, h, 48); C.fill();
  C.beginPath(); C.moveTo(-20, h / 2 - 4); C.lineTo(0, h / 2 + 26); C.lineTo(20, h / 2 - 4); C.fill(); C.shadowBlur = 0;
  C.fillStyle = '#111'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(txt, 0, 2); C.restore();
}

// =====================================================================
// 5 VÍDEOS MÁS en el mismo bar: camarero, WiFi, reseñas, redes y carta
// =====================================================================
PANT.avisoEnviado = (x, w, h) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = grad(x, w / 2 - 110, 300, w / 2 + 110, 520, [VX.cian, VX.violeta]); x.beginPath(); x.arc(w / 2, 420, 110, 0, 7); x.fill(); check(x, w / 2, 420, 4);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `600 48px ${SERIF}`; x.fillText('Aviso enviado', w / 2, 640); x.font = `500 30px ${SANS}`; x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillText('El camarero viene a tu mesa', w / 2, 700);
};
PANT.fotoPlato = (x, w, h, s) => {
  x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#6b4a35'; x.fillRect(0, 140, w, 760);
  x.fillStyle = '#f4f1ea'; x.beginPath(); x.arc(w / 2, 520, 230, 0, 7); x.fill(); x.fillStyle = '#e09a2b'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(w / 2 - 110 + (i % 3) * 110, 440 + Math.floor(i / 3) * 80, 48, 30, i, 0, 7); x.fill(); }
  x.fillStyle = '#c0392b'; x.beginPath(); x.arc(w / 2 + 40, 470, 26, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h - 120, 52, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, h - 120, 64, 0, 7); x.stroke();
  if (s.flash) { x.fillStyle = `rgba(255,255,255,${s.flash})`; x.fillRect(0, 0, w, h); }
};
PANT.editor = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = `600 24px ${SANS}`; x.textAlign = 'left'; x.fillText('Carta digital · editar', 34, 80);
  x.fillStyle = '#fff'; x.font = `600 48px ${SERIF}`; x.fillText('Café con leche', 34, 170);
  x.fillStyle = 'rgba(255,255,255,0.06)'; rr(x, 30, 220, w - 60, 140, 24); x.fill(); x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = `600 24px ${SANS}`; x.fillText('Precio', 60, 266);
  x.fillStyle = '#fff'; x.font = `800 52px ${SANS}`; x.fillText(s.precio || '1,30 €', 60, 330);
  const ok = s.guardado; x.fillStyle = ok ? '#16a34a' : grad(x, 30, 0, w - 30, 0, [VX.cian, VX.azul, VX.violeta]); rr(x, 30, 420, w - 60, 104, 52); x.fill(); x.fillStyle = '#fff'; x.font = `800 32px ${SANS}`; x.textAlign = 'center';
  if (ok) { check(x, w / 2 - 170, 472, 1.4); x.fillText('Guardado en todas las mesas', w / 2 + 20, 483); } else x.fillText('Guardar', w / 2, 483);
};
function pasos(lista, t, tiempos, X = W / 2, Y = 1000) {
  const k0 = prog(t, tiempos[0] - 0.2, tiempos[0] + 0.1); if (k0 <= 0) return; C.save(); C.globalAlpha = k0;
  const w = 820, h = 120 + lista.length * 110; C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 50; C.fillStyle = 'rgba(255,255,255,0.97)'; rr(C, X - w / 2, Y - h / 2, w, h, 44); C.fill(); C.shadowBlur = 0;
  lista.forEach((l, i) => { const k = prog(t, tiempos[i], tiempos[i] + 0.15); if (k <= 0) return; const y = Y - h / 2 + 100 + i * 110; C.globalAlpha = k * k0;
    C.fillStyle = '#ff3b5c'; C.beginPath(); C.arc(X - w / 2 + 80, y, 34, 0, 7); C.fill(); C.fillStyle = '#fff'; C.font = `900 34px ${SANS}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(String(i + 1), X - w / 2 + 80, y + 2);
    C.fillStyle = '#111'; C.textAlign = 'left'; C.font = `700 44px ${SANS}`; C.fillText(l, X - w / 2 + 140, y + 2); });
  C.restore();
}
function cartaPapel(X, Y, rot, k, { precioViejo = '1,30 €', precioNuevo = null, manchas = 0 } = {}) {
  if (k <= 0) return; C.save(); C.translate(X, Y); C.rotate(rot); C.scale(lerp(0.6, 1, ease(clamp(k))), lerp(0.6, 1, ease(clamp(k)))); C.globalAlpha = clamp(k * 2);
  const w = 420, h = 600; C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 30; C.fillStyle = '#f7f1e3'; C.fillRect(-w / 2, -h / 2, w, h); C.shadowBlur = 0;
  C.fillStyle = '#2b2118'; C.textAlign = 'center'; C.font = `600 50px ${SERIF}`; C.fillText('Carta', 0, -h / 2 + 80);
  [['Café con leche', precioViejo], ['Tostada', '2,50 €'], ['Zumo', '3,00 €'], ['Croissant', '1,80 €']].forEach(([n, p], i) => { const y = -h / 2 + 170 + i * 90; C.textAlign = 'left'; C.font = `500 30px ${SERIF}`; C.fillText(n, -w / 2 + 40, y); C.textAlign = 'right'; C.fillText(p, w / 2 - 40, y);
    if (i === 0 && precioNuevo) { C.strokeStyle = '#d6283a'; C.lineWidth = 5; C.beginPath(); C.moveTo(w / 2 - 140, y - 10); C.lineTo(w / 2 - 34, y - 10); C.stroke(); C.fillStyle = '#d6283a'; C.font = `italic 600 36px ${SERIF}`; C.fillText(precioNuevo, w / 2 - 30, y + 44); C.fillStyle = '#2b2118'; } });
  for (let i = 0; i < manchas; i++) { C.fillStyle = 'rgba(176,124,32,0.35)'; C.beginPath(); C.ellipse(-80 + i * 90, 120 - i * 60, 70 - i * 10, 50 - i * 6, i, 0, 7); C.fill(); }
  C.restore();
}
function enMesa(v, n) { const p = v.mesas[n].g.position; return { x: p.x, z: p.z, tj: v.mesas[n].tj }; }
function tomaTarjeta(tj, a) { const c = tj.userData.centro().toArray(); return { a, de: [c[0] + 1.3, c[1] + 1.2, c[2] + 1.9], a2: [c[0] + 1.0, c[1] + 0.9, c[2] + 1.45], mira: c, mira2: c, fov: 34 }; }
function tomaCara(m, a) { return { a, de: [m.x + 1.6, 3.4, m.z - 3.1], a2: [m.x + 0.9, 2.9, m.z - 2.3], mira: [m.x, 1.5, m.z + 0.9], mira2: [m.x, 1.6, m.z + 1.0] }; }
function tomaCaraCerca(m, a) { return { a, de: [m.x + 1.0, 2.4, m.z - 1.4], a2: [m.x + 0.7, 2.25, m.z - 1.0], mira: [m.x, 2.0, m.z + 0.9], mira2: [m.x, 2.05, m.z + 0.9], fov: 36 }; }
const APERTURA = { a: 0, de: [0.3, 30, 0.01], a2: [9, 13, 14], mira: [0, 0, 0], mira2: [-0.5, 0, 0.6], fov: 40 };
const FINAL_ANCHO = a => ({ a, de: [10, 11, 13], a2: [11.5, 15, 15.5], mira: [0, 0, 0], mira2: [0, 0, 0], fov: 38 });
const TOMA_BARRA = a => ({ a, de: [-1.8, 2.3, -2.4], a2: [-2.2, 2.1, -2.8], mira: [-3.0, 1.55, -4.15], mira2: [-3.0, 1.55, -4.15], fov: 34 });
const halosEn = (v, t, t0) => v.halos.forEach((h, i) => { h.material.opacity = t > t0 ? 0.85 * prog(t, t0 + i * 0.1, t0 + i * 0.1 + 0.25) : 0; });
const comunCapa = { arriba: true, subtitulos: subtitulosIOS };

// ---------- 1. Llamar al camarero ----------
V['camarero2'] = { ...comunCapa,
  async montar() {
    await montarBarBase(this, { mesaCliente: 8, ropaCliente: 'Male_Casual_Hoodie', tarjeta: () => placaCuadrada('campana') });
    const c = this.c = { mesa: cue('mesa'), espaldas: cue('espaldas'), brazo: cue('brazo'), problema: cue('problema'), ve: cue('ve'), ahora: cue('ahora'), toque: cue('toque'), tablet: cue('tablet'), llama: cue('llama'),
      ve2: cue('ve', 2), directo: cue('directo'), sin: cue('sin'), mismo: cue('mismo'), cero: cue('cero'), comenta: cue('comenta') };
    this.m = enMesa(this, 8);
    efectos = [['whoosh', 0.05], ['whoosh', c.espaldas - 0.6], ['whoosh', c.brazo - 0.1], ['tick', c.brazo + 0.8], ['tick', c.brazo + 1.6], ['hit', c.problema], ['pop', c.ve], ['whoosh', c.ahora - 0.1], ['tap', c.toque + 0.3],
      ['whoosh', c.tablet - 0.2], ['ding', c.llama], ['ding', c.llama + 0.35], ['whoosh', c.ve2 - 0.1], ['pop', c.sin], ['riser', c.mismo - 1.0], ['whoosh', c.mismo], ['hit', c.cero], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.tomas = [APERTURA, { a: c.espaldas - 0.6, de: [1.6, 3.4, -1.2], a2: [2.4, 3.1, -0.6], mira: [5.2, 1.4, 3.6], mira2: [5.0, 1.4, 3.4] }, tomaCara(this.m, c.brazo - 0.1), tomaCaraCerca(this.m, c.problema),
      tomaTarjeta(this.m.tj, c.ahora - 0.1), TOMA_BARRA(c.tablet - 0.2), { a: c.ve2 - 0.1, de: [1.0, 4.8, -2.0], a2: [2.2, 4.3, -1.2], mira: [4.4, 1.2, 2.6], mira2: [4.6, 1.2, 2.8] }, FINAL_ANCHO(c.mismo)];
  },
  actualizar(t) {
    const c = this.c; this.cliente.animar(t > c.mesa - 0.3 && t < c.ahora + 0.2 ? 'Wave' : 'Idle');
    if (t < c.llama + 0.2) camareroCorre(this, t); else camareroVa(this, t, c.llama + 0.2, 1.8, [4.2, 2.6], Math.PI / 2, 'Idle');
    actualizarGente(this, t);
    movilEnTarjeta(this, t, this.m.tj, c.toque, c.ahora, c.tablet - 0.2, 'bloqueo', 'avisoEnviado');
    this.tablet.userData.pintar('avisos', t > c.llama - 0.3 && t < c.mismo ? { mesa: 4, pulso: Math.round((0.5 + 0.5 * Math.sin(t * 9)) * 4) / 4 } : {});
    this.anillo.material.opacity = t < c.ahora ? (0.55 + 0.45 * Math.sin(t * 8)) * prog(t, c.brazo - 0.2, c.brazo + 0.3) : 0;
    halosEn(this, t, c.mismo); this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { return fxBase(this, t, [this.c.problema, this.c.cero], [[this.c.llama, this.c.llama + 0.8]]); },
  capa(t) {
    const c = this.c; velos();
    if (entre(t, 0.2, c.brazo)) contadorIOS('reloj', 'Vie · 23:00', W - 50, 1620);
    if (entre(t, c.brazo, c.ahora)) { const s = Math.floor(lerp(60, 300, prog(t, c.brazo, c.ahora))); contadorIOS('crono', `0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} con la mano arriba`, W - 50, 1620, 'rojo'); }
    if (entre(t, c.espaldas, c.brazo)) pildora('De espaldas', W / 2, 1460, entra(t, c.espaldas), { icono: 'usuario', tono: 'rojo' });
    if (entre(t, c.problema, c.ahora)) golpeIOS('¿El problema?', W / 2, 1180, prog(t, c.problema, c.problema + 0.18), 118);
    if (entre(t, c.ve, c.ahora)) pildora('No te ve', W / 2, 1380, entra(t, c.ve), { icono: 'mano', tono: 'rojo', tam: 60 });
    if (entre(t, c.ahora, c.tablet - 0.2)) pildora('En cada mesa', W / 2, 1460, entra(t, c.ahora), { icono: 'campana', tono: 'marca', tam: 48 });
    if (entre(t, c.llama, c.ve2)) pildora('Mesa 4 llama', W / 2, 1460, entra(t, c.llama), { icono: 'campana', tono: 'marca', tam: 56 });
    if (entre(t, c.ve2, c.sin)) pildora('Va directo', W / 2, 1460, entra(t, c.ve2), { icono: 'check', tono: 'verde', tam: 52 });
    if (entre(t, c.sin, c.mismo)) pildora('Sin levantar la mano', W / 2, 1460, entra(t, c.sin), { icono: 'mano', tono: 'azul', tam: 46 });
    if (entre(t, c.mismo, c.comenta)) contadorIOS('mano', `Manos en el aire: ${t < c.cero ? 1 : 0}`, W - 50, 1620, t < c.cero ? 'oscuro' : 'verde');
    if (t >= c.cero && t < c.comenta) golpeIOS('CERO', W / 2, 1180, prog(t, c.cero, c.cero + 0.18), 200, true);
    cierreComenta(t, c.comenta, 'CAMARERO');
  },
};

// ---------- 2. WiFi ----------
V['wifi'] = { ...comunCapa,
  async montar() {
    await montarBarBase(this, { mesaCliente: 2, ropaCliente: 'Female_Casual', tarjeta: () => placaCuadrada('wifi') });
    const c = this.c = { lleno: cue('lleno'), cual: cue('cual'), otra: cue('otra'), otra2: cue('otra', 2), problema: cue('problema'), contrasena: cue('contrasena', 2), ahora: cue('ahora'), acercan: cue('acercan'),
      android: cue('android'), iphone: cue('iphone'), copiar: cue('copiar'), nadie: cue('nadie'), nadie2: cue('nadie', 2), mismo: cue('mismo'), cero: cue('cero'), comenta: cue('comenta') };
    this.m = enMesa(this, 2); this.m6 = enMesa(this, 6); this.m1 = enMesa(this, 1);
    efectos = [['whoosh', 0.05], ['whoosh', c.lleno - 0.1], ['whoosh', c.cual - 0.1], ['pop', c.cual + 0.2], ['whoosh', c.otra - 0.1], ['pop', c.otra + 0.1], ['whoosh', c.otra2 - 0.1], ['pop', c.otra2 + 0.05], ['hit', c.problema], ['pop', c.contrasena],
      ['whoosh', c.ahora - 0.1], ['tap', c.acercan + 0.3], ['whoosh', c.android - 0.1], ['ding', c.android + 0.6], ['whoosh', c.iphone - 0.1], ['tap', c.copiar + 0.3], ['ding', c.copiar + 0.4], ['pop', c.nadie], ['pop', c.nadie2], ['riser', c.mismo - 1.0], ['whoosh', c.mismo], ['hit', c.cero], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.tomas = [APERTURA, { a: c.lleno - 0.1, de: [3, 5.5, 9], a2: [2, 5, 8], mira: [0, 1, 1], mira2: [-0.4, 1, 1], fov: 40 }, tomaCara(this.m, c.cual - 0.1),
      { a: c.otra - 0.1, de: [3.2, 3.2, 0.2], a2: [2.6, 2.9, 0.9], mira: [1.8, 1.6, 4.5], mira2: [1.8, 1.6, 4.5] }, tomaCara(this.m1, c.otra2 - 0.05), tomaCaraCerca(this.m, c.problema),
      tomaTarjeta(this.m.tj, c.ahora - 0.1), { a: c.nadie - 0.1, de: [6, 4.5, 6], a2: [4, 4, 6], mira: [0, 1, 1], mira2: [0, 1, 1] }, FINAL_ANCHO(c.mismo)];
  },
  actualizar(t) {
    const c = this.c; camareroCorre(this, t); actualizarGente(this, t);
    movilEnTarjeta(this, t, this.m.tj, c.acercan, c.ahora, c.nadie - 0.1, 'bloqueo', 'wifiAndroid', { conectado: t > c.acercan + 0.6 });
    halosEn(this, t, c.mismo); this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { return fxBase(this, t, [this.c.problema, this.c.cero]); },
  capa(t) {
    const c = this.c; velos();
    if (entre(t, 0.2, c.cual)) contadorIOS('reloj', 'Sáb · 14:00', W - 50, 1620);
    if (entre(t, c.cual, c.ahora)) contadorIOS('usuario', `Veces preguntada: ${t < c.otra ? 1 : t < c.otra2 ? 2 : 3}`, W - 50, 1620, 'rojo');
    const bur = (n, t0) => { const p = proyectar(new THREE.Vector3(n.x, 3.0, n.z + 0.9)); bocadillo('¿Contraseña del WiFi?', clamp(p[0], 300, W - 300), clamp(p[1], 600, 1250), entra(t, t0)); };
    if (entre(t, c.cual, c.otra - 0.1)) bur(this.m, c.cual + 0.15);
    if (entre(t, c.otra, c.otra2 - 0.05)) { const p = proyectar(new THREE.Vector3(1.8, 3.0, 4.2)); bocadillo('¿Y la del WiFi?', clamp(p[0], 300, W - 300), clamp(p[1], 600, 1250), entra(t, c.otra + 0.05)); }
    if (entre(t, c.otra2, c.problema)) bur(this.m1, c.otra2 + 0.05);
    if (entre(t, c.problema, c.ahora)) golpeIOS('¿El problema?', W / 2, 1180, prog(t, c.problema, c.problema + 0.18), 118);
    if (entre(t, c.contrasena, c.ahora)) pildora('La contraseña', W / 2, 1380, entra(t, c.contrasena), { icono: 'usuario', tono: 'rojo', tam: 58 });
    if (entre(t, c.ahora, c.acercan)) pildora('En cada mesa', W / 2, 1460, entra(t, c.ahora), { icono: 'nfc', tono: 'marca', tam: 48 });
    if (entre(t, c.android - 0.1, c.nadie)) {
      const kin = entra(t, c.android - 0.1, 0.45);
      movil2D(lerp(-400, 300, kin), 1020, 0.5, -0.07, 'wifiAndroid', { conectado: t > c.android + 0.5 });
      pildora('Android: se conecta solo', 300, 1440, entra(t, c.android + 0.3), { icono: 'check', tono: 'verde', tam: 32 });
      if (t > c.iphone - 0.1) { const k2 = entra(t, c.iphone - 0.1, 0.45); movil2D(lerp(W + 400, 780, k2), 1020, 0.5, 0.07, 'wifiIphone', { copiada: t > c.copiar + 0.35 });
        pildora('iPhone: botón para copiar', 780, 1440, entra(t, c.iphone + 0.3), { icono: 'check', tono: 'azul', tam: 32 }); }
    }
    if (entre(t, c.nadie, c.nadie2)) pildora('Nadie pregunta', W / 2, 1460, entra(t, c.nadie), { icono: 'check', tono: 'verde', tam: 52 });
    if (entre(t, c.nadie2, c.mismo)) pildora('Nadie teclea', W / 2, 1460, entra(t, c.nadie2), { icono: 'check', tono: 'verde', tam: 52 });
    if (entre(t, c.mismo, c.comenta)) contadorIOS('usuario', `Veces preguntada: ${t < c.cero ? 3 : 0}`, W - 50, 1620, t < c.cero ? 'oscuro' : 'verde');
    if (t >= c.cero && t < c.comenta) golpeIOS('CERO', W / 2, 1180, prog(t, c.cero, c.cero + 0.18), 200, true);
    cierreComenta(t, c.comenta, 'WIFI', 'y te lo dejamos listo');
  },
};

// ---------- 3. Reseñas de Google ----------
V['resenas'] = { ...comunCapa,
  async montar() {
    await montarBarBase(this, { mesaCliente: 2, ropaCliente: 'Female_Formal' });
    // la pareja de la mesa 2 se levanta y se va; comida en la mesa
    this.pareja = [this.cliente]; const silla2 = this.mesas[2].sillas[1].getWorldPosition(new THREE.Vector3());
    const otro = await personaGL('Male_Casual_2', { sentada: true, desfase: 0.7 }); otro.sentar(silla2.x, silla2.z + 0.15, 0); mundo.add(otro.holder); this.pareja.push(otro);
    this.mesas[2].g.add(await (async () => { const g = new THREE.Group(); const f = (await new GLTFLoader().loadAsync('./modelos/restaurante/food_dinner.gltf')).scene.clone(true); f.scale.setScalar(0.45); f.position.set(-0.25, 1.0, -0.2); g.add(f); return g; })());
    this.expo = expositorL('google'); this.expo.scale.setScalar(0.5); this.expo.position.set(-1.25, 1.0, -3.95); mundo.add(this.expo);
    this.pagadora = await personaGL('Female_Casual', { anim: 'Idle', desfase: 2 }); this.pagadora.holder.position.set(-1.25, 0, -2.95); this.pagadora.holder.rotation.y = Math.PI; mundo.add(this.pagadora.holder);
    const c = this.c = { comido: cue('comido'), van: cue('van'), resena: cue('resena'), problema: cue('problema'), cuesta: cue('cuesta'), abrir: cue('abrir'), buscar: cue('buscar'), bajar: cue('bajar'), encontrar: cue('encontrar'),
      calle: cue('calle'), ahora: cue('ahora'), toque: cue('toque'), ficha: cue('ficha'), valorar: cue('valorar'), sin: cue('sin', 2), sin2: cue('sin', 3), mismo: cue('mismo'), toque2: cue('toque', 2), comenta: cue('comenta') };
    this.m = enMesa(this, 2);
    efectos = [['pop', 0.3], ['whoosh', c.van - 0.1], ['hit', c.problema], ['tick', c.abrir], ['tick', c.buscar], ['tick', c.bajar], ['tick', c.encontrar], ['whoosh', c.calle - 0.1], ['whoosh', c.ahora - 0.1], ['tap', c.toque + 0.3],
      ['whoosh', c.ficha - 0.1], ['tick', c.valorar + 0.1], ['tick', c.valorar + 0.25], ['tick', c.valorar + 0.4], ['tick', c.valorar + 0.55], ['ding', c.valorar + 0.7], ['pop', c.sin], ['pop', c.sin2], ['riser', c.mismo - 1.0], ['whoosh', c.mismo], ['hit', c.toque2], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.tomas = [{ a: 0, de: [0.2, 3.2, -3.0], a2: [-0.6, 2.7, -2.3], mira: [-1.6, 1.2, 0.2], mira2: [-1.6, 1.2, 0.2] }, { a: c.van - 0.1, de: [-1.5, 4.2, 4.5], a2: [-3.0, 3.8, 4.2], mira: [-3.5, 1.4, 0.8], mira2: [-6.0, 1.4, 0.8] },
      { a: c.problema, de: [4, 7, 9], a2: [3.5, 6.5, 8.5], mira: [0, 1, 0], mira2: [0, 1, 0] }, { a: c.calle - 0.1, de: [-2.5, 3.6, 4.5], a2: [-3.2, 3.3, 3.8], mira: [-7, 1.4, 0.8], mira2: [-7.2, 1.4, 0.8] },
      { a: c.ahora - 0.1, de: [0.6, 2.7, -0.9], a2: [0.0, 2.4, -1.5], mira: [-1.3, 1.4, -4.0], mira2: [-1.3, 1.4, -4.0], fov: 36 }, FINAL_ANCHO(c.mismo)];
  },
  actualizar(t) {
    const c = this.c; camareroCorre(this, t);
    // la pareja: sentada hasta «van», luego anda hacia la puerta (x=-8, z=0.8)
    this.pareja.forEach((p, i) => { if (t < c.van) return; p.sentada = false; const k = prog(t, c.van + i * 0.2, c.calle);
      const x0 = -1.6, z0 = i ? -1.2 : 0.6; p.holder.position.set(lerp(x0, -7.6, k), 0, lerp(z0, 0.8 + i * 0.6, k)); p.holder.rotation.y = -Math.PI / 2; p.animar(k < 1 ? 'Walk' : 'Idle'); p.holder.visible = k < 1; });
    actualizarGente(this, t); this.pareja[1].actualizar(t); this.pagadora.actualizar(t);
    movilEnTarjeta(this, t, this.expo, c.toque, c.ahora, c.ficha - 0.1, 'bloqueo', 'resenaG', { llenas: 0 });
    halosEn(this, t, c.mismo); this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { return fxBase(this, t, [this.c.problema, this.c.toque2]); },
  capa(t) {
    const c = this.c; velos();
    if (entre(t, c.comido, c.van)) pildora('Han comido de lujo', W / 2, 1460, entra(t, c.comido), { icono: 'check', tono: 'verde', tam: 48 });
    if (entre(t, c.resena, c.problema)) pildora('Sin dejar reseña', W / 2, 1460, entra(t, c.resena), { icono: 'usuario', tono: 'rojo', tam: 50 });
    if (entre(t, c.problema, c.abrir)) golpeIOS('¿El problema?', W / 2, 1180, prog(t, c.problema, c.problema + 0.18), 118);
    if (entre(t, c.abrir - 0.2, c.ahora)) pasos(['Abrir Google', 'Buscar el bar', 'Bajar…', 'Encontrar el botón'], t, [c.abrir, c.buscar, c.bajar, c.encontrar], W / 2, 1060);
    if (entre(t, c.calle, c.ahora)) pildora('Y ya están en la calle', W / 2, 1560, entra(t, c.calle), { icono: 'usuario', tono: 'rojo', tam: 44 });
    if (entre(t, c.ahora, c.toque)) pildora('Junto a la caja', W / 2, 1460, entra(t, c.ahora), { icono: 'nfc', tono: 'marca', tam: 48 });
    if (entre(t, c.ficha - 0.1, c.mismo)) { const kin = entra(t, c.ficha - 0.1, 0.5); const ll = t > c.valorar ? Math.min(5, Math.floor((t - c.valorar) / 0.15) + 1) : 0;
      movil2D(lerp(W + 400, 700, kin), 1040, 0.6, lerp(0.2, 0.05, clamp(kin)), 'resenaG', { llenas: ll, texto: t > c.sin ? '¡Todo buenísimo!' : '' }); }
    if (entre(t, c.sin, c.sin2)) pildora('Sin buscar nada', 330, 1640, entra(t, c.sin), { icono: 'check', tono: 'azul', tam: 40 });
    if (entre(t, c.sin2, c.mismo)) { pildora('Sin buscar nada', 330, 1640, 1, { icono: 'check', tono: 'azul', tam: 40 }); pildora('Sin apps', 330, 1520, entra(t, c.sin2), { icono: 'check', tono: 'azul', tam: 40 }); }
    if (entre(t, c.mismo, c.comenta)) contadorIOS('check', `Pasos: ${t < c.toque2 ? 4 : 1}`, W - 50, 1620, t < c.toque2 ? 'oscuro' : 'verde');
    if (t >= c.toque2 && t < c.comenta) golpeIOS('A UN TOQUE', W / 2, 1180, prog(t, c.toque2, c.toque2 + 0.18), 130, true);
    cierreComenta(t, c.comenta, 'RESEÑAS');
  },
};

// ---------- 4. Redes sociales ----------
V['redes2'] = { ...comunCapa,
  async montar() {
    await montarBarBase(this, { mesaCliente: 5, ropaCliente: 'Female_Casual', tarjeta: () => expositorL('instagram') });
    const f = (await new GLTFLoader().loadAsync('./modelos/restaurante/food_dinner.gltf')).scene.clone(true); f.scale.setScalar(0.45); f.position.set(-0.25, 1.0, 0.35); this.mesas[5].g.add(f);
    const c = this.c = { foto: cue('foto'), suben: cue('suben'), etiquetan: cue('etiquetan'), buscar: cue('buscar'), letra: cue('letra'), problema: cue('problema'), encontraros: cue('encontraros'), ahora: cue('ahora'), toque: cue('toque'),
      perfil: cue('perfil'), seguir: cue('seguir'), listo: cue('listo'), instagram: cue('instagram', 2), mismo: cue('mismo'), seguiros: cue('seguiros'), comenta: cue('comenta') };
    this.m = enMesa(this, 5);
    efectos = [['tick', c.foto + 0.1], ['pop', c.suben], ['whoosh', c.etiquetan - 0.1], ['tick', c.buscar + 0.1], ['tick', c.buscar + 0.3], ['tick', c.buscar + 0.5], ['hit', c.problema], ['pop', c.encontraros], ['whoosh', c.ahora - 0.1], ['tap', c.toque + 0.3],
      ['whoosh', c.perfil - 0.1], ['tap', c.seguir + 0.1], ['ding', c.seguir + 0.2], ['pop', c.listo], ['pop', c.instagram], ['pop', c.instagram + 0.3], ['pop', c.instagram + 0.6], ['riser', c.mismo - 1.0], ['whoosh', c.mismo], ['hit', c.seguiros], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.tomas = [{ a: 0, de: [-0.4, 3.2, 1.0], a2: [-0.9, 2.8, 1.6], mira: [-1.6, 1.1, 3.4], mira2: [-1.6, 1.1, 3.4] }, { a: c.etiquetan - 0.1, de: [-0.2, 3.2, 0.6], a2: [-0.8, 2.9, 1.2], mira: [-1.6, 1.6, 4.3], mira2: [-1.6, 1.6, 4.3] },
      { a: c.problema, de: [-0.6, 2.4, 1.9], a2: [-0.9, 2.25, 2.3], mira: [-1.6, 2.0, 4.2], mira2: [-1.6, 2.05, 4.2], fov: 36 }, tomaTarjeta(this.m.tj, c.ahora - 0.1), FINAL_ANCHO(c.mismo)];
  },
  actualizar(t) {
    const c = this.c; camareroCorre(this, t); actualizarGente(this, t);
    movilEnTarjeta(this, t, this.m.tj, c.toque, c.ahora, c.perfil - 0.1, 'bloqueo', 'instagram', {});
    halosEn(this, t, c.mismo); this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { const f = fxBase(this, t, [this.c.problema, this.c.seguiros]); const d = t - this.c.foto; if (d > 0 && d < 0.3) f.flash = Math.max(f.flash, 0.7 * (1 - d / 0.3)); return f; },
  capa(t) {
    const c = this.c; velos();
    if (t < c.etiquetan) { const kin = entra(t, 0, 0.4); movil2D(lerp(W + 400, 720, kin), 1050, 0.55, 0.06, 'fotoPlato', { flash: entre(t, c.foto, c.foto + 0.3) ? 0.8 : 0 }); }
    if (entre(t, c.suben, c.etiquetan)) pildora('Subida', 300, 1500, entra(t, c.suben), { icono: 'check', tono: 'verde', tam: 44 });
    if (entre(t, c.buscar - 0.2, c.problema)) { const kin = entra(t, c.buscar - 0.2, 0.4); const txt = 'bar la esq'.slice(0, Math.floor(clamp((t - c.buscar) / 0.9) * 10)); movil2D(lerp(W + 400, 720, kin), 1050, 0.55, 0.06, 'buscarIG', { txt }); }
    if (entre(t, c.letra, c.problema)) pildora('Letra a letra…', 330, 1500, entra(t, c.letra), { icono: 'usuario', tono: 'rojo', tam: 44 });
    if (entre(t, c.problema, c.ahora)) golpeIOS('¿El problema?', W / 2, 1180, prog(t, c.problema, c.problema + 0.18), 118);
    if (entre(t, c.encontraros, c.ahora)) pildora('Encontraros', W / 2, 1380, entra(t, c.encontraros), { icono: 'usuario', tono: 'rojo', tam: 58 });
    if (entre(t, c.ahora, c.toque)) pildora('En cada mesa', W / 2, 1460, entra(t, c.ahora), { icono: 'nfc', tono: 'marca', tam: 48 });
    if (entre(t, c.perfil - 0.1, c.mismo)) { const kin = entra(t, c.perfil - 0.1, 0.5); movil2D(lerp(W + 400, 700, kin), 1040, 0.6, lerp(0.2, 0.05, clamp(kin)), 'instagram', { siguiendo: t > c.seguir + 0.15, onda: entre(t, c.seguir, c.seguir + 0.5) ? Math.round(prog(t, c.seguir, c.seguir + 0.5) * 8) / 8 : 0 }); }
    if (entre(t, c.listo, c.instagram)) pildora('Listo', 280, 1500, entra(t, c.listo), { icono: 'check', tono: 'verde', tam: 54 });
    if (entre(t, c.instagram, c.mismo)) ['Instagram', 'TikTok', 'Facebook'].forEach((n, i) => pildora(n, 260, 760 + i * 140, entra(t, c.instagram + i * 0.3), { tono: 'marca', tam: 42 }));
    if (t >= c.seguiros && t < c.comenta) golpeIOS('A UN TOQUE', W / 2, 1180, prog(t, c.seguiros, c.seguiros + 0.18), 130, true);
    cierreComenta(t, c.comenta, 'REDES');
  },
};

// ---------- 5. Carta digital ----------
V['carta'] = { ...comunCapa, estilo: 'comic',
  async montar() {
    await montarBarBase(this, { mesaCliente: 7, ropaCliente: 'Male_Casual_Hoodie' });
    const c = this.c = { sube: cue('sube'), reimprimir: cue('reimprimir'), otra: cue('otra'), mesas: cue('mesas'), manchadas: cue('manchadas'), problema: cue('problema'), papel: cue('papel'), ahora: cue('ahora'), toque: cue('toque'),
      alergenos: cue('alergenos'), cambia: cue('cambia'), digital: cue('digital'), todas: cue('todas', 2), mismo: cue('mismo'), cero: cue('cero'), comenta: cue('comenta') };
    this.m = enMesa(this, 7);
    efectos = [['whoosh', 0.05], ['pop', c.sube + 0.2], ['pop', c.reimprimir], ['pop', c.reimprimir + 0.25], ['pop', c.reimprimir + 0.5], ['hit', c.otra], ['pop', c.manchadas], ['hit', c.problema], ['pop', c.papel], ['whoosh', c.ahora - 0.1], ['tap', c.toque + 0.3],
      ['whoosh', c.toque + 0.6], ['whoosh', c.cambia - 0.1], ['tick', c.cambia + 0.4], ['tap', c.digital], ['ding', c.digital + 0.2], ['whoosh', c.todas - 0.2], ['ding', c.todas + 0.4], ['riser', c.mismo - 1.0], ['whoosh', c.mismo], ['hit', c.cero], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.tomas = [{ a: 0, de: [6, 5, 8], a2: [4.5, 4.4, 7], mira: [0, 1, 1], mira2: [-0.5, 1, 1], fov: 40 }, { a: c.mesas - 0.1, de: [-2.8, 3.4, 0.6], a2: [-3.4, 3.0, 1.2], mira: [-5, 1.2, 3.3], mira2: [-5, 1.2, 3.3] },
      tomaCaraCerca(this.m, c.problema), tomaTarjeta(this.m.tj, c.ahora - 0.1), TOMA_BARRA(c.cambia - 0.1),
      { a: c.todas - 0.25, de: [0, 36, 0.01], a2: [0, 33, 0.01], mira: [0, 0, 0], mira2: [0, 0, 0], up: [1, 0, 0], fov: 38, barrido: 0.35 }, FINAL_ANCHO(c.mismo)];
  },
  actualizar(t) {
    const c = this.c; camareroCorre(this, t); actualizarGente(this, t);
    movilEnTarjeta(this, t, this.m.tj, c.toque, c.ahora, c.cambia - 0.1, 'bloqueo', 'cartaCafe', {});
    this.halos.forEach((h, i) => { h.material.opacity = entre(t, c.todas, c.comenta) ? 0.85 * prog(t, c.todas + i * 0.08, c.todas + i * 0.08 + 0.2) : 0; });
    this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { return fxBase(this, t, [this.c.otra, this.c.problema, this.c.cero]); },
  capa(t) {
    const c = this.c; velos();
    if (entre(t, 0.1, c.sube)) contadorIOS('reloj', 'Lun · 08:30', W - 50, 1620);
    if (entre(t, c.sube, c.problema)) {
      cartaPapel(W / 2 - 120, 1000, -0.12, entra(t, c.reimprimir + 0.5, 0.4)); cartaPapel(W / 2 + 120, 990, 0.1, entra(t, c.reimprimir + 0.25, 0.4));
      cartaPapel(W / 2, 980, -0.02, entra(t, c.sube, 0.4), { precioNuevo: t > c.sube + 0.3 ? '1,50 €' : null, manchas: t > c.manchadas ? Math.min(3, 1 + Math.floor((t - c.manchadas) / 0.2)) : 0 });
    }
    if (entre(t, c.reimprimir, c.otra)) pildora('Reimprimir todas', W / 2, 1460, entra(t, c.reimprimir), { icono: 'recibo', tono: 'rojo', tam: 50 });
    if (entre(t, c.otra, c.manchadas)) golpeIOS('OTRA VEZ', W / 2, 1460, prog(t, c.otra, c.otra + 0.18), 120);
    if (entre(t, c.manchadas, c.problema)) pildora('Manchadas de aceite', W / 2, 1460, entra(t, c.manchadas), { icono: 'usuario', tono: 'rojo', tam: 46 });
    if (entre(t, c.problema, c.ahora)) golpeIOS('¿El problema?', W / 2, 1180, prog(t, c.problema, c.problema + 0.18), 118);
    if (entre(t, c.papel, c.ahora)) pildora('El papel', W / 2, 1380, entra(t, c.papel), { icono: 'recibo', tono: 'rojo', tam: 60 });
    if (entre(t, c.ahora, c.toque)) pildora('En cada mesa', W / 2, 1460, entra(t, c.ahora), { icono: 'nfc', tono: 'marca', tam: 48 });
    if (entre(t, c.toque + 0.4, c.cambia)) { const kin = entra(t, c.toque + 0.4, 0.5); movil2D(lerp(W + 400, 720, kin), 1040, 0.6, lerp(0.2, 0.05, clamp(kin)), 'cartaCafe', {});
      if (t > c.alergenos - 0.4) pildora('Con fotos y alérgenos', 330, 1660, entra(t, c.alergenos - 0.4), { icono: 'check', tono: 'azul', tam: 38 }); }
    if (entre(t, c.cambia - 0.1, c.todas - 0.2)) { const kin = entra(t, c.cambia - 0.1, 0.45); movil2D(lerp(-400, 340, kin), 1040, 0.6, -0.06, 'editor', { precio: t > c.cambia + 0.4 ? '1,50 €' : '1,30 €', guardado: t > c.digital + 0.1 }); }
    if (entre(t, c.todas, c.mismo)) { etiquetaPlano('Todas las mesas', new THREE.Vector3(0, 2, 1.5), entra(t, c.todas + 0.2), 'marca', 'check');
      movil2D(lerp(W + 400, 760, entra(t, c.todas + 0.3, 0.45)), 1150, 0.42, 0.06, 'cartaCafe', { precio: '1,50 €', nuevo: true }); }
    if (entre(t, c.mismo, c.comenta)) contadorIOS('recibo', `Reimpresiones: ${t < c.cero ? '…' : 0}`, W - 50, 1620, t < c.cero ? 'oscuro' : 'verde');
    if (t >= c.cero && t < c.comenta) golpeIOS('CERO', W / 2, 1180, prog(t, c.cero, c.cero + 0.18), 200, true);
    cierreComenta(t, c.comenta, 'CARTA', 'y te la hacemos');
  },
};

// ---------- 6. Una mesa, una noche, cinco toques (todo combinado) ----------
V['noche'] = { ...comunCapa, estilo: 'neon',
  async montar() {
    await montarBarBase(this, { mesaCliente: 7, ropaCliente: 'Male_Casual_Hoodie' });
    const g7 = this.mesas[7].g;
    const pon = (obj, x, z, ry, s) => { obj.scale.setScalar(s); obj.position.set(x, 1.0, z); obj.rotation.y = ry; g7.add(obj); return obj; };
    this.oWifi = pon(placaCuadrada('wifi'), -0.42, 0.28, -0.35, 0.26);
    this.oCamp = pon(placaCuadrada('campana'), 0.5, -0.3, 0.6, 0.26);
    this.oIG = pon(expositorL('instagram'), -0.45, -0.32, -0.5, 0.28);
    this.oMenu = this.mesas[7].tj;
    this.expo = expositorL('google'); this.expo.scale.setScalar(0.5); this.expo.position.set(-1.25, 1.0, -3.95); mundo.add(this.expo);
    const silla = this.mesas[7].sillas[1].getWorldPosition(new THREE.Vector3());
    this.otra = await personaGL('Female_Formal', { sentada: true, desfase: 0.9 }); this.otra.sentar(silla.x, silla.z + 0.15, 0); mundo.add(this.otra.holder);
    const f = (await new GLTFLoader().loadAsync('./modelos/restaurante/food_dinner.gltf')).scene.clone(true); f.scale.setScalar(0.4); f.position.set(0.1, 1.0, 0.35); f.visible = false; g7.add(f); this.comida = f;
    const c = this.c = { mesa: cue('mesa'), noche: cue('noche'), cinco: cue('cinco'), media: cue('media'), primer: cue('primer'), segundo: cue('segundo'), carta: cue('carta'), piden: cue('piden'), barra: cue('barra'), cocina: cue('cocina'),
      cuarto: cue('cuarto'), ronda: cue('ronda'), tercer: cue('tercer'), tablet: cue('tablet'), llama: cue('llama'), foto: cue('foto'), cuarto2: cue('cuarto', 2), instagram: cue('instagram'), irse: cue('irse'), caja: cue('caja'),
      quinto: cue('quinto'), resena: cue('resena'), toques: cue('toques', 2), cero: cue('cero'), comenta: cue('comenta') };
    const mesa = [-5, 1.1, 3.3];
    efectos = [['whoosh', 0.05], ['pop', c.mesa + 0.1], ['pop', c.noche], ['pop', c.cinco], ['whoosh', c.media - 0.2], ['tap', c.primer + 0.3], ['ding', c.primer + 0.7], ['tap', c.segundo + 0.3], ['whoosh', c.carta], ['tick', c.carta + 0.5], ['tick', c.carta + 0.8],
      ['whoosh', c.barra - 0.15], ['ding', c.barra + 0.2], ['whoosh', c.cocina - 0.15], ['ding', c.cocina + 0.3], ['whoosh', c.cuarto - 0.1], ['tap', c.tercer + 0.3], ['whoosh', c.tablet - 0.15], ['ding', c.llama], ['buzz', c.llama + 0.1],
      ['whoosh', c.foto - 0.1], ['tick', c.foto + 0.15], ['tap', c.cuarto2 + 0.3], ['ding', c.instagram + 0.2], ['whoosh', c.irse - 0.1], ['tap', c.quinto + 0.2], ['ding', c.resena + 0.3], ['riser', c.toques - 1.0], ['hit', c.toques], ['hit', c.cero], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    const mesaToma = (a, dx = 0) => ({ a, de: [-3.7 + dx, 3.0, 5.6], a2: [-4.0 + dx, 2.6, 5.1], mira: mesa, mira2: mesa, fov: 38 });
    this.tomas = [APERTURA, tomaCara(enMesa(this, 7), c.media - 0.2), mesaToma(c.primer - 0.1), mesaToma(c.segundo - 0.1, 0.5), TOMA_BARRA(c.barra - 0.15),
      { a: c.cocina - 0.15, de: [7.7, 3.95, -2.4], a2: [7.5, 3.8, -2.7], mira: [4.3, 1.7, -4.9], mira2: [4.4, 1.7, -5.0], fov: 52 },
      tomaCara(enMesa(this, 7), c.cuarto - 0.1), mesaToma(c.tercer - 0.1, 0.8), TOMA_BARRA(c.tablet - 0.15), mesaToma(c.foto - 0.1, -0.4),
      { a: c.irse - 0.1, de: [0.6, 3.0, 0.5], a2: [0.0, 2.6, -1.2], mira: [-1.3, 1.3, -3.6], mira2: [-1.3, 1.3, -3.8], fov: 38 }, FINAL_ANCHO(c.toques)];
  },
  actualizar(t) {
    const c = this.c;
    // camarero: corre; tras «llama» va a la mesa 7
    if (t < c.llama + 0.2) camareroCorre(this, t); else camareroVa(this, t, c.llama + 0.2, 1.8, [-3.8, 2.6], -Math.PI / 2, 'Idle');
    this.cliente.animar('Idle');
    // la pareja se levanta y va a la caja al irse
    [this.cliente, this.otra].forEach((p, i) => { if (t < c.irse) return; p.sentada = false; const k = prog(t, c.irse + i * 0.15, c.quinto - 0.2);
      const x0 = -5, z0 = i ? 2.4 : 4.2; p.holder.position.set(lerp(x0, -1.6 + i * 0.7, k), 0, lerp(z0, -2.9, k)); p.holder.rotation.y = k < 1 ? Math.atan2(-1.6 + i * 0.7 - x0, -2.9 - z0) : Math.PI; p.animar(k < 1 ? 'Walk' : 'Idle'); });
    actualizarGente(this, t); this.otra.actualizar(t);
    this.comida.visible = t > c.ronda;
    // el móvil toca cada cosa por turnos
    const turnos = [[this.oWifi, c.primer, c.primer - 0.2, c.segundo - 0.15, 'wifiAndroid', { conectado: true }], [this.oMenu, c.segundo, c.segundo - 0.2, c.barra - 0.15, 'cartaV', {}],
      [this.oCamp, c.tercer, c.tercer - 0.2, c.tablet - 0.15, 'avisoEnviado', {}], [this.oIG, c.cuarto2, c.cuarto2 - 0.2, c.irse - 0.1, 'instagram', {}], [this.expo, c.quinto, c.quinto - 0.2, c.toques - 0.1, 'resenaG', { llenas: 0 }]];
    const turno = turnos.find(([, , d, h]) => entre(t, d, h));
    if (turno) movilEnTarjeta(this, t, turno[0], turno[1], turno[2], turno[3], 'bloqueo', turno[4], turno[5]); else { this.mv.visible = false; this.on.userData.actualizar(t, 0, new THREE.Vector3(), new THREE.Vector3()); }
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    if (t < c.cuarto) this.tablet.userData.pintar('barra', t > c.barra ? { nuevo: true, detalle: '2 × Caña', estado: 'A SERVIR', pulso } : { nuevo: false });
    else this.tablet.userData.pintar('avisos', t > c.llama - 0.3 && t < c.irse ? { mesa: 7, pulso } : {});
    this.pantCocina.userData.pintar('cocina', t > c.cocina ? { nuevo: true, detalle: '1 × Patatas bravas · 1 × Croquetas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    halosEn(this, t, c.toques); this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { const f = fxBase(this, t, [this.c.toques, this.c.cero], [[this.c.llama, this.c.llama + 0.8]]); const d = t - this.c.foto - 0.15; if (d > 0 && d < 0.3) f.flash = Math.max(f.flash, 0.7 * (1 - d / 0.3)); return f; },
  capa(t) {
    const c = this.c; velos();
    // gancho: 1 mesa · 1 noche · 5 toques
    if (t < c.media) { pildora('1 mesa', W / 2, 1300, entra(t, c.mesa), { tono: 'oscuro', tam: 60 }); pildora('1 noche', W / 2, 1440, entra(t, c.noche), { tono: 'oscuro', tam: 60 }); pildora('5 toques', W / 2, 1580, entra(t, c.cinco), { icono: 'nfc', tono: 'marca', tam: 60 }); }
    // reloj y contador de toques
    const hora = t < c.cuarto ? '21:30' : t < c.foto ? '22:15' : t < c.irse ? '22:45' : '23:20';
    if (entre(t, c.media, c.toques)) contadorIOS('reloj', hora, 300, 1620);
    const n = [c.primer, c.segundo, c.tercer, c.cuarto2, c.quinto].filter(x => t > x + 0.3).length;
    if (entre(t, c.media, c.toques) && n > 0) contadorIOS('nfc', `Toques: ${n}`, W - 50, 1620, 'marca');
    const etiqueta1 = (txt, t0, t1, ic, tono = 'marca') => { if (entre(t, t0, t1)) pildora(txt, W / 2, 1460, entra(t, t0), { icono: ic, tono, tam: 50 }); };
    etiqueta1('1 · WiFi', c.primer + 0.3, c.segundo, 'check');
    etiqueta1('2 · Carta y pedido', c.segundo + 0.3, c.barra, 'check');
    etiqueta1('A barra', c.barra, c.cocina, 'check', 'azul'); etiqueta1('A cocina', c.cocina, c.cuarto, 'cocina', 'azul');
    etiqueta1('3 · Llamar al camarero', c.tercer + 0.3, c.foto, 'campana');
    etiqueta1('4 · Instagram', c.cuarto2 + 0.3, c.irse, 'check');
    etiqueta1('5 · Reseña', c.quinto + 0.3, c.toques, 'check');
    // móviles 2D de cada toque
    if (entre(t, c.primer + 0.3, c.segundo - 0.1)) movil2D(lerp(W + 400, 760, entra(t, c.primer + 0.3, 0.45)), 1000, 0.5, 0.06, 'wifiAndroid', { conectado: t > c.primer + 0.7 });
    if (entre(t, c.carta - 0.1, c.barra - 0.15)) { const sel = t > c.carta + 0.4 ? Math.min(2, 1 + Math.floor((t - c.carta - 0.4) / 0.35)) : 0; movil2D(lerp(W + 400, 760, entra(t, c.carta - 0.1, 0.45)), 1000, 0.5, 0.06, 'cartaV', { sel, enviado: t > c.piden + 0.3 }); }
    if (entre(t, c.foto, c.cuarto2)) movil2D(lerp(W + 400, 760, entra(t, c.foto - 0.1, 0.4)), 1000, 0.5, 0.06, 'fotoPlato', { flash: entre(t, c.foto + 0.15, c.foto + 0.4) ? 0.8 : 0 });
    if (entre(t, c.instagram - 0.2, c.irse - 0.1)) movil2D(lerp(W + 400, 760, entra(t, c.instagram - 0.2, 0.45)), 1000, 0.5, 0.06, 'instagram', { siguiendo: t > c.instagram + 0.3 });
    if (entre(t, c.resena - 0.2, c.toques - 0.1)) { const ll = t > c.resena ? Math.min(5, Math.floor((t - c.resena) / 0.12) + 1) : 0; movil2D(lerp(W + 400, 760, entra(t, c.resena - 0.2, 0.45)), 1000, 0.5, 0.06, 'resenaG', { llenas: ll }); }
    if (entre(t, c.toques, c.cero)) golpeIOS('5 TOQUES', W / 2, 1180, prog(t, c.toques, c.toques + 0.18), 150, true);
    if (entre(t, c.cero, c.comenta)) golpeIOS('CERO ESPERAS', W / 2, 1180, prog(t, c.cero, c.cero + 0.18), 118, true);
    cierreComenta(t, c.comenta, 'MESA', 'y te lo enseñamos todo en tu bar');
  },
};
// ---------- 7. ¿Qué pasa en el medio segundo que tocas la tarjeta MENÚ? ----------
function tarjetaMenuRayos() {
  const g = tarjetaMenu(); const card = g.userData.card;
  const pts = []; const w2 = 0.25, h2 = 0.38;
  for (let v = 0; v < 6; v++) { const d = v * 0.028; pts.push(new THREE.Vector3(-w2 + d, h2 - d, 0), new THREE.Vector3(w2 - d, h2 - d, 0), new THREE.Vector3(w2 - d, -h2 + d, 0), new THREE.Vector3(-w2 + d + 0.028, -h2 + d, 0)); }
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.02); const geo = new THREE.TubeGeometry(curva, 900, 0.0045, 6, false);
  const mat = new THREE.MeshStandardMaterial({ color: '#d98a3a', emissive: '#ff9a3c', emissiveIntensity: 0, metalness: 0.9, roughness: 0.25, transparent: true, opacity: 0 });
  const antena = new THREE.Mesh(geo, mat); antena.position.z = 0.004; card.add(antena);
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.012), new THREE.MeshStandardMaterial({ color: '#111', emissive: VX.cian, emissiveIntensity: 0, transparent: true, opacity: 0 })); chip.position.set(0, -0.12, 0.006); card.add(chip);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: VX.cian, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); brillo.scale.set(0.45, 0.45, 1); chip.add(brillo);
  const n = geo.index.count;
  g.userData.rayosX = (k, dibujo = 1, glow = 0) => {
    card.material.forEach((m, i) => { m.transparent = k > 0; m.opacity = 1 - (i === 4 ? 0.55 : 0.75) * k; m.depthWrite = k < 0.5; }); antena.visible = chip.visible = k > 0;
    mat.opacity = k; mat.emissiveIntensity = 0.4 + 2.2 * glow; geo.setDrawRange(0, Math.floor(n * dibujo / 6) * 6);
    chip.material.opacity = k; chip.material.emissiveIntensity = 3 * glow; brillo.material.opacity = 0.9 * glow * k;
  };
  g.userData.chipMundo = () => chip.getWorldPosition(new THREE.Vector3());
  // pulsos de corriente que recorren la espiral
  const pul = [0, 1, 2, 3, 4, 5].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: '#fff3c0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.set(0.07, 0.07, 1); card.add(sp); return sp; });
  g.userData.pulsos = (t, k) => pul.forEach((sp, i) => { const f = (t * 0.22 + i / pul.length) % 1; sp.position.copy(curva.getPointAt(f)); sp.position.z = 0.012; sp.material.opacity = k * 0.95; });
  return g;
}
V['menu'] = { ...comunCapa, estilo: 'holograma',
  async montar() {
    await montarBarBase(this, { mesaCliente: 7, ropaCliente: 'Male_Casual_Hoodie', extraMesa: n => (n === 7 ? tarjetaMenuRayos() : null) });
    const c = this.c = { medio: cue('medio'), congelar: cue('congelar'), campo: cue('campo'), antena: cue('antena'), energia: cue('energia'), chip: cue('chip'), pilas: cue('pilas'), direccion: cue('direccion'),
      mesa: cue('mesa'), carta: cue('carta'), siete: cue('siete'), segundo: cue('segundo', 2), pegatina: cue('pegatina'), comenta: cue('comenta') };
    this.m = enMesa(this, 7); this.pk = paquete('carta · mesa 7'); this.pk.scale.setScalar(0.6);
    const cc = this.m.tj.userData.centro().toArray();
    efectos = [['whoosh', 0.05], ['tap', c.medio + 0.5], ['riser', c.congelar - 0.6], ['hit', c.congelar + 0.2], ['whoosh', c.campo - 0.1], ['whoosh', c.antena - 0.15], ['tick', c.energia], ['ding', c.chip + 0.1], ['pop', c.pilas],
      ['whoosh', c.direccion - 0.1], ['pop', c.mesa], ['whoosh', c.carta - 0.1], ['ding', c.siete], ['hit', c.segundo], ['pop', c.pegatina], ['whoosh', c.comenta - 0.1], ['pop', c.comenta + 0.5]];
    this.tomas = [{ a: 0, de: [-2.0, 3.6, 0.6], a2: [-2.8, 3.0, 1.4], mira: [-5, 1.3, 3.6], mira2: [-5, 1.2, 3.5] }, tomaTarjeta(this.m.tj, c.medio + 0.2),
      { a: c.campo - 0.1, de: [cc[0] + 0.75, cc[1] + 0.35, cc[2] + 1.05], a2: [cc[0] + 0.55, cc[1] + 0.25, cc[2] + 0.85], mira: cc, mira2: cc, fov: 30 },
      { a: c.antena - 0.1, de: [cc[0] + 0.25, cc[1] + 0.1, cc[2] + 0.8], a2: [cc[0] + 0.12, cc[1] + 0.05, cc[2] + 0.62], mira: cc, mira2: cc, fov: 28 },
      { a: c.direccion - 0.1, de: [cc[0] + 0.9, cc[1] + 0.5, cc[2] + 1.3], a2: [cc[0] + 0.7, cc[1] + 0.4, cc[2] + 1.1], mira: [cc[0], cc[1] + 0.05, cc[2] + 0.1], mira2: [cc[0], cc[1] + 0.05, cc[2] + 0.1], fov: 32 },
      tomaTarjeta(this.m.tj, c.carta - 0.1), tomaCara(this.m, c.pegatina - 0.2)];
  },
  actualizar(t) {
    const c = this.c; camareroCorre(this, t); actualizarGente(this, t);
    const tj = this.m.tj, cen = tj.userData.centro();
    // el móvil se acerca y se queda «congelado» a 1 cm hasta que se abre la carta
    const k = ease(prog(t, c.medio + 0.4, c.congelar));
    const xr = prog(t, c.antena - 0.2, c.antena + 0.4) * (1 - prog(t, c.carta - 0.4, c.carta));
    this.mv.visible = t > c.medio + 0.4 && t < c.carta && xr < 0.6; this.mv.position.set(cen.x + lerp(0.1, -0.1, k), cen.y + lerp(0.3, 0.04, k), cen.z + lerp(0.7, 0.24, k)); this.mv.rotation.set(-0.1, 0.35, 0);
    tj.userData.rayosX(xr, prog(t, c.antena, c.energia + 0.3), t > c.chip ? 0.6 + 0.4 * Math.sin((t - c.chip) * 9) : 0);
    this.mv.userData.opacidad(1 - 0.85 * xr); this.mv.userData.pantalla('bloqueo', {});
    const lento = entre(t, c.congelar, c.carta) ? 0.25 : 1; // cámara lenta: las ondas van más despacio
    this.on.userData.actualizar(c.congelar + (t - c.congelar) * lento, entre(t, c.campo - 0.2, c.carta) ? 1 : 0, this.mv.userData.detras(), cen);
    this.pk.userData.mover(clamp((t - c.direccion) / 1.2), tj.userData.chipMundo(), this.mv.localToWorld(new THREE.Vector3(0, 0, 0.03)), 0.08);
    this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { return fxBase(this, t, [this.c.congelar + 0.2, this.c.segundo]); },
  capa(t) {
    const c = this.c; velos();
    // contador de tiempo congelado (arriba, como un cronómetro)
    const marcas = [[c.congelar, 0], [c.campo, 0.012], [c.antena, 0.05], [c.chip, 0.12], [c.direccion, 0.2], [c.carta, 0.48], [c.segundo, 0.5]];
    let s = 0; for (let i = 0; i < marcas.length - 1; i++) if (t >= marcas[i][0]) s = lerp(marcas[i][1], marcas[i + 1][1], clamp((t - marcas[i][0]) / (marcas[i + 1][0] - marcas[i][0])));
    if (entre(t, c.congelar, c.pegatina)) { C.save(); const kk = entra(t, c.congelar, 0.4); C.translate(W / 2, 470); C.scale(kk, kk); C.fillStyle = 'rgba(10,12,22,0.82)'; rr(C, -230, -70, 460, 140, 36); C.fill();
      C.strokeStyle = 'rgba(127,220,255,0.5)'; C.lineWidth = 3; rr(C, -230, -70, 460, 140, 36); C.stroke(); C.fillStyle = 'rgba(255,255,255,0.6)'; C.font = `700 22px ${SANS}`; C.textAlign = 'center'; C.fillText('TIEMPO CONGELADO', 0, -32);
      C.fillStyle = '#fff'; C.font = `900 74px ${SANS}`; C.fillText(`${s.toFixed(3).replace('.', ',')} s`, 0, 40); C.restore(); }
    if (entre(t, 0.3, c.congelar)) pildora('Toca para ver MENÚ', W / 2, 1460, entra(t, 0.3), { icono: 'nfc', tono: 'oscuro', tam: 46 });
    const paso = (txt, a, b, ic, tono = 'marca') => { if (entre(t, a, b)) pildora(txt, W / 2, 1480, entra(t, a), { icono: ic, tono, tam: 46 }); };
    paso('1 · Tu móvil crea un campo', c.campo, c.antena, 'nfc');
    paso('2 · Una antena en espiral', c.antena, c.chip, 'nfc');
    paso('3 · Enciende el chip', c.chip, c.pilas, 'check');
    paso('Sin pilas', c.pilas, c.direccion, 'check', 'rojo');
    paso('4 · Dirección + tu mesa', c.direccion, c.carta, 'recibo');
    if (entre(t, c.carta - 0.1, c.segundo)) { movil2D(lerp(W + 400, 730, entra(t, c.carta - 0.1, 0.5)) + lerp(0, 900, ease(prog(t, c.segundo - 0.35, c.segundo))), 1040, 0.6, 0.05, 'cartaV', {}); if (t > c.siete) pildora('Mesa 7', 330, 1500, entra(t, c.siete), { icono: 'check', tono: 'marca', tam: 56 }); }
    if (entre(t, c.segundo, c.pegatina)) golpeIOS('0,5 s', W / 2, 1420, prog(t, c.segundo, c.segundo + 0.18), 170, true);
    if (entre(t, c.pegatina, c.comenta)) golpeIOS('¿Una pegatina?', W / 2, 1180, prog(t, c.pegatina, c.pegatina + 0.18), 110);
    cierreComenta(t, c.comenta, 'MENÚ', 'y te la ponemos en tu bar');
  },
};
// ---------- 8. POV: eres el cliente (mundo juguete, primera persona, dos voces) ----------
PANT.chatBar = (x, w, h, s) => {
  x.fillStyle = '#0b141a'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#1f2c34'; x.fillRect(0, 0, w, 150); x.fillStyle = '#e0a826'; x.beginPath(); x.arc(70, 92, 34, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.font = `700 30px ${SANS}`; x.textAlign = 'left'; x.fillText('Manolo (Bar La Esquina)', 120, 86); x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = `500 22px ${SANS}`; x.fillText('en línea', 120, 118);
  if (s.enviado) {
    const y0 = 420; x.fillStyle = '#005c4b'; rr(x, 130, y0, w - 160, 420, 22); x.fill();
    x.fillStyle = grad(x, 150, y0 + 20, w - 50, y0 + 300, ['#1b2a6b', '#4a2a8a']); rr(x, 150, y0 + 18, w - 200, 280, 16); x.fill();
    logoVisax(x, w / 2 - 20, y0 + 70, 90); x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.moveTo(w / 2 + 25, y0 + 190); x.lineTo(w / 2 + 25, y0 + 250); x.lineTo(w / 2 + 75, y0 + 220); x.fill();
    x.fillStyle = '#fff'; x.font = `600 28px ${SANS}`; x.fillText('Tío, mira esto', 156, y0 + 340); x.fillText('para el bar', 156, y0 + 378);
    x.fillStyle = '#53bdeb'; x.font = `700 22px ${SANS}`; x.textAlign = 'right'; x.fillText('22:41 ✓✓', w - 46, y0 + 404);
  }
  x.fillStyle = '#1f2c34'; rr(x, 20, h - 110, w - 40, 80, 40); x.fill(); x.fillStyle = 'rgba(255,255,255,0.4)'; x.font = `500 26px ${SANS}`; x.textAlign = 'left'; x.fillText('Mensaje', 60, h - 60);
};
PANT.comentaMesa = (x, w, h, s) => {
  x.fillStyle = grad(x, 0, 0, w, h, ['#0d1238', '#2a1460', '#0a0c16']); x.fillRect(0, 0, w, h);
  logoVisax(x, w / 2 - 60, 200, 120);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `600 64px ${SERIF}`; x.fillText('Comenta', w / 2, 470);
  const k = s.k ?? 1; x.save(); x.translate(w / 2, 590); x.scale(k, k); x.fillStyle = grad(x, -180, 0, 180, 0, [VX.cian, VX.azul, VX.violeta]); rr(x, -180, -75, 360, 150, 75); x.fill();
  x.fillStyle = '#fff'; x.font = `900 100px ${SANS}`; x.textBaseline = 'middle'; x.fillText('MESA', 0, 6); x.restore(); x.textBaseline = 'alphabetic';
  x.font = `italic 600 36px ${SERIF}`; x.fillStyle = '#7fb2ff'; x.fillText('y te lo enseñamos', w / 2, 760); x.fillText('en tu bar', w / 2, 806);
};
function relojMS(s) { s = Math.max(0, Math.floor(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
function marcador(etiqueta, valor, color, k = 1) {
  C.save(); C.translate(W / 2, 168); C.scale(k, k); C.fillStyle = 'rgba(14,10,8,0.82)'; rr(C, -190, -64, 380, 128, 26); C.fill(); C.lineWidth = 5; C.strokeStyle = color; rr(C, -190, -64, 380, 128, 26); C.stroke();
  C.fillStyle = color; C.font = `800 24px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(etiqueta, 0, -32);
  C.fillStyle = '#fff'; C.font = `900 66px Inter, ${FUENTE}`; C.fillText(valor, 0, 20); C.restore();
}
V['pov'] = { ...comunCapa,
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    scene.background = new THREE.Color('#1a120c'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff1dc'); hemi.groundColor.set('#7a4a2a'); hemi.intensity = 1.25;
    const sol = new THREE.DirectionalLight('#ffe2b8', 1.5); sol.position.set(3, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.05; scene.add(cam); cam.rotation.order = 'YXZ';
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada }); Object.assign(this, r);
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    this.mv = movil('#20232c'); const h = manosPOV(cam, this.mv); this.D = h.D; this.I = h.I; this.colocarBrazo = h.colocarBrazo;
    this.on = ondas();
    this.canasMesa = [cana(), cana()]; this.canasMesa.forEach((c, i) => { c.position.set(-0.05 + i * 0.16, 0.79, -0.05 - i * 0.05); c.visible = false; r.mundo.add(c); });
    this.bravasMesa = bravas(); this.bravasMesa.position.set(0.05, 0.79, -0.6); this.bravasMesa.visible = false; r.mundo.add(this.bravasMesa);
    const c = this.c = { mano: cue('mano'), ahora: cue('ahora'), eso: cue('eso'), vale: cue('vale'), toco: cue('toco'), movil: cue('movil'), carta: cue('carta'), siete: cue('siete'), dos: cue('dos'),
      canas: cue('canas'), bravas: cue('bravas'), pedir: cue('pedir'), mesaK: cue('mesa', 3), marchando: cue('marchando'), llega: cue('llega'), caja: cue('caja'), confirma: cue('confirma'),
      canas2: cue('canas', 2), barra: cue('barra'), bravas2: cue('bravas', 2), cocina: cue('cocina'), quiero: cue('quiero'), toco2: cue('toco', 2), placa: cue('placa'), voy: cue('voy', 2),
      cero: cue('cero'), mandaselo: cue('mandaselo'), dueno: cue('dueno'), comenta: cue('comenta') };
    c.corte1 = c.pedir + 0.75; c.corte2 = c.quiero - 0.25;
    efectos = [['whoosh', 2.4], ['pop', c.ahora], ['whoosh', c.vale + 0.1], ['tap', c.movil + 0.1], ['ding', c.carta - 0.1], ['tick', c.canas], ['tick', c.bravas], ['pop', c.pedir + 0.1],
      ['whoosh', c.corte1 - 0.1], ['ding', c.corte1 + 0.15], ['buzz', c.corte1 + 0.2], ['tap', c.confirma + 0.1], ['ding', c.canas2], ['ding', c.bravas2 + 0.1], ['whoosh', c.cocina - 0.3],
      ['whoosh', c.corte2 - 0.1], ['tap', c.placa + 0.1], ['buzz', c.placa + 0.4], ['ding', c.placa + 0.4], ['whoosh', c.voy + 0.3], ['pop', c.cero + 0.3], ['whoosh', c.mandaselo - 0.2], ['pop', c.dueno + 0.3], ['hit', c.comenta]];
    this.ojo = new THREE.Vector3(0, 1.3, 0.42); this.musica = 'guitarra_bar'; this.volMusica = 0.42;
    this.tomasBarra = [
      { a: c.corte1, de: [-0.9, 1.85, -3.2], a2: [-1.3, 1.75, -3.7], mira: [-2.2, 1.35, -5.6], mira2: [-2.1, 1.35, -5.6], fov: 46, barrido: 0 },
      { a: c.llega - 0.1, de: [-1.55, 1.55, -4.45], a2: [-1.65, 1.5, -4.62], mira: [-1.85, 1.3, -5.2], mira2: [-1.85, 1.3, -5.2], fov: 40 },
      { a: c.canas2 - 0.2, de: [-3.9, 1.85, -4.05], a2: [-4.15, 1.8, -4.3], mira: [-4.7, 1.62, -5.25], mira2: [-4.7, 1.62, -5.25], fov: 44 },
      { a: c.bravas2 - 0.15, de: [1.9, 2.0, -4.2], a2: [2.2, 1.95, -4.6], mira: [2.8, 2.15, -6.6], mira2: [2.8, 2.1, -6.7], fov: 46 }];
  },
  moverCamarero(t) {
    const c = this.c, k = this.camarero; k.reset(); k.bandeja.visible = t < c.cero + 0.4; k.g.visible = true;
    const andarA = (de, a, t0, t1, vel = 1.6) => { const kk = clamp((t - t0) / (t1 - t0)); k.g.position.set(lerp(de[0], a[0], kk), 0, lerp(de[1], a[1], kk)); if (kk < 1 && kk > 0) { k.g.rotation.y = Math.atan2(a[0] - de[0], a[1] - de[1]); k.andar(t * vel, 1); } return kk; };
    if (t < c.eso + 0.9) { // cruza corriendo por delante
      andarA([4.8, -1.75], [-4.8, -1.75], 2.4, 6.9, 2.3); if (t < 2.4) k.g.visible = false;
      const mira = prog(t, c.ahora - 0.3, c.ahora) * (1 - prog(t, c.ahora + 0.9, c.ahora + 1.3)); k.cabeza.rotation.y = mira * 1.2;
      if (entre(t, c.ahora - 0.2, c.ahora + 1.0)) { k.bD.hombro.rotation.x = -2.6 * prog(t, c.ahora - 0.2, c.ahora + 0.1); k.bD.hombro.rotation.z = -0.3; k.hablar(t); }
    } else if (t < c.corte1 - 0.3) { k.g.visible = false;
    } else if (t < c.voy + 0.3) { // en la barra, detrás del mostrador
      k.g.position.set(-2.0, 0, -6.05); k.g.rotation.y = 0; k.respirar(t, 1);
      k.cabeza.rotation.x = entre(t, c.corte1, c.confirma + 0.6) ? 0.45 : 0; k.cabeza.rotation.y = entre(t, c.corte1, c.confirma + 0.6) ? -0.25 : 0;
      if (entre(t, c.mesaK, c.marchando + 0.8) || entre(t, c.voy - 0.05, c.voy + 0.9)) k.hablar(t);
      if (entre(t, c.confirma - 0.15, c.confirma + 0.5)) { k.bD.hombro.rotation.x = -1.2; k.bD.codo.rotation.x = -0.6; }
      if (t > c.placa + 0.4) { k.cabeza.rotation.y = 0.35; k.bD.hombro.rotation.x = -2.8 * prog(t, c.voy - 0.2, c.voy + 0.1); }
    } else { // va a nuestra mesa
      const k1 = andarA([-2.0, -6.05], [-0.75, -6.05], c.voy + 0.3, c.voy + 0.9, 1.8);
      if (k1 >= 1) andarA([-0.75, -6.05], [-0.42, -1.05], c.voy + 0.9, c.cero - 0.1, 1.8);
      if (t > c.cero - 0.1) { k.g.rotation.y = Math.atan2(this.ojo.x - k.g.position.x, this.ojo.z - k.g.position.z) - 0.2; k.respirar(t, 2);
        if (entre(t, c.cero - 0.1, c.cero + 0.5)) { k.bI.hombro.rotation.x = -1.1; k.bI.codo.rotation.x = -0.5; }
        if (t > c.cero + 0.6) { k.bD.hombro.rotation.x = -0.5; k.bD.hombro.rotation.z = -0.9; k.bD.codo.rotation.x = -1.3; k.hablar(t, 0.4); } }
      if (entre(t, c.voy, c.voy + 0.9)) k.hablar(t);
    }
    if (k.bandeja.visible) { k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15); }
  },
  actualizar(t) {
    const c = this.c;
    for (const p of this.gente) { p.reset(); p.respirar(t, p.g.position.x); if (Math.sin(t * 0.9 + p.g.position.x * 3) > 0.55) p.hablar(t + p.g.position.z); if (Math.sin(t * 0.5 + p.g.position.z) > 0.8) { p.bD.hombro.rotation.x = -1.0; p.bD.codo.rotation.x = -1.0; } }
    this.cocinero.reset(); this.cocinero.andar(t * 0.4, 0.3); this.cocinero.g.position.x = 2.6 + Math.sin(t * 0.6) * 0.9; this.cocinero.g.rotation.y = Math.sin(t * 0.6) > 0 ? 0.3 : -0.3;
    if (entre(t, c.bravas2, c.bravas2 + 2.5)) { this.cocinero.bD.hombro.rotation.x = -1.3; this.cocinero.bI.hombro.rotation.x = -1.3; }
    this.moverCamarero(t);
    this.canasMesa.forEach(x => (x.visible = t > c.cero + 0.4));
    // pantallas
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    this.pantBarra.userData.pintar('barra', t > c.canas2 - 0.3 ? { nuevo: true, detalle: '2 × Caña', estado: 'A SERVIR', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.bravas2 - 0.2 ? { nuevo: true, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    if (t > c.placa + 0.3 && t < c.cero) this.movCam.userData.pantalla('avisos', { mesa: 7, pulso });
    else if (t > c.corte1 - 0.2 && t < c.quiero) this.movCam.userData.pantalla('pedidoCamarero', { lineas: [['2 × Caña', 'bebida'], ['1 × Patatas bravas', 'comida']], resumen: 'hace 5 s · 3 productos · 11,50 €', confirmado: t > c.confirma + 0.25, onda: entre(t, c.confirma, c.confirma + 0.5) ? (t - c.confirma) / 0.5 : 0 });
    else this.movCam.userData.pantalla('bloqueo', { hora: '22:40' });
    const enBarra = entre(t, c.corte1, c.corte2);
    this.D.visible = this.I.visible = !enBarra; if (enBarra) this.colocarBrazo();
    if (enBarra) { this.desenfoque = camara2(t, this.tomasBarra); if (t - c.corte1 < 0.25) this.desenfoque = Math.max(this.desenfoque, 14 * (1 - (t - c.corte1) / 0.25)); this.on.userData.actualizar(t, 0, new THREE.Vector3(), new THREE.Vector3()); return; }
    // ---- primera persona: la cabeza mira a la sala / a la mesa / al camarero ----
    const kp = this.camarero.g.position; const yawCam = (x, z) => Math.atan2(-(x - this.ojo.x), -(z - this.ojo.z));
    let yaw, pitch;
    if (t < 2.6) { yaw = lerp(-0.1, -0.35, prog(t, 0, 2.6)); pitch = -0.06; }
    else if (t < c.vale) { yaw = lerp(-0.35, clamp(yawCam(kp.x, kp.z), -0.75, 0.75), prog(t, 2.6, 3.4)); pitch = -0.1; }
    else if (t < c.carta - 0.4) { const k = prog(t, c.vale, c.vale + 0.9); yaw = lerp(0.75, 0.05, k); pitch = lerp(-0.1, -0.62, k); }
    else if (t < c.corte1) { yaw = 0.05; pitch = lerp(-0.62, -0.42, prog(t, c.carta - 0.4, c.carta + 0.2)); }
    else if (t < c.placa + 0.35) { yaw = -0.08; pitch = -0.6; }
    else if (t < c.mandaselo - 0.3) { const tx = kp.x, tz = kp.z; const k = prog(t, c.placa + 0.35, c.placa + 1.0); yaw = lerp(-0.08, clamp(yawCam(tx, tz), -0.6, 0.6), k); pitch = lerp(-0.6, -0.1, k) + 0.16 * prog(t, c.cero - 0.6, c.cero); }
    else { const k = prog(t, c.mandaselo - 0.3, c.mandaselo + 0.4); yaw = lerp(this._yaw ?? 0.2, 0.0, k); pitch = lerp(0.06, -0.32, k); }
    if (t < c.mandaselo - 0.3) this._yaw = yaw;
    const temb = (a, b, c2) => Math.sin(t * a) * 0.006 + Math.sin(t * b + 1) * 0.004 + Math.sin(t * c2 + 2) * 0.003;
    cam.position.copy(this.ojo).add(new THREE.Vector3(temb(1.3, 2.1, 3.7), temb(1.7, 2.9, 4.1) + Math.sin(t * 1.9) * 0.008, 0));
    cam.rotation.set(pitch + temb(0.9, 1.6, 2.3), yaw + temb(0.7, 1.3, 2.9), 0); cam.up.set(0, 1, 0);
    if (cam.fov !== 64) { cam.fov = 64; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(true);
    let desen = 0; if (t - c.corte2 < 0.25 && t > c.corte2) desen = 14 * (1 - (t - c.corte2) / 0.25); this.desenfoque = desen;
    // ---- mano izquierda levantada al principio ----
    const subeI = prog(t, 0.2, 0.9) * (1 - prog(t, c.eso + 0.3, c.eso + 1.0));
    this.I.position.set(-0.16, lerp(-0.75, 0.13, subeI), -0.72); this.I.rotation.set(0, 0, 0.12 + Math.sin(t * 7) * 0.18 * subeI);
    // ---- mano derecha con el móvil ----
    const oculto = new THREE.Vector3(0.24, -0.62, -0.42), vista = new THREE.Vector3(0.02, -0.06, -0.37);
    const local = o => cam.worldToLocal(o.clone());
    let pos = oculto.clone(), rot = new THREE.Euler(0, 0, 0), pantalla = 'bloqueo', est = { hora: '22:40' };
    const toque = (obj, t0, t1, t2) => { // t0 empieza a ir, t1 toca, t2 vuelve
      const cen = obj.userData.centro(); const dest = local(cen).add(new THREE.Vector3(0.03, 0.05, 0.06));
      const ida = prog(t, t0, t1), vuelta = prog(t, t2, t2 + 0.5); const p0 = vista.clone().lerp(dest, ida); return p0.lerp(vista, vuelta);
    };
    if (entre(t, c.vale, c.corte1)) {
      pos = oculto.clone().lerp(vista, prog(t, c.vale + 0.3, c.toco));
      if (t > c.toco - 0.05) pos = toque(this.tj, c.toco + 0.2, c.movil + 0.1, c.carta - 0.45);
      rot.x = -0.25 * prog(t, c.toco + 0.2, c.movil + 0.1) * (1 - prog(t, c.carta - 0.45, c.carta));
      if (t > c.carta - 0.3) { pantalla = 'cartaV'; est = { sel: t > c.bravas ? 2 : t > c.canas ? 1 : 0, enviado: t > c.pedir + 0.1 }; }
      pos.y += Math.sin(t * 2.3) * 0.004;
    } else if (entre(t, c.corte2, c.mandaselo - 0.3)) {
      pos = oculto.clone().lerp(vista, prog(t, c.corte2, c.toco2)); if (t > c.toco2 - 0.1) pos = toque(this.placa, c.toco2 + 0.1, c.placa + 0.1, c.placa + 0.9);
      if (t > c.placa + 1.2) pos = pos.lerp(oculto, prog(t, c.placa + 1.2, c.placa + 1.8));
      if (t > c.placa + 0.2) pantalla = 'avisoEnviado';
    } else if (t >= c.mandaselo - 0.3) {
      pos = oculto.clone().lerp(new THREE.Vector3(0.0, -0.03, -0.34), prog(t, c.mandaselo - 0.3, c.mandaselo + 0.3));
      pantalla = t > c.comenta - 0.15 ? 'comentaMesa' : 'chatBar'; est = pantalla === 'chatBar' ? { enviado: t > c.dueno + 0.3 } : { k: rebote(clamp((t - c.comenta) / 0.4)) };
    }
    this.D.position.copy(pos); this.D.rotation.copy(rot); this.D.updateMatrixWorld(true); this.colocarBrazo(); this.mv.userData.pantalla(pantalla, est);
    // ondas NFC al tocar
    const tocandoMenu = entre(t, c.movil, c.carta - 0.3), tocandoPlaca = entre(t, c.placa, c.placa + 0.8);
    const objetivo = tocandoMenu ? this.tj : tocandoPlaca ? this.placa : null;
    this.on.userData.actualizar(t, objetivo ? 1 : 0, this.mv.localToWorld(new THREE.Vector3(0, 0, -0.05)), objetivo ? objetivo.userData.centro() : new THREE.Vector3());
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.ahora, c.pedir + 0.1, c.comenta]) { const d = t - g; if (d >= 0 && d < 0.35) temblor = Math.max(temblor, (1 - d / 0.35) * 12); } return { desenfoque: this.desenfoque, temblor }; },
  capa(t) {
    const c = this.c; velos();
    // marcador superior
    if (t < c.pedir + 0.2) marcador('ESPERANDO', relojMS(14 * 60 + 52 + t), '#ff4d5e');
    else if (t < c.corte2) marcador('PEDIDO ENVIADO', relojMS(t - c.pedir - 0.2), '#3ddc84', rebote(clamp((t - c.pedir - 0.2) / 0.35)));
    else if (t < c.cero) marcador('AVISO AL CAMARERO', t > c.placa + 0.2 ? relojMS(t - c.placa - 0.2) : '··', '#33C6F4');
    else marcador('MANOS LEVANTADAS', '0', '#3ddc84', rebote(clamp((t - c.cero) / 0.35)));
    if (t < c.ahora) { C.save(); C.globalAlpha = 1 - prog(t, c.ahora - 0.5, c.ahora); C.fillStyle = '#fff'; C.font = `800 30px Inter, ${FUENTE}`; C.textAlign = 'left'; C.fillText('SÁBADO · 22:40 · MESA 7', 48, 72); C.restore(); }
    const pill = (txt, a, b, ic, tono = 'marca', y = 1520) => { if (entre(t, a, b)) pildora(txt, W / 2, y, entra(t, a), { icono: ic, tono, tam: 48 }); };
    pill('Mesa 7', c.siete - 0.1, c.dos, 'check');
    pill('Pedido enviado', c.pedir + 0.15, c.corte1, 'check');
    pill('Móvil del camarero · junto a la caja', c.llega, c.canas2 - 0.2, 'nfc', 'oscuro', 1480);
    pill('Bebidas → barra', c.canas2, c.bravas2 - 0.15, 'check', 'azul', 1480);
    pill('Comida → cocina', c.bravas2, c.corte2, 'cocina', 'azul', 1480);
    pill('Llamar al camarero', c.placa + 0.15, c.voy, 'campana');
    // bocadillo sobre el camarero cuando le llega el aviso
    if (entre(t, c.placa + 0.5, c.voy + 0.9)) { const p = this.camarero.g.position.clone(); p.y = 2.2; p.project(cam); if (p.z < 1) { const X = (p.x * 0.5 + 0.5) * W, Y = (-p.y * 0.5 + 0.5) * H; pildora('Mesa 7 te llama', X, Y, entra(t, c.placa + 0.5), { icono: 'campana', tono: 'rojo', tam: 40 }); } }
    if (entre(t, c.comenta, 99)) pildora('Comenta MESA', W / 2, 1660, entra(t, c.comenta + 0.2), { icono: 'check', tono: 'marca', tam: 54 });
  },
};
// ---------- 9. ¿Qué pasa en el medio segundo que tarda tu móvil en abrir la carta? (estilo explicativo sobrio) ----------
const mat0 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.3 });
const IA = { fondo: '#05070f', turq: '#3fe0cf', violeta: '#7c5cff', azul: '#3f7dfb', texto: '#e9edf5', gris: 'rgba(233,237,245,0.45)' };
const GROT = '"Space Grotesk", Inter, sans-serif', ISERIF = '"Instrument Serif", Georgia, serif';
function fondoIA(t, tono = 0) {
  C.fillStyle = IA.fondo; C.fillRect(0, 0, W, H);
  const glow = (x, y, r, c) => { const g = C.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); C.fillStyle = g; C.fillRect(0, 0, W, H); };
  glow(W * 0.15, H * 0.85, 900, 'rgba(110,60,220,0.28)'); glow(W * 0.9, H * 0.25, 800, tono ? 'rgba(63,224,207,0.14)' : 'rgba(63,125,251,0.16)');
  for (let i = 0; i < 40; i++) { const x = (i * 263.7 + t * 6 * ((i % 3) - 1)) % W, y = (i * 517.3 + t * 4) % H; C.fillStyle = `rgba(160,190,255,${0.05 + (i % 5) * 0.025})`; C.beginPath(); C.arc((x + W) % W, y, 2 + (i % 4) * 3, 0, 7); C.fill(); }
}
function vidrio(x, y, w, h, r = 28, borde = 'rgba(255,255,255,0.14)') {
  C.save(); C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 50; C.shadowOffsetY = 18;
  C.fillStyle = grad(C, x, y, x, y + h, ['rgba(40,48,70,0.78)', 'rgba(18,22,36,0.82)']); rr(C, x, y, w, h, r); C.fill(); C.restore();
  C.save(); C.strokeStyle = borde; C.lineWidth = 2; rr(C, x, y, w, h, r); C.stroke(); C.restore();
}
function rotulo(txt, X, Y, color = IA.turq, tam = 24, alfa = 1) { C.save(); C.globalAlpha = alfa; C.fillStyle = color; C.font = `700 ${tam}px ${GROT}`; C.letterSpacing = `${Math.round(tam * 0.32)}px`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(txt.toUpperCase(), X, Y); C.restore(); }
function nota(txt, Y, alfa = 1) { C.save(); C.globalAlpha = alfa * 0.6; C.fillStyle = '#9aa6c4'; C.font = `500 24px ${GROT}`; C.textAlign = 'center'; C.fillText(txt, W / 2, Y); C.restore(); }
function numGrande(txt, X, Y, tam = 120, color = '#fff') { C.save(); C.fillStyle = color; C.font = `700 ${tam}px ${GROT}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.shadowColor = color === '#fff' ? 'rgba(255,255,255,0.25)' : color; C.shadowBlur = 30; C.fillText(txt, X, Y); C.restore(); }
function pastillaTiempo(seg, k = 1, color = '#e9edf5', titulo = null) {
  if (k <= 0) return; C.save(); C.globalAlpha = clamp(k); const Y = 470;
  if (titulo) rotulo(titulo, W / 2, Y - 52, IA.turq, 18);
  vidrio(W / 2 - 120, Y - 34, 240, 68, 34); C.fillStyle = color; C.font = `700 34px ${GROT}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(`${seg.toFixed(3).replace('.', ',')} s`, W / 2, Y + 1); C.restore();
}
const miles = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function cajaToken(txt, X, Y, k, { color = '#fff', borde = 'rgba(255,255,255,0.18)', tam = 64, sub = null } = {}) {
  if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 1.5); C.font = `700 ${tam}px ${GROT}`; const w = C.measureText(txt).width + tam * 0.9, h = tam * 1.7;
  C.translate(X, Y); const s = lerp(0.85, 1, rebote(clamp(k))); C.scale(s, s); vidrio(-w / 2, -h / 2, w, h, 20, borde);
  C.fillStyle = color; C.textAlign = 'center'; C.textBaseline = 'middle'; if (color !== '#fff') { C.shadowColor = color; C.shadowBlur = 24; } C.fillText(txt, 0, 3); C.shadowBlur = 0;
  if (sub) { C.fillStyle = 'rgba(160,180,210,0.75)'; C.font = `600 22px ${GROT}`; C.fillText(sub, 0, h / 2 + 34); }
  C.restore(); return w;
}
function ciudad(t, dir = 1, k = 1) { // skyline + fibra con pulsos de luz
  fondoIA(t, 1);
  C.save(); C.globalAlpha = k; const base = 820;
  for (let i = 0; i < 14; i++) { const w = 70 + (i * 37) % 60, h = 160 + (i * 97) % 300, x = i * 82 - 20; C.fillStyle = '#0d1428'; C.fillRect(x, base - h, w, h);
    for (let yy = base - h + 24; yy < base - 20; yy += 46) for (let xx = x + 14; xx < x + w - 16; xx += 30) { const on = ((xx * 7 + yy * 13 + i) % 5) < 2; if (on) { C.fillStyle = (xx + yy) % 3 ? 'rgba(255,214,140,0.75)' : 'rgba(127,220,255,0.55)'; C.fillRect(xx, yy, 12, 14); } } }
  C.fillStyle = 'rgba(70,90,140,0.5)'; C.fillRect(0, base, W, 3); C.fillStyle = 'rgba(10,14,28,0.95)'; C.fillRect(0, base + 3, W, H - base);
  const Y = 1160; C.fillStyle = 'rgba(63,125,251,0.10)'; C.fillRect(0, Y - 26, W, 52); C.strokeStyle = 'rgba(127,170,255,0.35)'; C.lineWidth = 2; C.beginPath(); C.moveTo(0, Y - 26); C.lineTo(W, Y - 26); C.moveTo(0, Y + 26); C.lineTo(W, Y + 26); C.stroke();
  for (let i = 0; i < 5; i++) { const f = ((t * 0.9 + i / 5) % 1); const x = dir > 0 ? f * (W + 400) - 200 : W + 200 - f * (W + 400); const g = C.createLinearGradient(x - dir * 220, 0, x, 0); g.addColorStop(0, 'rgba(124,92,255,0)'); g.addColorStop(1, 'rgba(63,224,207,0.95)');
    C.fillStyle = g; C.fillRect(Math.min(x, x - dir * 220), Y - 5, 220, 10); C.fillStyle = '#fff'; C.shadowColor = IA.turq; C.shadowBlur = 20; C.beginPath(); C.arc(x, Y, 9, 0, 7); C.fill(); C.shadowBlur = 0; }
  C.restore();
}
function chipMacro(X, Y, s, brillo = 0) {
  C.save(); C.translate(X, Y); C.scale(s, s);
  if (brillo > 0) { const g = C.createRadialGradient(0, 0, 0, 0, 0, 260); g.addColorStop(0, `rgba(63,224,207,${0.45 * brillo})`); g.addColorStop(1, 'rgba(63,224,207,0)'); C.fillStyle = g; C.fillRect(-300, -300, 600, 600); }
  C.strokeStyle = '#c8954a'; C.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = -70 + i * 28; C.beginPath(); C.moveTo(-180, a); C.lineTo(-90, a * 0.6); C.stroke(); C.beginPath(); C.moveTo(180, a); C.lineTo(90, a * 0.6); C.stroke(); }
  C.fillStyle = '#10131c'; rr(C, -90, -90, 180, 180, 14); C.fill(); C.strokeStyle = 'rgba(255,255,255,0.15)'; C.lineWidth = 2; rr(C, -90, -90, 180, 180, 14); C.stroke();
  C.fillStyle = 'rgba(63,224,207,0.18)'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) C.fillRect(-70 + i * 30, -70 + j * 30, 22, 22);
  C.restore();
}
function telefono2D(X, Y, s, contenido) { C.save(); C.translate(X, Y); C.scale(s, s); C.fillStyle = '#15171f'; rr(C, -60, -120, 120, 240, 22); C.fill(); C.strokeStyle = 'rgba(255,255,255,0.25)'; C.lineWidth = 3; rr(C, -60, -120, 120, 240, 22); C.stroke(); if (contenido) contenido(); C.restore(); }

V['nfc'] = { ...comunCapa, estilo: 'ia',
  async montar() {
    for (const [f, fam, peso, est] of [['SpaceGrotesk.woff2', 'Space Grotesk', '300 700', 'normal'], ['InstrumentSerif-Italic.woff2', 'Instrument Serif', '400', 'italic'], ['Fraunces-SemiBold.ttf', 'Fraunces', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', 'Fraunces', '600', 'italic']]) { const ff = new FontFace(fam, `url(./fuentes/${f})`, { weight: peso, style: est }); await ff.load(); document.fonts.add(ff); }
    ['campo', 'antena', 'chip', 'pilas', 'bytes', 'direccion', 'servidor', 'mesa', 'siete', 'segundo', 'tiempo', 'corriente', 'arroz', 'centimetros', 'carta', 'internet', 'milisegundo', 'vuelve', 'despierta'].forEach(w => CLAVES.add(w)); CLAVES.delete('cuenta');
    scene.background = new THREE.Color(IA.fondo); scene.fog = new THREE.Fog(IA.fondo, 6, 30); pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = 0; relleno.intensity = 6; lampara.intensity = 0; contra.intensity = 10; hemi.intensity = 0.5; hemi.color.set('#9fb2ff'); hemi.groundColor.set('#1a1030');
    const llave = new THREE.DirectionalLight('#dfe8ff', 1.6); llave.position.set(2, 3, 4); scene.add(llave);
    const rimT = new THREE.PointLight(IA.turq, 12, 6, 1.5); rimT.position.set(1.5, 0.8, -1); scene.add(rimT);
    renderer.shadowMap.enabled = false;
    const glow = (x, y, z, s, c, o) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); scene.add(sp); return sp; };
    glow(-2.5, -1.8, -4, 9, IA.violeta, 0.35); glow(2.6, 2.2, -5, 8, IA.azul, 0.25);
    const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 8; pos[i * 3 + 1] = (Math.random() - 0.5) * 6; pos[i * 3 + 2] = -Math.random() * 6 + 1; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.polvo = new THREE.Points(pg, new THREE.PointsMaterial({ map: texBokeh.tex, color: '#8fb0ff', size: 0.05, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(this.polvo);
    this.tj = tarjetaMenuRayos(); this.tj.position.set(0, -0.53, 0); mundo.add(this.tj);
    this.mv = movil(); this.mv.scale.setScalar(0.62); mundo.add(this.mv); this.on = ondas();
    // pasillo de servidores (lejos del resto)
    const srv = new THREE.Group(); srv.position.set(30, 0, 0); mundo.add(srv); this.srv = srv;
    const leds = lienzo(256, 512, (x, w, h) => { x.fillStyle = '#0a0f1c'; x.fillRect(0, 0, w, h); for (let yy = 12; yy < h; yy += 34) { x.fillStyle = '#121a2e'; x.fillRect(8, yy, w - 16, 26); for (let i = 0; i < 6; i++) { x.fillStyle = (i + yy) % 5 === 0 ? '#3ddc84' : (i * 7 + yy) % 3 === 0 ? '#3fe0cf' : 'rgba(63,224,207,0.25)'; x.fillRect(18 + i * 14, yy + 9, 7, 7); } } });
    for (let lado of [-1, 1]) for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.3, 0.9), [mat0('#0b1120'), mat0('#0b1120'), mat0('#0b1120'), mat0('#0b1120'), mat0('#0b1120'), mat0('#0b1120')]);
      const fr = new THREE.MeshStandardMaterial({ color: '#ffffff', map: leds.tex, emissiveMap: leds.tex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.6 }); r.material[lado > 0 ? 1 : 0] = fr; r.position.set(lado * 1.1, 0, -i * 1.0); srv.add(r); }
    const sueloS = new THREE.Mesh(new THREE.PlaneGeometry(4, 20), new THREE.MeshStandardMaterial({ color: '#0a1020', roughness: 0.3, metalness: 0.4 })); sueloS.rotation.x = -Math.PI / 2; sueloS.position.set(0, -1.15, -7); srv.add(sueloS);
    const c = this.c = { medio: cue('medio'), tarda: cue('tarda'), abrir: cue('abrir'), bar: cue('bar'), vamos: cue('vamos'), congelar: cue('congelar'), tarjeta: cue('tarjeta'), mili: cue('milisegundo'), campo: cue('campo'),
      trece: cue('trece'), seg2: cue('segundo', 2), dentro: cue('dentro'), antena: cue('antena'), chip: cue('chip'), grano: cue('grano'), la2: cue('la', 3), pilas: cue('pilas'), propio: cue('propio'), corriente: cue('corriente'),
      despierta: cue('despierta'), responde: cue('responde'), bytes: cue('bytes'), direccion: cue('direccion'), todo: cue('todo'), cuatro: cue('cuatro'), abre: cue('abre'), viaja: cue('viaja'), servidor: cue('servidor'),
      vuelve: cue('vuelve'), carta2: cue('carta', 2), como: cue('como'), mesa: cue('mesa'), siete: cue('siete'), medio3: cue('medio', 3), pensando: cue('pensando'), pegatina: cue('pegatina'), sigueme: cue('sigueme'), tecno: cue('tecnologia'), vas: cue('nfc') };
    this.musica = 'ambient_b'; this.volMusica = 0.55;
    efectos = [['whoosh', 0.02], ['tick', c.medio], ['tick', c.tarda], ['tick', c.abrir], ['tick', c.bar], ['riser', c.congelar - 0.9], ['hit', c.congelar + 0.15], ['tick', c.mili], ['whoosh', c.campo - 0.1],
      ['whoosh', c.dentro - 0.1], ['pop', c.chip], ['pop', c.grano], ['whoosh', c.pilas - 0.2], ['ding', c.despierta + 0.2], ['whoosh', c.responde], ['pop', c.bytes], ['pop', c.direccion], ['tick', c.cuatro],
      ['whoosh', c.abre], ['whoosh', c.servidor - 0.1], ['whoosh', c.vuelve], ['ding', c.carta2], ['ding', c.siete], ['hit', c.medio3], ['pop', c.pegatina + 0.3], ['whoosh', c.sigueme - 0.25], ['pop', c.sigueme + 0.3], ['ding', c.vas + 0.2]];
    const cc = [0, 0, 0];
    this.tomas = [
      { a: 0, de: [1.3, 0.45, 2.7], a2: [1.1, 0.4, 2.4], mira: [0, 0, 0.15], mira2: [0, 0, 0.15], fov: 34, barrido: 0 },
      { a: c.tarda, de: [30, 0.1, 1.5], a2: [30, 0.1, 0.2], mira: [30, 0, -8], mira2: [30, 0, -8], fov: 50, barrido: 0 },
      { a: c.bar, de: [0, 0.02, 2.35], a2: [0, 0.02, 2.15], mira: [0, 0, 0.36], mira2: [0, 0, 0.36], fov: 34, barrido: 0 },
      { a: c.vamos, de: [1.55, 0.45, 2.95], a2: [1.35, 0.4, 2.65], mira: [0, 0, 0.18], mira2: [0, 0, 0.18], fov: 34, barrido: 0.25 },
      { a: c.campo - 0.1, de: [2.1, 0.4, 1.25], a2: [1.85, 0.35, 1.05], mira: [0, 0, 0.2], mira2: [0, 0, 0.2], fov: 34 },
      { a: c.dentro - 0.1, de: [0.25, 0.05, 2.4], a2: [0.12, 0.03, 2.05], mira: cc, mira2: cc, fov: 32 },
      { a: c.responde - 0.1, de: [1.9, 0.45, 1.45], a2: [1.7, 0.4, 1.3], mira: [0, 0, 0.2], mira2: [0, 0, 0.2], fov: 34 },
      { a: c.servidor - 0.15, de: [30, 0.1, 1.2], a2: [30, 0.1, -1.2], mira: [30, 0, -9], mira2: [30, 0, -9], fov: 50, barrido: 0 },
      { a: c.carta2 - 0.1, de: [0.05, 0.02, 2.35], a2: [0.0, 0.02, 2.1], mira: [0, 0, 0.36], mira2: [0, 0, 0.36], fov: 34, barrido: 0 },
    ];
  },
  // 2D a pantalla completa (tapan el 3D)
  plano2D(t) { const c = this.c; return entre(t, c.medio, c.tarda) || entre(t, c.abrir, c.bar) || entre(t, c.responde, c.servidor - 0.15) || entre(t, c.vuelve, c.carta2 - 0.1) || t >= c.medio3; },
  actualizar(t) {
    const c = this.c, cen = new THREE.Vector3(0, 0, 0.01);
    const congelado = entre(t, c.congelar, c.medio3);
    this.polvo.rotation.y = congelado ? 0.4 + (t - c.congelar) * 0.004 : t * 0.1;
    // móvil delante de la tarjeta, a unos centímetros
    const acerca = prog(t, 0, c.congelar); const enCarta = t > c.carta2 - 0.15;
    this.mv.visible = true; this.mv.position.set(lerp(0.1, -0.24, acerca), lerp(0.4, 0.1, acerca), lerp(0.95, 0.38, acerca)); this.mv.rotation.set(-0.08, 0.2 * (1 - acerca) + 0.35, 0.04);
    if (entre(t, c.bar, c.vamos) || enCarta) { this.mv.position.set(0, 0, 0.36); this.mv.rotation.set(0, 0, 0); }
    const xr = (entre(t, c.dentro - 0.2, c.responde + 0.2) ? prog(t, c.dentro - 0.2, c.dentro + 0.4) : 0);
    this.tj.userData.rayosX(xr, prog(t, c.antena - 0.1, c.antena + 1.2), t > c.despierta ? 0.7 + 0.3 * Math.sin((t - c.despierta) * 10) : t > c.chip ? 0.35 : 0);
    this.tj.userData.pulsos(t, entre(t, c.propio, c.responde + 0.2) ? prog(t, c.propio, c.corriente) : 0);
    this.mv.userData.opacidad(1 - 0.9 * xr); this.mv.visible = xr < 0.95;
    this.mv.userData.pantalla(enCarta || entre(t, c.bar, c.vamos) ? 'cartaV' : 'bloqueo', enCarta ? { sel: 0 } : { hora: '21:30' });
    const campoOn = entre(t, c.medio, c.tarda + 0.01) || entre(t, c.campo - 0.2, c.dentro) || entre(t, c.responde, c.servidor - 0.2);
    const tOnda = congelado ? c.congelar + (t - c.congelar) * 0.35 : t;
    this.on.userData.actualizar(tOnda, campoOn ? 1 : 0, this.mv.userData.detras(), cen);
    this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { const c = this.c; let flash = 0; for (const g of [c.congelar + 0.15, c.despierta + 0.2, c.medio3]) { const d = t - g; if (d >= 0 && d < 0.3) flash = Math.max(flash, 0.35 * (1 - d / 0.3)); } return { desenfoque: this.plano2D(t) ? 0 : this.desenfoque, flash }; },
  capa(t) {
    const c = this.c;
    // tiempo que marca el contador en cada momento
    const marcas = [[c.congelar, 0], [c.mili, 0.001], [c.campo, 0.001], [c.dentro, 0.002], [c.chip, 0.003], [c.pilas, 0.004], [c.despierta, 0.006], [c.responde, 0.008], [c.bytes, 0.012], [c.todo, 0.028],
      [c.abre, 0.035], [c.viaja, 0.06], [c.servidor, 0.24], [c.vuelve, 0.33], [c.carta2, 0.44], [c.mesa, 0.47], [c.medio3, 0.482]];
    let s = 0; for (let i = 0; i < marcas.length; i++) if (t >= marcas[i][0]) s = i < marcas.length - 1 ? lerp(marcas[i][1], marcas[i + 1][1], clamp((t - marcas[i][0]) / (marcas[i + 1][0] - marcas[i][0]))) : marcas[i][1];
    // ---- planos 2D ----
    if (entre(t, c.medio, c.tarda)) { ciudad(t); rotulo('Internet', W / 2, 1240, IA.turq, 22); }
    if (entre(t, c.abrir, c.bar)) { fondoIA(t); chipMacro(W / 2, 1000, 1.6, 0.8); rotulo('Chip NFC', W / 2, 1300, IA.turq, 22); }
    if (entre(t, c.responde, c.abre - 0.1)) this.planoBytes(t);
    if (entre(t, c.abre - 0.1, c.servidor - 0.15)) { ciudad(t); rotulo('Viaja por internet', W / 2, 1240, IA.turq, 22); }
    if (entre(t, c.vuelve, c.carta2 - 0.1)) { ciudad(t, -1); rotulo('De vuelta por internet', W / 2, 1240, IA.turq, 22); }
    if (t >= c.medio3) this.final(t);
    if (!this.plano2D(t)) { // velo suave arriba/abajo sobre el 3D
      const g1 = C.createLinearGradient(0, 0, 0, 640); g1.addColorStop(0, 'rgba(5,7,15,0.85)'); g1.addColorStop(1, 'rgba(5,7,15,0)'); C.fillStyle = g1; C.fillRect(0, 0, W, 640);
      const g2 = C.createLinearGradient(0, H - 700, 0, H); g2.addColorStop(0, 'rgba(5,7,15,0)'); g2.addColorStop(1, 'rgba(5,7,15,0.85)'); C.fillStyle = g2; C.fillRect(0, H - 700, W, 700);
    }
    // ---- contador ----
    if (t < c.vamos) pastillaTiempo(lerp(0.06, 0.5, clamp(t / c.vamos)), 1, t > c.bar ? '#3ddc84' : '#e9edf5', 'Qué pasa en');
    else if (entre(t, c.vamos, c.mili)) { const k = entra(t, c.congelar, 0.45); C.save(); C.globalAlpha = clamp(k); vidrio(W / 2 - 270, 640, 540, 210, 30); rotulo('Tiempo congelado', W / 2, 690, IA.turq, 20); numGrande('0,000 s', W / 2, 785, 110); C.restore(); }
    else if (t < c.medio3) pastillaTiempo(s, 1, s >= 0.44 ? '#3ddc84' : '#e9edf5');
    // ---- rótulos y datos de cada paso ----
    const ap = (a, b, f) => { if (entre(t, a, b)) { C.save(); C.globalAlpha = clamp((t - a) / 0.3) * clamp((b - t) / 0.25); f(); C.restore(); } };
    ap(c.mili, c.dentro - 0.1, () => { rotulo(t > c.campo ? 'Campo magnético · 13,56 MHz' : 'Milisegundo 1', W / 2, 1330, IA.turq, 22);
      if (t > c.trece - 0.2) { vidrio(W / 2 - 290, 1390, 580, 190, 26); numGrande(miles(13560000 * prog(t, c.trece - 0.2, c.seg2)), W / 2, 1468, 84); rotulo('Vibraciones por segundo', W / 2, 1540, 'rgba(233,237,245,0.7)', 18); }
      nota('El NFC trabaja a 13,56 MHz (norma ISO/IEC 14443)', 1650); });
    ap(c.dentro, c.pilas - 0.1, () => {
      rotulo(t > c.chip ? 'Antena + chip' : 'Antena en espiral', W / 2, 1330, IA.turq, 22);
      if (t > c.grano - 0.15) { vidrio(W / 2 - 300, 1390, 600, 230, 26); chipMacro(W / 2 - 140, 1490, 0.12, 0.6); rotulo('Chip', W / 2 - 140, 1580, 'rgba(233,237,245,0.7)', 16);
        C.save(); C.translate(W / 2 + 120, 1490); C.rotate(-0.4); C.fillStyle = '#efe6cf'; C.beginPath(); C.ellipse(0, 0, 70, 26, 0, 0, 7); C.fill(); C.restore(); rotulo('Grano de arroz', W / 2 + 120, 1580, 'rgba(233,237,245,0.7)', 16);
        nota('Tamaño aproximado del chip, sin contar la antena', 1670); } });
    ap(c.pilas - 0.1, c.responde, () => {
      if (t < c.despierta) { vidrio(W / 2 - 170, 1370, 340, 110, 24); C.save(); C.translate(W / 2 - 80, 1425); C.strokeStyle = '#fff'; C.lineWidth = 5; rr(C, -36, -20, 66, 40, 6); C.stroke(); C.fillStyle = '#fff'; C.fillRect(32, -8, 8, 16); C.strokeStyle = '#ff4d5e'; C.beginPath(); C.moveTo(-44, 26); C.lineTo(44, -26); C.stroke(); C.restore();
        C.save(); C.fillStyle = '#fff'; C.font = `700 40px ${GROT}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText('Sin pilas', W / 2 - 20, 1426); C.restore(); }
      rotulo(t > c.despierta ? 'Chip despierto' : t > c.corriente - 0.3 ? 'Inducción: el campo crea corriente' : 'Energía del propio móvil', W / 2, 1560, t > c.despierta ? '#3ddc84' : IA.turq, 22);
      nota('Las etiquetas NFC pasivas se alimentan del campo del lector', 1650); });
    ap(c.carta2 - 0.1, c.medio3, () => { if (t > c.mesa - 0.2) { const w = cajaToken('/m/7', W / 2 - 150, 1520, prog(t, c.mesa - 0.2, c.mesa + 0.2), { tam: 56 }); C.save(); C.strokeStyle = IA.turq; C.lineWidth = 3; C.beginPath(); C.moveTo(W / 2 - 40, 1520); C.lineTo(W / 2 + 40, 1520); C.stroke(); C.restore();
      cajaToken('Mesa 7', W / 2 + 170, 1520, prog(t, c.siete - 0.3, c.siete + 0.1), { color: IA.turq, borde: 'rgba(63,224,207,0.6)', tam: 56 }); rotulo('La dirección lleva la mesa (ejemplo)', W / 2, 1640, 'rgba(233,237,245,0.6)', 16); } });
    if (entre(t, c.servidor - 0.15, c.vuelve)) { rotulo('Servidor', W / 2, 1330, IA.turq, 22); nota('Centro de datos (ilustración)', 1400); }
  },
  planoBytes(t) {
    const c = this.c; fondoIA(t, 1);
    if (t < c.cuatro - 0.1) {
      rotulo('El chip responde', W / 2, 640, IA.turq, 22);
      const k1 = prog(t, c.responde, c.responde + 0.4); cajaToken('0x04', W / 2 - 200, 820, k1, { tam: 60, sub: '1 BYTE' });
      if (t > c.responde + 0.6) { C.save(); C.strokeStyle = IA.turq; C.lineWidth = 3; C.beginPath(); C.moveTo(W / 2 - 90, 820); C.lineTo(W / 2 - 10, 820); C.stroke(); C.restore(); cajaToken('https://', W / 2 + 160, 820, prog(t, c.responde + 0.6, c.responde + 1.0), { color: IA.turq, borde: 'rgba(63,224,207,0.6)', tam: 60 }); }
      const trozos = [['https://', '1'], ['visaxnfc.es', '11'], ['/m/7', '4']]; let x = 170;
      if (t > c.bytes - 0.3) trozos.forEach(([tx, b], i) => { C.save(); C.font = `700 46px ${GROT}`; const w = C.measureText(tx).width + 40; C.restore(); cajaToken(tx, x + w / 2, 1120, prog(t, c.bytes - 0.3 + i * 0.25, c.bytes + i * 0.25), { tam: 46, sub: `${b} B` }); x += w + 36; });
      if (t > c.direccion - 0.2) { const k = prog(t, c.direccion - 0.2, c.direccion + 0.3); C.save(); C.globalAlpha = k; vidrio(140, 1300, W - 280, 120, 60); C.fillStyle = '#fff'; C.font = `600 44px ${GROT}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('https://visaxnfc.es/m/7', W / 2, 1362); C.restore(); rotulo('Dirección web (ejemplo) · ≈ 20 bytes', W / 2, 1480, 'rgba(233,237,245,0.6)', 18, k); }
      nota('Formato NDEF: el byte 0x04 significa "https://"', 1650);
    } else {
      rotulo('Alcance', W / 2, 640, IA.turq, 22);
      const k = prog(t, c.cuatro - 0.1, c.cuatro + 0.4);
      telefono2D(W / 2 - 200, 1000, 1.6); C.save(); C.translate(W / 2 + 200, 1000); C.fillStyle = '#1d1916'; rr(C, -14, -170, 28, 340, 8); C.fill(); C.restore();
      for (let i = 0; i < 4; i++) { const f = ((t * 0.8 + i / 4) % 1); C.save(); C.strokeStyle = `rgba(63,224,207,${0.8 * (1 - f) * k})`; C.lineWidth = 4; C.beginPath(); C.ellipse(W / 2 - 100 + f * 280, 1000, 30 + f * 40, 120 + f * 70, 0, 0, 7); C.stroke(); C.restore(); }
      C.save(); C.globalAlpha = k; C.strokeStyle = '#fff'; C.lineWidth = 3; C.beginPath(); C.moveTo(W / 2 - 100, 1260); C.lineTo(W / 2 + 186, 1260); C.moveTo(W / 2 - 100, 1240); C.lineTo(W / 2 - 100, 1280); C.moveTo(W / 2 + 186, 1240); C.lineTo(W / 2 + 186, 1280); C.stroke(); C.restore();
      cajaToken('≤ 4 cm', W / 2 + 43, 1360, k, { tam: 56 });
      nota('Alcance típico de una etiqueta NFC: hasta unos 4 cm', 1650);
    }
  },
  final(t) {
    const c = this.c; fondoIA(t); const k = prog(t, c.medio3, c.medio3 + 0.4);
    C.save(); C.globalAlpha = k; C.fillStyle = '#3ddc84'; C.font = `700 40px ${GROT}`; C.textAlign = 'center'; C.fillText('0,482 s', W / 2, 820);
    C.font = `700 110px ${GROT}`; const a = 'Medio ', b = 'segundo.'; const wa = C.measureText(a).width; C.font = `italic 400 124px ${ISERIF}`; const wb = C.measureText(b).width; const x0 = W / 2 - (wa + wb) / 2;
    C.textAlign = 'left'; C.fillStyle = '#fff'; C.font = `700 110px ${GROT}`; C.fillText(a, x0, 960); C.fillStyle = IA.turq; C.font = `italic 400 124px ${ISERIF}`; C.shadowColor = IA.turq; C.shadowBlur = 24; C.fillText(b, x0 + wa, 960); C.restore();
    if (t > c.pensando - 0.3) { const k2 = prog(t, c.pensando - 0.3, c.pensando + 0.2); C.save(); C.globalAlpha = k2; C.fillStyle = 'rgba(233,237,245,0.85)'; C.font = `500 46px ${GROT}`; C.textAlign = 'center'; C.fillText('Y tú pensando que solo era', W / 2, 1080); C.fillStyle = '#fff'; C.font = `700 58px ${GROT}`; C.fillText('una pegatina.', W / 2, 1160); C.restore(); }
    if (t > c.sigueme - 0.35) { // tarjeta final: sígueme
      const k3 = prog(t, c.sigueme - 0.35, c.sigueme + 0.1); C.save(); C.globalAlpha = k3; fondoIA(t); C.restore();
      C.save(); C.globalAlpha = k3; logoVisax(C, W / 2 - 70, 560, 140); C.restore();
      const kb = rebote(clamp((t - c.sigueme) / 0.45)); if (kb > 0) { C.save(); C.translate(W / 2, 930); C.scale(kb, kb); C.shadowColor = 'rgba(63,224,207,0.6)'; C.shadowBlur = 40;
        C.fillStyle = grad(C, -250, 0, 250, 0, [IA.turq, IA.azul, IA.violeta]); rr(C, -250, -75, 500, 150, 75); C.fill(); C.shadowBlur = 0;
        C.fillStyle = '#fff'; C.font = `700 64px ${GROT}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('Sígueme', 22, 4);
        C.strokeStyle = '#fff'; C.lineWidth = 7; C.lineCap = 'round'; C.beginPath(); C.moveTo(-178, 4); C.lineTo(-138, 4); C.moveTo(-158, -16); C.lineTo(-158, 24); C.stroke(); C.restore(); }
      const kt = prog(t, c.sigueme + 0.4, c.sigueme + 0.9); C.save(); C.globalAlpha = kt; C.textAlign = 'center'; C.fillStyle = 'rgba(233,237,245,0.85)'; C.font = `500 44px ${GROT}`; C.fillText('si quieres saber más sobre la', W / 2, 1110);
      C.fillStyle = IA.turq; C.font = `italic 400 84px ${ISERIF}`; C.shadowColor = IA.turq; C.shadowBlur = 20; C.fillText('tecnología NFC.', W / 2, 1195); C.shadowBlur = 0; C.restore();
      // cursor que pulsa el botón
      if (t > c.vas) { const kc = prog(t, c.vas, c.vas + 0.5); C.save(); C.translate(lerp(W / 2 + 330, W / 2 + 150, kc), lerp(1120, 960, kc)); C.scale(1 - 0.12 * clamp((t - c.vas - 0.5) / 0.1) * (1 - clamp((t - c.vas - 0.65) / 0.1)), 1); C.fillStyle = '#fff'; C.strokeStyle = '#111'; C.lineWidth = 3;
        C.beginPath(); C.moveTo(0, 0); C.lineTo(0, 64); C.lineTo(16, 50); C.lineTo(28, 76); C.lineTo(40, 70); C.lineTo(28, 46); C.lineTo(48, 44); C.closePath(); C.fill(); C.stroke(); C.restore(); }
    }
  },
};
// ---------- 10. Dos bares iguales: sin NFC (arriba) vs con NFC (abajo), maqueta isométrica en pantalla partida ----------
V['versus'] = { ...comunCapa, estilo: 'maquetaDoble',
  async montar() {
    for (const [f, peso, est] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: est }); await ff.load(); document.fonts.add(ff); }
    ['nfc', 'mano', 'espera', 'tarjeta', 'libreta', 'barra', 'cocina', 'placa', 'vibra', 'corriendo', 'atendiendo', 'trabajar', 'solo', 'pidiendo'].forEach(w => CLAVES.add(w));
    pared.visible = suelo.visible = bokeh.visible = false; foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#ffffff'); hemi.groundColor.set('#b98d66'); hemi.intensity = 1.5;
    this.A = construirMaqueta(scene, { nfc: false, x0: -20, tarjetaMenu, placaCuadrada, pantalla3D, movil });
    this.B = construirMaqueta(scene, { nfc: true, x0: 20, tarjetaMenu, placaCuadrada, pantalla3D, movil });
    for (const x0 of [-20, 20]) { const sol = new THREE.DirectionalLight('#fff2dc', 2.2); sol.position.set(x0 + 4, 10, 6); sol.target.position.set(x0, 0, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
      Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sol.shadow.bias = -0.0006; scene.add(sol, sol.target); }
    const asp = W / (H / 2), hf = 5.6;
    this.camA = new THREE.OrthographicCamera(-hf * asp, hf * asp, hf, -hf, 0.1, 100); this.camB = this.camA.clone();
    this.on = ondas();
    const c = this.c = { abajo1: cue('abajo'), nfc: cue('nfc'), cuatro: cue('cuatro'), arriba1: cue('arriba'), mano1: cue('mano'), espera: cue('espera'), abajo2: cue('abajo', 2), toca1: cue('toca'), tarjeta: cue('tarjeta'), pidiendo: cue('pidiendo'),
      arriba2: cue('arriba', 2), apunta: cue('apunta'), barra1: cue('barra'), cocina1: cue('cocina'), vuelve: cue('vuelve'), abajo3: cue('abajo', 3), llega: cue('llega'), bebidas: cue('bebidas'), comida: cue('comida'),
      otra: cue('otra'), arriba3: cue('arriba', 3), abajo4: cue('abajo', 4), placa: cue('placa'), vibra: cue('vibra'), mismo: cue('mismo', 2), corriendo: cue('corriendo'), atendiendo: cue('atendiendo'), cual: cue('cual'), sigueme: cue('sigueme') }; c.comenta = c.cual - 0.15;
    this.musica = 'guitarra_bar'; this.volMusica = 0.45;
    const S = (p) => [p[0] + 0.95, p[1]]; const { B: Bp, K, T1, T2, T3, T4, T5, C: Cc } = P;
    // camarero SIN NFC: va y viene toda la noche
    this.rutaA = [[0, ...S(T3)], [3.0, ...S(T3)], [5.0, ...Bp], [6.5, ...Bp], [8.5, ...S(T1)], [11.5, ...S(T1)], [12.8, ...S(T2)], [c.arriba2 - 0.9, ...S(T2)], [c.apunta - 0.3, 1.95, 1.7], [c.barra1 - 0.4, 1.95, 1.7],
      [c.barra1 + 0.6, ...Bp], [c.cocina1 + 0.4, ...K], [c.vuelve + 0.5, ...Cc], [c.vuelve + 2.2, ...S(T5)], [c.bebidas + 0.3, ...S(T5)], [c.comida + 1.0, ...Bp], [c.otra + 0.8, ...S(T1)], [c.arriba3 + 1.0, ...K],
      [c.abajo4 + 0.6, ...S(T3)], [c.vibra, ...Bp], [c.mismo, ...K], [c.mismo + 1.2, ...S(T1)], [c.mismo + 2.2, ...Bp], [c.corriendo + 0.4, ...K], [c.corriendo + 1.5, ...S(T5)], [c.atendiendo, ...S(T3)], [c.atendiendo + 1.0, ...Bp], [c.cual + 0.6, ...K]];
    // camarero CON NFC: atiende sin carreras
    this.rutaB = [[0, ...S(T3)], [8.6, ...S(T3)], [10.6, ...Bp], [c.pidiendo + 2.4, ...Bp], [c.pidiendo + 4.6, 1.95, 1.7], [c.vuelve + 1.0, 1.95, 1.7], [c.vuelve + 3.2, ...Bp], [c.placa + 0.6, ...Bp], [c.vibra + 1.4, 1.95, 1.7]];
    this.entregaB = c.pidiendo + 4.8; this.bravasB = c.vibra + 1.6;
    efectos = [['whoosh', 0.02], ['pop', c.abajo1 + 0.1], ['pop', c.cuatro], ['tick', c.mano1], ['tap', c.tarjeta], ['ding', c.pidiendo], ['tick', c.apunta + 0.2], ['whoosh', c.barra1], ['whoosh', c.cocina1],
      ['ding', c.bebidas], ['ding', c.comida], ['pop', this.entregaB], ['tick', c.arriba3 + 0.4], ['tap', c.placa], ['buzz', c.vibra], ['pop', c.corriendo], ['pop', c.atendiendo], ['hit', c.cual], ['pop', c.sigueme + 0.3]];
    // encuadres (centro local y zoom), iguales arriba y abajo
    this.planos = [[0, [0, 0.6, 0], 1.0], [c.cuatro - 0.3, [2.4, 0.8, 1.2], 1.75], [c.arriba2 - 0.2, [0, 0.8, 0], 1.12], [c.abajo3 - 0.2, [0.1, 1.0, -2.0], 1.55], [c.otra - 0.2, [2.4, 0.8, 1.2], 1.6], [c.mismo - 0.2, [0, 0.6, 0], 1.0], [c.cual - 0.2, [0, 0.6, 0], 0.95]];
  },
  plano(t) { let i = 0; for (let k = 0; k < this.planos.length; k++) if (t >= this.planos[k][0]) i = k; const P0 = this.planos[Math.max(0, i - 1)], P1 = this.planos[i]; const k = i ? ease(clamp((t - P1[0]) / 0.8)) : 1;
    return { c: new THREE.Vector3().fromArray(P0[1]).lerp(new THREE.Vector3().fromArray(P1[1]), k), z: lerp(P0[2], P1[2], k) }; },
  colocar(camO, x0, pl, t) { const dir = new THREE.Vector3(1.0, 1.2, 1.4).normalize(); const obj = pl.c.clone(); obj.x += x0; camO.position.copy(obj).addScaledVector(dir, 30); camO.lookAt(obj); camO.zoom = pl.z * (1 + 0.015 * Math.sin(t * 0.4)); camO.updateProjectionMatrix(); camO.updateMatrixWorld(); },
  mover(M, ruta, t, rapido) {
    const k = M.cam; k.reset(); const r = recorrido(ruta, t); k.g.position.set(r.x, 0, r.z);
    if (r.mueve) { k.g.rotation.y = r.dir; k.andar(t * (rapido ? 2.6 : 1.5), rapido ? 1.25 : 0.9); } else { k.g.rotation.y = r.x > 1.5 && r.z > 1 ? Math.PI / 2 : Math.atan2(P.C[0] - r.x, P.C[1] - r.z); k.respirar(t, 1); }
    return r;
  },
  actualizar(t) {
    const c = this.c, A = this.A, B = this.B;
    for (const M of [A, B]) { for (const p of M.gente) { p.reset(); p.respirar(t, p.g.position.x + (M.nfc ? 3 : 0)); if (Math.sin(t * 0.9 + p.g.position.x * 3) > 0.6) p.hablar(t + p.g.position.z); }
      M.coci.reset(); M.coci.andar(t * 0.4, 0.3); M.coci.g.position.x = 2.6 + Math.sin(t * 0.7) * 0.7; M.coci.g.rotation.y = Math.PI; }
    // SIN NFC
    const rA = this.mover(A, this.rutaA, t, true); const cliA = A.mesas.T4.pers[0];
    if (entre(t, c.arriba1, c.apunta) || t > c.arriba3) { cliA.bD.hombro.rotation.x = -2.9; cliA.bD.hombro.rotation.z = 0.15 * Math.sin(t * 9); }
    if (entre(t, c.apunta - 0.3, c.barra1 - 0.4)) { A.cam.bD.hombro.rotation.x = -1.0; A.cam.bD.codo.rotation.x = -1.2 + 0.15 * Math.sin(t * 14); A.cam.cabeza.rotation.x = 0.35; }
    A.libreta.visible = t > c.apunta - 0.4 && t < c.barra1;
    // CON NFC
    const rB = this.mover(B, this.rutaB, t, false); const cliB = B.mesas.T4.pers[0];
    const tocaT = entre(t, c.toca1 - 0.2, c.pidiendo), tocaP = entre(t, c.placa - 0.2, c.vibra + 0.3);
    if (tocaT || tocaP) { cliB.bD.hombro.rotation.x = -1.25; cliB.bD.codo.rotation.x = -0.2; cliB.bD.hombro.rotation.z = -0.25; }
    const obj = tocaT ? B.mesas.T4.tj : tocaP ? B.mesas.T4.placa : null;
    this.on.userData.actualizar(t, obj ? 1 : 0, cliB.bD.mano.getWorldPosition(new THREE.Vector3()), obj ? obj.userData.centro() : new THREE.Vector3());
    B.bandeja.visible = entre(t, c.pidiendo + 2.2, this.entregaB) || entre(t, c.vibra + 0.2, this.bravasB); if (B.bandeja.visible) { B.cam.bI.hombro.rotation.x = -0.2; B.cam.bI.codo.rotation.x = -1.45; }
    B.extras[0].visible = B.extras[1].visible = t > this.entregaB; B.extras[2].visible = t > this.bravasB;
    if (t > c.vibra + 1.4) { B.cam.bD.hombro.rotation.x = -0.4; B.cam.hablar(t, 0.6); }
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    B.pantB.userData.pintar('barra', t > c.pidiendo ? { nuevo: true, detalle: '2 × Caña', estado: 'A SERVIR', pulso } : { nuevo: false });
    B.pantK.userData.pintar('cocina', t > c.pidiendo ? { nuevo: true, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    B.movCam.userData.pantalla(entre(t, c.vibra - 0.1, c.vibra + 1.4) ? 'avisos' : entre(t, c.pidiendo, c.pidiendo + 2) ? 'pedidoCamarero' : 'bloqueo', entre(t, c.vibra - 0.1, c.vibra + 1.4) ? { mesa: 4, pulso } : {});
    if (entre(t, c.vibra - 0.1, c.vibra + 1.2)) B.cam.raiz.position.x += Math.sin(t * 90) * 0.012;
    this.distA = distanciaRecorrida(this.rutaA, t); this.distB = distanciaRecorrida(this.rutaB, t);
    const pl = this.plano(t); 
    this.colocar(this.camA, -20, pl, t); this.colocar(this.camB, 20, pl, t);
  },
  renderizar() {
    const w = renderer.domElement.width, h = renderer.domElement.height; renderer.setScissorTest(true); renderer.autoClear = true;
    renderer.setViewport(0, h / 2, w, h / 2); renderer.setScissor(0, h / 2, w, h / 2); renderer.render(scene, this.camA);
    renderer.setViewport(0, 0, w, h / 2); renderer.setScissor(0, 0, w, h / 2); renderer.render(scene, this.camB);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
  },
  fx() { return {}; },
  proyectar(v, camO, abajo) { const p = v.clone().project(camO); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * (H / 2) + (abajo ? H / 2 : 0)]; },
  capa(t) {
    const c = this.c, A = this.A, B = this.B;
    // división y etiquetas
    C.save(); C.fillStyle = 'rgba(255,255,255,0.95)'; C.fillRect(0, H / 2 - 3, W, 6); C.restore();
    const etiqueta = (txt, y, color) => { C.save(); C.font = `900 46px Inter, ${FUENTE}`; const w = C.measureText(txt).width + 64; C.fillStyle = color; C.shadowColor = 'rgba(0,0,0,0.3)'; C.shadowBlur = 20; rr(C, 40, y - 38, w, 76, 38); C.fill(); C.shadowBlur = 0; C.fillStyle = '#fff'; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(txt, 72, y + 2); C.restore(); };
    etiqueta('SIN NFC', 90, '#e5484d'); etiqueta('CON NFC', H / 2 + 90, '#22a55b');
    // recorrido del camarero (de la propia animación)
    const metros = (d, y) => { C.save(); C.font = `700 32px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(20,20,30,0.75)'; const tx = `Camarero: ${Math.round(d * 1.6)} m`; const w = C.measureText(tx).width + 44; rr(C, W - 40 - w, y - 30, w, 60, 30); C.fill(); C.fillStyle = '#fff'; C.textBaseline = 'middle'; C.fillText(tx, W - 62, y + 2); C.restore(); };
    if (t > c.nfc) { metros(this.distA, 90); metros(this.distB, H / 2 + 90); }
    // globo de la mesa 4
    const globo = (txt, M, camO, abajo, color, k = 1) => { if (k <= 0) return; const v = new THREE.Vector3(P.T4[0] + M.g.position.x, 2.3, P.T4[1]); const [x, y] = this.proyectar(v, camO, abajo); pildora(txt, x, y, k, { tono: color, tam: 34 }); };
    if (entre(t, c.arriba1, c.apunta)) globo(`Esperando ${relojMS((t - c.arriba1) * 18)}`, A, this.camA, false, 'rojo', entra(t, c.arriba1));
    if (t > c.arriba3) globo(`Esperando ${relojMS((t - c.arriba3) * 18)}`, A, this.camA, false, 'rojo', entra(t, c.arriba3));
    if (entre(t, c.pidiendo, c.pidiendo + 3)) globo('Pedido enviado', B, this.camB, true, 'marca', entra(t, c.pidiendo));
    if (entre(t, c.vibra, c.vibra + 2.5)) { const v = B.cam.g.position.clone(); v.y = 2.6; const [x, y] = this.proyectar(v, this.camB, true); pildora('Mesa 4 te llama', x, y, entra(t, c.vibra), { icono: 'campana', tono: 'rojo', tam: 32 }); }
    if (entre(t, c.bebidas, c.otra)) { const v = new THREE.Vector3(-1.3 + 20, 2.4, -2.75); const [x, y] = this.proyectar(v, this.camB, true); pildora('Bebidas → barra', x, y, entra(t, c.bebidas), { tono: 'azul', tam: 30 }); }
    if (entre(t, c.comida, c.otra)) { const v = new THREE.Vector3(2.4 + 20, 2.4, -2.45); const [x, y] = this.proyectar(v, this.camB, true); pildora('Comida → cocina', x, y, entra(t, c.comida), { icono: 'cocina', tono: 'azul', tam: 30 }); }
    if (entre(t, c.apunta, c.barra1)) { const v = A.cam.g.position.clone(); v.y = 2.6; const [x, y] = this.proyectar(v, this.camA, false); pildora('Apuntando…', x, y, entra(t, c.apunta), { tono: 'oscuro', tam: 30 }); }
    // final
    if (t > c.cual - 0.1) { const k = prog(t, c.cual - 0.1, c.cual + 0.3); C.save(); C.fillStyle = `rgba(10,12,22,${0.55 * k})`; C.fillRect(0, 0, W, H); C.restore();
      if (t < c.sigueme) { C.save(); C.globalAlpha = k; C.fillStyle = '#fff'; C.textAlign = 'center'; C.font = `800 76px Fraunces, serif`; C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 30; C.fillText('¿En cuál', W / 2, H / 2 - 30); C.fillText('preferirías trabajar?', W / 2, H / 2 + 60); C.restore(); }
      else { const kb = rebote(clamp((t - c.sigueme) / 0.45)); C.save(); C.fillStyle = `rgba(10,12,22,${0.35 * k})`; C.fillRect(0, 0, W, H); C.restore(); logoVisax(C, W / 2 - 70, 640, 140);
        C.save(); C.translate(W / 2, 960); C.scale(kb, kb); C.fillStyle = grad(C, -250, 0, 250, 0, [VX.cian, VX.azul, VX.violeta]); C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 40; rr(C, -250, -75, 500, 150, 75); C.fill(); C.shadowBlur = 0;
        C.fillStyle = '#fff'; C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('+ Sígueme', 0, 4); C.restore();
        C.save(); C.globalAlpha = prog(t, c.sigueme + 0.3, c.sigueme + 0.7); C.fillStyle = '#fff'; C.textAlign = 'center'; C.font = `italic 600 50px Fraunces, serif`; C.fillText('para ver más', W / 2, 1110); C.restore(); }
    }
    if (t < c.nfc + 0.2) { C.save(); C.globalAlpha = 1 - prog(t, c.nfc - 0.3, c.nfc + 0.2); C.fillStyle = '#fff'; C.font = `800 30px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillText('SÁBADO · 22:30', W - 50, 100); C.fillText('SÁBADO · 22:30', W - 50, H / 2 + 100); C.restore(); }
  },
};
// ---------- 11. Misma calle, dos bares: uno siempre lleno (noche isométrica, estilo "sistema") ----------
function edificiosNoche(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ven = lienzo(128, 256, (x, w, h) => { x.fillStyle = '#0d111c'; x.fillRect(0, 0, w, h); for (let yy = 10; yy < h; yy += 22) for (let xx = 8; xx < w; xx += 20) { const on = ((xx * 13 + yy * 7) % 9) < 3; x.fillStyle = on ? ((xx + yy) % 3 ? 'rgba(255,200,120,0.9)' : 'rgba(150,200,255,0.75)') : 'rgba(30,38,58,1)'; x.fillRect(xx, yy, 9, 12); } });
  ven.tex.wrapS = ven.tex.wrapT = THREE.RepeatWrapping;
  const matV = new THREE.MeshStandardMaterial({ color: '#ffffff', map: ven.tex, emissiveMap: ven.tex, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.8 });
  const techo = new THREE.MeshStandardMaterial({ color: '#141926', roughness: 0.9 });
  let s = 11; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const sitios = [];
  for (let x = -28; x <= 28; x += 7) for (const z of [-11, -18, -25]) sitios.push([x, z, 1]);            // detrás, altos
  for (const x of [-21, -28, 21, 28]) for (const z of [-4, 3]) sitios.push([x, z, 0.6]);                   // a los lados
  for (let x = -28; x <= 28; x += 7) for (const z of [17, 24]) sitios.push([x, z, 0.25]);                  // delante, bajos
  for (const [x, z, alto] of sitios) {
    const w = 4.5 + rnd() * 1.8, d = 4.5 + rnd() * 1.6, h = (2.2 + rnd() * 6) * alto + 0.8;
    const geo = new THREE.BoxGeometry(w, h, d); const m = new THREE.Mesh(geo, [matV, matV, techo, techo, matV, matV]); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  const asfalto = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#0a0d14', roughness: 0.95 })); asfalto.rotation.x = -Math.PI / 2; asfalto.position.y = -0.52; asfalto.receiveShadow = true; g.add(asfalto);
  // calle entre los dos bares con líneas y farolas
  for (let z = -20; z < 20; z += 2.2) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.0), new THREE.MeshBasicMaterial({ color: '#4a5266' })); l.rotation.x = -Math.PI / 2; l.position.set(0, -0.5, z); g.add(l); }
  for (const z of [-6, 0, 6]) for (const x of [-1.3, 1.3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8), new THREE.MeshStandardMaterial({ color: '#2a2f3a' })); p.position.set(x, 1.1, z); g.add(p);
    const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: '#ffd9a0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); b.scale.set(1.3, 1.3, 1); b.position.set(x, 2.75, z); g.add(b); }
  return g;
}
function neonRect(g, w, d, color) {
  const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]].map(([x, z]) => new THREE.Vector3(x, 0.02, z));
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 64, 0.06, 6, false), new THREE.MeshBasicMaterial({ color, toneMapped: false })); g.add(tubo); return tubo;
}
function titular(l1, l2, clave, k, color = VX.cian, y = 230) {
  if (k <= 0) return; C.save(); C.textAlign = 'center'; C.textBaseline = 'middle'; const tam = 78; C.font = `900 ${tam}px Inter, ${FUENTE}`;
  const s = lerp(0.85, 1, rebote(clamp(k))); C.translate(W / 2, y); C.scale(s, s); C.globalAlpha = clamp(k * 2);
  const linea = (txt, yy) => { const ws = txt.split(' '); const anchos = ws.map(w => C.measureText(w).width); const esp = C.measureText(' ').width; const tot = anchos.reduce((a, b) => a + b, 0) + esp * (ws.length - 1); let x = -tot / 2;
    ws.forEach((w, i) => { const limpio = norm(w); const es = clave && clave.split(' ').map(norm).includes(limpio);
      if (es) { C.fillStyle = color; rr(C, x - 10, yy - tam * 0.55, anchos[i] + 20, tam * 1.1, 10); C.fill(); C.fillStyle = '#04120f'; } else { C.fillStyle = '#fff'; C.shadowColor = 'rgba(0,0,0,0.7)'; C.shadowBlur = 24; }
      C.fillText(w, x + anchos[i] / 2, yy + 3); C.shadowBlur = 0; x += anchos[i] + esp; }); };
  linea(l1, 0); if (l2) linea(l2, tam * 1.05); C.restore();
}
function pestanas(lista, activa, k = 1) { if (k <= 0) return; C.save(); C.globalAlpha = k; C.font = `800 22px Inter, ${FUENTE}`; C.textBaseline = 'middle'; C.letterSpacing = '5px'; const sep = '  ·  ';
  const tot = lista.map(t => C.measureText(t).width).reduce((a, b) => a + b, 0) + C.measureText(sep).width * (lista.length - 1); let x = W / 2 - tot / 2;
  lista.forEach((t, i) => { C.fillStyle = i === activa ? VX.cian : i < activa ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.28)'; C.textAlign = 'left'; C.fillText(t, x, 110); x += C.measureText(t).width; if (i < lista.length - 1) { C.fillStyle = 'rgba(255,255,255,0.3)'; C.fillText(sep, x, 110); x += C.measureText(sep).width; } }); C.restore(); }
function chip(txt, X, Y, k, color = VX.cian) { if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 2); C.font = `800 26px "DejaVu Sans Mono", monospace`; const w = C.measureText(txt).width + 54; C.fillStyle = 'rgba(8,12,20,0.85)'; rr(C, X - w / 2, Y - 24, w, 48, 10); C.fill(); C.strokeStyle = color; C.lineWidth = 2; rr(C, X - w / 2, Y - 24, w, 48, 10); C.stroke();
  C.fillStyle = color; C.beginPath(); C.arc(X - w / 2 + 20, Y, 6, 0, 7); C.fill(); C.fillStyle = '#e9f6ff'; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(txt, X - w / 2 + 36, Y + 1); C.restore(); }

V['calle'] = { ...comunCapa, subtitulos: () => {}, estilo: 'nocheIso',
  async montar() {
    for (const [f, peso, est] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: est }); await ff.load(); document.fonts.add(ff); }
    scene.background = new THREE.Color('#05070d'); scene.fog = new THREE.Fog('#05070d', 30, 70); pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#5a6a9a'); hemi.groundColor.set('#0a0c14'); hemi.intensity = 0.45;
    const luna = new THREE.DirectionalLight('#8fa6ff', 0.55); luna.position.set(-10, 20, 12); luna.castShadow = true; luna.shadow.mapSize.set(2048, 2048); Object.assign(luna.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); scene.add(luna);
    edificiosNoche(scene);
    this.A = construirMaqueta(scene, { nfc: true, x0: -6, tarjetaMenu, placaCuadrada, pantalla3D, movil });
    this.B = construirMaqueta(scene, { nfc: false, x0: 6, tarjetaMenu, placaCuadrada, pantalla3D, movil });
    // el ganador: neón y luz cálida; el otro, en penumbra y medio vacío
    neonRect(this.A.g, 9.6, 7.8, '#33e6ff'); this.neon = neonRect(this.A.g, 9.9, 8.1, '#7c5cff');
    for (const [x, z] of [[-2.5, 0.5], [1.5, 0.5], [0, 2.5]]) { const l = new THREE.PointLight('#ffc37a', 7, 7, 1.4); l.position.set(x, 3, z); this.A.g.add(l); }
    const lb = new THREE.PointLight('#ffb36b', 1.2, 6, 1.6); lb.position.set(0, 3, 0); this.B.g.add(lb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: '#33e6ff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(16, 16, 1); halo.position.set(-6, 0.3, 0); scene.add(halo); this.halo = halo;
    this.B.gente.forEach((p, i) => { const t4 = this.B.mesas.T4.pers.includes(p), t1 = this.B.mesas.T1.pers.includes(p); if (!t4 && !t1 && p !== this.B.coci) p.g.visible = false; });
    this.on = ondas();
    const c = this.c = { calle: cue('calle'), dos: cue('dos'), mesas: cue('mesas'), precios: cue('precios'), lleno: cue('lleno'), sabes: cue('sabes'), sistema: cue('sistema'), piden: cue('piden'), tocan: cue('tocan'), carta: cue('carta'),
      descargar: cue('descargar'), pedido: cue('pedido'), bebidas: cue('bebidas'), comida: cue('comida'), cocina: cue('cocina'), necesitan: cue('necesitan'), placa: cue('placa'), vibra: cue('vibra'), irse: cue('irse'),
      resena: cue('resena'), toques: cue('toques'), mientras: cue('mientras'), enfrente: cue('enfrente'), libreta: cue('libreta'), levantada: cue('levantada'), comenta: cue('comenta') };
    this.musica = 'ambient_b'; this.volMusica = 0.6;
    efectos = [['whoosh', 0.02], ['pop', c.dos], ['pop', c.mesas], ['pop', c.precios], ['whoosh', c.lleno - 0.2], ['tick', c.sabes], ['riser', c.sistema - 0.8], ['hit', c.sistema], ['whoosh', c.piden - 0.1], ['tap', c.tocan + 0.2], ['ding', c.carta],
      ['pop', c.descargar], ['whoosh', c.pedido - 0.1], ['ding', c.bebidas + 0.2], ['ding', c.comida + 0.2], ['whoosh', c.necesitan - 0.1], ['tap', c.placa], ['buzz', c.vibra], ['whoosh', c.irse - 0.1], ['ding', c.resena + 0.3], ['pop', c.toques],
      ['whoosh', c.mientras - 0.15], ['tick', c.libreta], ['pop', c.levantada], ['whoosh', c.comenta - 0.4], ['pop', c.comenta + 0.5]];
    const T4A = [-6 + 2.9, 0.9, 1.7], T4B = [6 + 2.9, 0.9, 1.7];
    this.tomas = [
      { a: 0, de: [18, 24, 28], a2: [14, 19, 23], mira: [0, 0, 0], mira2: [0, 0, 0], fov: 38, barrido: 0 },
      { a: c.mesas - 0.2, de: [-16, 15, 20], a2: [-13, 13, 18], mira: [0, 0, 0], mira2: [0, 0, 0], fov: 38 },
      { a: c.lleno - 0.3, de: [2, 11, 13], a2: [0, 9, 11], mira: [-6, 0.5, 0], mira2: [-6, 0.5, 0], fov: 38 },
      { a: c.sistema - 0.1, de: [-2, 9, 11], a2: [-2.5, 8, 10], mira: [-6, 0.5, 0.3], mira2: [-6, 0.5, 0.3], fov: 40 },
      { a: c.piden - 0.1, de: [0.8, 3.4, 5.6], a2: [0.4, 3.0, 5.0], mira: T4A, mira2: T4A, fov: 36 },
      { a: c.pedido - 0.1, de: [-2.2, 4.6, 3.6], a2: [-2.6, 4.2, 3.2], mira: [-6.3, 1.2, -2.6], mira2: [-6.3, 1.2, -2.6], fov: 42 },
      { a: c.necesitan - 0.1, de: [0.2, 4.2, 6.4], a2: [-0.4, 3.8, 5.8], mira: [-4.3, 1.0, 0.4], mira2: [-4.3, 1.0, 0.8], fov: 40 },
      { a: c.irse - 0.1, de: [0.8, 3.4, 5.6], a2: [0.3, 3.1, 5.2], mira: T4A, mira2: T4A, fov: 36 },
      { a: c.mientras - 0.15, de: [12, 10, 12], a2: [11, 9, 11], mira: [6, 0.5, 0], mira2: [6, 0.5, 0], fov: 40 },
      { a: c.libreta - 0.2, de: [12.6, 4.2, 7.0], a2: [12.2, 3.9, 6.4], mira: [8.4, 1.9, 1.2], mira2: [8.5, 1.9, 1.3], fov: 40 },
    ];
    const S = p => [p[0] + 0.95, p[1]];
    this.rutaA = [[0, ...P.B], [c.vibra, ...P.B], [c.vibra + 1.6, 1.95, 1.7], [99, 1.95, 1.7]];
    this.rutaB = [[0, ...S(P.T1)], [c.mientras, ...S(P.T1)], [c.mientras + 1.2, ...P.B], [c.libreta - 0.6, ...S(P.T1)], [99, ...S(P.T1)]];
  },
  actualizar(t) {
    const c = this.c, A = this.A, B = this.B;
    for (const M of [A, B]) { for (const p of M.gente) { p.reset(); p.respirar(t, p.g.position.x); if (Math.sin(t * 1.1 + p.g.position.x * 3) > 0.4 && M === A) p.hablar(t + p.g.position.z); }
      M.coci.reset(); M.coci.andar(t * 0.4, 0.3); M.coci.g.position.x = 2.6 + Math.sin(t * 0.7) * 0.7; M.coci.g.rotation.y = Math.PI; }
    const mueve = (M, ruta, rapido) => { const k = M.cam; k.reset(); const r = recorrido(ruta, t); k.g.position.set(r.x, 0, r.z); if (r.mueve) { k.g.rotation.y = r.dir; k.andar(t * (rapido ? 2.5 : 1.5), rapido ? 1.2 : 0.9); } else { k.g.rotation.y = r.x > 1.5 && r.z > 1 ? Math.PI / 2 : Math.atan2(P.C[0] - r.x, P.C[1] - r.z); k.respirar(t, 1); } };
    mueve(A, this.rutaA, false); mueve(B, this.rutaB, true);
    // ganador: cliente toca tarjeta, luego placa; reseña al irse
    const cli = A.mesas.T4.pers[0]; const tocaT = entre(t, c.tocan - 0.1, c.descargar), tocaP = entre(t, c.placa - 0.2, c.vibra + 0.4), tocaR = entre(t, c.resena - 0.3, c.toques + 0.4);
    if (tocaT || tocaP || tocaR) { cli.bD.hombro.rotation.x = -1.25; cli.bD.codo.rotation.x = -0.2; cli.bD.hombro.rotation.z = -0.25; }
    const obj = tocaT ? A.mesas.T4.tj : tocaP ? A.mesas.T4.placa : null;
    this.on.userData.actualizar(t, obj ? 1 : 0, cli.bD.mano.getWorldPosition(new THREE.Vector3()), obj ? obj.userData.centro() : new THREE.Vector3());
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    A.pantB.userData.pintar('barra', t > c.bebidas - 0.2 ? { nuevo: true, detalle: '2 × Caña', estado: 'A SERVIR', pulso } : { nuevo: false });
    A.pantK.userData.pintar('cocina', t > c.comida - 0.2 ? { nuevo: true, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    A.movCam.userData.pantalla(entre(t, c.vibra - 0.1, c.vibra + 1.6) ? 'avisos' : 'bloqueo', entre(t, c.vibra - 0.1, c.vibra + 1.6) ? { mesa: 7, pulso } : {});
    if (entre(t, c.vibra - 0.1, c.vibra + 1.0)) A.cam.raiz.position.x += Math.sin(t * 90) * 0.015;
    A.extras[0].visible = A.extras[1].visible = t > c.necesitan; A.extras[2].visible = t > c.irse;
    // perdedor: mano levantada y camarero con libreta
    const cB = B.mesas.T4.pers[0]; if (t > c.mientras) { cB.bD.hombro.rotation.x = -2.9; cB.bD.hombro.rotation.z = 0.15 * Math.sin(t * 9); }
    B.libreta.visible = true; if (t > c.libreta - 0.6) { B.cam.bD.hombro.rotation.x = -1.0; B.cam.bD.codo.rotation.x = -1.2 + 0.15 * Math.sin(t * 14); B.cam.cabeza.rotation.x = 0.35; }
    this.halo.material.opacity = 0.25 + 0.15 * Math.sin(t * 2) + (t > c.sistema ? 0.15 : 0); this.neon.material.color.setHSL(0.72 + 0.05 * Math.sin(t * 1.5), 1, 0.6);
    this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { const c = this.c; let flash = 0, temblor = 0; for (const g of [c.sistema, c.mientras - 0.1]) { const d = t - g; if (d >= 0 && d < 0.3) { flash = Math.max(flash, 0.35 * (1 - d / 0.3)); temblor = Math.max(temblor, 10 * (1 - d / 0.3)); } } return { desenfoque: this.desenfoque, flash, temblor }; },
  proy(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1]; },
  capa(t) {
    const c = this.c, A = this.A;
    const g1 = C.createLinearGradient(0, 0, 0, 520); g1.addColorStop(0, 'rgba(3,5,10,0.85)'); g1.addColorStop(1, 'rgba(3,5,10,0)'); C.fillStyle = g1; C.fillRect(0, 0, W, 520);
    // titulares de dos líneas (palabra clave resaltada)
    const T = (a, b, l1, l2, clave, color) => { if (entre(t, a, b)) titular(l1, l2, clave, prog(t, a - 0.05, a + 0.25), color); };
    T(0, c.mesas - 0.15, 'Misma calle.', t > c.dos - 0.1 ? 'Dos bares.' : '', 'bares');
    T(c.mesas - 0.15, c.lleno - 0.4, 'Mismas mesas.', t > c.precios - 0.1 ? 'Mismos precios.' : '', '');
    T(c.lleno - 0.4, c.sabes - 0.2, 'Pero uno siempre', 'está lleno.', 'lleno');
    T(c.sabes - 0.2, c.sistema - 0.1, '¿Por qué?', '', '');
    T(c.sistema - 0.1, c.piden - 0.2, 'Tiene un', 'sistema.', 'sistema');
    T(c.piden - 0.2, c.descargar - 0.2, 'Piden', 'solos.', 'solos');
    T(c.descargar - 0.2, c.pedido - 0.2, 'Sin descargar', 'nada.', 'nada');
    T(c.pedido - 0.2, c.necesitan - 0.2, t > c.comida - 0.2 ? 'Comida → cocina.' : 'Bebidas → barra.', '', t > c.comida - 0.2 ? 'cocina' : 'barra');
    T(c.necesitan - 0.2, c.irse - 0.2, '¿Necesitan algo?', t > c.vibra - 0.2 ? 'Le vibra el móvil.' : '', 'vibra móvil');
    T(c.irse - 0.2, c.mientras - 0.2, 'Reseña en Google', 'en dos toques.', 'dos toques');
    T(c.mientras - 0.2, c.libreta - 0.2, 'Mientras tanto,', 'enfrente…', 'enfrente', '#f5a524');
    if (t > c.libreta - 0.2) titular('Libreta', t > c.levantada - 0.3 ? 'y mano levantada.' : '', 'libreta', prog(t, c.libreta - 0.25, c.libreta + 0.05), '#f5a524');
    // pestañas del sistema
    if (entre(t, c.piden - 0.2, c.mientras - 0.2)) pestanas(['CARTA', 'PEDIDO', 'CAMARERO', 'RESEÑA'], t < c.pedido - 0.2 ? 0 : t < c.necesitan - 0.2 ? 1 : t < c.irse - 0.2 ? 2 : 3, prog(t, c.piden - 0.2, c.piden + 0.2));
    // etiquetas sobre el 3D
    if (entre(t, c.dos - 0.1, c.sistema)) { const [x1, y1] = this.proy(new THREE.Vector3(-6, 3.2, -3)); const [x2, y2] = this.proy(new THREE.Vector3(6, 3.2, -3)); chip('BAR 1', x1, y1, entra(t, c.dos)); chip('BAR 2', x2, y2, entra(t, c.dos + 0.2), '#f5a524');
      if (t > c.precios - 0.1) { const [a, b] = this.proy(new THREE.Vector3(-3, 0.5, 4)); const [d, e] = this.proy(new THREE.Vector3(9, 0.5, 4)); chip('CAÑA 2,50 €', a, b, entra(t, c.precios)); chip('CAÑA 2,50 €', d, e, entra(t, c.precios + 0.1), '#f5a524'); } }
    const T4A = new THREE.Vector3(-6 + 2.9, 2.6, 1.7);
    if (entre(t, c.tocan, c.pedido - 0.2)) { const [x, y, ok] = this.proy(T4A); if (ok) chip('MESA 7 · CARTA ABIERTA', x, y - 40, entra(t, c.tocan + 0.2)); }
    if (entre(t, c.pedido - 0.1, c.necesitan - 0.2)) { const [x, y] = this.proy(new THREE.Vector3(-6 - 1.3, 2.6, -2.75)); chip('BARRA · 2 × CAÑA', x, y, entra(t, c.bebidas)); if (t > c.comida - 0.2) { const [x2, y2] = this.proy(new THREE.Vector3(-6 + 2.4, 2.6, -2.45)); chip('COCINA · BRAVAS', x2, y2, entra(t, c.comida)); } }
    if (entre(t, c.vibra - 0.1, c.irse - 0.2)) { const v = A.cam.g.getWorldPosition(new THREE.Vector3()); v.y = 2.6; const [x, y] = this.proy(v); chip('MESA 7 TE LLAMA', x, y, entra(t, c.vibra), '#ff4d5e'); }
    // móvil 2D del cliente (carta y reseña)
    if (entre(t, c.tocan + 0.2, c.pedido - 0.2)) movil2D(lerp(W + 420, 800, entra(t, c.tocan + 0.2, 0.5)), 1300, 0.62, 0.06, 'cartaV', { sel: t > c.descargar ? 1 : 0 });
    if (entre(t, c.resena - 0.3, c.mientras - 0.2)) { const ll = t > c.toques - 0.2 ? Math.min(5, Math.floor((t - c.toques + 0.2) / 0.12) + 1) : 0; movil2D(lerp(W + 420, 800, entra(t, c.resena - 0.3, 0.5)), 1300, 0.62, 0.06, 'resenaG', { llenas: ll }); }
    // enfrente: el bar 2 a oscuras
    if (entre(t, c.mientras + 0.2, 99)) { const [x, y, ok] = this.proy(new THREE.Vector3(6 + 2.9, 2.6, 1.7)); if (ok && t > c.levantada - 0.4) chip(`MESA 4 · ESPERANDO ${relojMS(14 * 60 + (t - c.levantada) * 8)}`, x, Math.max(y - 20, 470), entra(t, c.levantada - 0.4), '#ff4d5e'); }
    cierreComenta(t, c.comenta - 0.3, 'SISTEMA', 'y te lo enseñamos en tu bar');
  },
};
// ---------- 12. "Llevas años usando NFC sin saberlo": 5 usos, estudio de producto con podio giratorio ----------
PANT.okVerde = (x, w, h, s) => {
  x.fillStyle = '#0b1410'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#22c55e'; x.beginPath(); x.arc(w / 2, 420, 120 * (s.k ?? 1), 0, 7); x.fill(); check(x, w / 2 - 10, 420, 5.5 * (s.k ?? 1));
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 52px ${SANS}`; x.fillText(s.titulo || 'Hecho', w / 2, 640);
  x.fillStyle = 'rgba(255,255,255,0.65)'; x.font = `600 32px ${SANS}`; x.fillText(s.sub || '', w / 2, 700);
};
function texCarta(dibujar, w = 512, h = 320) { return lienzo(w, h, dibujar).tex; }
function objetoPago() {
  const g = new THREE.Group();
  const cuerpo = caja(0.62, 1.05, 0.3, '#262a33', 0.08); cuerpo.position.y = 0.55; cuerpo.rotation.x = -0.18; g.add(cuerpo);
  const pant = lienzo(256, 200); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.36), new THREE.MeshBasicMaterial({ map: pant.tex, toneMapped: false })); p.position.set(0, 0.2, 0.152); cuerpo.add(p);
  for (let i = 0; i < 12; i++) { const k = caja(0.1, 0.07, 0.04, '#4a505e', 0.02); k.position.set(-0.13 + (i % 3) * 0.13, -0.12 - Math.floor(i / 3) * 0.1, 0.15); cuerpo.add(k); }
  g.userData.pintar = (ok, k) => pant.pintar('p' + ok + Math.round(k * 10), (x, w, h) => { x.fillStyle = ok ? '#0d3b22' : '#e9eef5'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
    if (ok) { x.fillStyle = '#22c55e'; x.beginPath(); x.arc(w / 2, 80, 42 * k, 0, 7); x.fill(); check(x, w / 2 - 3, 80, 2 * k); x.fillStyle = '#fff'; x.font = `800 30px ${SANS}`; x.fillText('PAGADO', w / 2, 170); }
    else { x.fillStyle = '#1a1f2b'; x.font = `600 26px ${SANS}`; x.fillText('Total', w / 2, 60); x.font = `900 58px ${SANS}`; x.fillText('3,50 €', w / 2, 130); x.fillStyle = '#3f7dfb'; x.font = `700 22px ${SANS}`; x.fillText('Acerque la tarjeta', w / 2, 180); } });
  g.userData.punto = () => p.getWorldPosition(new THREE.Vector3());
  return g;
}
function objetoDNI() {
  const g = new THREE.Group();
  const tex = texCarta((x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#dff3ff'); gr.addColorStop(1, '#bfe0d6'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1d3b5c'; x.font = `900 54px ${SANS}`; x.textAlign = 'left'; x.fillText('DNI', 30, 70); x.font = `600 18px ${SANS}`; x.fillStyle = 'rgba(29,59,92,0.6)'; x.fillText('DOCUMENTO DE EJEMPLO', 150, 64);
    x.fillStyle = '#9fb3c8'; rr(x, 30, 100, 130, 170, 12); x.fill(); x.fillStyle = '#e8eef4'; x.beginPath(); x.arc(95, 160, 32, 0, 7); x.fill(); x.beginPath(); x.ellipse(95, 250, 52, 34, 0, Math.PI, 0); x.fill();
    x.fillStyle = 'rgba(29,59,92,0.35)'; for (let i = 0; i < 5; i++) rr(x, 190, 110 + i * 32, 200 - i * 18, 14, 7), x.fill();
    x.fillStyle = '#d9a441'; rr(x, 400, 190, 80, 64, 10); x.fill(); x.strokeStyle = '#a77a26'; x.lineWidth = 3; x.beginPath(); x.moveTo(440, 190); x.lineTo(440, 254); x.moveTo(400, 222); x.lineTo(480, 222); x.stroke(); });
  const carta = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.8, 0.03, 3, 0.012), [mat0('#e8eef4'), mat0('#e8eef4'), mat0('#e8eef4'), mat0('#e8eef4'), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), mat0('#e8eef4')]);
  carta.position.y = 0.62; carta.rotation.x = -0.25; carta.castShadow = true; g.add(carta);
  const pie = caja(0.6, 0.16, 0.3, '#d6dbe3', 0.05); pie.position.y = 0.08; g.add(pie);
  g.userData.punto = () => carta.localToWorld(new THREE.Vector3(0.36, -0.07, 0.02));
  return g;
}
function objetoTorno() {
  const g = new THREE.Group();
  const poste = caja(0.42, 1.25, 0.42, '#d9dde2', 0.06); poste.position.y = 0.625; g.add(poste);
  const lector = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 32), new THREE.MeshStandardMaterial({ color: '#1d2230', emissive: '#22c55e', emissiveIntensity: 0 })); lector.rotation.x = Math.PI / 2 - 0.5; lector.position.set(0, 1.18, 0.12); g.add(lector);
  const brazos = new THREE.Group(); brazos.position.set(0.21, 0.85, 0); g.add(brazos);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 12), mat0('#9aa3ab')); b.rotation.z = Math.PI / 2; b.position.x = 0.35; const piv = new THREE.Group(); piv.rotation.x = i * Math.PI * 2 / 3; piv.add(b); brazos.add(piv); }
  const abono = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.35, 0.015, 3, 0.01), new THREE.MeshStandardMaterial({ map: texCarta((x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#ff7a1a'); gr.addColorStop(1, '#e8337a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `900 64px ${SANS}`; x.fillText('ABONO', 30, 120); x.font = `600 28px ${SANS}`; x.fillText('Transporte · ejemplo', 30, 175); }) }));
  g.add(abono);
  g.userData = { lector, brazos, abono, punto: () => lector.getWorldPosition(new THREE.Vector3()) };
  return g;
}
function objetoHotel() {
  const g = new THREE.Group();
  const marco = caja(1.25, 2.15, 0.12, '#e9dcc4', 0.03); marco.position.y = 1.07; g.add(marco);
  const bisagra = new THREE.Group(); bisagra.position.set(-0.55, 0, 0.08); g.add(bisagra);
  const puerta = caja(1.1, 2.0, 0.07, '#8a4b2b', 0.03); puerta.position.set(0.55, 1.02, 0); bisagra.add(puerta);
  const cerradura = caja(0.16, 0.36, 0.05, '#2b2f3a', 0.02); cerradura.position.set(0.95, 1.05, 0.06); bisagra.add(cerradura);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3b3b', toneMapped: false })); led.position.set(0.95, 1.18, 0.09); bisagra.add(led);
  const llave = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.27, 0.012, 3, 0.01), new THREE.MeshStandardMaterial({ map: texCarta((x, w, h) => { x.fillStyle = '#1b2a4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9b26a'; x.font = `800 60px Fraunces, serif`; x.fillText('HOTEL', 40, 130); x.font = `600 28px ${SANS}`; x.fillText('Habitación 207', 40, 190); }) }));
  g.add(llave);
  g.userData = { bisagra, led, llave, punto: () => cerradura.getWorldPosition(new THREE.Vector3()) };
  return g;
}
function objetoBar() {
  const g = new THREE.Group();
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 40), mat0('#fbf6ee')); tapa.position.y = 0.62; g.add(tapa);
  const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), mat0('#6b3a22')); pata.position.y = 0.3; g.add(pata);
  const tj = tarjetaMenu(); tj.scale.setScalar(0.62); tj.position.set(-0.1, 0.645, -0.15); g.add(tj);
  const cc = cana(); cc.scale.setScalar(1.6); cc.position.set(0.42, 0.645, 0.15); g.add(cc);
  g.userData = { tj, punto: () => tj.userData.centro() };
  return g;
}
const FONDOS = [['#1b1f3a', '#3b2a6b'], ['#d6f8e8', '#7fe0b8'], ['#d8ebff', '#8fbaff'], ['#ffe6d1', '#ffb48a'], ['#ece3ff', '#b9a3ff'], ['#fff3d1', '#ffc96b'], ['#14182e', '#2a1d55']];
V['usos'] = { ...comunCapa,
  async montar() {
    for (const [f, peso, est] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: est }); await ff.load(); document.fonts.add(ff); }
    ['nfc', 'chip', 'dni', 'abono', 'hotel', 'carta', 'centimetros', 'movil', 'super'].forEach(w => CLAVES.add(w));
    pared.visible = suelo.visible = bokeh.visible = false; scene.fog = null;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#ffffff'); hemi.groundColor.set('#c8c0d8'); hemi.intensity = 1.5;
    const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 }); key.shadow.radius = 4; scene.add(key);
    const rim = new THREE.DirectionalLight('#c9b8ff', 1.2); rim.position.set(-4, 3, -3); scene.add(rim);
    this.fondo = document.createElement('canvas'); this.fondo.width = 16; this.fondo.height = 256; this.texF = new THREE.CanvasTexture(this.fondo); this.texF.colorSpace = THREE.SRGBColorSpace; scene.background = this.texF;
    const podio = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.32, 64), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })); podio.position.y = -0.16; podio.receiveShadow = true; podio.castShadow = true; mundo.add(podio); this.podio = podio;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.015, 8, 96), new THREE.MeshBasicMaterial({ color: VX.cian, toneMapped: false })); aro.rotation.x = Math.PI / 2; aro.position.y = 0.0; mundo.add(aro);
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.18 })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.32; sombra.receiveShadow = true; mundo.add(sombra);
    this.objs = [objetoPago(), objetoDNI(), objetoTorno(), objetoHotel(), objetoBar()]; this.objs.forEach(o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); mundo.add(o); });
    this.mv = movil(); this.mv.scale.setScalar(0.55); mundo.add(this.mv); this.on = ondas();
    // chip NFC flotante del gancho
    this.chipG = new THREE.Group(); const chip = caja(0.5, 0.5, 0.08, '#15171f', 0.04); this.chipG.add(chip);
    for (let i = 0; i < 6; i++) { const p = caja(0.06, 0.18, 0.02, '#d9a441', 0.01); p.position.set(-0.32, -0.15 + i * 0.06, 0); p.rotation.z = Math.PI / 2; this.chipG.add(p); const p2 = p.clone(); p2.position.x = 0.32; this.chipG.add(p2); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color: VX.cian, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(2.2, 2.2, 1); this.chipG.add(glow); this.chipG.position.y = 0.9; mundo.add(this.chipG);
    const c = this.c = { chip: cue('chip'), sabe: cue('sabe'), nfc: cue('nfc'), uno: cue('uno'), eso: cue('eso'), dos: cue('dos'), dni: cue('dni'), leer: cue('leer'), tres: cue('tres'), abono: cue('abono'), tambien: cue('tambien'),
      cuatro: cue('cuatro'), llaves: cue('llaves'), cinco: cue('cinco'), tocas: cue('tocas'), carta: cue('carta'), todo: cue('todo'), centimetros: cue('centimetros'), sigueme: cue('sigueme') };
    this.seg = [c.uno - 0.25, c.dos - 0.25, c.tres - 0.25, c.cuatro - 0.25, c.cinco - 0.25, c.todo - 0.2];
    this.toques = [c.eso - 0.4, c.leer - 0.2, c.tambien - 0.4, c.llaves + 0.2, c.tocas + 0.1];
    this.musica = 'beat'; this.volMusica = 0.42;
    efectos = [['whoosh', 0.02], ['pop', c.chip], ['riser', c.nfc - 0.9], ['hit', c.nfc], ...this.seg.slice(0, 5).flatMap((t, i) => [['whoosh', t], ['pop', t + 0.45]]), ...this.toques.flatMap(t => [['tap', t], ['ding', t + 0.35]]),
      ['whoosh', c.todo - 0.2], ['pop', c.centimetros], ['whoosh', c.sigueme - 0.25], ['pop', c.sigueme + 0.3]];
  },
  idx(t) { let i = -1; for (let k = 0; k < this.seg.length; k++) if (t >= this.seg[k]) i = k; return i; },
  actualizar(t) {
    const c = this.c, i = this.idx(t), cen = new THREE.Vector3(0, 0, 0);
    // fondo degradado según el objeto
    const fi = i < 0 ? 0 : i >= 5 ? 6 : i + 1; const [a, b] = FONDOS[fi]; const x = this.fondo.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a); gr.addColorStop(1, b); x.fillStyle = gr; x.fillRect(0, 0, 16, 256); this.texF.needsUpdate = true;
    // cámara: giro alrededor del podio, salto rápido entre objetos
    let ang = 0.5 + t * 0.32; for (const s of this.seg) ang += 1.4 * ease(clamp((t - s) / 0.3)); const r = i >= 0 && i < 5 ? 4.0 : 4.6; const alt = i === 3 ? 1.7 : 1.3;
    cam.position.set(Math.sin(ang) * r, alt + 0.4, Math.cos(ang) * r); cam.up.set(0, 1, 0); cam.lookAt(0, i === 3 ? 1.0 : 0.65, 0); if (cam.fov !== 36) { cam.fov = 36; cam.updateProjectionMatrix(); }
    this.desenfoque = 0; for (const s of this.seg) { const d = t - s; if (d >= 0 && d < 0.3) this.desenfoque = Math.max(this.desenfoque, 16 * Math.sin(Math.PI * d / 0.3)); }
    // objetos: cae el del tramo con rebote, el resto oculto
    this.objs.forEach((o, k) => { const t0 = this.seg[k]; const vis = i === k; o.visible = vis; if (!vis) return; const kk = clamp((t - t0) / 0.55);
      o.position.y = kk < 1 ? 3.2 * (1 - kk) * (1 - kk) - Math.sin(kk * Math.PI) * 0.12 * (kk > 0.6 ? 1 : 0) : 0; o.rotation.y = Math.atan2(cam.position.x, cam.position.z) + 0.35 + (1 - ease(kk)) * 2.5 + Math.sin(t * 0.6) * 0.06; o.updateMatrixWorld(true); });
    this.chipG.visible = i < 0 || i >= 5; this.chipG.rotation.y = t * 1.2; this.chipG.position.y = 0.9 + Math.sin(t * 2) * 0.06; this.chipG.scale.setScalar(i >= 5 ? 0.9 : rebote(clamp((t - c.chip + 0.2) / 0.5)) * 0.9);
    // el móvil (o la tarjeta) toca el objeto
    this.mv.visible = false; let toque = null;
    if (i >= 0 && i < 5) { const o = this.objs[i]; const tt = this.toques[i]; const p = o.userData.punto(); const camDir = cam.position.clone().sub(p).setY(0).normalize();
      const der = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), camDir).normalize(); const fuera = p.clone().add(camDir.clone().multiplyScalar(0.35)).add(der.clone().multiplyScalar(1.3)).add(new THREE.Vector3(0, 1.3, 0)); const cerca = p.clone().add(camDir.clone().multiplyScalar(0.16));
      const k = prog(t, tt - 0.6, tt), vuelta = prog(t, tt + 1.0, tt + 1.5); const pos = fuera.clone().lerp(cerca, k).lerp(fuera, vuelta);
      const portador = i === 2 ? o.userData.abono : i === 3 ? o.userData.llave : this.mv; portador.visible = t > this.seg[i] + 0.4;
      if (portador === this.mv) { this.mv.position.copy(pos); this.mv.lookAt(cam.position); } else { portador.parent.worldToLocal(pos); portador.position.copy(pos); portador.lookAt(cam.position); }
      const hecho = t > tt + 0.3; if (entre(t, tt, tt + 0.9)) toque = { desde: (portador === this.mv ? this.mv : portador).getWorldPosition(new THREE.Vector3()), hasta: p };
      const kOk = rebote(clamp((t - tt - 0.3) / 0.4));
      if (i === 0) { o.userData.pintar(hecho, kOk); this.mv.userData.pantalla(hecho ? 'okVerde' : 'bloqueo', hecho ? { titulo: 'Pagado', sub: '3,50 € · ejemplo', k: kOk } : {}); }
      if (i === 1) this.mv.userData.pantalla(hecho ? 'okVerde' : 'bloqueo', hecho ? { titulo: 'Chip leído', sub: 'DNI con NFC', k: kOk } : {});
      if (i === 2) { o.userData.lector.material.emissiveIntensity = hecho ? 2.5 : 0; o.userData.brazos.rotation.x = -ease(clamp((t - tt - 0.5) / 0.6)) * Math.PI * 2 / 3; }
      if (i === 3) { o.userData.led.material.color.set(hecho ? '#22c55e' : '#ff3b3b'); o.userData.bisagra.rotation.y = -ease(clamp((t - tt - 0.5) / 0.8)) * 0.9; }
      if (i === 4) this.mv.userData.pantalla(hecho ? 'cartaV' : 'bloqueo', {});
    }
    this.on.userData.actualizar(t, toque ? 1 : 0, toque ? toque.desde : cen, toque ? toque.hasta : cen);
  },
  fx(t) { const c = this.c; let temblor = 0, flash = 0; const d = t - c.nfc; if (d >= 0 && d < 0.35) { temblor = 14 * (1 - d / 0.35); flash = 0.4 * (1 - d / 0.35); } return { desenfoque: this.desenfoque, temblor, flash }; },
  capa(t) {
    const c = this.c, i = this.idx(t); velos();
    const TITULOS = ['Pagar con el móvil', 'El chip de tu DNI', 'El abono del transporte', 'Llaves de hotel', 'La carta del bar'];
    if (entre(t, c.nfc - 0.05, this.seg[0])) { const k = rebote(clamp((t - c.nfc) / 0.4)); C.save(); C.translate(W / 2, 1480); C.scale(k, k); C.font = `900 220px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#fff'; C.shadowColor = VX.cian; C.shadowBlur = 60; C.fillText('NFC', 0, 0); C.restore(); }
    if (i >= 0 && i < 5) { const k = entra(t, this.seg[i] + 0.35); C.save(); C.globalAlpha = clamp(k * 1.5); const X = W / 2, Y = 1500; C.font = `900 62px Inter, ${FUENTE}`; const tw = C.measureText(TITULOS[i]).width; const w = tw + 190;
      C.translate(X, Y); C.scale(lerp(0.85, 1, k), lerp(0.85, 1, k)); C.fillStyle = 'rgba(12,14,24,0.86)'; rr(C, -w / 2, -60, w, 120, 60); C.fill();
      C.fillStyle = grad(C, -w / 2, 0, -w / 2 + 100, 0, [VX.cian, VX.violeta]); C.beginPath(); C.arc(-w / 2 + 62, 0, 44, 0, 7); C.fill(); C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(String(i + 1), -w / 2 + 62, 3);
      C.textAlign = 'left'; C.fillText(TITULOS[i], -w / 2 + 130, 3); C.restore();
      C.save(); C.font = `800 34px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.9)'; C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 12; C.fillText(`${i + 1}/5`, W - 60, 120); C.restore();
      if (t > this.toques[i] + 0.3) pildora('NFC ✓', W / 2, 1650, entra(t, this.toques[i] + 0.3), { tono: 'verde', tam: 40 }); }
    if (entre(t, c.centimetros - 0.2, c.sigueme - 0.3)) golpeIOS('≤ 4 cm', W / 2, 1480, prog(t, c.centimetros - 0.2, c.centimetros + 0.1), 170, true);
    if (t > c.sigueme - 0.3) { const k = prog(t, c.sigueme - 0.3, c.sigueme + 0.1); C.save(); C.fillStyle = `rgba(10,12,24,${0.8 * k})`; C.fillRect(0, 0, W, H); C.restore();
      C.save(); C.globalAlpha = k; logoVisax(C, W / 2 - 70, 560, 140); C.restore();
      const kb = rebote(clamp((t - c.sigueme) / 0.45)); if (kb > 0) { C.save(); C.translate(W / 2, 930); C.scale(kb, kb); C.fillStyle = grad(C, -250, 0, 250, 0, [VX.cian, VX.azul, VX.violeta]); C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 40; rr(C, -250, -75, 500, 150, 75); C.fill(); C.shadowBlur = 0; C.fillStyle = '#fff'; C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('+ Sígueme', 0, 4); C.restore(); }
      C.save(); C.globalAlpha = prog(t, c.sigueme + 0.4, c.sigueme + 0.8); C.textAlign = 'center'; C.fillStyle = 'rgba(255,255,255,0.85)'; C.font = `600 44px Inter, ${FUENTE}`; C.fillText('si quieres saber más sobre la', W / 2, 1110); C.fillStyle = VX.cian; C.font = `italic 600 80px Fraunces, serif`; C.fillText('tecnología NFC.', W / 2, 1200); C.restore(); }
  },
};
// ---------- 13. Mismo NFC, cuatro locales: calle de casitas abiertas (low-poly), un muñeco que va de local en local ----------
const enP = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function lp(c) { return new THREE.MeshLambertMaterial({ color: c, flatShading: true }); }
function cajaLP(w, h, d, c) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lp(c)); m.castShadow = m.receiveShadow = true; return m; }
function cilLP(r1, r2, h, c, s = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s), lp(c)); m.castShadow = m.receiveShadow = true; return m; }
function rotuloLP(txt, color) { const t = lienzo(512, 128, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `900 66px Inter, ${FUENTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3); }).tex;
  const m = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.75, 0.15), [lp(color), lp(color), lp(color), lp(color), new THREE.MeshBasicMaterial({ map: t }), lp(color)]); m.castShadow = true; return m; }
function local(x0, nombre, color, pared, suelo) {
  const g = new THREE.Group(); g.position.x = x0;
  const base = cajaLP(6, 0.3, 5, suelo); base.position.set(0, -0.15, 0); g.add(base);
  const fondo = cajaLP(6, 3.4, 0.2, pared); fondo.position.set(0, 1.7, -2.4); g.add(fondo);
  [-1, 1].forEach(s => { const lado = cajaLP(0.2, 3.4, 5, pared); lado.position.set(s * 2.9, 1.7, 0); g.add(lado); });
  const techo = cajaLP(6.2, 0.25, 5.2, '#efe7da'); techo.position.set(0, 3.5, 0); g.add(techo);
  const tol = cajaLP(6.2, 0.15, 1.0, color); tol.position.set(0, 3.0, 2.9); tol.rotation.x = 0.35; g.add(tol);
  const rot = rotuloLP(nombre, color); rot.position.set(0.6, 3.95, 2.55); g.add(rot);
  return g;
}
V['locales'] = { ...comunCapa,
  async montar() {
    for (const [f, peso, est] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: est }); await ff.load(); document.fonts.add(ff); }
    ['peluqueria', 'gimnasio', 'tienda', 'cafeteria', 'resena', 'google', 'wifi', 'instagram', 'carta', 'nfc', 'local'].forEach(w => CLAVES.add(w));
    pared.visible = suelo.visible = bokeh.visible = false; scene.fog = null; scene.background = new THREE.Color('#bfe4ff');
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#ffffff'); hemi.groundColor.set('#d8c4a8'); hemi.intensity = 1.6;
    const sol = new THREE.DirectionalLight('#fff3dc', 2.3); sol.position.set(6, 12, 10); sol.target.position.set(10, 0, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(sol, sol.target);
    // acera y calzada
    const acera = cajaLP(40, 0.2, 2.2, '#e3dccf'); acera.position.set(10.5, -0.1, 3.6); mundo.add(acera);
    const calz = cajaLP(40, 0.1, 6, '#5b6170'); calz.position.set(10.5, -0.25, 7.7); mundo.add(calz);
    for (let x = -8; x < 30; x += 2.5) { const l = cajaLP(1.2, 0.02, 0.15, '#f2f2f2'); l.position.set(x, -0.19, 7.7); mundo.add(l); }
    for (const x of [-4.2, 3.5, 10.5, 17.5, 25]) { const a = new THREE.Group(); a.position.set(x, 0, 4.3); a.add(enP(cilLP(0.08, 0.1, 1.2, '#7a4a2a', 6), 0, 0.6, 0)); const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), lp('#5cb85c')); copa.position.y = 1.5; copa.castShadow = true; a.add(copa); mundo.add(a); }
    const X = this.X = [0, 7, 14, 21];
    const L = [local(X[0], 'PELUQUERÍA', '#e8558e', '#ffe3ee', '#f4d7a8'), local(X[1], 'GIMNASIO', '#3f7dfb', '#e3ecff', '#9aa3b5'), local(X[2], 'TIENDA', '#8b5cf6', '#efe7ff', '#e9dcc4'), local(X[3], 'CAFETERÍA', '#e07a2a', '#fff0dd', '#c98a52')];
    L.forEach(g => mundo.add(g));
    // peluquería: sillón, espejo, mostrador con expositor de Google
    const p = L[0]; const sillon = new THREE.Group(); sillon.add(enP(cilLP(0.35, 0.45, 0.4, '#333'), 0, 0.2, 0)); sillon.add(enP(cajaLP(0.8, 0.25, 0.8, '#1d1d1d'), 0, 0.55, 0)); sillon.add(enP(cajaLP(0.8, 0.9, 0.2, '#1d1d1d'), 0, 1.0, -0.35)); sillon.position.set(-1.2, 0, -1.2); p.add(sillon);
    const espejo = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.05), new THREE.MeshStandardMaterial({ color: '#cfe8ff', metalness: 0.8, roughness: 0.1 })); espejo.position.set(-1.2, 1.8, -2.25); p.add(espejo);
    p.add(enP(cajaLP(1.6, 1.0, 0.7, '#e8558e'), 1.6, 0.5, -0.6));
    // gimnasio: cinta, pesas, mostrador con placa WiFi
    const gm = L[1]; gm.add(enP(cajaLP(1.0, 0.25, 2.0, '#2b2f3a'), -1.5, 0.15, -1.0)); gm.add(enP(cajaLP(0.9, 1.2, 0.12, '#2b2f3a'), -1.5, 0.75, -1.95));
    for (let i = 0; i < 4; i++) { const d = cilLP(0.12, 0.12, 0.5, '#555', 8); d.rotation.z = Math.PI / 2; d.position.set(-0.6 + i * 0.35, 0.9, -2.1); gm.add(d); }
    gm.add(enP(cajaLP(1.6, 1.0, 0.7, '#3f7dfb'), 1.6, 0.5, -0.6));
    // tienda: burro con ropa, maniquí, mostrador con expositor Instagram
    const ti = L[2]; ti.add(enP(cajaLP(2.2, 0.06, 0.06, '#999'), -1.1, 1.7, -1.6));
    ['#e85d4a', '#3d7fd6', '#e0a826', '#5aa55e', '#d6567a'].forEach((c, i) => { const ropa = cajaLP(0.35, 0.9, 0.5, c); ropa.position.set(-2.0 + i * 0.45, 1.2, -1.6); ti.add(ropa); });
    ti.add(enP(cajaLP(1.6, 1.0, 0.7, '#8b5cf6'), 1.6, 0.5, -0.6));
    // cafetería: barra con cafetera y una mesa con la tarjeta MENÚ
    const cf = L[3]; cf.add(enP(cajaLP(2.6, 1.0, 0.7, '#7a3f22'), -1.0, 0.5, -1.7)); cf.add(enP(cajaLP(0.6, 0.6, 0.4, '#c9ccd2'), -1.6, 1.3, -1.8));
    const mesaC = new THREE.Group(); mesaC.add(enP(cilLP(0.7, 0.7, 0.06, '#fbf6ee', 16), 0, 0.78, 0)); mesaC.add(enP(cilLP(0.06, 0.06, 0.78, '#6b3a22', 6), 0, 0.39, 0)); mesaC.position.set(1.4, 0, 0.0); cf.add(mesaC);
    // los cuatro NFC
    const exG = expositorL('google'); exG.scale.setScalar(0.42); exG.position.set(1.6, 1.0, -0.5); exG.rotation.y = -0.25; p.add(exG);
    const plW = placaCuadrada('wifi'); plW.scale.setScalar(0.4); plW.position.set(1.6, 1.0, -0.5); plW.rotation.y = -0.25; gm.add(plW);
    const exI = expositorL('instagram'); exI.scale.setScalar(0.42); exI.position.set(1.6, 1.0, -0.5); exI.rotation.y = -0.25; ti.add(exI);
    const tjM = tarjetaMenu(); tjM.scale.setScalar(0.42); tjM.position.set(1.4, 0.81, -0.1); tjM.rotation.y = -0.2; cf.add(tjM);
    this.nfcs = [exG, plW, exI, tjM];
    this.halos = this.nfcs.map(o => { const h = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: VX.cian, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); h.rotation.x = -Math.PI / 2; mundo.add(h); return h; });
    // dependientes en cada local
    this.gente = [];
    [['#2b2f3a', 'mono'], ['#3f7dfb', 'corto'], ['#8b5cf6', 'largo'], ['#7a3f22', 'corto']].forEach(([c, pe], i) => { const m = muneco({ camisa: c, pantalon: '#2f3a56', pelo: '#3a2418', peinado: pe, piel: ['#f0c29a', '#c98d63', '#f5cfac', '#ab7450'][i] }); m.g.position.set(X[i] + 1.6, 0, -1.4); mundo.add(m.g); this.gente.push(m); });
    // el protagonista con su móvil
    this.yo = muneco({ camisa: '#ffb020', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); mundo.add(this.yo.g);
    this.mv = movil(); this.mv.scale.setScalar(0.22); mundo.add(this.mv); this.on = ondas();
    const c = this.c = { mismo: cue('mismo'), cuatro: cue('cuatro'), cada: cue('cada'), pelu: cue('peluqueria'), gym: cue('gimnasio'), tienda: cue('tienda'), cafe: cue('cafeteria'), toca: [1, 2, 3, 4].map(n => cue('tocas', n)),
      resena: cue('resena'), wifi: cue('wifi'), instagram: cue('instagram'), carta: cue('carta'), misma: cue('misma'), nfc: cue('nfc'), cambia: cue('cambia'), comenta: cue('comenta') };
    this.seg = [c.pelu - 0.3, c.gym - 0.3, c.tienda - 0.3, c.cafe - 0.3];
    this.musica = 'guitarra_bar'; this.volMusica = 0.45;
    efectos = [['whoosh', 0.02], ['pop', c.cuatro], ...this.seg.map(t => ['whoosh', t]), ...c.toca.flatMap(t => [['tap', t + 0.2], ['ding', t + 0.55]]), ['riser', c.nfc - 0.8], ['hit', c.nfc], ['whoosh', c.comenta - 0.4], ['pop', c.comenta + 0.5]];
  },
  idx(t) { let i = -1; for (let k = 0; k < 4; k++) if (t >= this.seg[k]) i = k; return t >= this.c.misma - 0.2 ? 4 : i; },
  actualizar(t) {
    const c = this.c, i = this.idx(t), X = this.X;
    this.gente.forEach((m, k) => { m.reset(); m.respirar(t, k); m.g.rotation.y = 0.3; if (k === i && entre(t, c.toca[k] + 0.4, c.toca[k] + 1.6)) m.hablar(t); });
    // protagonista: camina por la acera hasta cada local y entra hasta el mostrador
    const yo = this.yo; yo.reset(); const dentro = k => [X[k] + 0.4, 0.6], fuera = k => [X[k] + 0.4, 3.6];
    const pts = [[0, -4, 3.6]]; for (let k = 0; k < 4; k++) { const t0 = this.seg[k]; pts.push([t0 - 0.2, ...fuera(k)], [t0 + 0.9, ...dentro(k)], [c.toca[k] + 1.5, ...dentro(k)], [c.toca[k] + 2.1, ...fuera(k)]); }
    const r = recorrido(pts, t); yo.g.position.set(r.x, 0, r.z);
    if (r.mueve) { yo.g.rotation.y = r.dir; yo.andar(t * 1.7, 1); } else { yo.g.rotation.y = i >= 0 && i < 4 ? Math.PI * 0.75 : 0; yo.respirar(t, 3); }
    // móvil en la mano; al tocar, sube hacia el NFC
    const tocando = i >= 0 && i < 4 && entre(t, c.toca[i] - 0.1, c.toca[i] + 1.3);
    if (tocando) { yo.bD.hombro.rotation.x = -1.3; yo.bD.codo.rotation.x = -0.3; }
    yo.g.updateMatrixWorld(true); const mano = yo.bD.mano.getWorldPosition(new THREE.Vector3());
    this.mv.position.copy(mano).add(new THREE.Vector3(0, 0.12, 0.05)); this.mv.lookAt(cam.position);
    let objetivo = null; if (tocando) { objetivo = this.nfcs[i].userData.centro(); const k = prog(t, c.toca[i] - 0.1, c.toca[i] + 0.3); this.mv.position.lerp(objetivo.clone().add(new THREE.Vector3(-0.25, 0.05, 0.25)), k); }
    this.on.userData.actualizar(t, objetivo && t > c.toca[i] + 0.2 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), objetivo || new THREE.Vector3());
    this.halos.forEach((h, k) => { const cen = this.nfcs[k].userData.centro(); h.position.set(cen.x, 1.02, cen.z); const on = (t < this.seg[0] && t > c.cuatro - 0.2) || i === 4 || (k === i && t < c.toca[k] + 0.2); h.material.opacity = on ? 0.5 + 0.4 * Math.sin(t * 6 + k) : 0; h.scale.setScalar(1 + 0.15 * Math.sin(t * 6 + k)); });
    // cámara: plano general al principio y al final; en cada local, se acerca y sigue al protagonista
    let fx, fz = 0.5, dist = 12.5, alt = 5.5;
    if (i < 0 || i === 4) { fx = 10.5; dist = 22; alt = 9; if (i < 0) { fx = lerp(8, 10.5, prog(t, 0, this.seg[0])); dist = lerp(24, 20, prog(t, 0, this.seg[0])); } }
    else { fx = lerp(X[i] + 0.6, X[i] + 0.6, 1); dist = 11; alt = 5; if (t - this.seg[i] < 0.9) { const prev = i ? X[i - 1] + 0.6 : 10.5; fx = lerp(prev, X[i] + 0.6, ease(clamp((t - this.seg[i]) / 0.9))); } }
    this.camX = this.camX ?? fx; this.camX = fx;
    cam.position.set(this.camX + 1.5, alt, fz + dist); cam.up.set(0, 1, 0); cam.lookAt(this.camX, i >= 0 && i < 4 ? 1.75 : 1.2, fz); if (cam.fov !== 32) { cam.fov = 32; cam.updateProjectionMatrix(); }
    this.desenfoque = 0; for (const s of this.seg) { const d = t - s; if (d >= 0 && d < 0.5) this.desenfoque = Math.max(this.desenfoque, 10 * Math.sin(Math.PI * d / 0.5)); }
  },
  fx(t) { const c = this.c; let temblor = 0, flash = 0; const d = t - c.nfc; if (d >= 0 && d < 0.35) { temblor = 12 * (1 - d / 0.35); flash = 0.35 * (1 - d / 0.35); } return { desenfoque: this.desenfoque, temblor, flash }; },
  capa(t) {
    const c = this.c, i = this.idx(t); velos();
    const NOMBRES = ['Peluquería', 'Gimnasio', 'Tienda de ropa', 'Cafetería'], RES = ['Reseña en Google', 'WiFi conectado', 'Su Instagram', 'Carta y pedido'], COL = ['#e8558e', '#3f7dfb', '#8b5cf6', '#e07a2a'];
    const PANTS = [['resenaG', s => ({ llenas: s })], ['wifiAndroid', s => ({ conectado: s > 0 })], ['instagram', s => ({ siguiendo: s > 2 })], ['cartaV', s => ({ sel: Math.min(2, s) })]];
    if (t < this.seg[0]) { if (t > c.mismo - 0.1) pildora('El mismo NFC', W / 2, 1420, entra(t, c.mismo), { icono: 'nfc', tono: 'oscuro', tam: 54 }); if (t > c.cuatro - 0.1) pildora('4 locales', W / 2, 1540, entra(t, c.cuatro), { tono: 'marca', tam: 54 }); }
    if (i >= 0 && i < 4) {
      const k = entra(t, this.seg[i] + 0.3); C.save(); C.globalAlpha = clamp(k * 1.5); C.font = `900 60px Inter, ${FUENTE}`; const tx = NOMBRES[i]; const w = C.measureText(tx).width + 170; C.translate(W / 2, 1460); C.scale(lerp(0.85, 1, k), lerp(0.85, 1, k));
      C.fillStyle = 'rgba(12,14,24,0.86)'; rr(C, -w / 2, -58, w, 116, 58); C.fill(); C.fillStyle = COL[i]; C.beginPath(); C.arc(-w / 2 + 58, 0, 42, 0, 7); C.fill(); C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(String(i + 1), -w / 2 + 58, 3); C.textAlign = 'left'; C.fillText(tx, -w / 2 + 120, 3); C.restore();
      const tt = c.toca[i]; if (entre(t, tt + 0.35, (this.seg[i + 1] ?? c.misma) - 0.35)) { const s = Math.min(5, Math.floor((t - tt - 0.35) / 0.12)); const [pn, est] = PANTS[i]; movil2D(lerp(W + 400, 800, entra(t, tt + 0.35, 0.45)), 900, 0.52, 0.06, pn, est(s)); pildora(RES[i], W / 2 - 160, 1620, entra(t, tt + 0.5), { icono: 'check', tono: 'verde', tam: 40 }); }
    }
    if (entre(t, c.nfc - 0.05, c.comenta - 0.3)) { const k = rebote(clamp((t - c.nfc) / 0.4)); C.save(); C.translate(W / 2, 1400); C.scale(k, k); C.font = `900 200px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#fff'; C.shadowColor = VX.azul; C.shadowBlur = 50; C.fillText('NFC', 0, 0); C.restore();
      if (t > c.cambia - 0.2) pildora('Cambia lo que lleva dentro', W / 2, 1590, entra(t, c.cambia - 0.2), { tono: 'oscuro', tam: 44 }); }
    cierreComenta(t, c.comenta - 0.2, 'TU LOCAL', 'y te digo cuál te pondría');
  },
};

// ---------- 14. Hotel en corte (casa de muñecas de plastilina): un ascensor sube planta a planta, cada planta un NFC ----------
function clay(c, extra = {}) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0, ...extra }); }
function rbox(w, h, d, c, r = 0.08) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) * 0.999), clay(c)); m.castShadow = m.receiveShadow = true; return m; }
function rcil(r1, r2, h, c, s = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s), clay(c)); m.castShadow = m.receiveShadow = true; return m; }
function bola(r, c) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), clay(c)); m.castShadow = m.receiveShadow = true; return m; }
const en3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function cartelClay(txt, fondo, tinta, w = 2.4, h = 0.6) {
  const t = lienzo(768, 192, (x, cw, ch) => { x.fillStyle = fondo; rr(x, 0, 0, cw, ch, 90); x.fill(); x.fillStyle = tinta; x.font = `italic 600 110px Fraunces, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, cw / 2, ch / 2 + 6); }).tex;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9 })); return m;
}
const PISO_Y = [0, 3.4, 6.8, 10.2], XE = 3.55;
V['hotel'] = { ...comunCapa, estilo: 'plastilina',
  async montar() {
    for (const [f, peso, est] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: est }); await ff.load(); document.fonts.add(ff); }
    ['wifi', 'desayuno', 'carta', 'mesa', 'camarero', 'resena', 'google', 'nfc', 'pegatina', 'planta', 'recepcion', 'habitacion', 'restaurante', 'terraza', 'escondido'].forEach(w => CLAVES.add(w));
    pared.visible = suelo.visible = bokeh.visible = false; scene.fog = null;
    const cielo = document.createElement('canvas'); cielo.width = 8; cielo.height = 256; const cx = cielo.getContext('2d'); const gr = cx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9fd4ff'); gr.addColorStop(0.6, '#d9ecff'); gr.addColorStop(1, '#ffe0d0'); cx.fillStyle = gr; cx.fillRect(0, 0, 8, 256);
    const tc = new THREE.CanvasTexture(cielo); tc.colorSpace = THREE.SRGBColorSpace; scene.background = tc;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#ffffff'); hemi.groundColor.set('#e8c9b0'); hemi.intensity = 1.5;
    const sol = new THREE.DirectionalLight('#fff1e0', 2.4); sol.position.set(8, 18, 14); sol.target.position.set(0, 5, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 4; sol.shadow.bias = -0.0005; Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 16, bottom: -6, near: 1, far: 60 }); scene.add(sol, sol.target);
    const rel = new THREE.DirectionalLight('#ffd6f0', 0.7); rel.position.set(-10, 6, 8); scene.add(rel);
    // jardín, árboles y nubes de plastilina
    const cesped = rcil(26, 26, 0.3, '#b9e6a6', 64); cesped.position.set(0, -0.5, 0); mundo.add(cesped);
    const camino = rbox(2.2, 0.06, 10, '#f3e2c8', 0.03); camino.position.set(-3.2, -0.33, 7); mundo.add(camino);
    for (const [x, z, s] of [[-7, 1, 1], [7.2, -1, 1.2], [-6.5, 5, 0.8], [6.5, 4.5, 0.9], [-9, -3, 1.3], [9.5, -4, 1.1]]) { const a = new THREE.Group(); a.add(en3(rcil(0.14, 0.18, 1.4, '#a8744f', 10), 0, 0.7, 0)); a.add(en3(bola(0.8, '#7fcf7a'), 0, 1.8, 0)); a.add(en3(bola(0.55, '#92da8a'), 0.4, 2.3, 0.2)); a.scale.setScalar(s); a.position.set(x, -0.35, z); mundo.add(a); }
    this.nubes = [];
    for (const [x, y, z] of [[-9, 13, -10], [6, 16, -12], [10, 9, -9], [-12, 7, -11]]) { const n = new THREE.Group(); [[0, 0, 1.2], [1.2, -0.2, 0.9], [-1.1, -0.25, 0.8], [0.4, 0.5, 0.8]].forEach(([a, b, r]) => n.add(en3(bola(r, '#ffffff'), a, b, 0))); n.position.set(x, y, z); n.scale.set(1.3, 0.9, 0.9); mundo.add(n); this.nubes.push([n, x]); }
    // estructura del edificio: forjados, pared trasera, laterales y hueco del ascensor
    const PAREDES = ['#ffd9c7', '#cfe0ff', '#d6f5e3', '#ffe9b3'], SUELOS = ['#f6e6d2', '#f1e4d6', '#f3e7da', '#e7cfae'], TRIM = ['#ff8f7a', '#7aa7ff', '#5fcf9a', '#ffb547'];
    this.pisos = PISO_Y.map((y, i) => {
      const g = new THREE.Group(); g.position.y = y; mundo.add(g);
      g.add(en3(rbox(9.2, 0.36, 4.8, '#fff6ec', 0.12), 0, -0.18, 0)); g.add(en3(rbox(9.2, 0.03, 4.6, SUELOS[i], 0.01), 0, 0.01, -0.05));
      g.add(en3(rbox(9.4, 0.14, 0.14, TRIM[i], 0.06), 0, -0.2, 2.4));
      const alto = i === 3 ? 1.1 : 3.05;
      g.add(en3(rbox(9.2, alto, 0.25, PAREDES[i], 0.1), 0, alto / 2, -2.3));
      g.add(en3(rbox(0.3, alto, 4.8, PAREDES[i], 0.1), -4.45, alto / 2, 0));
      if (i < 3) { g.add(en3(rbox(0.3, alto, 4.8, '#ffffff', 0.1), 4.45, alto / 2, 0)); g.add(en3(rbox(0.22, alto, 1.7, PAREDES[i], 0.08), 2.75, alto / 2, -1.4)); }
      return g;
    });
    // terraza: tejado del ascensor y cartel del hotel
    const caseta = rbox(1.7, 2.6, 2.0, '#ffffff', 0.15); caseta.position.set(XE, PISO_Y[3] + 1.3, -1.2); mundo.add(caseta);
    const cartel = cartelClay('Hotel Brisa', '#ff7aa8', '#ffffff', 3.4, 0.85); cartel.position.set(-1.0, PISO_Y[3] + 1.75, -2.15); mundo.add(cartel);
    [-2.4, 0.4].forEach(x => mundo.add(en3(rcil(0.05, 0.05, 0.7, '#ffffff', 8), x, PISO_Y[3] + 1.2, -2.2)));
    const baranda = new THREE.Mesh(new RoundedBoxGeometry(9.0, 0.7, 0.06, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.25, roughness: 0.1 })); baranda.position.set(0, PISO_Y[3] + 0.35, 2.3); mundo.add(baranda);
    // ascensor de cristal
    this.cabina = new THREE.Group(); mundo.add(this.cabina);
    const vidrio = new THREE.Mesh(new RoundedBoxGeometry(1.35, 2.5, 1.7, 3, 0.08), new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false })); vidrio.position.y = 1.25; this.cabina.add(vidrio);
    this.cabina.add(en3(rbox(1.45, 0.12, 1.8, '#ffb547', 0.05), 0, 0.06, 0)); this.cabina.add(en3(rbox(1.45, 0.12, 1.8, '#ffb547', 0.05), 0, 2.5, 0));
    for (const [a, b] of [[-0.66, 0.84], [0.66, 0.84], [-0.66, -0.84], [0.66, -0.84]]) this.cabina.add(en3(rbox(0.07, 2.45, 0.07, '#ffb547', 0.03), a, 1.25, b));
    this.cabina.position.set(XE, 0, -0.1);
    for (const x of [XE - 0.8, XE + 0.8]) mundo.add(en3(rbox(0.1, PISO_Y[3] + 2.6, 0.1, '#ffffff', 0.04), x, (PISO_Y[3] + 2.6) / 2, -1.05));
    // planta 0: recepción
    const p0 = this.pisos[0];
    p0.add(en3(rbox(2.4, 1.05, 0.85, '#ff9f8a', 0.12), 0.2, 0.525, -0.6)); p0.add(en3(rbox(2.6, 0.09, 1.0, '#fff5ea', 0.04), 0.2, 1.09, -0.6));
    const rc = cartelClay('Recepción', '#ffffff', '#ff7a6a', 2.0, 0.5); rc.position.set(0.2, 2.35, -2.16); p0.add(rc);
    p0.add(en3(rbox(1.7, 0.42, 0.85, '#8fb8ff', 0.15), -2.7, 0.3, -1.3)); p0.add(en3(rbox(1.7, 0.75, 0.25, '#7aa7ff', 0.12), -2.7, 0.7, -1.75));
    p0.add(en3(rcil(0.28, 0.22, 0.5, '#e98a5f'), -1.3, 0.25, -1.75)); p0.add(en3(bola(0.45, '#7fcf7a'), -1.3, 0.85, -1.75));
    p0.add(en3(rbox(0.55, 1.0, 0.5, '#ffffff', 0.1), -3.3, 0.5, 0.9));
    const plW = placaCuadrada('wifi'); plW.scale.setScalar(0.42); plW.position.set(0.75, 1.13, -0.45); plW.rotation.y = 0.2; p0.add(plW);
    const exG = expositorL('google'); exG.scale.setScalar(0.42); exG.position.set(-3.3, 1.0, 0.95); exG.rotation.y = 0.5; p0.add(exG);
    // planta 1: habitación
    const p1 = this.pisos[1];
    p1.add(en3(rbox(2.1, 0.45, 2.7, '#ffffff', 0.15), -1.7, 0.25, -0.75)); p1.add(en3(rbox(2.15, 0.22, 1.9, '#ff9eb5', 0.1), -1.7, 0.56, -0.35));
    [-2.15, -1.25].forEach(x => p1.add(en3(rbox(0.75, 0.22, 0.45, '#ffffff', 0.1), x, 0.6, -1.7)));
    p1.add(en3(rbox(2.3, 1.1, 0.16, '#8fb8ff', 0.08), -1.7, 0.6, -2.08));
    p1.add(en3(rbox(0.7, 0.72, 0.55, '#ffd08a', 0.1), 0.1, 0.36, -1.55));
    p1.add(en3(rcil(0.05, 0.08, 0.35, '#ffffff', 10), -0.1, 0.9, -1.7)); p1.add(en3(rcil(0.12, 0.2, 0.22, '#fff1a8', 16), -0.1, 1.15, -1.7));
    p1.add(en3(rbox(1.3, 1.1, 0.06, '#e9f6ff', 0.05), 1.5, 1.8, -2.15)); p1.add(en3(rbox(1.45, 0.08, 0.12, '#ffffff', 0.03), 1.5, 1.22, -2.12));
    const tjH = tarjetaMenu(); tjH.scale.setScalar(0.42); tjH.position.set(0.25, 0.73, -1.45); tjH.rotation.y = 0.25; p1.add(tjH);
    // planta 2: restaurante
    const p2 = this.pisos[2];
    const mesa = (x, z) => { const m = new THREE.Group(); m.add(en3(rcil(0.65, 0.65, 0.08, '#fffaf2', 32), 0, 0.78, 0)); m.add(en3(rcil(0.07, 0.12, 0.78, '#c98a5f', 10), 0, 0.39, 0));
      [[-0.9, 0], [0, -0.9]].forEach(([a, b]) => { m.add(en3(rbox(0.5, 0.08, 0.5, '#ff9f8a', 0.04), a, 0.48, b)); m.add(en3(rbox(0.06, 0.48, 0.06, '#c98a5f', 0.02), a, 0.24, b)); });
      m.add(en3(rcil(0.2, 0.17, 0.03, '#ffffff'), -0.25, 0.835, 0.15)); m.position.set(x, 0, z); p2.add(m); return m; };
    mesa(-2.6, -0.8); mesa(0.4, -0.8);
    p2.add(en3(rbox(1.6, 0.9, 0.5, '#5fcf9a', 0.1), -1.1, 1.7, -2.15));
    const tjR = tarjetaMenu(); tjR.scale.setScalar(0.42); tjR.position.set(0.65, 0.83, -0.65); tjR.rotation.y = 0.25; p2.add(tjR);
    // planta 3: terraza con piscina y sombrilla
    const p3 = this.pisos[3];
    p3.add(en3(rbox(2.6, 0.32, 1.7, '#ffffff', 0.12), -2.4, 0.16, -1.0)); const agua = rbox(2.3, 0.05, 1.4, '#5fd0ff', 0.03); agua.material = clay('#5fd0ff', { roughness: 0.25 }); agua.position.set(-2.4, 0.31, -1.0); p3.add(agua);
    p3.add(en3(rcil(0.04, 0.04, 2.0, '#ffffff', 8), 0.4, 1.0, -1.15)); p3.add(en3(rcil(0.02, 1.2, 0.45, '#ff7aa8', 16), 0.4, 2.1, -1.15));
    p3.add(en3(rcil(0.45, 0.45, 0.07, '#fffaf2', 24), 0.4, 0.72, -1.0)); p3.add(en3(rcil(0.06, 0.1, 0.72, '#c98a5f', 10), 0.4, 0.36, -1.0));
    p3.add(en3(rbox(0.7, 0.25, 1.6, '#ffd08a', 0.1), 1.6, 0.25, -1.2));
    const plC = placaCuadrada('camarero'); plC.scale.setScalar(0.42); plC.position.set(0.55, 0.76, -0.85); plC.rotation.y = 0.2; p3.add(plC);
    this.nfcs = [plW, tjH, tjR, plC, exG];
    this.halos = this.nfcs.map(() => { const h = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.44, 40), new THREE.MeshBasicMaterial({ color: '#ff5fa2', transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); h.rotation.x = -Math.PI / 2; mundo.add(h); return h; });
    // personal del hotel
    this.recep = muneco({ camisa: '#ff7a6a', pantalon: '#2f3a56', pelo: '#3a2418', peinado: 'largo', piel: '#f5cfac' }); this.recep.g.position.set(0.2, 0, -1.55); p0.add(this.recep.g);
    this.cam2 = muneco({ camisa: '#ffffff', pantalon: '#1f2433', pelo: '#2a1a12', peinado: 'corto', piel: '#c98d63' }); this.cam2.g.position.set(-1.0, 0, -1.5); p2.add(this.cam2.g);
    this.cam3 = muneco({ camisa: '#ffffff', pantalon: '#1f2433', pelo: '#1a1a1a', peinado: 'mono', piel: '#ab7450' }); p3.add(this.cam3.g);
    this.yo = muneco({ camisa: '#ffb020', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); mundo.add(this.yo.g);
    this.mv = movil(); this.mv.scale.setScalar(0.22); mundo.add(this.mv); this.on = ondas();
    const c = this.c = { sabias: cue('sabias'), baja: cue('baja'), movil: cue('movil'), primera: cue('primera'), tocas: cue('tocas'), segunda: cue('segunda'), ves: cue('ves'), arriba: cue('arriba'), toque: cue('toque'),
      irte: cue('irte'), resena: cue('resena'), todo: cue('todo', 2), pegatina: cue('pegatina'), sigueme: cue('sigueme') }; c.comenta = c.sigueme - 0.3;
    // segmentos: planta, punto donde se pone el huésped, NFC que toca y cuándo
    this.S = [
      { t0: c.baja - 0.35, piso: 0, sitio: [1.05, 0.15], nfc: 0, toca: c.movil, ascensor: false },
      { t0: c.primera - 0.3, piso: 1, sitio: [0.95, -0.75], nfc: 1, toca: c.tocas, ascensor: true },
      { t0: c.segunda - 0.3, piso: 2, sitio: [1.3, -0.1], nfc: 2, toca: c.ves, ascensor: true },
      { t0: c.arriba - 0.3, piso: 3, sitio: [1.35, -0.2], nfc: 3, toca: c.toque, ascensor: true },
      { t0: c.irte - 0.45, piso: 0, sitio: [-2.55, 1.25], nfc: 4, toca: c.resena + 0.05, ascensor: false },
    ];
    this.fin = c.todo - 0.25;
    this.musica = 'ambient_b'; this.volMusica = 0.5;
    efectos = [['whoosh', 0.02], ['pop', c.sabias + 0.9], ...this.S.map(s => ['whoosh', s.t0]), ...this.S.filter(s => s.ascensor).map(s => ['ding', s.t0 + 0.85]), ...this.S.flatMap(s => [['tap', s.toca + 0.2], ['pop', s.toca + 0.55]]),
      ['whoosh', this.fin], ['whoosh', c.sigueme - 0.25], ['pop', c.sigueme + 0.3]];
  },
  idx(t) { if (t >= this.fin) return 5; let i = -1; this.S.forEach((s, k) => { if (t >= s.t0) i = k; }); return i; },
  actualizar(t) {
    const c = this.c, i = this.idx(t), S = this.S, yo = this.yo;
    this.nubes.forEach(([n, x], k) => { n.position.x = x + Math.sin(t * 0.25 + k) * 0.8; });
    this.recep.reset(); this.recep.respirar(t, 0); if (i === 0 && entre(t, S[0].toca + 0.4, S[0].toca + 1.6)) this.recep.hablar(t);
    this.cam2.reset(); this.cam2.respirar(t, 1); this.cam2.g.rotation.y = 0.4;
    // camarero de la terraza: llega cuando lo llamas
    const s3 = S[3]; this.cam3.reset(); const w3 = recorrido([[0, -4.0, 0.6], [s3.toca + 0.2, -4.0, 0.6], [s3.toca + 1.3, 0.5, 0.6]], t);
    this.cam3.g.position.set(w3.x, 0, w3.z); if (w3.mueve) { this.cam3.g.rotation.y = w3.dir; this.cam3.andar(t * 1.8, 1); } else { this.cam3.g.rotation.y = t > s3.toca + 1 ? 1.2 : 0.6; this.cam3.respirar(t, 2); }
    // ascensor: sube entre plantas al empezar cada segmento
    let cabY = 0; if (i >= 0 && i < 5) { const s = S[i]; const prev = i ? S[i - 1].piso : 0; cabY = s.ascensor ? lerp(PISO_Y[prev], PISO_Y[s.piso], ease(prog(t, s.t0, s.t0 + 0.85))) : PISO_Y[s.piso === 0 && i === 4 ? 0 : s.piso]; if (i === 4) cabY = PISO_Y[3]; }
    if (i === 5) cabY = PISO_Y[0] + (PISO_Y[3] - PISO_Y[0]) * (0.5 + 0.5 * Math.sin(t * 0.8));
    this.cabina.position.y = cabY;
    // huésped
    yo.reset(); let px = XE, pz = 0.0, py = 0, mira = null;
    if (i < 0) { const r = recorrido([[0, -3.2, 4.5], [S[0].t0, -1.0, 1.6]], t); px = r.x; pz = r.z; if (r.mueve) { yo.g.rotation.y = r.dir; yo.andar(t * 1.7, 1); } }
    else if (i < 5) {
      const s = S[i], nx = S[i + 1]; py = PISO_Y[s.piso];
      let pts;
      if (s.ascensor) pts = [[s.t0 + 0.85, XE, 0.0], [s.t0 + 1.6, XE - 1.2, 0.3], [s.toca - 0.35, ...s.sitio]];
      else if (i === 0) pts = [[s.t0, -1.0, 1.6], [s.toca - 0.35, ...s.sitio]];
      else pts = [[s.t0, -1.2, 1.4], [s.toca - 0.35, ...s.sitio]];
      if (nx && nx.ascensor) pts.push([Math.max(s.toca + 1.35, nx.t0 - 0.9), ...s.sitio], [nx.t0 - 0.05, XE, 0.0]);
      if (s.ascensor && t < s.t0 + 0.85) py = this.cabina.position.y;
      const r = recorrido(pts, t); px = r.x; pz = r.z;
      if (r.mueve) { yo.g.rotation.y = r.dir; yo.andar(t * 1.7, 1); }
      else { const o = this.nfcs[s.nfc].userData.centro(); mira = Math.atan2(o.x - px, o.z - pz); yo.g.rotation.y = (t < s.t0 + 0.9 && s.ascensor) ? 0 : mira; yo.respirar(t, 3); }
    } else { px = -1.0; pz = 1.4; py = 0; yo.g.rotation.y = 0.3; yo.respirar(t, 3); }
    yo.g.position.set(px, py, pz);
    const s = i >= 0 && i < 5 ? S[i] : null;
    const tocando = s && entre(t, s.toca - 0.15, s.toca + 1.3);
    if (tocando) { yo.bD.hombro.rotation.x = -1.3; yo.bD.codo.rotation.x = -0.3; }
    yo.g.updateMatrixWorld(true); const mano = yo.bD.mano.getWorldPosition(new THREE.Vector3());
    this.mv.position.copy(mano).add(new THREE.Vector3(0, 0.12, 0.05)); this.mv.lookAt(cam.position); this.mv.visible = i < 5;
    let objetivo = null; if (tocando) { objetivo = this.nfcs[s.nfc].userData.centro(); const k = prog(t, s.toca - 0.15, s.toca + 0.25); this.mv.position.lerp(objetivo.clone().add(new THREE.Vector3(-0.2, 0.12, 0.28)), k); }
    this.on.userData.actualizar(t, objetivo && t > s.toca + 0.15 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), objetivo || new THREE.Vector3());
    this.halos.forEach((h, k) => { const cen = this.nfcs[k].userData.centro(); h.position.set(cen.x, cen.y - 0.17, cen.z + 0.05); const on = i === 5 || (i < 0 && t > c.sabias + 0.8) || (s && s.nfc === k && t < s.toca + 0.2); h.material.opacity = on ? 0.55 + 0.35 * Math.sin(t * 6 + k) : 0; h.scale.setScalar(1 + 0.15 * Math.sin(t * 6 + k)); });
    // cámara: plano general del edificio; en cada planta, sigue al ascensor
    let tx, ty, dist, gx = 0;
    const objPiso = k => { const ss = S[k]; return [ss.sitio[0] + 1.1, PISO_Y[ss.piso] + 1.45, 15]; };
    if (i < 0) { const k = ease(prog(t, 0, S[0].t0)); tx = lerp(0.3, 0.2, k); ty = lerp(7.2, 6.4, k); dist = lerp(40, 34, k); gx = lerp(-6, 2, k); }
    else if (i === 5) { const k = ease(prog(t, this.fin, this.fin + 1.0)); const [ax, ay, ad] = objPiso(4); tx = lerp(ax, 0.2, k); ty = lerp(ay, 6.4, k); dist = lerp(ad, 34, k); gx = 3 * Math.sin((t - this.fin) * 0.4); }
    else { const [bx, by, bd] = objPiso(i); const d = t - S[i].t0, dur = S[i].ascensor ? 0.85 : 0.75;
      if (d < dur) { const [ax, ay, ad] = i ? objPiso(i - 1) : [0.2, 6.4, 34]; const k = ease(d / dur); tx = lerp(ax, bx, k); ty = lerp(ay, by, k); dist = lerp(ad, bd, k) + (i === 4 ? 6 * Math.sin(Math.PI * k) : 0); } else { tx = bx; ty = by; dist = bd; } gx = 2.2; }
    cam.position.set(tx + gx, ty + dist * 0.16, dist); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, 0); if (cam.fov !== 30) { cam.fov = 30; cam.updateProjectionMatrix(); }
    this.desenfoque = 0; for (const t0 of [...S.map(x => x.t0), this.fin]) { const d = t - t0; if (d >= 0 && d < 0.5) this.desenfoque = Math.max(this.desenfoque, 3 * Math.sin(Math.PI * d / 0.5)); }
  },
  fx(t) { return { desenfoque: this.desenfoque }; },
  pantalla(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; },
  capa(t) {
    const c = this.c, i = this.idx(t), S = this.S; velos();
    // gancho: interrogantes sobre cada planta
    if (false) this.nfcs.slice(0, 4).forEach((o, k) => { const [x, y] = this.pantalla(o.userData.centro()); const kk = rebote(clamp((t - c.sabias - 0.6 - k * 0.18) / 0.4)); if (kk <= 0) return;
      C.save(); C.translate(x, y - 70); C.scale(kk, kk); C.fillStyle = '#ff5fa2'; C.shadowColor = 'rgba(120,30,70,0.45)'; C.shadowBlur = 20; C.beginPath(); C.arc(0, 0, 44, 0, 7); C.fill(); C.beginPath(); C.moveTo(-12, 36); C.lineTo(0, 62); C.lineTo(12, 36); C.fill();
      C.shadowBlur = 0; C.fillStyle = '#fff'; C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('?', 0, 3); C.restore(); });
    const PLANTAS = ['0', '1', '2', '3', '↩'], NOMBRES = ['Recepción', 'Habitación', 'Restaurante', 'Terraza', 'Salida'], COL = ['#ff8f7a', '#7aa7ff', '#5fcf9a', '#ffb547', '#ff5fa2'];
    const RES = ['WiFi conectado', 'Desayuno pedido', 'Pedido desde la mesa', 'Camarero avisado', 'Reseña publicada'];
    const PANTS = [['wifiAndroid', k => ({ conectado: k > 0 })], ['cartaCafe', k => ({ nuevo: k > 1 })], ['cartaV', k => ({ sel: Math.min(2, k) })], ['avisoEnviado', () => ({})], ['resenaG', k => ({ llenas: k })]];
    if (i >= 0 && i < 5) {
      const k = entra(t, S[i].t0 + 0.3); C.save(); C.globalAlpha = clamp(k * 1.5); C.font = `800 56px Inter, ${FUENTE}`; const tx = NOMBRES[i]; const w = C.measureText(tx).width + 170; C.translate(W / 2, 1460); C.scale(lerp(0.85, 1, k), lerp(0.85, 1, k));
      C.fillStyle = 'rgba(255,255,255,0.94)'; C.shadowColor = 'rgba(90,40,70,0.3)'; C.shadowBlur = 24; rr(C, -w / 2, -58, w, 116, 58); C.fill(); C.shadowBlur = 0; C.fillStyle = COL[i]; C.beginPath(); C.arc(-w / 2 + 58, 0, 42, 0, 7); C.fill();
      C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(PLANTAS[i], -w / 2 + 58, 3); C.fillStyle = '#3a2a4a'; C.textAlign = 'left'; C.fillText(tx, -w / 2 + 120, 3); C.restore();
      const s = S[i], fin = (S[i + 1] ? S[i + 1].t0 : this.fin) - 0.3;
      if (entre(t, s.toca + 0.35, fin)) { const st = Math.min(5, Math.floor((t - s.toca - 0.35) / 0.12)); const [pn, est] = PANTS[i]; movil2D(lerp(W + 400, 790, entra(t, s.toca + 0.35, 0.45)), 880, 0.5, 0.06, pn, est(st)); }
    }
    // final: todas las plantas, el mismo NFC
    if (false) {
      this.nfcs.forEach((o, k) => { const [x, y] = this.pantalla(o.userData.centro()); const kk = rebote(clamp((t - this.fin - 0.8 - k * 0.12) / 0.4)); if (kk <= 0) return;
        C.save(); C.translate(x, y - 64); C.scale(kk, kk); C.fillStyle = grad(C, -60, 0, 60, 0, [VX.cian, VX.azul]); C.shadowColor = 'rgba(30,60,140,0.4)'; C.shadowBlur = 18; rr(C, -62, -30, 124, 60, 30); C.fill(); C.shadowBlur = 0; C.fillStyle = '#fff'; C.font = `900 32px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('NFC', 0, 2); C.restore(); });
      if (t > c.pegatina) { const kb = rebote(clamp((t - c.pegatina) / 0.4)); C.save(); C.translate(W / 2, 1640); C.scale(kb, kb); C.font = `italic 600 92px Fraunces, serif`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineWidth = 14; C.strokeStyle = '#3a2a4a'; C.lineJoin = 'round'; C.strokeText('1 pegatina · 5 usos', 0, 0); C.fillStyle = '#fff'; C.fillText('1 pegatina · 5 usos', 0, 0); C.restore(); }
    }
    if (t > c.sigueme - 0.3) { const k = prog(t, c.sigueme - 0.3, c.sigueme + 0.1); C.save(); C.fillStyle = `rgba(40,22,44,${0.78 * k})`; C.fillRect(0, 0, W, H); C.restore();
      C.save(); C.globalAlpha = k; logoVisax(C, W / 2 - 70, 560, 140); C.restore();
      const kb = rebote(clamp((t - c.sigueme) / 0.45)); if (kb > 0) { C.save(); C.translate(W / 2, 930); C.scale(kb, kb); C.fillStyle = grad(C, -250, 0, 250, 0, ['#ff7aa8', '#ff9a6b']); C.shadowColor = 'rgba(0,0,0,0.35)'; C.shadowBlur = 40; rr(C, -250, -75, 500, 150, 75); C.fill(); C.shadowBlur = 0; C.fillStyle = '#fff'; C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('+ Sígueme', 0, 4); C.restore(); }
      C.save(); C.globalAlpha = prog(t, c.sigueme + 0.4, c.sigueme + 0.8); C.textAlign = 'center'; C.fillStyle = 'rgba(255,255,255,0.88)'; C.font = `600 44px Inter, ${FUENTE}`; C.fillText('si quieres saber más sobre la', W / 2, 1110); C.fillStyle = '#ffb3cf'; C.font = `italic 600 80px Fraunces, serif`; C.fillText('tecnología NFC.', W / 2, 1200); C.restore(); }
  },
};

// ---------- 15. La mano levantada: un cliente lleva "desde el martes" pidiendo; la mesa de al lado toca la pegatina y le sirven ----------
V['mano'] = { ...comunCapa,
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['martes', 'barba', 'pegatina', 'barra', 'cocina', 'minuto', 'nfc', 'cana', 'canas', 'bravas'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a120c'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff1dc'); hemi.groundColor.set('#7a4a2a'); hemi.intensity = 1.25;
    const sol = new THREE.DirectionalLight('#ffe2b8', 1.5); sol.position.set(3, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.05;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada }); Object.assign(this, r);
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    // el de la mano: solo en su mesa, mirando a cámara
    this.yo = this.gente[4]; this.gente[5].g.visible = false;
    const pelo = '#4a2c1a';
    this.barba = new THREE.Group(); const cono = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.6, 18), matJ(pelo, 0.9)); cono.rotation.x = Math.PI; cono.position.y = -0.25; cono.castShadow = true; this.barba.add(cono);
    const bigote = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), matJ(pelo, 0.9)); bigote.scale.set(1.15, 0.6, 0.7); this.barba.add(bigote);
    this.barba.position.set(0, -0.1, 0.13); this.yo.cabeza.add(this.barba);
    // araña colgando de la mano
    this.arana = new THREE.Group(); const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.4, 4), new THREE.MeshBasicMaterial({ color: '#e8e8e8' })); hilo.position.y = -0.2; this.arana.add(hilo);
    const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), matJ('#141018', 0.5)); cuerpo.position.y = -0.42; this.arana.add(cuerpo);
    for (let i = 0; i < 8; i++) { const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 4), matJ('#141018', 0.5)); const s = i < 4 ? 1 : -1, k = i % 4; pata.position.set(0.05 * s, -0.42, (k - 1.5) * 0.02); pata.rotation.z = s * 1.0; pata.rotation.x = (k - 1.5) * 0.3; this.arana.add(pata); }
    r.mundo.add(this.arana);
    // reloj de pared que va a toda velocidad
    this.reloj = new THREE.Group(); this.reloj.position.set(-5.93, 2.45, -0.4); this.reloj.rotation.y = Math.PI / 2; r.mundo.add(this.reloj);
    this.reloj.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 32).rotateX(Math.PI / 2), matJ('#2a2420', 0.5)));
    const esfera = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), matJ('#fbf6ea', 0.8)); esfera.position.z = 0.032; this.reloj.add(esfera);
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.01), matJ('#2a2420')); const a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.04); m.rotation.z = -a; this.reloj.add(m); }
    const aguja = (l, w) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.012), matJ('#141018')); m.position.y = l / 2; g.add(m); g.position.z = 0.045; this.reloj.add(g); return g; };
    this.horas = aguja(0.15, 0.03); this.minutos = aguja(0.24, 0.02);
    // la mesa de al lado (la nuestra del restaurante): dos clientes
    this.A = muneco({ camisa: '#3fb6a8', pantalon: '#2b2f3a', pelo: '#2a1a12', peinado: 'largo', piel: '#f2c49b' }); this.A.sentar(); this.A.g.position.set(0, 0, -1.07); r.mundo.add(this.A.g);
    this.B = muneco({ camisa: '#f2a33a', pantalon: '#24324a', pelo: '#111111', peinado: 'corto', piel: '#c98d63' }); this.B.sentar(); this.B.g.position.set(0.05, 0, 0.37); this.B.g.rotation.y = Math.PI; r.mundo.add(this.B.g);
    this.mv = movil('#20232c'); this.mv.scale.setScalar(0.25); r.mundo.add(this.mv); this.on = ondas();
    this.canasMesa = [cana(), cana()]; this.canasMesa.forEach((c, i) => { c.position.set(-0.38 + i * 0.72, 0.79, 0.0); c.visible = false; r.mundo.add(c); });
    this.bravasMesa = bravas(); this.bravasMesa.position.set(0.0, 0.79, 0.12); this.bravasMesa.visible = false; r.mundo.add(this.bravasMesa);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 40), new THREE.MeshBasicMaterial({ color: VX.cian, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); this.halo.rotation.x = -Math.PI / 2; r.mundo.add(this.halo);
    const c = this.c = { martes: cue('martes'), pasa: cue('pasa'), pasa2: cue('pasa', 2), barba: cue('barba'), ya: cue('ya'), mientras: cue('mientras'), acerca: cue('acerca'), pegatina: cue('pegatina'), pide: cue('pide'),
      dos: cue('dos'), bravas: cue('bravas'), pedido: cue('pedido'), barra: cue('barra'), cocina: cue('cocina'), un: cue('un'), mesa3: cue('mesa', 3), mismo: cue('mismo'), mismo2: cue('mismo', 2), diferencia: cue('diferencia'), nfc: cue('nfc'), comenta: cue('comenta') };
    if (c.un > 9000) c.un = cue('minuto') - 0.2;
    // planos (cortes secos, cada uno con un empuje lento)
    const yoC = [-3.6, 1.35, -0.52];
    this.planos = [
      { t: 0, de: [-2.55, 1.75, 2.0], a: [-2.75, 1.7, 1.55], mira: [-3.6, 1.2, -0.52], fov: 44 },
      { t: c.martes - 0.05, de: [-3.3, 1.5, 0.85], a: [-3.35, 1.48, 0.7], mira: [-3.6, 1.36, -0.52], fov: 38 },
      { t: c.pasa - 0.2, de: [-0.9, 2.2, 3.7], a: [-1.1, 2.1, 3.5], mira: [-3.4, 1.25, -0.3], fov: 46 },
      { t: c.ya - 0.05, de: [-3.1, 1.5, 1.4], a: [-3.2, 1.48, 1.15], mira: [-3.6, 1.3, -0.52], fov: 40 },
      { t: c.mientras - 0.1, de: [1.9, 1.65, 0.75], a: [1.6, 1.6, 0.55], mira: [0, 1.0, -0.7], fov: 42 },
      { t: c.pide - 0.1, telefono: true, fov: 36 },
      { t: c.barra - 0.35, de: [-3.9, 1.85, -3.5], a: [-4.05, 1.8, -3.75], mira: [-4.7, 1.6, -5.25], fov: 42 },
      { t: c.cocina - 0.12, de: [2.2, 2.15, -4.1], a: [2.3, 2.2, -4.35], mira: [2.8, 2.35, -6.45], fov: 44 },
      { t: c.un - 0.1, de: [2.1, 1.85, 1.0], a: [1.85, 1.8, 0.8], mira: [0, 1.0, -0.45], fov: 44 },
      { t: c.mismo - 0.15, de: [2.9, 1.85, 1.05], a: [2.6, 1.8, 0.95], mira: [-3.0, 1.3, -0.45], fov: 36 },
      { t: c.diferencia - 0.1, de: [0.6, 1.3, 0.1], a: [0.45, 1.2, -0.02], mira: [0.0, 0.86, -0.46], fov: 40 },
      { t: c.comenta - 0.4, de: [2.6, 1.8, 0.95], a: [2.4, 1.78, 0.9], mira: [-3.4, 1.3, -0.45], fov: 44 },
    ];
    this.musica = 'guitarra_bar'; this.volMusica = 0.42;
    efectos = [['whoosh', c.pasa - 0.1], ['whoosh', c.pasa2 - 0.1], ['pop', c.barba], ['whoosh', c.mientras - 0.15], ['tap', c.pegatina + 0.05], ['tick', c.dos + 0.1], ['tick', c.bravas + 0.1], ['ding', c.barra], ['ding', c.cocina + 0.05], ['pop', c.mesa3 - 0.2], ['pop', c.mesa3 + 0.1], ['whoosh', c.mismo2], ['hit', c.comenta]];
  },
  plano(t) { let p = this.planos[0], fin = 1e9; this.planos.forEach((q, k) => { if (t >= q.t) { p = q; fin = this.planos[k + 1]?.t ?? (q.t + 3); } }); return [p, fin]; },
  actualizar(t) {
    const c = this.c, yo = this.yo;
    this.gente.forEach((g, k) => { g.reset(); g.respirar(t, k); if (k !== 4 && Math.sin(t * 1.3 + k * 2) > 0.3) g.hablar(t); });
    // el de la mano: brazo arriba siempre, se le cae un poco y lo vuelve a subir
    const canso = Math.max(0, Math.sin(t * 0.9)) * 0.25; yo.bD.hombro.rotation.x = -2.85 + canso; yo.bD.hombro.rotation.z = -0.15; yo.bD.codo.rotation.x = -0.1 - canso * 0.6;
    yo.cejas.forEach((ce, s) => { ce.rotation.z = (s ? -1 : 1) * 0.25; });
    // mira al camarero cuando pasa
    const k = this.camarero; let mirar = null;
    this.barba.scale.setScalar(Math.max(0.001, lerp(0, 1, ease(prog(t, c.barba - 0.5, c.barba + 0.4))) + lerp(0, 0.6, prog(t, c.mismo - 0.2, c.mismo + 2))));
    // reloj: a toda velocidad mientras espera
    const vel = t < c.mientras ? 1 : 0.15; const ang = t * 6 * vel + (t > c.mientras ? c.mientras * 6 * 0.85 : 0);
    this.minutos.rotation.z = -ang * 12; this.horas.rotation.z = -ang;
    // camarero
    k.reset(); k.g.visible = true; k.bandeja.visible = false;
    const pasar = (t0, t1, x0, x1, z, bandeja = false) => { if (!entre(t, t0, t1)) return false; const kk = (t - t0) / (t1 - t0); k.g.position.set(lerp(x0, x1, kk), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 2.2, 1); k.bandeja.visible = bandeja; mirar = k.g.position; return true; };
    const pt = [[c.pasa - 0.3, c.pasa + 1.0, -5.6, 0.8, 1.15, false], [c.pasa2 - 0.2, c.pasa2 + 1.1, 0.8, -5.6, 1.2, true], [c.mismo2 - 0.3, c.mismo2 + 1.2, 0.8, -5.6, 1.15, false]];
    let hecho = false; for (const a of pt) if (pasar(...a)) { hecho = true; break; }
    if (!hecho) {
      if (entre(t, c.pedido, c.mesa3 + 1.8)) { // le lleva el pedido a la mesa de al lado
        const pts = [[c.pedido, -2.0, -4.6], [c.un - 0.2, -0.6, -2.0], [c.mesa3 - 0.3, 0.75, -0.55], [c.mesa3 + 1.8, 0.75, -0.55]];
        const rr2 = recorrido(pts, t); k.g.position.set(rr2.x, 0, rr2.z); k.bandeja.visible = t < c.mesa3 - 0.2;
        if (rr2.mueve) { k.g.rotation.y = rr2.dir; k.andar(t * 1.8, 1); } else { k.g.rotation.y = -1.9; k.respirar(t, 2); if (t < c.mesa3 + 0.4) { k.bD.hombro.rotation.x = -1.0; } k.hablar(t); }
      } else k.g.visible = false;
    }
    yo.cabeza.rotation.set(0, 0, 0); if (mirar) yo.cabeza.rotation.y = clamp(Math.atan2(mirar.x - yo.g.position.x, mirar.z - yo.g.position.z), -1.2, 1.2) * 0.8; else { yo.cabeza.rotation.y = Math.sin(t * 0.6) * 0.15; yo.cabeza.rotation.x = 0.08; }
    // araña en la mano a partir del "mismo bar"
    yo.g.updateMatrixWorld(true); const mano = yo.bD.mano.getWorldPosition(new THREE.Vector3());
    this.arana.visible = t > c.mismo - 0.3; this.arana.position.copy(mano); this.arana.position.y += 0.02 - Math.max(0, 1 - prog(t, c.mismo - 0.3, c.mismo + 0.6)) * 0.4; this.arana.rotation.y = t * 0.8;
    // mesa de al lado
    const A = this.A, B = this.B; A.reset(); B.reset(); A.respirar(t, 7); B.respirar(t, 8);
    const brindis = t > c.mesa3 + 0.3; this.canasMesa.forEach(cc => cc.visible = t > c.mesa3 - 0.25); this.bravasMesa.visible = t > c.mesa3 + 0.05;
    const tj = this.tj.userData.centro();
    let pm = null;
    if (entre(t, c.acerca - 0.4, c.cocina + 0.6)) { A.bD.hombro.rotation.x = -1.15; A.bD.codo.rotation.x = -0.7; A.g.updateMatrixWorld(true); pm = A.bD.mano.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0.06));
      const kk = prog(t, c.acerca, c.pegatina + 0.1) * (1 - prog(t, c.pegatina + 0.6, c.pide)); pm.lerp(tj.clone().add(new THREE.Vector3(0.16, 0.14, 0.18)), kk); }
    this.mv.visible = !!pm; if (pm) { this.mv.position.copy(pm); this.mv.lookAt(cam.position); }
    const sel = t < c.dos ? 0 : t < c.bravas ? 1 : 2; this.mv.userData.pantalla(t < c.pide - 0.2 ? 'bloqueo' : 'cartaV', t < c.pide - 0.2 ? {} : { sel });
    this.on.userData.actualizar(t, pm && entre(t, c.pegatina - 0.1, c.pegatina + 0.7) ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), tj);
    if (brindis) { [A, B].forEach((m, i) => { m.bD.hombro.rotation.x = -1.6 - 0.3 * Math.max(0, Math.sin(t * 5 + i)); m.bD.codo.rotation.x = -0.6; m.hablar(t + i); }); }
    if (t > c.mismo - 0.2) { A.cabeza.rotation.y = 0.5; }
    // pantallas de barra y cocina
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.barra - 0.3 ? { nuevo: true, detalle: '2 × Caña', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.cocina - 0.1 ? { nuevo: true, detalle: '1 × Patatas bravas', estado: 'NUEVO', pulso } : { nuevo: false });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // halo de la pegatina
    const cen = tj; this.halo.position.set(cen.x, 0.8, cen.z + 0.02); this.halo.material.opacity = (entre(t, c.diferencia, c.comenta) || entre(t, c.acerca - 0.6, c.pegatina)) ? 0.55 + 0.35 * Math.sin(t * 6) : 0; this.halo.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
    // cámara
    const [p, fin] = this.plano(t); let pos, mira;
    if (p.telefono) { const mp = this.mv.position.clone(); const dir = new THREE.Vector3(1.7, 1.6, 0.6).sub(mp).normalize(); this.mv.lookAt(mp.clone().add(dir)); const kk = prog(t, p.t, fin); pos = mp.clone().add(dir.multiplyScalar(lerp(0.62, 0.52, kk))); mira = mp; }
    else { const kk = ease(prog(t, p.t, fin)); pos = new THREE.Vector3(...p.de).lerp(new THREE.Vector3(...p.a), kk); mira = new THREE.Vector3(...p.mira); }
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(mira); if (cam.fov !== p.fov) { cam.fov = p.fov; cam.updateProjectionMatrix(); }
  },
  capa(t) { velos(); cierreComenta(t, this.c.comenta - 0.2, 'CAÑA', 'y te lo enseño en tu bar'); },
};

// ---------- 16. Chiringuito al atardecer: cómo funciona el sistema en 5 pasos, con cortes de plano constantes ----------
function sombrillaTex(c1, c2) { return lienzo(512, 64, (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? c1 : c2; x.fillRect(i * w / 12, 0, w / 12 + 1, h); } }).tex; }
function mesaPlaya(x, z, c1, c2) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 32), matJ('#f3e2c3', 0.8)); tapa.position.y = 0.77; tapa.castShadow = tapa.receiveShadow = true; g.add(tapa);
  const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.76, 10), matJ('#8a5a32')); pata.position.y = 0.38; g.add(pata);
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 8), matJ('#e9e2d4')); palo.position.y = 1.25; g.add(palo);
  const tela = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.45, 12, 1, true), new THREE.MeshStandardMaterial({ map: sombrillaTex(c1, c2), roughness: 0.9, side: THREE.DoubleSide })); tela.position.y = 2.42; tela.castShadow = true; g.add(tela);
  [-1, 1].forEach(s => { const silla = new THREE.Group(); silla.add(Object.assign(caja(0.46, 0.06, 0.44, '#ffffff', 0.02), {})); silla.children[0].position.y = 0.45;
    const resp = caja(0.46, 0.5, 0.05, '#ffffff', 0.02); resp.position.set(0, 0.72, -0.2); silla.add(resp);
    for (const [a, b] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), matJ('#d8d8d8')); p.position.set(a, 0.225, b); silla.add(p); }
    silla.position.z = s * 0.74; silla.rotation.y = s > 0 ? Math.PI : 0; g.add(silla); });
  g.userData.tela = tela; return g;
}
function palmera(x, z, h = 4.5, giro = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = giro; let px = 0, py = 0;
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.13 - i * 0.008, 0.16 - i * 0.008, h / 7 + 0.05, 10), matJ(i % 2 ? '#9a6b3f' : '#8a5c34', 0.95)); px += 0.06 * i * 0.25; py += h / 7; s.position.set(px, py - h / 14, 0); s.rotation.z = -0.05 * i * 0.3; s.castShadow = true; g.add(s); }
  const copa = new THREE.Group(); copa.position.set(px, py, 0); g.add(copa);
  for (let i = 0; i < 7; i++) { const h2 = new THREE.Group(); h2.rotation.y = i / 7 * Math.PI * 2; const hoja = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6), matJ(i % 2 ? '#3f9a4a' : '#4fb35a', 0.85)); hoja.scale.set(0.95, 0.06, 0.28); hoja.position.x = 0.85; hoja.rotation.z = -0.45; hoja.castShadow = true; h2.add(hoja); copa.add(h2); }
  [0, 2, 4].forEach(i => { const coco = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), matJ('#5a3a1e')); coco.position.set(Math.cos(i) * 0.15, -0.12, Math.sin(i) * 0.15); copa.add(coco); });
  g.userData.copa = copa; return g;
}
V['chiringuito'] = { ...comunCapa, estilo: 'chiringuito',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['chiringuito', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'pegatina', 'carta', 'camarero', 'acepta', 'barra', 'cocina', 'mesa', 'resena', 'google'].forEach(w => CLAVES.add(w));
    pared.visible = suelo.visible = bokeh.visible = false;
    const cielo = document.createElement('canvas'); cielo.width = 8; cielo.height = 256; const cx = cielo.getContext('2d'); const gr = cx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#5a6fd6'); gr.addColorStop(0.35, '#d97aa8'); gr.addColorStop(0.62, '#ff9a6b'); gr.addColorStop(0.8, '#ffc98a'); gr.addColorStop(1, '#ffe2b0'); cx.fillStyle = gr; cx.fillRect(0, 0, 8, 256);
    const tc = new THREE.CanvasTexture(cielo); tc.colorSpace = THREE.SRGBColorSpace; scene.background = tc; scene.fog = new THREE.Fog('#ffc98a', 35, 110);
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#ffe4c8'); hemi.groundColor.set('#c98a5a'); hemi.intensity = 1.3;
    const sol = new THREE.DirectionalLight('#ffc48a', 2.4); sol.position.set(-9, 8, 7); sol.target.position.set(0, 0, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(sol, sol.target);
    const contraluz = new THREE.DirectionalLight('#ff8a5a', 1.2); contraluz.position.set(4, 5, -20); scene.add(contraluz);
    renderer.toneMappingExposure = 1.05;
    const M = this.M = new THREE.Group(); scene.add(M);
    // arena, mar con olas y sol
    const arena = caja(140, 0.2, 40, '#f1d39a', 0.05, 0.95); arena.position.set(0, -0.1, 12); arena.receiveShadow = true; M.add(arena);
    const marG = new THREE.PlaneGeometry(160, 70, 90, 36); this.mar = new THREE.Mesh(marG, new THREE.MeshStandardMaterial({ color: '#1f9fb8', roughness: 0.35, metalness: 0.1, flatShading: true })); this.mar.rotation.x = -Math.PI / 2; this.mar.position.set(0, -0.15, -42); M.add(this.mar); this.marBase = marG.attributes.position.array.slice();
    this.espuma = caja(140, 0.05, 0.35, '#ffffff', 0.02); this.espuma.position.set(0, -0.06, -7.2); M.add(this.espuma);
    const sun = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshBasicMaterial({ color: '#fff0c4', fog: false, toneMapped: false })); sun.position.set(-8, 3.2, -95); M.add(sun);
    // tarima de madera
    const tarima = caja(13, 0.18, 6.2, '#b97a45', 0.03, 0.8); tarima.position.set(0.5, 0.09, -3.2); tarima.receiveShadow = true; M.add(tarima);
    for (let z = -6.1; z <= -0.2; z += 0.5) { const l = caja(13, 0.012, 0.03, '#8a5530', 0.005); l.position.set(0.5, 0.185, z); M.add(l); }
    // barra con techo de paja
    const barra = caja(6.4, 1.1, 0.9, '#7a4a2a', 0.05); barra.position.set(0, 0.73, -3.2); barra.castShadow = true; M.add(barra);
    for (let x = -3.0; x <= 3.0; x += 0.22) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), matJ(Math.round(x * 5) % 2 ? '#c9a46a' : '#b8925a', 0.8)); b.position.set(x, 0.72, -2.72); M.add(b); }
    const tope = caja(6.8, 0.1, 1.15, '#f0d9a8', 0.03, 0.5); tope.position.set(0, 1.33, -3.2); M.add(tope);
    for (const [x, z] of [[-3.15, -2.6], [3.15, -2.6], [-3.15, -4.7], [3.15, -4.7]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.3, 10), matJ('#8a5a32')); p.position.set(x, 1.83, z); p.castShadow = true; M.add(p); }
    const techo = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 4.6, 1.5, 32), matJ('#d8b260', 1)); techo.scale.z = 0.62; techo.position.set(0, 4.15, -3.65); techo.castShadow = true; M.add(techo);
    const fleco = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.75, 0.3, 32, 1, true), matJ('#c9a050', 1)); fleco.material.side = THREE.DoubleSide; fleco.scale.z = 0.62; fleco.position.set(0, 3.3, -3.65); M.add(fleco);
    const cartel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshStandardMaterial({ map: lienzo(768, 168, (x, w, h) => { x.fillStyle = '#6b3f22'; rr(x, 0, 0, w, h, 30); x.fill(); x.strokeStyle = '#f0d9a8'; x.lineWidth = 6; rr(x, 10, 10, w - 20, h - 20, 24); x.stroke(); x.fillStyle = '#ffe9c4'; x.font = `italic 600 92px Fraunces, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Chiringuito La Ola', w / 2, h / 2 + 4); }).tex, roughness: 0.8 }));
    cartel.position.set(0, 2.85, -2.58); M.add(cartel);
    for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.26 + (i % 3) * 0.05, 10), matJ(['#2e7d4f', '#7a1f2b', '#c88a1a', '#3a4f8a', '#e5e0d0'][i % 5], 0.3)); b.position.set(-2.4 + i * 0.28, 1.55 + (i % 3) * 0.02, -3.9); M.add(b); }
    const balda = caja(5.4, 0.05, 0.3, '#6b3a20', 0.01); balda.position.set(0, 1.4, -3.9); M.add(balda);
    // guirnalda de bombillas
    this.bombillas = [];
    for (let i = 0; i <= 22; i++) { const k = i / 22, x = lerp(-3.15, 3.15, k), y = 3.05 - Math.sin(k * Math.PI) * 0.35; const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe7a0', toneMapped: false })); b.position.set(x, y, -2.55); M.add(b); this.bombillas.push(b); }
    // pantallas: barra y cocina
    this.pantBarra = pantalla3D(0.9, 0.56); this.pantBarra.position.set(2.35, 2.15, -2.5); this.pantBarra.rotation.y = -0.25; M.add(this.pantBarra);
    // caseta cocina a la derecha
    const coc = new THREE.Group(); coc.position.set(5.6, 0, -3.4); M.add(coc);
    coc.add(Object.assign(caja(2.6, 2.6, 0.15, '#e9d3a8', 0.03), {})); coc.children[0].position.set(0, 1.3, -1.0);
    [-1, 1].forEach(s => { const l = caja(0.15, 2.6, 2.1, '#e9d3a8', 0.03); l.position.set(s * 1.25, 1.3, 0); coc.add(l); });
    const tejado = caja(3.0, 0.15, 2.6, '#c46a3a', 0.03); tejado.position.set(0, 2.7, 0.1); tejado.rotation.x = 0.12; coc.add(tejado);
    const mostr = caja(2.4, 1.0, 0.55, '#f0d9a8', 0.03); mostr.position.set(0, 0.5, 0.75); coc.add(mostr);
    const plancha = caja(1.0, 0.08, 0.5, '#2b2e33', 0.01); plancha.position.set(-0.3, 1.0, -0.6); coc.add(plancha); const mueble = caja(2.2, 0.95, 0.55, '#b9c0c7', 0.02); mueble.position.set(0, 0.475, -0.6); coc.add(mueble);
    this.pantCoc = pantalla3D(1.0, 0.62); this.pantCoc.position.set(5.6, 2.25, -2.6); M.add(this.pantCoc);
    const rotC = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: lienzo(400, 100, (x, w, h) => { x.fillStyle = '#c46a3a'; rr(x, 0, 0, w, h, 20); x.fill(); x.fillStyle = '#fff'; x.font = `900 58px Inter, ${FUENTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('COCINA', w / 2, h / 2 + 3); }).tex })); rotC.position.set(5.6, 2.75, -2.55); M.add(rotC);
    // mesas en la arena, palmeras
    this.mesas = [mesaPlaya(0.8, 2.2, '#ff6b6b', '#fff4e6'), mesaPlaya(-2.9, 3.0, '#2bb3c9', '#fff4e6'), mesaPlaya(4.0, 3.4, '#ffb547', '#fff4e6'), mesaPlaya(-5.6, 1.2, '#5fcf9a', '#fff4e6')]; this.mesas.forEach(m => M.add(m)); this.mesas[0].userData.tela.visible = false; this.mesas[0].children[2].visible = false;
    this.palmeras = [palmera(-7.2, -2.0, 5.2, 0.3), palmera(8.2, -1.0, 4.6, 2.2), palmera(-4.8, 6.5, 4.0, 1.0), palmera(9.5, 5.5, 5.0, 3.5)]; this.palmeras.forEach(p => M.add(p));
    // la pegatina de nuestra mesa
    this.tj = tarjetaMenu(); this.tj.scale.setScalar(0.3); this.tj.position.set(0.55, 0.795, 1.92); this.tj.rotation.y = 0.25; M.add(this.tj);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 40), new THREE.MeshBasicMaterial({ color: VX.cian, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); this.halo.rotation.x = -Math.PI / 2; M.add(this.halo);
    this.aro = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.4, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); this.aro.rotation.x = -Math.PI / 2; this.aro.position.set(0.8, 0.02, 2.2); M.add(this.aro);
    // gente
    const ROPAS = [{ camisa: '#ff7a6a', pantalon: '#f1e3c8', pelo: '#2a1a12', peinado: 'largo', piel: '#f0c29a' }, { camisa: '#3d7fd6', pantalon: '#2f3a56', pelo: '#111', peinado: 'corto', piel: '#c98d63' },
      { camisa: '#e0a826', pantalon: '#4a3b6b', pelo: '#7a3d1d', peinado: 'mono', piel: '#e9b48c' }, { camisa: '#d6567a', pantalon: '#24324a', pelo: '#d9a441', peinado: 'largo', piel: '#f5cfac' },
      { camisa: '#7a5ad6', pantalon: '#3a3a3a', pelo: '#4a2c1a', peinado: 'corto', piel: '#ab7450' }, { camisa: '#5aa55e', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'calvo', piel: '#f0c29a' }];
    this.gente = [];
    const sentar = (r, x, z, rot) => { const m = muneco(r); m.sentar(); m.g.position.set(x, 0, z); m.g.rotation.y = rot; M.add(m.g); this.gente.push(m); return m; };
    this.A = sentar({ camisa: '#ffb020', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }, 0.8, 1.48, 0);
    this.B = sentar({ camisa: '#3fb6a8', pantalon: '#2b2f3a', pelo: '#3a2418', peinado: 'largo', piel: '#f2c49b' }, 0.8, 2.92, Math.PI);
    sentar(ROPAS[0], -2.9, 2.26, 0); sentar(ROPAS[1], -2.9, 3.74, Math.PI); sentar(ROPAS[2], 4.0, 2.66, 0); sentar(ROPAS[3], 4.0, 4.14, Math.PI); sentar(ROPAS[4], -5.6, 0.46, 0); sentar(ROPAS[5], -5.6, 1.94, Math.PI);
    this.barman = muneco({ camisa: '#ffffff', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'mono', piel: '#c98d63', delantal: '#2a9d8f' }); this.barman.g.position.set(-0.7, 0.18, -3.95); M.add(this.barman.g);
    this.cocinero = muneco({ camisa: '#ffffff', pantalon: '#3a3d48', gorro: 'chef', pelo: '#2a1a12', peinado: 'calvo', piel: '#d9a07a' }); this.cocinero.g.position.set(5.6, 0.18, -3.65); M.add(this.cocinero.g);
    this.cam1 = muneco({ camisa: '#2a9d8f', pantalon: '#f1e3c8', pelo: '#2a1a12', peinado: 'corto', piel: '#e9b48c', delantal: '#ffffff' }); M.add(this.cam1.g);
    const bandeja = new THREE.Group(); bandeja.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.025, 32), matJ('#c9ccd2', 0.3)));
    const cb1 = cana(); cb1.position.set(-0.09, 0.012, 0.03); const cb2 = cana(); cb2.position.set(0.08, 0.012, -0.04); const bb = bravas(); bb.scale.setScalar(0.7); bb.position.set(0.02, 0.012, 0.13); bandeja.add(cb1, cb2, bb);
    bandeja.position.set(0, -0.3, 0.12); this.cam1.bI.codo.add(bandeja); this.bandeja = bandeja;
    // pedido en la barra y en la mesa
    this.canasBarra = [cana(), cana()]; this.canasBarra.forEach((c, i) => { c.position.set(1.2 + i * 0.22, 1.38, -2.95); M.add(c); });
    this.bravasBarra = bravas(); this.bravasBarra.position.set(1.75, 1.38, -2.95); M.add(this.bravasBarra);
    this.canasMesa = [cana(), cana()]; this.canasMesa.forEach((c, i) => { c.position.set(0.5 + i * 0.62, 0.795, 2.25 + i * 0.12); M.add(c); });
    this.bravasMesa = bravas(); this.bravasMesa.position.set(0.95, 0.795, 2.55); M.add(this.bravasMesa);
    // móviles
    this.mv = movil('#20232c'); this.mv.scale.setScalar(0.24); M.add(this.mv);
    this.mvC = movil('#1d1f27'); this.mvC.scale.setScalar(0.24); M.add(this.mvC);
    this.on = ondas();
    const c = this.c = { levanta: cue('levanta'), explico: cue('explico'), uno: cue('uno'), acercas: cue('acercas'), pegatina: cue('pegatina'), abre: cue('abre'), dos: cue('dos'), eliges: cue('eliges'), pides: cue('pides'),
      camarero: cue('camarero'), pedido: cue('pedido'), acepta: cue('acepta'), tres: cue('tres'), barra: cue('barra'), cocina: cue('cocina'), ponen: cue('ponen'), cuatro: cue('cuatro'), traen: cue('traen'), mesa2: cue('mesa', 2),
      sistema: cue('sistema'), cinco: cue('cinco'), antes: cue('antes'), misma: cue('misma'), resena: cue('resena'), si: cue('si'), comenta: cue('comenta') };
    this.pasos = [c.uno - 0.1, c.dos - 0.1, c.tres - 0.1, c.cuatro - 0.1, c.cinco - 0.25];
    const P = (t, de, a, mira, fov = 40) => ({ t, de, a, mira, fov });
    this.planos = [
      P(0, [6, 9, 14], [3.6, 5.2, 9.6], [0.5, 1.2, -1.5], 44),
      P(c.levanta - 0.1, [-1.4, 0.95, 5.4], [-1.0, 1.0, 4.8], [0.8, 1.05, 2.0], 40),
      P(c.explico - 0.3, [2.0, 1.55, 3.7], [1.5, 1.3, 3.0], [0.6, 0.85, 1.95], 38),
      P(c.uno - 0.1, [2.1, 1.2, 1.5], [1.85, 1.15, 1.65], [0.6, 0.9, 1.9], 34),
      { t: c.abre - 0.25, telefono: 'mv', fov: 36 },
      { t: c.dos - 0.1, telefono: 'mv', ref: [-0.2, 1.9, 1.0], fov: 36 },
      P(c.camarero - 0.15, [3.7, 1.6, 0.5], [3.4, 1.55, 0.15], [2.0, 1.3, -2.0], 38),
      { t: c.pedido - 0.1, telefono: 'mvC', fov: 36 },
      P(c.tres - 0.1, [0.9, 1.95, 0.6], [1.1, 1.95, 0.25], [2.05, 1.8, -2.6], 46),
      P(c.barra - 0.1, [-0.1, 1.75, -1.5], [-0.3, 1.7, -1.8], [-0.6, 1.4, -3.6], 38),
      P(c.cocina - 0.1, [4.2, 1.85, 0.9], [4.4, 1.85, 0.5], [5.6, 1.7, -3.0], 42),
      P(c.ponen - 0.2, [3.6, 2.0, 0.4], [3.3, 1.95, 0.1], [1.4, 1.25, -2.6], 40),
      { t: c.cuatro - 0.1, sigue: true, fov: 42 },
      P(c.mesa2 - 0.15, [-0.7, 1.65, 4.0], [-0.5, 1.6, 3.7], [0.9, 0.95, 2.1], 40),
      P(c.sistema - 0.2, [0.8, 7.6, 3.4], [0.8, 6.2, 3.0], [0.8, 0, 2.15], 46),
      P(c.cinco - 0.25, [2.5, 1.55, 2.75], [2.2, 1.45, 2.55], [0.6, 0.9, 1.95], 36),
      { t: c.misma - 0.1, telefono: 'mv', fov: 36 },
      P(c.si - 0.1, [2.5, 2.6, 7.5], [5.5, 8.5, 16], [0.5, 1.2, -1.5], 44),
    ];
    this.musica = 'guitarra_bar'; this.volMusica = 0.45;
    efectos = [['whoosh', 0.02], ...this.pasos.map(t => ['pop', t + 0.05]), ...this.planos.slice(1).map(p => ['whoosh', p.t]).filter((_, i) => i % 2 === 0),
      ['tap', c.pegatina + 0.05], ['ding', c.abre], ['tick', c.eliges + 0.1], ['tick', c.pides + 0.1], ['buzz', c.camarero + 0.2], ['tap', c.acepta + 0.05], ['ding', c.barra], ['ding', c.cocina + 0.05], ['pop', c.mesa2 + 0.2], ['tap', c.misma], ['ding', c.resena + 0.4], ['hit', c.comenta]];
  },
  plano(t) { let p = this.planos[0], fin = 1e9; this.planos.forEach((q, k) => { if (t >= q.t) { p = q; fin = this.planos[k + 1]?.t ?? (q.t + 3); } }); return [p, fin]; },
  actualizar(t) {
    const c = this.c;
    // mar, espuma, palmeras, sombrillas, bombillas
    const pos = this.mar.geometry.attributes.position, b = this.marBase; for (let i = 0; i < pos.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; pos.array[i * 3 + 2] = 0.18 * Math.sin(x * 0.25 + t * 1.3) + 0.12 * Math.sin(y * 0.45 + t * 0.9) + 0.06 * Math.sin((x + y) * 0.9 + t * 2.1); } pos.needsUpdate = true; this.mar.geometry.computeVertexNormals();
    this.espuma.position.z = -7.2 + Math.sin(t * 0.9) * 0.35; this.espuma.scale.z = 1 + 0.4 * Math.sin(t * 0.9 + 1);
    this.palmeras.forEach((p, k) => { p.userData.copa.rotation.z = Math.sin(t * 0.8 + k) * 0.05; p.userData.copa.rotation.x = Math.cos(t * 0.6 + k) * 0.04; });
    this.mesas.forEach((m, k) => { m.userData.tela.rotation.y = Math.sin(t * 1.5 + k) * 0.03; });
    this.bombillas.forEach((bb, k) => { bb.material.color.setHSL(0.13, 1, 0.75 + 0.12 * Math.sin(t * 3 + k)); });
    // gente sentada
    this.gente.forEach((g, k) => { g.reset(); g.respirar(t, k); if (k > 1 && Math.sin(t * 1.2 + k * 1.7) > 0.4) g.hablar(t + k); });
    const A = this.A, B = this.B;
    const servido = t > c.mesa2 + 0.15;
    if (servido && t < c.cinco - 0.3) { [A, B].forEach((m, i) => { if (Math.sin(t * 1.4 + i * 2) > 0) { m.bI.hombro.rotation.x = -1.3; m.bI.codo.rotation.x = -0.9; } m.hablar(t + i); }); }
    if (entre(t, c.explico - 0.3, c.uno)) B.hablar(t);
    // el móvil del cliente: se acerca a la pegatina, se lee la carta, y otra vez para la reseña
    const conMovil = entre(t, c.uno - 0.4, c.camarero - 0.15) || entre(t, c.cinco - 0.4, c.si);
    let pm = null; const tj = this.tj.userData.centro();
    if (conMovil) { A.bD.hombro.rotation.x = -1.15; A.bD.codo.rotation.x = -0.75; A.g.updateMatrixWorld(true); pm = A.bD.mano.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0.08));
      const k1 = prog(t, c.acercas, c.pegatina + 0.1) * (1 - prog(t, c.abre - 0.4, c.abre)); const k2 = prog(t, c.antes, c.misma - 0.05) * (1 - prog(t, c.misma + 0.4, c.misma + 0.8));
      pm.lerp(tj.clone().add(new THREE.Vector3(0.12, 0.13, 0.12)), Math.max(k1, k2)); }
    this.mv.visible = !!pm; if (pm) this.mv.position.copy(pm);
    const selA = t < c.eliges ? 0 : t < c.pides ? 1 : 2;
    if (t < c.pegatina + 0.15) this.mv.userData.pantalla('bloqueo');
    else if (t < c.camarero) this.mv.userData.pantalla('cartaV', { sel: selA });
    else if (t > c.misma + 0.15) { const st = Math.min(5, Math.floor((t - c.misma - 0.2) / 0.12)); this.mv.userData.pantalla('resenaG', { llenas: Math.max(0, st), texto: t > c.resena + 0.3 ? '¡Qué buen sitio! Pedí desde la mesa' : '' }); }
    else this.mv.userData.pantalla('bloqueo');
    const onda = pm && (entre(t, c.pegatina - 0.1, c.pegatina + 0.6) || entre(t, c.misma - 0.15, c.misma + 0.45));
    this.on.userData.actualizar(t, onda ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), tj);
    this.halo.position.set(tj.x, 0.8, tj.z); this.halo.material.opacity = entre(t, c.explico - 0.3, c.pegatina) || entre(t, c.cinco - 0.25, c.misma) ? 0.55 + 0.35 * Math.sin(t * 6) : 0; this.halo.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
    this.aro.material.opacity = entre(t, c.sistema - 0.2, c.cinco - 0.3) ? 0.7 * (0.6 + 0.4 * Math.sin(t * 5)) : 0; this.aro.scale.setScalar(1 + 0.05 * Math.sin(t * 5));
    // camarero: recibe el pedido, lo acepta, recoge en barra y lo lleva a la mesa
    const k = this.cam1; k.reset(); this.bandeja.visible = entre(t, c.ponen + 0.5, c.mesa2 + 0.15);
    const pts = [[0, 2.2, -1.9], [c.acepta + 0.5, 2.2, -1.9], [c.tres + 0.6, 1.5, -2.25], [c.cuatro + 0.1, 1.5, -2.25], [c.mesa2 - 0.05, 1.75, 1.95], [c.cinco - 0.4, 1.75, 1.95], [c.cinco + 1.6, 3.0, -0.8]];
    const r = recorrido(pts, t); k.g.position.set(r.x, 0.18 * clamp((-r.z + 0.2) * 3), r.z);
    if (r.mueve) { k.g.rotation.y = r.dir; k.andar(t * 1.8, 1); } else { k.g.rotation.y = t < c.acepta + 0.5 ? 0.4 : t < c.cuatro ? Math.PI : -1.5; k.respirar(t, 5); }
    const conMovilC = entre(t, c.camarero - 0.3, c.acepta + 0.6);
    if (conMovilC) { k.bD.hombro.rotation.x = -1.15; k.bD.codo.rotation.x = -0.8; if (entre(t, c.acepta - 0.1, c.acepta + 0.3)) k.bI.hombro.rotation.x = -1.0; }
    if (this.bandeja.visible) { k.bI.codo.rotation.x = -1.45; k.bI.hombro.rotation.x = -0.15; }
    if (entre(t, c.mesa2 - 0.1, c.mesa2 + 0.6)) k.hablar(t);
    k.g.updateMatrixWorld(true);
    this.mvC.visible = conMovilC; if (conMovilC) { const vib = entre(t, c.camarero, c.camarero + 0.6) ? Math.sin(t * 90) * 0.012 : 0; this.mvC.position.copy(k.bD.mano.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(vib, 0.1, 0.06)); }
    this.mvC.userData.pantalla(t < c.camarero ? 'bloqueo' : 'pedidoCamarero', { lineas: [['2 × Caña', 'bebida'], ['1 × Patatas bravas', 'comida']], resumen: 'Mesa 7 · hace 2 s · 11,50 €', confirmado: t > c.acepta + 0.15, onda: entre(t, c.acepta, c.acepta + 0.4) ? Math.round(prog(t, c.acepta, c.acepta + 0.4) * 8) / 8 : 0 });
    // barra y cocina
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.tres ? { nuevo: true, detalle: '2 × Caña', estado: t > c.ponen ? 'LISTO' : 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.tres + 0.2 ? { nuevo: true, detalle: '1 × Patatas bravas', estado: t > c.ponen ? 'LISTO' : 'EN MARCHA', pulso } : { nuevo: false });
    const bm = this.barman; bm.reset(); bm.respirar(t, 6); if (entre(t, c.barra - 0.3, c.ponen + 0.3)) { bm.bD.hombro.rotation.x = -1.1 - 0.3 * Math.sin(t * 6); bm.bD.codo.rotation.x = -0.6; bm.cabeza.rotation.x = 0.3; }
    const ck = this.cocinero; ck.reset(); ck.respirar(t, 7); if (entre(t, c.cocina - 0.3, c.ponen + 0.4)) { ck.bD.hombro.rotation.x = -0.9 - 0.35 * Math.sin(t * 9); ck.bI.hombro.rotation.x = -0.8 - 0.3 * Math.cos(t * 7); ck.cabeza.rotation.x = 0.35; }
    this.canasBarra.forEach((cc, i) => cc.visible = entre(t, c.barra + 0.3 + i * 0.25, c.ponen + 0.5)); this.bravasBarra.visible = entre(t, c.ponen - 0.2, c.ponen + 0.5);
    this.canasMesa.forEach(cc => cc.visible = servido); this.bravasMesa.visible = t > c.mesa2 + 0.3;
    // cámara
    const [p, fin] = this.plano(t); let cpos, mira; const kk = ease(prog(t, p.t, fin));
    if (p.telefono) { const ob = this[p.telefono]; const mp = ob.position.clone(); const ref = p.ref ? new THREE.Vector3(...p.ref) : p.telefono === 'mv' ? new THREE.Vector3(1.5, 1.7, 0.6) : new THREE.Vector3(2.6, 1.55, 0.7); const dir = ref.sub(mp).normalize(); ob.lookAt(mp.clone().add(dir)); cpos = mp.clone().add(dir.multiplyScalar(lerp(0.6, 0.5, kk))); mira = mp; }
    else if (p.sigue) { const w = k.g.position; cpos = new THREE.Vector3(w.x + 2.6, 1.35, w.z + 2.4); mira = new THREE.Vector3(w.x, 1.0, w.z); }
    else { cpos = new THREE.Vector3(...p.de).lerp(new THREE.Vector3(...p.a), kk); mira = p.mira === 'mv' ? this.mv.position.clone() : new THREE.Vector3(...p.mira); }
    if (!p.telefono) { this.mv.lookAt(cpos); this.mvC.lookAt(cpos); }
    cam.position.copy(cpos); cam.up.set(0, 1, 0); cam.lookAt(mira); if (cam.fov !== p.fov) { cam.fov = p.fov; cam.updateProjectionMatrix(); }
  },
  capa(t) {
    const c = this.c; velos();
    // paso actual: número grande y etiqueta corta
    const NOM = ['Acercas el móvil', 'El camarero lo acepta', 'Barra y cocina', 'A tu mesa', 'Tu reseña'];
    let i = -1; this.pasos.forEach((p, k) => { if (t >= p) i = k; });
    if (i >= 0 && t < c.si - 0.1) {
      const k = rebote(clamp((t - this.pasos[i]) / 0.4)); C.save(); C.translate(W / 2, 1470); C.scale(k, k);
      C.font = `800 50px Inter, ${FUENTE}`; const w = C.measureText(NOM[i]).width + 170;
      C.fillStyle = 'rgba(255,255,255,0.95)'; C.shadowColor = 'rgba(90,40,20,0.35)'; C.shadowBlur = 24; rr(C, -w / 2, -54, w, 108, 54); C.fill(); C.shadowBlur = 0;
      C.fillStyle = grad(C, -w / 2, 0, -w / 2 + 100, 0, ['#ff8a3d', '#ff5e62']); C.beginPath(); C.arc(-w / 2 + 54, 0, 40, 0, 7); C.fill();
      C.fillStyle = '#fff'; C.font = `900 50px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(String(i + 1), -w / 2 + 54, 3);
      C.fillStyle = '#3a2416'; C.font = `800 50px Inter, ${FUENTE}`; C.textAlign = 'left'; C.fillText(NOM[i], -w / 2 + 112, 3); C.restore();
      // puntos de progreso
      for (let j = 0; j < 5; j++) { C.fillStyle = j <= i ? '#ffffff' : 'rgba(255,255,255,0.35)'; C.beginPath(); C.arc(W / 2 - 64 + j * 32, 1560, j === i ? 9 : 6, 0, 7); C.fill(); }
    }
    cierreComenta(t, c.comenta - 0.2, 'CHIRINGUITO', 'y te lo enseño en tu bar');
  },
};

// ---------- 17. Ahorro: el mapa de pasos del camarero (vista cenital), horas → euros, y con NFC la mitad ----------
function azar(semilla) { let a = semilla >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rastro(n, color) {
  const geo = new THREE.CircleGeometry(0.055, 10); geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), n); m.count = 0; m.renderOrder = 2; m.frustumCulled = false; return m;
}
// puntos cada 0.11 m a lo largo de una lista de viajes [[x,z],...]
function muestrear(viajes) { const pts = []; for (const v of viajes) for (let i = 0; i < v.length - 1; i++) { const [x0, z0] = v[i], [x1, z1] = v[i + 1]; const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 0.11)); for (let k = 0; k < n; k++) pts.push([lerp(x0, x1, k / n), lerp(z0, z1, k / n)]); } return pts; }
V['ahorro'] = { ...comunCapa, estilo: 'ahorro',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['camina', 'turno', 'apuntar', 'quince', 'sesenta', 'dos', 'horas', 'setecientos', 'euros', 'pegatina', 'nfc', 'solo', 'mitad', 'ahorro'].forEach(w => CLAVES.add(w));
    pared.visible = suelo.visible = bokeh.visible = false; scene.fog = null; scene.background = new THREE.Color('#14261f');
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e4'); hemi.groundColor.set('#6a5a48'); hemi.intensity = 1.5;
    const sol = new THREE.DirectionalLight('#fff0dc', 1.8); sol.position.set(4, 14, 6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sol);
    renderer.toneMappingExposure = 1.05;
    const M = this.M = new THREE.Group(); scene.add(M);
    // suelo de damero, paredes de azulejo verde
    const dam = lienzo(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#1d1d22' : '#efe6d4'; x.fillRect(i * 64, j * 64, 64, 64); } }).tex; dam.wrapS = dam.wrapT = THREE.RepeatWrapping; dam.repeat.set(4, 7.5);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 13.5), new THREE.MeshStandardMaterial({ map: dam, roughness: 0.45 })); piso.rotation.x = -Math.PI / 2; piso.position.z = -0.25; piso.receiveShadow = true; M.add(piso);
    const azu = lienzo(256, 256, (x, w, h) => { x.fillStyle = '#2f8f6f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8f3ee'; x.lineWidth = 5; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); x.beginPath(); x.moveTo(i * 64 + (i % 2) * 0, 0); x.lineTo(i * 64, h); x.stroke(); } }).tex; azu.wrapS = azu.wrapT = THREE.RepeatWrapping;
    const muro = (w, h, d, x, z, rx = 1) => { const t = azu.clone(); t.needsUpdate = true; t.repeat.set(Math.max(w, d) * 1.5, h * 1.5); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; M.add(m); };
    muro(7.4, 1.3, 0.2, 0, -7.1); muro(0.2, 1.3, 13.6, -3.7, -0.25); muro(0.2, 1.3, 13.6, 3.7, -0.25); muro(2.6, 1.3, 0.2, -2.3, 6.6); muro(2.6, 1.3, 0.2, 2.3, 6.6);
    // barra arriba
    const barra = caja(5.6, 1.05, 0.75, '#2f8f6f', 0.04, 0.4); barra.position.set(0, 0.525, -5.3); barra.castShadow = true; M.add(barra);
    const marmol = caja(5.9, 0.08, 0.95, '#f4f1ea', 0.03, 0.25); marmol.position.set(0, 1.09, -5.3); M.add(marmol);
    const tiradores = [-1.2, -0.9, -0.6].map(x => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), matJ('#c9a46a', 0.2, { metalness: 0.8 })); c.position.set(x, 1.28, -5.4); M.add(c); return c; });
    for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 10), matJ(['#2e7d4f', '#7a1f2b', '#c88a1a', '#3a4f8a', '#e5e0d0'][i % 5], 0.3)); b.position.set(-2.4 + i * 0.32, 1.45, -6.85); M.add(b); }
    const balda = caja(5.4, 0.05, 0.3, '#6b3a20', 0.01); balda.position.set(0, 1.28, -6.85); M.add(balda);
    this.pantBarra = pantalla3D(0.9, 0.56); this.pantBarra.position.set(1.8, 1.55, -5.05); this.pantBarra.rotation.x = -0.9; M.add(this.pantBarra);
    // 15 mesas de mármol con sillas de madera curvada
    this.mesas = []; const R = azar(7);
    const ROPA = [['#e85d4a', 'largo', '#2a1a12', '#f0c29a'], ['#3d7fd6', 'corto', '#111', '#c98d63'], ['#e0a826', 'mono', '#7a3d1d', '#e9b48c'], ['#d6567a', 'largo', '#d9a441', '#f5cfac'], ['#7a5ad6', 'corto', '#4a2c1a', '#ab7450'], ['#5aa55e', 'calvo', '#2a1a12', '#f0c29a']];
    this.gente = [];
    for (let fila = 0; fila < 5; fila++) for (let col = 0; col < 3; col++) {
      const x = (col - 1) * 2.15, z = -3.3 + fila * 1.85; const g = new THREE.Group(); g.position.set(x, 0, z); M.add(g);
      const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28), matJ('#f4f1ea', 0.25)); tapa.position.y = 0.76; tapa.castShadow = tapa.receiveShadow = true; g.add(tapa);
      const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.2, 0.74, 12), matJ('#1d1d22', 0.4, { metalness: 0.5 })); pie.position.y = 0.37; g.add(pie);
      [-1, 1].forEach(s => { const silla = new THREE.Group(); const asiento = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18), matJ('#6b3a20', 0.5)); asiento.position.y = 0.45; silla.add(asiento);
        const resp = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16, Math.PI), matJ('#4a2614', 0.5)); resp.position.set(0, 0.72, -0.18 * 1); silla.add(resp); silla.position.x = s * 0.68; silla.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(silla); });
      const n = R() < 0.6 ? 2 : 1;
      for (let k = 0; k < n; k++) { const r = ROPA[Math.floor(R() * ROPA.length)]; const m = muneco({ camisa: r[0], peinado: r[1], pelo: r[2], piel: r[3], pantalon: '#2f3a56' }); m.sentar(); const s = k ? 1 : -1; m.g.position.set(x + s * 0.66, 0, z); m.g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; M.add(m.g); this.gente.push(m); }
      const tj = tarjetaMenu(); tj.scale.setScalar(0.24); tj.position.set(x + 0.12, 0.785, z - 0.18); tj.rotation.y = 0.3; tj.visible = false; M.add(tj);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 40), new THREE.MeshBasicMaterial({ color: VX.cian, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.set(x, 0.81, z); M.add(halo);
      this.mesas.push({ x, z, tj, halo, idx: this.mesas.length });
    }
    // el camarero con libreta y bandeja
    this.cam1 = muneco({ camisa: '#ffffff', pantalon: '#1d1b22', delantal: '#1d1b22', pajarita: '#c0263a', pelo: '#3a2418', peinado: 'corto', piel: '#eab48a' }); M.add(this.cam1.g);
    this.libreta = new THREE.Group(); const hoja = caja(0.12, 0.16, 0.02, '#ffffff', 0.005); this.libreta.add(hoja); this.libreta.position.set(0, -0.3, 0.05); this.cam1.bI.codo.add(this.libreta);
    this.bandeja = new THREE.Group(); this.bandeja.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.025, 28), matJ('#c9ccd2', 0.3))); const cb = cana(); cb.position.set(-0.07, 0.012, 0); const cb2 = cana(); cb2.position.set(0.08, 0.012, 0.03); this.bandeja.add(cb, cb2);
    this.bandeja.position.set(0, -0.3, 0.12); this.cam1.bI.codo.add(this.bandeja);
    // recorridos: sin NFC 60 viajes (30 apuntar + 30 llevar), con NFC 30 (solo llevar)
    const viaje = (m, R2) => { const bx = lerp(-1.6, 1.6, R2()), lado = m.x > 0.1 ? -1 : m.x < -0.1 ? 1 : (R2() < 0.5 ? -1 : 1); const px = m.x + lado * 0.15, pz = m.z + 0.62 * (R2() < 0.5 ? 1 : -1);
      const pasillo = m.x + lado * 1.07; return [[bx, -4.55], [lerp(bx, pasillo, 0.6), -3.9 + R2() * 0.3], [pasillo, pz - 0.3], [px, pz], [pasillo, pz + 0.2], [lerp(bx, pasillo, 0.5) + 0.2, -3.85], [bx + 0.15, -4.55]]; };
    const RA = azar(11), RB = azar(23);
    const vA = []; for (let i = 0; i < 60; i++) vA.push(viaje(this.mesas[Math.floor(RA() * 15)], RA));
    const vB = []; for (let i = 0; i < 30; i++) vB.push(viaje(this.mesas[Math.floor(RB() * 15)], RB));
    this.ptsA = muestrear(vA); this.ptsB = muestrear(vB);
    this.trA = rastro(this.ptsA.length, '#ff8a3d'); this.trB = rastro(this.ptsB.length, '#3fe08a'); M.add(this.trA, this.trB);
    const mm = new THREE.Matrix4(); this.ptsA.forEach(([x, z], i) => { mm.makeTranslation(x, 0.012 + (i % 7) * 0.0004, z); this.trA.setMatrixAt(i, mm); }); this.ptsB.forEach(([x, z], i) => { mm.makeTranslation(x, 0.015 + (i % 7) * 0.0004, z); this.trB.setMatrixAt(i, mm); });
    // monedas
    this.monedas = []; const RC = azar(5);
    for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.028, 20), new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.85, roughness: 0.25, emissive: '#5a3a00', emissiveIntensity: 0.3 })); m.castShadow = true;
      const pila = i % 5, nivel = Math.floor(i / 5); m.userData = { x: -0.9 + pila * 0.45 + (RC() - 0.5) * 0.04, z: -5.3 + (RC() - 0.5) * 0.15, y: 1.15 + nivel * 0.03, r: RC() * 6 }; m.visible = false; M.add(m); this.monedas.push(m); }
    // partículas pedido → barra
    this.chispas = this.mesas.map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: VX.cian, toneMapped: false })); s.visible = false; M.add(s); return s; });
    const c = this.c = { camina: cue('camina'), ir: cue('ir'), apuntar: cue('apuntar', 2), volver: cue('volver'), en: cue('en', 2), quince: cue('quince'), sesenta: cue('sesenta'), dos: cue('dos'), horas: cue('horas'), al: cue('al', 2), mes: cue('mes'), y: cue('y'),
      setecientos: cue('setecientos'), ahora: cue('ahora'), pegatina: cue('pegatina'), pedido: cue('pedido'), camarero2: cue('camarero', 2), mismas: cue('mismas'), si: cue('si'), comenta: cue('comenta') };
    if (c.apuntar > 9000) c.apuntar = cue('apuntar');
    this.musica = 'beat'; this.volMusica = 0.35;
    efectos = [['whoosh', 0.02], ['whoosh', c.ir - 0.1], ['tick', c.apuntar], ['whoosh', c.volver - 0.1], ['whoosh', c.en - 0.1], ['pop', c.sesenta], ['pop', c.horas - 0.3], ['hit', c.mes + 0.3], ['riser', c.setecientos - 1.2], ['hit', c.setecientos + 0.4],
      ['whoosh', c.ahora], ...this.mesas.map((m, i) => ['tick', c.pegatina + i * 0.06]).filter((_, i) => i % 3 === 0), ['whoosh', c.pedido], ['ding', c.pedido + 1.1], ['pop', c.mismas], ['hit', c.comenta]];
  },
  // progreso del rastro naranja (sin NFC) y verde (con NFC)
  pA(t) { const c = this.c; return t < c.ir ? 0.22 * prog(t, 0.2, c.ir) : t < c.en ? 0.22 : 0.22 + 0.78 * ease(prog(t, c.en, c.horas + 0.6)); },
  pB(t) { const c = this.c; return ease(prog(t, c.camarero2 - 0.1, c.mismas + 0.3)); },
  actualizar(t) {
    const c = this.c;
    this.gente.forEach((g, k) => { g.reset(); g.respirar(t, k); if (Math.sin(t * 1.3 + k * 1.9) > 0.35) g.hablar(t + k); });
    // rastros
    const fadeA = t < c.ahora ? 1 : t < c.mismas - 0.1 ? 1 - prog(t, c.ahora, c.ahora + 0.8) : 0.22 * prog(t, c.mismas - 0.1, c.mismas + 0.4);
    this.trA.count = Math.floor(this.ptsA.length * this.pA(t)); this.trA.material.opacity = 0.62 * fadeA; this.trA.visible = fadeA > 0.01;
    this.trB.count = Math.floor(this.ptsB.length * this.pB(t)); this.trB.visible = t > c.camarero2 - 0.1;
    // camarero: en cámara rápida sobre el rastro, salvo el viaje "real" del principio
    const k = this.cam1; k.reset(); this.libreta.visible = t < c.ahora; this.bandeja.visible = t > c.camarero2 - 0.1;
    const enReal = entre(t, c.ir - 0.2, c.en - 0.05);
    let px, pz, dir = 0, rapido = false;
    if (enReal) { const pts = [[c.ir - 0.2, 1.3, -4.5], [c.ir + 0.85, 2.15, -2.6], [c.volver - 0.1, 2.15, -2.6], [c.en - 0.05, 1.2, -4.5]]; const r = recorrido(pts, t); px = r.x; pz = r.z; dir = r.dir;
      if (r.mueve) k.andar(t * 1.8, 1); else { dir = Math.PI; k.respirar(t, 3); if (entre(t, c.apuntar - 0.2, c.volver - 0.1)) { k.bI.hombro.rotation.x = -1.0; k.bI.codo.rotation.x = -0.9; k.bD.hombro.rotation.x = -0.9 + 0.08 * Math.sin(t * 22); k.bD.codo.rotation.x = -1.0; k.cabeza.rotation.x = 0.35; } } }
    else { const usaB = t > c.camarero2 - 0.1, pts = usaB ? this.ptsB : this.ptsA, p = usaB ? this.pB(t) : (t > c.ahora ? -1 : this.pA(t));
      if (p < 0 || (usaB && p >= 1)) { px = 2.6; pz = -4.5; dir = Math.PI; k.respirar(t, 3); }
      else { const i = Math.min(pts.length - 2, Math.floor(pts.length * p)); [px, pz] = pts[i]; const [qx, qz] = pts[i + 1]; dir = Math.atan2(qx - px, qz - pz); rapido = true; k.andar(t * 4.5, 1.2); } }
    k.g.position.set(px, 0, pz); k.g.rotation.y = dir;
    if (this.bandeja.visible) { k.bI.codo.rotation.x = -1.45; k.bI.hombro.rotation.x = -0.15; }
    // mesas: halos al contar, pegatinas al llegar el NFC
    this.mesas.forEach((m, i) => { const tq = c.quince + i * 0.05; const aQ = entre(t, tq, tq + 0.9) ? (1 - prog(t, tq, tq + 0.9)) : 0;
      const tp = c.pegatina - 0.1 + i * 0.06; m.tj.visible = t > tp; if (m.tj.visible) m.tj.scale.setScalar(0.24 * rebote(clamp((t - tp) / 0.35)));
      const aP = t > tp ? (t < c.mismas ? 0.35 + 0.25 * Math.sin(t * 5 + i) : 0.15) : 0;
      m.halo.material.color.set(aQ > 0 ? '#ffb02e' : VX.cian); m.halo.material.opacity = Math.max(aQ, aP); m.halo.scale.setScalar(1 + 0.1 * Math.sin(t * 6 + i));
      // pedido viaja de la mesa a la barra
      const s = this.chispas[i], t0 = c.pedido - 0.15 + (i % 5) * 0.08 + Math.floor(i / 5) * 0.05, kk = prog(t, t0, t0 + 0.9); s.visible = kk > 0 && kk < 1;
      if (s.visible) { const e = ease(kk); s.position.set(lerp(m.x, 1.8, e), 0.9 + Math.sin(Math.PI * e) * 1.4, lerp(m.z, -5.1, e)); } });
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.pedido + 0.8 ? { nuevo: true, detalle: 'Mesa 9 · 2 × Caña', estado: 'NUEVO', pulso } : { nuevo: false });
    // monedas cayendo sobre la barra: 70 × 10 € = 700 €
    this.monedas.forEach((m, i) => { const u = m.userData, t0 = c.y + 0.4 + i * 0.03, d = t - t0; m.visible = d > 0 && t < c.ahora + 0.3; if (!m.visible) return;
      const caida = Math.max(0, 3.0 - 4.9 * 3 * d * d); m.position.set(u.x, u.y + caida, u.z); m.rotation.set(caida > 0 ? d * 9 + u.r : 0, u.r, caida > 0 ? d * 7 : 0); });
    // cámara
    let pos, mira, fov = 40;
    if (enReal) {
      if (t < c.apuntar - 0.15) { pos = new THREE.Vector3(3.4, 2.1, -0.6).lerp(new THREE.Vector3(3.2, 2.0, -0.9), prog(t, c.ir, c.apuntar)); mira = new THREE.Vector3(px, 1.0, pz); fov = 46; }
      else if (t < c.volver - 0.1) { pos = new THREE.Vector3(3.55, 2.05, -1.55).lerp(new THREE.Vector3(3.45, 2.0, -1.7), prog(t, c.apuntar, c.volver)); mira = new THREE.Vector3(2.1, 1.15, -2.95); fov = 50; }
      else { pos = new THREE.Vector3(3.0, 2.0, -0.9); mira = new THREE.Vector3(px, 1.0, pz - 0.6); fov = 46; }
    } else if (entre(t, c.y - 0.1, c.ahora)) { const kk = prog(t, c.y - 0.1, c.ahora); pos = new THREE.Vector3(2.6, 3.0, -1.4).lerp(new THREE.Vector3(2.0, 2.4, -2.4), ease(kk)); mira = new THREE.Vector3(0, 1.2, -5.3); fov = 42; }
    else {
      // cenital inclinada; sube en "al mes" y vuelve
      let alto = 14.6, atras = 5.2, giro = 0;
      if (t < c.ir) { const kk = ease(prog(t, 0, c.ir)); alto = lerp(17, 14.6, kk); atras = lerp(6, 5.2, kk); }
      if (entre(t, c.al - 0.1, c.y - 0.1)) { const kk = ease(prog(t, c.al - 0.1, c.al + 0.8)); alto = lerp(14.6, 17.2, kk); giro = 0.1 * kk; }
      if (t > c.si - 0.1) { alto = 14.6 + 1.5 * prog(t, c.si, c.si + 2); }
      pos = new THREE.Vector3(Math.sin(giro) * atras, alto, Math.cos(giro) * atras + 0.2); mira = new THREE.Vector3(0, 0, -0.4);
    }
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(mira); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = 0; for (const t0 of [c.ir - 0.2, c.apuntar - 0.15, c.volver - 0.1, c.en - 0.05, c.y - 0.1, c.ahora]) { const d = t - t0; if (d >= 0 && d < 0.3) this.desenfoque = Math.max(this.desenfoque, 6 * Math.sin(Math.PI * d / 0.3)); }
  },
  fx(t) { return { desenfoque: this.desenfoque }; },
  capa(t) {
    const c = this.c; velos();
    const panel = (lineas, k, y = 1480) => { if (k <= 0) return; C.save(); C.translate(W / 2, y); const s = rebote(clamp(k)); C.scale(s, s);
      const alto = lineas.reduce((a, l) => a + l[1] * 1.15, 0) + 50; C.font = `900 ${lineas[0][1]}px Inter, ${FUENTE}`; const w = Math.max(...lineas.map(l => { C.font = `900 ${l[1]}px Inter, ${FUENTE}`; return C.measureText(l[0]).width; })) + 110;
      C.fillStyle = 'rgba(14,20,18,0.88)'; C.shadowColor = 'rgba(0,0,0,0.4)'; C.shadowBlur = 30; rr(C, -w / 2, -alto / 2, w, alto, 40); C.fill(); C.shadowBlur = 0;
      let yy = -alto / 2 + 25; C.textAlign = 'center'; C.textBaseline = 'top'; for (const [txt, tam, col] of lineas) { C.font = `900 ${tam}px Inter, ${FUENTE}`; C.fillStyle = col || '#fff'; C.fillText(txt, 0, yy); yy += tam * 1.15; } C.restore(); };
    // 1) cuenta de viajes, minutos y horas
    if (entre(t, c.sesenta - 0.1, c.al - 0.1)) {
      const n = Math.round(60 * ease(prog(t, c.sesenta, c.sesenta + 0.9)));
      const L = [[`${n} viajes al día`, 66, '#ffb07a']]; if (t > c.dos - 0.1) L.push(['× 2 min', 52, 'rgba(255,255,255,0.8)']); if (t > c.horas - 0.25) L.push(['= 2 h cada día', 80, '#ffffff']);
      panel(L, prog(t, c.sesenta - 0.1, c.sesenta + 0.25));
    }
    if (entre(t, c.al - 0.1, c.y - 0.1)) panel([['60 h', 150, '#ffffff'], ['al mes', 56, '#ffb07a']], prog(t, c.al - 0.1, c.al + 0.25), 1440);
    if (entre(t, c.y - 0.1, c.ahora)) { const e = Math.round(700 * prog(t, c.y + 0.4, c.y + 2.95) / 10) * 10;
      panel([[`${e} €`, 150, '#ffd25e'], ['al mes en paseos', 50, 'rgba(255,255,255,0.85)']], prog(t, c.y - 0.1, c.y + 0.25), 1440);
      C.save(); C.globalAlpha = 0.75; C.fillStyle = '#fff'; C.font = `500 30px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillText('Ejemplo: 15 mesas · 2 min por viaje · 12 €/h', W / 2, 1640); C.restore(); }
    // 2) comparación final
    if (entre(t, c.mismas - 0.1, c.si - 0.1)) { const k = prog(t, c.mismas - 0.1, c.mismas + 0.25); panel([['60  →  30 viajes', 72, '#ffffff'], ['−50 % de paseos', 60, '#3fe08a']], k, 1460); }
    cierreComenta(t, c.comenta - 0.2, 'AHORRO', 'y te hago la cuenta de tu bar');
  },
};

// ---------- POV del camarero liado: sábado, todas las mesas piden la cuenta; llega un chico y pone la carta NFC (taberna andaluza) ----------
function dibujarLibreta(x, w, h, n) {
  x.fillStyle = '#f7f2e6'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(70,110,200,0.35)'; x.lineWidth = 2; for (let y = 120; y < h; y += 62) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
  x.strokeStyle = 'rgba(220,60,60,0.5)'; x.beginPath(); x.moveTo(70, 0); x.lineTo(70, h); x.stroke();
  x.fillStyle = '#2b3550'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(40 + i * 54, 22, 9, 0, 7); x.fill(); }
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const fila = (txt, i, color = '#1c3d8f', tachar = false, tam = 40) => { const y = 106 + i * 62; x.fillStyle = color; x.font = `italic 600 ${tam}px Fraunces, Georgia, serif`; x.save(); x.translate(84, y); x.rotate(((i * 37) % 7 - 3) * 0.006); x.fillText(txt, 0, 0);
    if (tachar) { const tw = x.measureText(txt).width; x.strokeStyle = color; x.lineWidth = 4; x.beginPath(); x.moveTo(-6, -12); x.lineTo(tw + 6, -16); x.stroke(); } x.restore(); };
  fila('M2 · 2 cañas', 0, '#1c3d8f', true); fila('M4 · bravas, tinto', 1); fila('M7 · cuenta', 2, '#1c3d8f', true); fila('M6 · ¿croquetas?', 3); fila('M1 · 3 cañas + agua', 4, '#1c3d8f', true);
  if (n >= 1) fila('M3 · CUENTA', 5, '#b3122a'); if (n >= 2) fila('M5 · CUENTA', 6, '#b3122a'); if (n >= 3) fila('M8 · ', 7, '#b3122a');
  if (n >= 4) { x.fillStyle = '#b3122a'; x.font = `italic 800 92px Fraunces, Georgia, serif`; x.fillText('¿¿??', 220, 106 + 7 * 62 + 18);
    x.strokeStyle = '#b3122a'; x.lineWidth = 6; x.beginPath(); x.ellipse(310, 106 + 7 * 62 - 14, 175, 70, -0.08, 0, Math.PI * 1.95); x.stroke(); }
  for (let i = 0; i < 5; i++) { x.strokeStyle = 'rgba(28,61,143,0.55)'; x.lineWidth = 3; x.beginPath(); const y0 = 650 + i * 9; x.moveTo(380, y0); for (let k = 0; k < 8; k++) x.lineTo(380 + k * 14, y0 + (k % 2 ? -14 : 10)); x.stroke(); }
}
function gancho(lineas, k) {
  if (k <= 0) return; C.save(); C.globalAlpha = k; C.font = `900 84px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
  lineas.forEach((l, i) => { const y = 600 + i * 124, w = C.measureText(l).width + 56; C.fillStyle = 'rgba(11,18,32,0.82)'; C.fillRect(W / 2 - w / 2, y - 60, w, 120); C.fillStyle = '#fff'; C.fillText(l, W / 2, y + 4); });
  C.restore();
}
V['liado'] = { ...comunCapa, estilo: 'taberna',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    scene.background = new THREE.Color('#1a120c'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff4e0'); hemi.groundColor.set('#8a4a2a'); hemi.intensity = 1.35;
    const sol = new THREE.DirectionalLight('#ffe2b8', 1.5); sol.position.set(3, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.05; scene.add(cam); cam.rotation.order = 'YXZ';
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r);
    r.mesas[0].gente = [0, 1]; r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const pers = (idx, a) => { const m = r.mesas[idx]; return this.gente.find(g => Math.abs(g.g.position.x - m.x) < 0.01 && (a ? g.g.position.z > m.z : g.g.position.z < m.z)); };
    this.gritaA = pers(3, 0); this.gritaB = pers(4, 0); this.cliente8 = pers(2, 1);
    // camarero (nosotros): libreta en la mano, sin bandeja
    const k = this.camarero; k.bandeja.visible = false; k.g.position.set(1.0, 0, 1.4); k.g.rotation.y = Math.PI;
    const libM = caja(0.15, 0.2, 0.014, '#f4efe2', 0.004); libM.position.set(0, -0.06, 0.05); libM.rotation.x = 0.5; k.bI.mano.add(libM);
    // el chico que instala la carta NFC
    const ch = this.chico = muneco({ camisa: '#3F7DFB', pantalon: '#22263a', pelo: '#1d140e', peinado: 'corto', piel: '#e3a87f', zapato: '#f2f2f2' });
    const gorra = new THREE.Mesh(new THREE.SphereGeometry(0.228, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matJ('#1d2a55')); gorra.position.set(0, 0.1, -0.03); gorra.rotation.x = -0.3; gorra.scale.set(1, 0.8, 1); ch.cabeza.add(gorra);
    const visera = caja(0.24, 0.025, 0.17, '#1d2a55', 0.01); visera.position.set(0, 0.15, 0.2); visera.rotation.x = -0.15; ch.cabeza.add(visera);
    this.tcChico = tarjetaMenu(); this.tcChico.scale.setScalar(0.3); this.tcChico.position.set(0, -0.04, 0.03); ch.bD.mano.add(this.tcChico);
    const cajaCh = caja(0.28, 0.17, 0.22, '#2a2f44', 0.02); cajaCh.position.set(0, -0.1, 0.06); ch.bI.mano.add(cajaCh);
    ch.g.position.set(0.95, 0, -0.15); ch.g.rotation.y = 0; r.mundo.add(ch.g);
    // tarjetas MENÚ en cada mesa (aparecen al instalarlas)
    this.cartas = r.mesas.map((m, i) => { const tj = tarjetaMenu(); tj.position.set(m.x + 0.28, 0.79, m.z + 0.1); tj.rotation.y = 0.3; tj.scale.setScalar(0.3); r.mundo.add(tj); return tj; });
    r.mundo.updateMatrixWorld(true); this.cen = this.cartas.map(tj => tj.userData.centro().clone());
    // cañas y bravas servidas al final
    this.servido = [];
    [0, 1, 3, 4, 5].forEach(i => { const m = r.mesas[i]; for (let j = 0; j < 2; j++) { const c = cana(); c.position.set(m.x - 0.18 + j * 0.2, 0.79, m.z - 0.05 + j * 0.08); r.mundo.add(c); this.servido.push(c); } });
    this.bravas8 = bravas(); this.bravas8.position.set(r.mesas[2].x - 0.2, 0.79, r.mesas[2].z + 0.05); r.mundo.add(this.bravas8);
    // manos POV: derecha con el móvil (VISAX pedidos), izquierda con la libreta
    this.mv = movil('#20232c'); const h = manosPOV(cam, this.mv, { manga: '#ffffff', piel: '#eab48a' }); this.D = h.D; this.I = h.I; this.colocarBrazo = h.colocarBrazo; this.I.visible = false;
    this.lib = lienzo(512, 700);
    const L = this.L = new THREE.Group(); cam.add(L);
    const papel = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.205), new THREE.MeshBasicMaterial({ map: this.lib.tex, color: '#efe7d6', toneMapped: false })); L.add(papel);
    const tapa = caja(0.16, 0.215, 0.008, '#2b3550', 0.003); tapa.position.z = -0.006; L.add(tapa);
    const piel = matJ('#eab48a', 0.6);
    const palma = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.1, 0.03, 3, 0.012), piel); palma.position.set(-0.07, -0.08, -0.025); L.add(palma);
    const pulgar = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.04, 6, 10), piel); pulgar.position.set(-0.062, -0.05, 0.01); pulgar.rotation.z = -0.5; L.add(pulgar);
    const manga = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.32, 6, 12), matJ('#ffffff', 0.8)); manga.position.set(-0.15, -0.26, -0.06); manga.rotation.z = 0.55; L.add(manga);
    L.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
    // móvil del cliente de la mesa 8 y ondas NFC
    this.mv2 = movil(); this.mv2.scale.setScalar(0.38); this.mv2.visible = false; r.mundo.add(this.mv2); this.on = ondas();
    const c = this.c = { oye: cue('oye'), sabado: cue('sabado'), ocho: cue('ocho'), yo: cue('yo'), jefe: cue('jefe'), ronda: cue('ronda'), m3: cue('mesa', 1), m5: cue('mesa', 2), m8: cue('mesa', 3), ocho3: cue('ocho', 3),
      tu: cue('tu'), once: cue('once'), cada2: cue('cada', 2), era2: cue('era', 2), encargado: cue('encargado'), pongo: cue('pongo'), tocan: cue('tocan'), movil: cue('movil'), carta: cue('carta'), piden: cue('piden'), llega: cue('llega'), canas: cue('canas'), bravas: cue('bravas'), pensar: cue('pensar'), asi: cue('asi') };
    duracion = palabras[palabras.length - 1].fin + 0.12; c.fin = duracion;
    // segmentos (corte de plano cada 1–3 s)
    c.B = c.sabado - 0.05; c.C = c.ocho - 0.05; c.D = c.jefe - 0.12; c.E = c.m3 - 0.1; c.F = c.ocho3 - 0.3; c.G = c.tu - 0.1; c.H = c.pongo - 0.06; c.I = c.tocan - 0.1; c.I2 = c.carta - 0.12; c.J = c.llega - 0.18; c.K = c.pensar - 0.12;
    c.B2 = c.once - 0.05; c.J2 = c.canas - 0.12; c.J3 = c.bravas - 0.1; c.K2 = c.cada2 - 0.05; c.K3 = c.era2 - 0.12;
    c.H2 = c.H + (c.I - c.H) / 3; c.H3 = c.H + 2 * (c.I - c.H) / 3;
    this.ojo = new THREE.Vector3(1.0, 1.62, 1.4);
    const ph = this.cen[2].clone().add(new THREE.Vector3(0.03, 0.03, 0.06));
    const tomaCarta = (v, a, barrido = 0, lado = 1) => ({ a, barrido, de: [v.x + 1.1 * lado, v.y + 0.6, v.z + 1.3], a2: [v.x + 0.85 * lado, v.y + 0.45, v.z + 1.0], mira: [v.x - 0.15 * lado, v.y - 0.05, v.z], mira2: [v.x - 0.15 * lado, v.y - 0.05, v.z], fov: 40 });
    this.tomas = {
      B: [{ a: c.B, barrido: 0, de: [3.5, 2.95, 3.4], a2: [3.0, 2.75, 2.8], mira: [-0.6, 0.7, -1.7], mira2: [-0.4, 0.8, -1.5], fov: 54 }],
      B2: [{ a: c.B2, barrido: 0, de: [2.45, 2.45, 3.4], a2: [2.3, 2.4, 3.15], mira: [-0.6, 1.05, -1.6], mira2: [-0.8, 1.05, -1.6], fov: 50 }],
      K2: [{ a: c.K2, barrido: 0, de: [-2.2, 2.6, 2.6], a2: [-1.85, 2.5, 2.25], mira: [1.4, 0.9, -1.3], mira2: [1.3, 0.9, -1.3], fov: 52 }],
      J2: [{ a: c.J2, barrido: 0, de: [-3.75, 2.1, -3.2], a2: [-3.95, 2.0, -3.5], mira: [-4.7, 1.62, -5.25], mira2: [-4.7, 1.62, -5.25], fov: 38 }],
      J3: [{ a: c.J3, barrido: 0, de: [2.0, 2.15, -4.2], a2: [2.2, 2.2, -4.5], mira: [2.8, 2.5, -6.45], mira2: [2.8, 2.5, -6.45], fov: 40 }],
      C: [{ a: c.C, barrido: 0, de: [2.3, 1.4, -0.1], a2: [2.0, 1.45, 0.15], mira: [1.0, 1.45, 1.4], mira2: [1.0, 1.5, 1.4], fov: 46 }],
      H: [tomaCarta(this.cen[3], c.H, 0, 1), (v => ({ a: c.H2, barrido: 0.14, de: [v.x + 1.25, v.y + 0.55, v.z + 0.55], a2: [v.x + 1.0, v.y + 0.42, v.z + 0.45], mira: [v.x - 0.1, v.y - 0.05, v.z], mira2: [v.x - 0.1, v.y - 0.05, v.z], fov: 40 }))(this.cen[4]), tomaCarta(this.cen[2], c.H3, 0.14, 0.4)],
      I: [{ a: c.I, barrido: 0, de: [3.15, 1.85, -1.75], a2: [3.0, 1.7, -2.05], mira: this.cen[2].toArray(), mira2: this.cen[2].toArray(), fov: 40 },
        { a: c.I2, barrido: 0.12, de: [ph.x + 0.2, ph.y + 0.14, ph.z + 0.74], a2: [ph.x + 0.14, ph.y + 0.1, ph.z + 0.6], mira: ph.toArray(), mira2: ph.toArray(), fov: 36 }],
    };
    const mesaY = i => new THREE.Vector3(r.mesas[i].x, 1.15, r.mesas[i].z);
    this.obj = { m3: new THREE.Vector3(-3.6, 1.15, -0.4), m5: new THREE.Vector3(3.4, 1.15, -0.7), m8: mesaY(2), sala: new THREE.Vector3(-0.6, 0.95, -2.6), chico: new THREE.Vector3(0.95, 1.38, -0.15) };
    this.etq = { m3: new THREE.Vector3(-3.6, 1.95, -0.4), m5: new THREE.Vector3(3.4, 1.95, -0.6), m8: new THREE.Vector3(2.4, 1.9, -2.9) };
    efectos = [['whoosh', c.B - 0.12], ['whoosh', c.C - 0.12], ['hit', c.yo], ['whoosh', c.D - 0.1], ['tick', c.jefe], ['whoosh', c.E - 0.08], ['tick', c.m3], ['whoosh', c.m5 - 0.12], ['tick', c.m5], ['whoosh', c.m8 - 0.12], ['tick', c.m8],
      ['whoosh', c.F - 0.08], ['whoosh', c.G - 0.1], ['pop', c.H + 0.05], ['pop', c.H2 + 0.05], ['pop', c.H3 + 0.05], ['whoosh', c.I - 0.1], ['tap', c.movil + 0.05], ['ding', c.carta - 0.05], ['tick', c.carta + 0.25], ['tick', c.carta + 0.5], ['pop', c.piden + 0.25],
      ['whoosh', c.B2 - 0.1], ['whoosh', c.J2 - 0.1], ['ding', c.J2 + 0.05], ['whoosh', c.J3 - 0.1], ['ding', c.J3 + 0.05], ['whoosh', c.K2 - 0.1], ['whoosh', c.K3 - 0.1], ['whoosh', c.J - 0.1], ['buzz', c.llega], ['ding', c.llega + 0.05], ['pop', c.llega + 0.35], ['whoosh', c.K - 0.05], ['whoosh', c.fin - 0.35]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.42;
  },
  seg(t) { const c = this.c; return t < c.B ? 'A' : t < c.B2 ? 'B' : t < c.C ? 'B2' : t < c.D ? 'C' : t < c.E ? 'D' : t < c.F ? 'E' : t < c.G ? 'F' : t < c.H ? 'G' : t < c.I ? 'H' : t < c.J ? 'I' : t < c.J2 ? 'J' : t < c.J3 ? 'J2' : t < c.K ? 'J3' : t < c.K2 ? 'K' : t < c.K3 ? 'K2' : 'K3'; },
  mirar(v) { const E = this.ojo, dx = v.x - E.x, dy = v.y - E.y, dz = v.z - E.z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; },
  esperando(t) { const c = this.c; return t >= c.llega ? 0 : 4 + (t >= c.jefe) + (t >= c.m3) + (t >= c.m5) + (t >= c.m8); },
  actualizar(t) {
    const c = this.c, s = this.seg(t), caos = t < c.H;
    // ---- clientes ----
    this.gente.forEach((p, i) => {
      p.reset(); p.respirar(t, p.g.position.x); p.g.rotation.y = p.g.position.z > (this.mesas.find(m => Math.abs(m.x - p.g.position.x) < 0.01)?.z ?? 0) ? Math.PI : 0;
      const grita = (p === this.gritaA && t < c.B + 0.4) || (p === this.gritaB && entre(t, c.jefe - 0.3, c.m3 + 0.3));
      const arriba = caos && (grita || Math.sin(t * 1.6 + i * 1.9) > -0.35);
      if (arriba) { p.bD.hombro.rotation.x = -2.75; p.bD.hombro.rotation.z = -0.15 + Math.sin(t * (grita ? 11 : 7) + i) * (grita ? 0.35 : 0.2); p.bD.codo.rotation.x = -0.15; p.hablar(t + i, grita ? 1 : 0.5); }
      else if (Math.sin(t * 0.9 + i * 2.1) > 0.5) p.hablar(t + i, 0.5);
      if (grita) { p.g.rotation.y = Math.atan2(this.ojo.x - p.g.position.x, this.ojo.z - p.g.position.z); p.hablar(t * 1.3, 1); }
    });
    if (s === 'I') { const q = this.cliente8; q.cabeza.rotation.set(0.35, 0.15, 0); q.bD.hombro.rotation.set(-1.35, 0, -0.1); q.bD.codo.rotation.x = -0.3; }
    this.cocinero.reset(); this.cocinero.andar(t * 0.4, 0.3); this.cocinero.g.position.x = 2.6 + Math.sin(t * 0.6) * 0.9;
    this.servido.forEach(x => (x.visible = t > c.llega)); this.bravas8.visible = t > c.bravas;
    // ---- tarjetas ----
    const pops = [c.pongo, c.pongo, c.H3 + 0.05, c.H + 0.05, c.H2 + 0.05, c.pongo];
    this.cartas.forEach((tj, i) => { const k = t < pops[i] ? 0 : rebote(clamp((t - pops[i]) / 0.35)); tj.visible = k > 0.001; tj.scale.setScalar(0.3 * Math.max(0.001, k)); });
    // ---- camarero (3.ª persona) ----
    const k = this.camarero; k.g.visible = ['B', 'B2', 'C', 'H', 'I', 'K2'].includes(s); k.reset(); k.respirar(t, 3);
    if (caos) { k.cabeza.rotation.y = Math.sin(t * 4.2) * 0.65; k.bI.hombro.rotation.x = -1.0; k.bI.codo.rotation.x = -0.9; k.bD.hombro.rotation.x = -0.85; k.bD.hombro.rotation.z = 0.3; k.bD.codo.rotation.x = -1.0 + Math.sin(t * 16) * 0.12; }
    else { k.bD.hombro.rotation.x = -0.9; k.bD.codo.rotation.x = -0.8; k.cabeza.rotation.x = 0.25; }
    if (entre(t, c.sabado, c.yo + 0.4)) k.hablar(t);
    // ---- chico ----
    const ch = this.chico; ch.g.visible = s === 'G'; ch.reset(); ch.respirar(t, 5); ch.cabeza.rotation.y = 0;
    const kb = prog(t, c.encargado - 0.25, c.encargado + 0.15); ch.bD.hombro.rotation.x = -1.25 * kb; ch.bD.codo.rotation.x = -0.15 - 0.3 * kb; this.tcChico.rotation.x = -(ch.bD.hombro.rotation.x + ch.bD.codo.rotation.x);
    ch.bI.hombro.rotation.x = -0.45; ch.bI.codo.rotation.x = -0.9; if (entre(t, c.tu - 0.05, c.pongo + 1.3)) ch.hablar(t);
    // ---- pantallas ----
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    this.pantBarra.userData.pintar('barra', t > c.canas - 0.15 ? { nuevo: true, mesa: 8, detalle: '2 × Caña', estado: 'A SERVIR', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.bravas - 0.1 ? { nuevo: true, mesa: 8, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    const V0 = new THREE.Vector3();
    // ---- planos en 3.ª persona ----
    if (['B', 'B2', 'C', 'H', 'I', 'J2', 'J3', 'K2'].includes(s)) {
      this.D.visible = this.L.visible = false; this.colocarBrazo();
      this.desenfoque = camara2(t, this.tomas[s]); const a0 = this.tomas[s][0].a; if (t - a0 < 0.2) this.desenfoque = Math.max(this.desenfoque, 12 * (1 - (t - a0) / 0.2));
      if (s === 'I') movilEnTarjeta({ mv: this.mv2, on: this.on }, t, this.cartas[2], c.movil, c.I, c.J, 'bloqueo', 'cartaV', { hora: '23:04', mesa: 8, sel: t > c.carta + 0.5 ? 2 : t > c.carta + 0.25 ? 1 : 0, enviado: t > c.piden + 0.25 });
      else { this.mv2.visible = false; this.on.userData.actualizar(t, 0, V0, V0); }
      return;
    }
    this.mv2.visible = false; this.on.userData.actualizar(t, 0, V0, V0);
    // ---- primera persona ----
    const O = this.obj; let [yaw, pitch] = this.mirar(O.m3), desen = 0, s0 = 0;
    const de = (a, b, kk) => { const A = this.mirar(a), B = this.mirar(b); return [lerp(A[0], B[0], kk), lerp(A[1], B[1], kk)]; };
    if (s === 'A') { [yaw, pitch] = this.mirar(O.m3); yaw += 0.1 * (1 - prog(t, 0, 1.4)); }
    else if (s === 'D') { s0 = c.D; [yaw, pitch] = this.mirar(O.m5); yaw += 0.06 * (1 - prog(t, c.D, c.E)); }
    else if (s === 'E') { const L = [[c.E, O.m5, O.m3], [c.m5 - 0.12, O.m3, O.m5], [c.m8 - 0.12, O.m5, O.m8]]; let j = 0; L.forEach((x, n) => { if (t >= x[0]) j = n; });
      const kk = prog(t, L[j][0], L[j][0] + 0.2); [yaw, pitch] = de(L[j][1], L[j][2], kk); desen = Math.sin(Math.PI * clamp((t - L[j][0]) / 0.2)) * 14; }
    else if (s === 'F') { s0 = c.F; [yaw, pitch] = this.mirar(O.m8); pitch = lerp(pitch, -0.75, prog(t, c.F, c.F + 0.25)); }
    else if (s === 'G') { s0 = c.G; [yaw, pitch] = this.mirar(O.chico); pitch += 0.05 * Math.sin(t * 2); }
    else if (s === 'J') { s0 = c.J; [yaw, pitch] = this.mirar(O.sala); pitch -= 0.12; }
    else if (s === 'K') { s0 = c.K; [yaw, pitch] = this.mirar(O.sala); yaw += 0.12 * prog(t, c.K, c.K2); }
    else if (s === 'K3') { s0 = c.K3; const kk = prog(t, c.K3, c.fin - 0.15); [yaw, pitch] = de(O.sala, O.m3, kk); yaw = lerp(yaw, this.mirar(O.m3)[0] + 0.1, prog(t, c.fin - 0.35, c.fin)); desen = 14 * prog(t, c.fin - 0.3, c.fin); }
    if (s0 && t - s0 < 0.2) desen = Math.max(desen, 14 * (1 - (t - s0) / 0.2));
    const amp = caos ? 2.2 : 1;
    const temb = (a, b, c2) => (Math.sin(t * a) * 0.006 + Math.sin(t * b + 1) * 0.004 + Math.sin(t * c2 + 2) * 0.003) * amp;
    cam.position.copy(this.ojo).add(new THREE.Vector3(temb(1.3, 2.1, 3.7), temb(1.7, 2.9, 4.1) + Math.sin(t * 1.9) * 0.008, 0));
    cam.rotation.set(pitch + temb(0.9, 1.6, 2.3), yaw + temb(0.7, 1.3, 2.9), 0); cam.up.set(0, 1, 0);
    if (cam.fov !== 64) { cam.fov = 64; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(true); this.desenfoque = desen;
    // libreta (mano izquierda)
    const n = t >= c.ocho3 - 0.05 ? 4 : t >= c.m8 ? 3 : t >= c.m5 ? 2 : t >= c.m3 ? 1 : 0; this.lib.pintar('l' + n, (x, w, h) => dibujarLibreta(x, w, h, n));
    this.L.visible = ['A', 'D', 'E', 'F'].includes(s);
    const bajo = [new THREE.Vector3(-0.15, -0.2, -0.42), new THREE.Euler(-0.6, 0.35, 0.2)], alto = [new THREE.Vector3(-0.004, -0.04, -0.3), new THREE.Euler(-0.08, 0.02, 0.03)];
    const kl = s === 'F' ? prog(t, c.F, c.F + 0.3) : 0;
    this.L.position.copy(bajo[0]).lerp(alto[0], kl); this.L.position.y += Math.sin(t * 2.6) * 0.004 * amp;
    this.L.rotation.set(lerp(bajo[1].x, alto[1].x, kl), lerp(bajo[1].y, alto[1].y, kl), lerp(bajo[1].z, alto[1].z, kl));
    // móvil (mano derecha)
    const oculto = new THREE.Vector3(0.24, -0.62, -0.42), vista = new THREE.Vector3(0.02, -0.055, -0.36);
    let pos = oculto.clone(), pantalla = 'bloqueo', est = { hora: '23:04' };
    if (s === 'J') { pos = oculto.clone().lerp(vista, prog(t, c.J, c.J + 0.3)); if (entre(t, c.llega, c.llega + 0.5)) pos.x += Math.sin(t * 90) * 0.003; }
    else if (s === 'K') pos = vista.clone().lerp(oculto, prog(t, c.K, c.K + 0.45));
    if (t > c.llega - 0.02) { pantalla = 'pedidoCamarero'; est = { mesa: 8, lineas: [['2 × Caña', 'bebida'], ['1 × Patatas bravas', 'comida']], resumen: 'ahora · 3 productos · 11,50 €', confirmado: t > c.bravas + 0.4, onda: entre(t, c.bravas + 0.3, c.bravas + 0.8) ? (t - c.bravas - 0.3) / 0.5 : 0 }; }
    pos.y += Math.sin(t * 2.3) * 0.004;
    this.D.visible = s === 'J' || s === 'K'; this.D.position.copy(pos); this.D.rotation.set(0, 0, 0); this.D.updateMatrixWorld(true); this.colocarBrazo(); this.mv.userData.pantalla(pantalla, est);
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.oye, c.jefe, c.llega]) { const d = t - g; if (d >= 0 && d < 0.35) temblor = Math.max(temblor, (1 - d / 0.35) * 12); }
    const zoom = entre(t, c.yo, c.D) ? 1 + 0.1 * (1 - prog(t, c.yo, c.yo + 0.5)) + 0.04 : 1; return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos(); const s = this.seg(t);
    // marcador: mesas esperando
    const n = this.esperando(t), cambios = [0, c.jefe, c.m3, c.m5, c.m8]; const ult = cambios.filter(x => t >= x).pop() || 0;
    if (n > 0) marcador('MESAS ESPERANDO', String(n), '#ff4d5e', t - ult < 0.35 && ult > 0 ? rebote(clamp((t - ult) / 0.35)) : 1);
    else marcador('MESAS ESPERANDO', '0', '#3ddc84', rebote(clamp((t - c.llega) / 0.35)));
    gancho(['POV: ERES EL ÚNICO', 'CAMARERO UN SÁBADO'], 1 - prog(t, 2.35, 2.6));
    // etiquetas sobre las mesas al girar la cabeza
    if (s === 'E') { const L = [['Mesa 3 · cuenta', c.E, 'm3'], ['Mesa 5 · cuenta', c.m5 - 0.12, 'm5'], ['Mesa 8 · ¿?', c.m8 - 0.12, 'm8']]; let j = 0; L.forEach((x, k) => { if (t >= x[1]) j = k; });
      etiquetaPlano(L[j][0], this.etq[L[j][2]], entra(t, L[j][1] + 0.15), 'rojo', 'recibo'); }
    if (s === 'D') etiquetaPlano('Mesa 5 · otra ronda', this.etq.m5, entra(t, c.D + 0.15), 'rojo', 'mano');
    if (entre(t, c.tocan + 0.2, c.bravas + 0.6)) pildora('Comenta CARTA', W / 2, 1660, entra(t, c.tocan + 0.2), { icono: 'check', tono: 'marca', tam: 54 });
  },
};

// ---------- Cronómetro: cuánto tarda un bar en ponerte un café (cafetería de mañana, cámara rápida sin parar) ----------
PANT.cartaDesayuno = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `600 46px ${SERIF}`; x.fillText(s.titulo || 'Café La Plaza', 34, 120); x.font = `italic 600 30px ${SERIF}`; x.fillStyle = '#ffc98a'; x.fillText(s.sub || 'desayunos', 34, 162);
  x.fillStyle = grad(x, w - 190, 0, w - 34, 0, [VX.cian, VX.violeta]); rr(x, w - 190, 86, 156, 58, 29); x.fill(); x.fillStyle = '#fff'; x.font = `800 28px ${SANS}`; x.textAlign = 'center'; x.fillText(`Mesa ${s.mesa || 2}`, w - 112, 125);
  const sel = s.sel || 0;
  (s.items || [['Café con leche', '1,30 €', ['#c89b6d', '#7a4b2a']], ['Tostada con tomate', '2,50 €', ['#e0a24a', '#b9481f']], ['Zumo de naranja', '3,00 €', ['#ffb347', '#f57b2c']], ['Croissant', '1,80 €', ['#e8c27a', '#b9822e']]]).forEach(([n, p, cols], i) => {
    const y = 210 + i * 160; x.fillStyle = 'rgba(255,255,255,0.05)'; rr(x, 24, y, w - 48, 140, 26); x.fill(); x.fillStyle = grad(x, 40, y + 18, 140, y + 118, cols); rr(x, 40, y + 18, 104, 104, 20); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `700 30px ${SANS}`; x.fillText(n, 166, y + 62); x.fillStyle = 'rgba(255,255,255,0.6)'; x.font = `500 26px ${SANS}`; x.fillText(p, 166, y + 102);
    const on = sel > i && i < 2; x.fillStyle = on ? grad(x, w - 110, 0, w - 46, 0, [VX.cian, VX.violeta]) : 'rgba(255,255,255,0.12)'; x.beginPath(); x.arc(w - 78, y + 70, 32, 0, 7); x.fill();
    if (on) check(x, w - 78, y + 70, 1.3); else { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(w - 92, y + 70); x.lineTo(w - 64, y + 70); x.moveTo(w - 78, y + 56); x.lineTo(w - 78, y + 84); x.stroke(); }
  });
  if (sel) { const env = s.enviado; x.fillStyle = env ? '#16a34a' : grad(x, 30, 0, w - 30, 0, [VX.cian, VX.azul, VX.violeta]); rr(x, 30, h - 150, w - 60, 104, 52); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 32px ${SANS}`;
    if (env) { check(x, w / 2 - 150, h - 98, 1.4); x.fillText('Pedido enviado', w / 2 + 20, h - 87); } else x.fillText(`Pedir · ${Math.min(sel, 2)} · ${(s.totales || ['', '1,30', '3,80'])[Math.min(sel, 2)]} €`, w / 2, h - 87); }
};
function tazaCafe() {
  const g = new THREE.Group(); const blanco = matJ('#ffffff', 0.3);
  const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.012, 28), blanco); plato.position.y = 0.006; g.add(plato);
  const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.08, 24, 1, true), matJ('#ffffff', 0.3, { side: THREE.DoubleSide })); taza.position.y = 0.052; g.add(taza);
  const asa = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 16), blanco); asa.position.set(0.055, 0.055, 0); g.add(asa);
  const cafe = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.004, 24), matJ('#c08a5a', 0.4)); cafe.position.y = 0.09; g.add(cafe);
  const vapor = [0, 1, 2].map(i => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); g.add(v); return v; });
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.userData = { cafe, vapor, actualizar(t, nivel = 1) { cafe.position.y = 0.02 + 0.064 * nivel; cafe.visible = nivel > 0.02; vapor.forEach((v, i) => { const f = (t * 0.8 + i / 3) % 1; v.position.set(Math.sin(t * 3 + i) * 0.012, 0.1 + f * 0.14, 0); v.scale.setScalar(0.6 + f * 1.4); v.material.opacity = 0.35 * Math.sin(Math.PI * f) * (nivel > 0.6 ? 1 : 0); }); } };
  return g;
}
function tostadaTomate() {
  const g = new THREE.Group(); const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.014, 28), matJ('#ffffff', 0.3)); plato.position.y = 0.007; g.add(plato);
  const pan = caja(0.17, 0.026, 0.1, '#e0b070', 0.01); pan.position.y = 0.028; g.add(pan); const tom = caja(0.155, 0.008, 0.088, '#d0452a', 0.004); tom.position.y = 0.044; g.add(tom);
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}
function cronoPanel(X, etiqueta, valor, color, k = 1, parado = false) {
  if (k <= 0) return; C.save(); C.translate(X, 170); C.scale(k, k);
  C.fillStyle = 'rgba(12,10,8,0.84)'; rr(C, -235, -70, 470, 140, 28); C.fill(); C.lineWidth = 6; C.strokeStyle = color; rr(C, -235, -70, 470, 140, 28); C.stroke();
  C.fillStyle = color; C.font = `800 26px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(etiqueta, 0, -40);
  C.fillStyle = '#fff'; C.font = `800 76px "DejaVu Sans Mono", monospace`; C.fillText(valor, parado ? -22 : 0, 18);
  if (parado) { C.fillStyle = color; C.beginPath(); C.arc(172, 18, 28, 0, 7); C.fill(); C.strokeStyle = '#fff'; C.lineWidth = 7; C.lineCap = 'round'; C.beginPath(); C.moveTo(158, 18); C.lineTo(168, 29); C.lineTo(186, 8); C.stroke(); }
  C.restore();
}
V['crono'] = { ...comunCapa, estilo: 'cafeteria',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['cafe', 'mano', 'camarero', 'tarjeta', 'movil', 'pedido', 'mesa', 'cuarenta', 'segundos', 'minutos', 'diez', 'cinco', 'momento'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#dfe9f0'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#ffffff'); hemi.groundColor.set('#b9a58a'); hemi.intensity = 1.75;
    const sol = this.sol = new THREE.DirectionalLight('#fff4e2', 2.3); sol.position.set(-6, 9, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    renderer.toneMappingExposure = 1.12;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'cafeteria' }); Object.assign(this, r);
    r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const M1 = r.mesas[3], M2 = r.mesas[4];
    this.gente.filter(g => [M1, M2].some(m => Math.abs(g.g.position.x - m.x) < 0.01)).forEach(g => (g.g.visible = false));
    this.gente = this.gente.filter(g => g.g.visible);
    // mesa 1: el oficinista con la mano levantada
    const yo = this.yo = muneco({ camisa: '#ffffff', chaleco: '#34405e', pantalon: '#34405e', pelo: '#5a4a3a', peinado: 'corto', piel: '#f0c29a' }); yo.sentar(); yo.g.position.set(M1.x, 0, M1.z - 0.72); r.mundo.add(yo.g);
    const corbata = caja(0.06, 0.24, 0.02, '#c0263a', 0.01); corbata.position.set(0, 1.2, 0.19); yo.raiz.add(corbata);
    // mesa 2: la chica que pide con la tarjeta
    const ella = this.ella = muneco({ camisa: '#ff7aa8', pantalon: '#2b2f3a', pelo: '#7a3d1d', peinado: 'mono', piel: '#e9b48c' }); ella.sentar(); ella.g.position.set(M2.x, 0, M2.z - 0.72); r.mundo.add(ella.g);
    // tarjeta MENÚ en la mesa 2, mirando a la chica
    const tj = this.tj2 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M2.x + 0.24, 0.79, M2.z - 0.3); tj.rotation.y = Math.PI - 0.3; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3));
    this.mv2 = movil(); this.mv2.scale.setScalar(0.38); r.mundo.add(this.mv2); this.on = ondas();
    this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0));
    // café y tostada (barra → bandeja → mesa 2)
    this.tazaBarra = tazaCafe(); this.tazaBarra.position.set(-2.05, 1.13, -5.2); r.mundo.add(this.tazaBarra);
    this.tazaMesa = tazaCafe(); this.tazaMesa.position.set(M2.x - 0.05, 0.79, M2.z - 0.38); r.mundo.add(this.tazaMesa);
    this.tostMesa = tostadaTomate(); this.tostMesa.position.set(M2.x - 0.28, 0.79, M2.z - 0.2); r.mundo.add(this.tostMesa);
    const k = this.camarero; k.bandeja.children.slice(1).forEach(o => (o.visible = false));
    this.tazaBand = tazaCafe(); this.tazaBand.position.set(-0.07, 0.012, 0); k.bandeja.add(this.tazaBand); const tb = tostadaTomate(); tb.position.set(0.09, 0.012, 0.02); tb.scale.setScalar(0.8); k.bandeja.add(tb);
    this.mvK = movil('#20232c'); this.mvK.scale.setScalar(0.25); this.mvK.position.set(0, -0.06, 0.05); k.bD.mano.add(this.mvK);
    // chorro de la cafetera
    this.chorro = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), matJ('#6b3f22', 0.3)); this.chorro.position.set(-2.05, 1.27, -5.2); r.mundo.add(this.chorro);
    // reloj de pared (mesa 1, pared izquierda)
    this.reloj = new THREE.Group(); this.reloj.position.set(-5.93, 2.45, 0.2); this.reloj.rotation.y = Math.PI / 2; r.mundo.add(this.reloj);
    this.reloj.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 32).rotateX(Math.PI / 2), matJ('#1f6b54', 0.5)));
    const esfera = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), matJ('#fbf6ea', 0.8)); esfera.position.z = 0.032; this.reloj.add(esfera);
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.01), matJ('#2a2420')); const a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.04); m.rotation.z = -a; this.reloj.add(m); }
    const aguja = (l, w) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.012), matJ('#141018')); m.position.y = l / 2; g.add(m); g.position.z = 0.045; this.reloj.add(g); return g; };
    this.horas = aguja(0.15, 0.03); this.minutos = aguja(0.24, 0.02);
    // araña colgando de la mano al final
    this.arana = new THREE.Group(); const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.4, 4), new THREE.MeshBasicMaterial({ color: '#d8d8d8' })); hilo.position.y = -0.2; this.arana.add(hilo);
    const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), matJ('#141018', 0.5)); cuerpo.position.y = -0.42; this.arana.add(cuerpo);
    for (let i = 0; i < 8; i++) { const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 4), matJ('#141018', 0.5)); const s = i < 4 ? 1 : -1, kk = i % 4; pata.position.set(0.05 * s, -0.42, (kk - 1.5) * 0.02); pata.rotation.z = s * 1.0; pata.rotation.x = (kk - 1.5) * 0.3; this.arana.add(pata); }
    r.mundo.add(this.arana);
    // gente entrando y saliendo a cámara rápida
    this.paseantes = [{ camisa: '#3d7fd6', pelo: '#2a1a12' }, { camisa: '#e0a826', pelo: '#7a3d1d', peinado: 'largo' }, { camisa: '#7a5ad6', pelo: '#111111' }].map((o, i) => { const m = muneco({ pantalon: '#2b2f3a', piel: ['#f0c29a', '#e9b48c', '#c98d63'][i], ...o }); r.mundo.add(m.g); return m; });
    const c = this.c = { cafe: cue('cafe'), mesa1: cue('mesa'), levanta: cue('levanta'), pasa: cue('pasa'), pasa2: cue('pasa', 2), cinco: cue('cinco'), diez: cue('diez'), mesa2: cue('mesa', 2), toca: cue('toca'), movil: cue('movil'),
      cafe2: cue('cafe', 2), tostada: cue('tostada'), pedido: cue('pedido'), llega: cue('llega'), momento: cue('momento'), cuarenta: cue('cuarenta'), mesa3: cue('mesa', 3), cta: cue('comenta'), y: cue('y', 2), sigue: cue('sigue'), levantada: cue('levantada') };
    duracion = palabras[palabras.length - 1].fin + 0.12; c.fin = duracion;
    const P = this.ph, n = this.nrm, cen = this.cen;
    const fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]];
    const yoP = [M1.x, 1.35, M1.z - 0.72], mano = [M1.x + 0.25, 1.75, M1.z - 0.62];
    // planos: todos con movimiento grande y barrido rápido entre ellos (la cámara no para)
    const T = (a, de, a2, mira, mira2, fov = 44, barrido = 0.18) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    this.tomas = [
      T(0, [-1.0, 1.55, 2.6], [-2.6, 1.45, 1.3], [-3.6, 1.2, -0.6], [-3.6, 1.35, -0.6], 46, 0),
      T(c.cafe - 0.55, [2.6, 2.9, 3.2], [-0.6, 2.7, 3.4], [-0.5, 0.8, -2.0], [-2.2, 0.8, -1.5], 54),
      T(c.mesa1 - 0.1, [-2.7, 1.55, 1.0], [-3.1, 1.5, 0.55], yoP, [M1.x, 1.5, M1.z - 0.72], 40),
      T(c.levanta - 0.1, [-2.5, 1.1, 0.9], [-2.85, 1.3, 0.5], [M1.x + 0.2, 1.5, M1.z - 0.6], mano, 46),
      T(c.pasa - 0.12, [-5.3, 1.35, 3.0], [-2.0, 1.35, 3.0], [-5.0, 1.1, 1.25], [-1.8, 1.1, 1.25], 46),
      T(c.pasa2 - 0.12, [-1.8, 1.4, 3.0], [-5.0, 1.4, 3.0], [-1.9, 1.1, 1.25], [-5.0, 1.1, 1.25], 46),
      T(c.cinco - 0.1, [-4.6, 2.2, 0.9], [-5.3, 2.4, 0.35], [-5.93, 2.45, 0.2], [-5.93, 2.45, 0.2], 40),
      T(c.diez - 0.08, [-2.5, 1.9, 1.2], [-2.95, 1.65, 0.75], yoP, yoP, 40),
      T(c.mesa2 - 0.1, [1.2, 1.9, 1.4], [2.7, 1.5, 0.3], [3.4, 1.2, -0.9], [3.4, 1.25, -0.9], 46, 0.22),
      T(c.toca - 0.1, fr(cen, [0.75, 0.45, -0.95]), fr(cen, [0.45, 0.3, -0.7]), cen.toArray(), cen.toArray(), 42),
      T(c.cafe2 - 0.12, fr(P, [n.x * 0.62 + 0.15, 0.16, n.z * 0.62]), fr(P, [n.x * 0.5, 0.1, n.z * 0.5 - 0.08]), P.toArray(), P.toArray(), 38),
      T(c.tostada - 0.1, fr(P, [n.x * 0.55 - 0.25, 0.2, n.z * 0.55 + 0.05]), fr(P, [n.x * 0.45 - 0.12, 0.12, n.z * 0.45]), P.toArray(), P.toArray(), 38),
      T(c.llega - 0.12, [-3.6, 2.15, -3.1], [-3.95, 2.0, -3.5], [-4.7, 1.62, -5.25], [-4.7, 1.62, -5.25], 38),
      T(c.momento - 0.15, [-1.6, 1.55, -4.4], [-1.8, 1.42, -4.65], [-2.05, 1.25, -5.2], [-2.05, 1.22, -5.2], 34),
      T(c.cuarenta - 0.12, [0.4, 1.7, 1.2], [1.7, 1.55, 0.6], [1.6, 1.0, -1.2], [3.0, 1.0, -0.6], 46),
      T(c.mesa3 - 0.1, fr(this.tazaMesa.position, [0.2, 0.65, 0.95]), fr(this.tazaMesa.position, [0.1, 0.5, 0.74]), fr(this.tazaMesa.position, [-0.16, 0.02, 0.1]), fr(this.tazaMesa.position, [-0.16, 0.02, 0.1]), 44),
      T(c.cta - 0.08, [4.15, 1.6, 0.95], [3.9, 1.52, 0.55], [3.4, 1.3, -0.92], [3.4, 1.35, -0.92], 42, 0.15),
      T(c.y - 0.1, [-1.2, 1.7, 1.6], [-2.6, 1.55, 0.6], yoP, yoP, 44, 0.22),
      T(c.sigue - 0.1, [-2.4, 1.45, 1.3], [-2.9, 1.65, 0.75], yoP, [M1.x + 0.15, 1.75, M1.z - 0.65], 46),
    ];
    efectos = [['whoosh', c.cafe - 0.6], ['whoosh', c.mesa1 - 0.15], ['whoosh', c.levanta - 0.15], ['whoosh', c.pasa - 0.15], ['whoosh', c.pasa2 - 0.15], ['whoosh', c.cinco - 0.15], ['hit', c.cinco], ['whoosh', c.diez - 0.12], ['hit', c.diez],
      ['whoosh', c.mesa2 - 0.15], ['whoosh', c.toca - 0.15], ['tap', c.movil + 0.05], ['ding', c.cafe2 - 0.05], ['tick', c.cafe2 + 0.3], ['tick', c.tostada + 0.1], ['pop', c.pedido + 0.1], ['whoosh', c.llega - 0.15], ['buzz', c.llega], ['ding', c.llega + 0.05],
      ['whoosh', c.momento - 0.18], ['whoosh', c.cuarenta - 0.15], ['whoosh', c.mesa3 - 0.15], ['ding', c.mesa3], ['pop', c.mesa3 + 0.05], ['whoosh', c.cta - 0.12], ['pop', c.cta + 0.05], ['whoosh', c.y - 0.15], ['whoosh', c.sigue - 0.15], ['whoosh', c.fin - 0.3]];
    for (let s = 0.25; s < c.mesa2; s += 0.5) efectos.push(['tick', s]);
    this.musica = 'guitarra_bar'; this.volMusica = 0.4;
  },
  // segundos que marca cada cronómetro (cámara rápida)
  t1(t) { const c = this.c; return t < c.cinco ? t / c.cinco * 300 : t < c.diez ? lerp(300, 600, prog(t, c.cinco, c.diez)) : 600 + (t - c.diez) * 65; },
  t2(t) { const c = this.c; return clamp((t - c.mesa2) / (c.mesa3 - c.mesa2)) * 40; },
  actualizar(t) {
    const c = this.c, yo = this.yo, ella = this.ella, k = this.camarero, rapido = t < c.mesa2;
    // sombras que se mueven (pasa el tiempo)
    const a = 2.4 + this.t1(t) * 0.0012; this.sol.position.set(Math.cos(a) * 8, 9, Math.sin(a) * 8 + 2); this.sol.target.position.set(0, 0, -1);
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t * (rapido ? 3 : 1), i); if (Math.sin(t * (rapido ? 4 : 1.2) + i * 2) > 0.3) g.hablar(t * (rapido ? 2 : 1) + i); });
    // oficinista: mano siempre arriba, mira el reloj de pulsera
    yo.reset(); yo.respirar(t, 1); const canso = Math.max(0, Math.sin(t * 1.1)) * 0.22; yo.bD.hombro.rotation.x = -2.85 + canso; yo.bD.hombro.rotation.z = -0.15; yo.bD.codo.rotation.x = -0.1 - canso * 0.6;
    yo.cejas.forEach((ce, s) => { ce.rotation.z = (s ? -1 : 1) * 0.25; });
    if (entre(t, c.diez - 0.1, c.mesa2)) { yo.bI.hombro.rotation.x = -1.3; yo.bI.codo.rotation.x = -1.4; yo.cabeza.rotation.x = 0.35; }
    let mira = null;
    // camarero
    k.reset(); k.g.visible = true; k.bandeja.visible = false; this.mvK.visible = false;
    const pasar = (t0, t1, x0, x1, z, band) => { if (!entre(t, t0, t1)) return false; const kk = (t - t0) / (t1 - t0); k.g.position.set(lerp(x0, x1, kk), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 2.6, 1); k.bandeja.visible = band; this.tazaBand.visible = false; mira = k.g.position; return true; };
    if (pasar(c.pasa - 0.15, c.pasa2 - 0.12, -5.6, -1.4, 1.25, false) || pasar(c.pasa2 - 0.12, c.cinco - 0.1, -1.6, -5.8, 1.25, true)) {}
    else if (entre(t, c.llega - 0.15, c.cuarenta - 0.12)) { k.g.position.set(-1.8, 0, -4.3); k.g.rotation.y = 0; k.respirar(t, 2); this.mvK.visible = false;
      k.bD.hombro.rotation.x = -1.25; k.bD.codo.rotation.x = -1.0; k.cabeza.rotation.x = 0.4; k.g.updateMatrixWorld(true); this.mvK.lookAt(k.cabeza.getWorldPosition(new THREE.Vector3()));
      this.mvK.userData.pantalla('pedidoCamarero', { mesa: 2, lineas: [['1 × Café con leche', 'bebida'], ['1 × Tostada con tomate', 'comida']], resumen: 'ahora · 2 productos · 3,80 €', confirmado: t > c.momento - 0.2 }); }
    else if (entre(t, c.cuarenta - 0.12, c.y - 0.1)) { const kk = prog(t, c.cuarenta - 0.12, c.mesa3 - 0.25); k.g.position.set(lerp(0.4, 2.65, kk), 0, lerp(-2.4, -0.62, kk)); k.bandeja.visible = t < c.mesa3 - 0.05; this.tazaBand.visible = true;
      if (kk < 1) { k.g.rotation.y = Math.atan2(2.25, 1.78); k.andar(t * 2.4, 1); } else { k.g.rotation.y = Math.PI / 2; k.respirar(t, 2); k.bD.hombro.rotation.x = -1.0; k.hablar(t, 0.5); } }
    else k.g.visible = false;
    this.tazaMesa.visible = this.tostMesa.visible = t > c.mesa3 - 0.05; this.tazaMesa.userData.actualizar(t, 1); this.tazaBand.userData.actualizar(t, 1);
    // cafetera llenando la taza
    const llenado = prog(t, c.momento - 0.2, c.cuarenta - 0.2); this.tazaBarra.visible = entre(t, c.llega, c.cuarenta); this.tazaBarra.userData.actualizar(t, llenado); this.chorro.visible = entre(t, c.momento - 0.2, c.cuarenta - 0.25);
    yo.cabeza.rotation.y = mira ? clamp(Math.atan2(mira.x - yo.g.position.x, mira.z - yo.g.position.z), -1.2, 1.2) * 0.8 : Math.sin(t * 0.6) * 0.15;
    // paseantes a cámara rápida (solo mientras espera)
    this.paseantes.forEach((m, i) => { m.reset(); m.g.visible = rapido; if (!rapido) return; const f = ((t * 0.55 + i * 0.37) % 1); const z = [1.9, -1.8, 2.6][i], dir = i % 2 ? -1 : 1;
      m.g.position.set(lerp(-5.5, 5.5, dir > 0 ? f : 1 - f), 0, z); m.g.rotation.y = dir * Math.PI / 2; m.andar(t * 3.2, 1); });
    // reloj de pared
    const ang = this.t1(t) / 60 * Math.PI * 2 / 12; this.minutos.rotation.z = -ang * 12; this.horas.rotation.z = -ang - 1.2;
    // araña
    yo.g.updateMatrixWorld(true); const pm = yo.bD.mano.getWorldPosition(new THREE.Vector3());
    this.arana.visible = t > c.y - 0.1; this.arana.position.copy(pm); this.arana.position.y += 0.02 - Math.max(0, 1 - prog(t, c.y - 0.1, c.sigue + 0.3)) * 0.4; this.arana.rotation.y = t * 0.8;
    // chica: toca la tarjeta y pide
    ella.reset(); ella.respirar(t, 3); ella.g.visible = !entre(t, c.cafe2 - 0.15, c.llega - 0.1); let movilVis = false;
    if (entre(t, c.toca - 0.3, c.llega)) { movilVis = true; ella.bD.hombro.rotation.x = -1.2; ella.bD.codo.rotation.x = -0.5; ella.cabeza.rotation.x = 0.3; }
    if (t > c.mesa3) { ella.hablar(t, 0.5); ella.bD.hombro.rotation.x = -1.0; ella.bD.codo.rotation.x = -1.0; ella.cabeza.rotation.x = -0.1; }
    this.mv2.visible = movilVis;
    if (movilVis) { const kk = prog(t, c.toca - 0.2, c.movil + 0.05); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv2.position.copy(lejos).lerp(this.ph, kk); this.mv2.lookAt(this.mv2.position.clone().add(this.nrm));
      const sel = t > c.tostada + 0.1 ? 2 : t > c.cafe2 + 0.3 ? 1 : 0; this.mv2.userData.pantalla(t > c.movil + 0.25 ? 'cartaDesayuno' : 'bloqueo', t > c.movil + 0.25 ? { mesa: 2, sel, enviado: t > c.pedido + 0.1 } : { hora: '08:47' }); }
    this.on.userData.actualizar(t, movilVis && entre(t, c.movil - 0.05, c.cafe2) ? 1 : 0, this.mv2.getWorldPosition(new THREE.Vector3()), this.cen);
    // pantallas barra/cocina
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.llega ? { nuevo: true, mesa: 2, detalle: '1 × Café con leche', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.llega ? { nuevo: true, mesa: 2, detalle: '1 × Tostada con tomate', estado: 'NUEVO', pulso } : { nuevo: false });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    this.desenfoque = camara2(t, this.tomas); if (t > c.fin - 0.3) this.desenfoque = Math.max(this.desenfoque, 14 * prog(t, c.fin - 0.3, c.fin));
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.cinco, c.diez, c.mesa3]) { const d = t - g; if (d >= 0 && d < 0.3) temblor = Math.max(temblor, (1 - d / 0.3) * 14); }
    let zoom = 1; for (const g of [c.cinco, c.diez]) { const d = t - g; if (d >= 0 && d < 0.4) zoom = Math.max(zoom, 1 + 0.08 * (1 - d / 0.4)); } return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos();
    const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const dos = t >= c.mesa2 - 0.1, X1 = dos ? lerp(W / 2, 278, prog(t, c.mesa2 - 0.1, c.mesa2 + 0.2)) : W / 2;
    const golpe = [c.cinco, c.diez].some(g => entre(t, g, g + 0.3)) ? 1.12 : 1;
    cronoPanel(X1, 'MESA 1 · ESPERANDO', mmss(this.t1(t)), '#ff4d5e', golpe * (dos ? lerp(1, 0.9, prog(t, c.mesa2 - 0.1, c.mesa2 + 0.2)) : 1));
    if (dos) { const parado = t >= c.mesa3; cronoPanel(W - 278, parado ? 'MESA 2 · SERVIDA' : 'MESA 2 · CON TARJETA', mmss(this.t2(t)), '#3ddc84', entra(t, c.mesa2 - 0.1) * 0.9 * (parado && t - c.mesa3 < 0.3 ? 1.12 : 1), parado); }
    gancho(['¿CUÁNTO TARDA UN BAR', 'EN PONERTE UN CAFÉ?'], 1 - prog(t, 2.2, 2.45));
    if (entre(t, c.toca, c.y - 0.1)) { const grande = t >= c.cta - 0.05; pildora('Comenta CAFÉ', W / 2, grande ? 1560 : 1660, grande ? entra(t, c.cta - 0.05) * 1.3 : entra(t, c.toca), { icono: 'check', tono: 'marca', tam: 54 }); }
  },
};

// ---------- El señor de la mano, parte 2: chiringuito en agosto a mediodía (mismo personaje que «crono») ----------
function tintoVerano() {
  const g = new THREE.Group(); const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.15, 18), new THREE.MeshStandardMaterial({ color: '#b8243a', roughness: 0.15, emissive: '#3a0410', emissiveIntensity: 0.4 })); vaso.position.y = 0.075; g.add(vaso);
  const limon = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 16), matJ('#f5d83a', 0.5)); limon.position.set(0, 0.155, 0); limon.rotation.z = 0.3; g.add(limon);
  for (let i = 0; i < 3; i++) { const h = caja(0.03, 0.03, 0.03, '#e6f4ff', 0.006); h.position.set(Math.cos(i * 2) * 0.015, 0.14, Math.sin(i * 2) * 0.015); h.rotation.set(i, i * 2, 0); g.add(h); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}
function espetos() {
  const g = new THREE.Group(); const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.014, 28), matJ('#ffffff', 0.3)); plato.position.y = 0.007; g.add(plato);
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.13, 6, 10), matJ('#8fa3b8', 0.35)); s.rotation.z = Math.PI / 2; s.scale.set(1, 1, 0.7); s.position.set(0, 0.035, -0.05 + i * 0.05); g.add(s);
    const lomo = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.12, 4, 8), matJ('#4a5a6e', 0.4)); lomo.rotation.z = Math.PI / 2; lomo.position.set(0, 0.052, -0.05 + i * 0.05); g.add(lomo); }
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.24, 6), matJ('#d9b77a', 0.8)); palo.rotation.x = Math.PI / 2; palo.position.set(0.03, 0.04, 0); g.add(palo);
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}
function gaviota() {
  const g = new THREE.Group(); const blanco = matJ('#ffffff', 0.6), gris = matJ('#9aa3ad', 0.6);
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), blanco); cuerpo.scale.set(0.8, 0.8, 1.5); g.add(cuerpo);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), blanco); cabeza.position.set(0, 0.07, 0.12); g.add(cabeza);
  const pico = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.06, 8), matJ('#f2b233', 0.5)); pico.rotation.x = Math.PI / 2; pico.position.set(0, 0.065, 0.19); g.add(pico);
  [-1, 1].forEach(s => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), matJ('#111111', 0.3)); o.position.set(0.035 * s, 0.085, 0.15); g.add(o); });
  const alas = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(0.05 * s, 0.03, 0); const a = caja(0.26, 0.015, 0.12, '#9aa3ad', 0.006); a.material = gris; a.position.x = 0.13 * s; piv.add(a); g.add(piv); return piv; });
  const cola = caja(0.08, 0.01, 0.08, '#2a2a2a', 0.004); cola.position.set(0, 0.02, -0.15); g.add(cola);
  g.userData.aletear = (t, k) => alas.forEach((p, i) => (p.rotation.z = (i ? -1 : 1) * (k ? Math.sin(t * 28) * 0.9 : -0.15)));
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}
V['mano2'] = { ...comunCapa, estilo: 'mediodia',
  async montar() {
    await V['chiringuito'].montar.call(this);
    ['chiringuito', 'agosto', 'mano', 'cuarenta', 'grados', 'camarero', 'gamba', 'rojo', 'sombrilla', 'tarjeta', 'tintos', 'espetos', 'minuto', 'mesa'].forEach(w => CLAVES.add(w));
    // mediodía de agosto: cielo azul intenso, sol alto y blanco
    const cielo = document.createElement('canvas'); cielo.width = 8; cielo.height = 256; const cx = cielo.getContext('2d'); const gr = cx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#1f6fd6'); gr.addColorStop(0.55, '#5fb0f0'); gr.addColorStop(1, '#d8f1ff'); cx.fillStyle = gr; cx.fillRect(0, 0, 8, 256);
    const tc = new THREE.CanvasTexture(cielo); tc.colorSpace = THREE.SRGBColorSpace; scene.background = tc; scene.fog = new THREE.Fog('#cfeaff', 40, 120);
    const dirs = []; scene.traverse(o => { if (o.isDirectionalLight) dirs.push(o); }); this.sol = dirs[0]; this.sol.color.set('#fff8ea'); this.sol.intensity = 3.1; dirs.slice(1).forEach(l => (l.intensity = 0.25));
    hemi.color.set('#ffffff'); hemi.groundColor.set('#e0c08a'); hemi.intensity = 1.6; renderer.toneMappingExposure = 1.08;
    this.M.traverse(o => { if (o.isMesh && o.geometry.type === 'CircleGeometry' && o.material.fog === false) o.visible = false; });
    this.bombillas.forEach(b => (b.visible = false));
    // fuera lo del vídeo anterior: pareja de la mesa 0, su pedido, su tarjeta y el móvil del camarero
    [this.A, this.B].forEach(m => (m.g.visible = false)); this.gente = this.gente.filter(m => m.g.visible);
    [...this.canasMesa, this.bravasMesa, ...this.canasBarra, this.bravasBarra, this.tj, this.mvC, this.halo, this.aro].forEach(o => (o.visible = false));
    // el señor de la mano (mismo que en «crono»), en la mesa sin sombrilla
    const yo = this.yo = muneco({ camisa: '#ffffff', chaleco: '#34405e', pantalon: '#34405e', pelo: '#5a4a3a', peinado: 'corto', piel: '#f0c29b' }); yo.sentar(); yo.g.position.set(0.8, 0, 1.48); this.M.add(yo.g);
    const corbata = caja(0.06, 0.24, 0.02, '#c0263a', 0.01); corbata.position.set(0, 1.2, 0.19); yo.raiz.add(corbata);
    this.pielYo = []; yo.g.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHexString() === 'f0c29b') this.pielYo.push(o.material); });
    // la de la sombrilla de al lado (mesa 2) con su tarjeta MENÚ
    const m2 = this.mesas[2].position; this.ella = this.gente.find(g => Math.abs(g.g.position.x - m2.x) < 0.01 && g.g.position.z < m2.z);
    const tj = this.tj2 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(m2.x + 0.22, 0.795, m2.z - 0.28); tj.rotation.y = Math.PI - 0.3; this.M.add(tj);
    this.M.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3));
    this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0)); this.mv.scale.setScalar(0.38);
    // pedido: tintos y espetos (bandeja, plancha y mesa)
    this.bandeja.children.slice(1).forEach(o => (o.visible = false));
    const t1 = tintoVerano(); t1.position.set(-0.09, 0.012, 0.03); const t2 = tintoVerano(); t2.position.set(0.08, 0.012, -0.04); const e1 = espetos(); e1.scale.setScalar(0.7); e1.position.set(0.02, 0.012, 0.12); this.bandeja.add(t1, t2, e1);
    this.pedMesa = [tintoVerano(), tintoVerano(), espetos()]; [[m2.x - 0.2, m2.z - 0.12], [m2.x + 0.05, m2.z + 0.1], [m2.x - 0.05, m2.z + 0.2]].forEach(([x, z], i) => { this.pedMesa[i].position.set(x, 0.795, z); this.M.add(this.pedMesa[i]); });
    this.espPlancha = espetos(); this.espPlancha.scale.setScalar(1.3); this.espPlancha.position.set(5.3, 1.04, -4.0); this.M.add(this.espPlancha);
    this.humo = [0, 1, 2, 3].map(() => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false })); this.M.add(v); return v; });
    this.gav = gaviota(); this.M.add(this.gav);
    // paseantes por la arena a cámara rápida
    this.paseantes = [{ camisa: '#ff5e7a', pelo: '#2a1a12' }, { camisa: '#2bb3c9', pelo: '#7a3d1d', peinado: 'largo' }, { camisa: '#ffd23a', pelo: '#111111' }].map((o, i) => { const m = muneco({ pantalon: '#2b2f3a', piel: ['#f0c29a', '#e9b48c', '#c98d63'][i], ...o }); this.M.add(m.g); return m; });
    const c = this.c = { parte: cue('parte'), chiringuito: cue('chiringuito'), agosto: cue('agosto'), levanta: cue('levanta'), cuarenta: cue('cuarenta'), pasa: cue('pasa'), rojo: cue('rojo'), gamba: cue('gamba'), sombrilla: cue('sombrilla'),
      toca: cue('toca'), tarjeta: cue('tarjeta'), tintos: cue('tintos'), espetos: cue('espetos'), minuto: cue('minuto'), mesa: cue('mesa'), y: cue('y', 3), sigue: cue('sigue'), levantada: cue('levantada') };
    duracion = palabras[palabras.length - 1].fin + 0.12; c.fin = duracion;
    const yoP = [0.8, 1.35, 1.48], mano = [1.05, 1.75, 1.55], P = this.ph, n = this.nrm, cen = this.cen, fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]];
    const T = (a, de, a2, mira, mira2, fov = 44, barrido = 0.18) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    this.tomas = [
      T(0, [2.6, 1.7, 5.2], [1.35, 1.5, 3.4], yoP, [0.85, 1.45, 1.48], 46, 0),
      T(c.chiringuito - 0.15, [-4.5, 7.0, 9.0], [3.5, 6.0, 8.0], [0.5, 0.8, -0.5], [0.8, 0.8, 0.5], 50),
      T(c.levanta - 0.1, [1.6, 0.95, 2.9], [1.3, 1.05, 2.55], [0.95, 1.5, 1.5], mano, 50),
      T(c.cuarenta - 0.1, [1.7, 1.5, 2.7], [-0.1, 1.5, 2.7], yoP, yoP, 40),
      T(c.pasa - 0.1, [-1.5, 1.4, 3.8], [2.8, 1.4, 3.8], [-1.8, 1.1, 0.6], [3.2, 1.1, 0.6], 46),
      T(c.rojo - 0.1, [1.5, 1.45, 3.0], [1.0, 1.38, 2.35], yoP, yoP, 38),
      T(c.sombrilla - 0.1, [5.8, 1.8, 5.6], [4.9, 1.5, 4.6], [4.0, 1.1, 3.0], [4.0, 1.15, 2.9], 46, 0.22),
      T(c.toca - 0.1, fr(cen, [0.75, 0.45, -0.95]), fr(cen, [0.45, 0.3, -0.7]), cen.toArray(), cen.toArray(), 42),
      T(c.tintos - 0.12, fr(P, [n.x * 0.62 + 0.15, 0.16, n.z * 0.62]), fr(P, [n.x * 0.5, 0.1, n.z * 0.5 - 0.08]), P.toArray(), P.toArray(), 38),
      T(c.espetos - 0.1, [5.0, 1.95, -1.5], [5.05, 1.78, -1.95], [5.3, 1.05, -4.0], [5.3, 1.05, -4.0], 40),
      T(c.minuto - 0.12, [6.2, 1.7, 1.0], [5.9, 1.6, 1.4], [4.3, 1.2, 2.2], [4.7, 1.1, 2.9], 48),
      T(c.mesa - 0.1, [2.6, 1.75, 3.9], [2.95, 1.55, 3.7], [4.0, 0.85, 3.3], [4.0, 0.85, 3.3], 40),
      T(c.y - 0.1, [-0.8, 1.7, 4.0], [0.3, 1.5, 3.0], yoP, yoP, 44, 0.22),
      T(c.sigue - 0.1, [1.7, 1.3, 2.9], [1.25, 1.5, 2.4], yoP, mano, 44),
    ];
    efectos = [['whoosh', c.chiringuito - 0.2], ['whoosh', c.levanta - 0.15], ['whoosh', c.cuarenta - 0.15], ['hit', c.cuarenta], ['whoosh', c.pasa - 0.15], ['whoosh', c.rojo - 0.15], ['pop', c.gamba],
      ['whoosh', c.sombrilla - 0.15], ['whoosh', c.toca - 0.15], ['tap', c.tarjeta + 0.05], ['ding', c.tarjeta + 0.3], ['whoosh', c.tintos - 0.15], ['tick', c.tintos + 0.2], ['tick', c.espetos], ['whoosh', c.espetos - 0.15], ['buzz', c.espetos + 0.1],
      ['whoosh', c.minuto - 0.15], ['whoosh', c.mesa - 0.15], ['ding', c.mesa], ['pop', c.mesa + 0.05], ['whoosh', c.y - 0.15], ['whoosh', c.sigue - 0.15], ['pop', c.sigue + 0.35], ['whoosh', c.fin - 0.3]];
    for (let s = 0.25; s < c.sombrilla; s += 0.5) efectos.push(['tick', s]);
    this.musica = 'guitarra_bar'; this.volMusica = 0.4;
  },
  t1(t) { return t * 150; },
  t2(t) { const c = this.c; return clamp((t - c.sombrilla) / (c.mesa - c.sombrilla)) * 60; },
  actualizar(t) {
    const c = this.c, yo = this.yo, k = this.cam1, rapido = t < c.sombrilla;
    // mar, sol que se mueve (pasa el tiempo)
    const pos = this.mar.geometry.attributes.position, b = this.marBase; for (let i = 0; i < pos.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], tt = t * (rapido ? 3 : 1); pos.array[i * 3 + 2] = 0.18 * Math.sin(x * 0.25 + tt * 1.3) + 0.12 * Math.sin(y * 0.45 + tt * 0.9) + 0.06 * Math.sin((x + y) * 0.9 + tt * 2.1); } pos.needsUpdate = true;
    const a = 1.2 + this.t1(t) * 0.0008; this.sol.position.set(Math.cos(a) * 7, 12, Math.sin(a) * 7);
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t * (rapido ? 3 : 1), i); if (Math.sin(t * (rapido ? 4 : 1.2) + i * 2) > 0.3) g.hablar(t * (rapido ? 2 : 1) + i); });
    this.barman.reset(); this.barman.respirar(t, 5); this.cocinero.reset(); this.cocinero.respirar(t, 6); this.cocinero.g.position.x = entre(t, c.espetos - 0.2, c.minuto) ? 6.25 : 5.6;
    // el señor: mano arriba siempre, cada vez más rojo
    yo.reset(); yo.respirar(t, 1); const canso = Math.max(0, Math.sin(t * 1.1)) * 0.22; yo.bD.hombro.rotation.x = -2.85 + canso; yo.bD.hombro.rotation.z = -0.15; yo.bD.codo.rotation.x = -0.1 - canso * 0.6;
    yo.cejas.forEach((ce, s) => { ce.rotation.z = (s ? -1 : 1) * 0.25; });
    const rojo = prog(t, c.levanta, c.gamba + 0.2); const col = new THREE.Color('#f0c29b').lerp(new THREE.Color('#ef5a43'), rojo); this.pielYo.forEach(m => m.color.copy(col));
    let mira = null;
    // camarero: pasa de largo y luego sirve la sombrilla 3
    k.reset(); k.g.visible = true; this.bandeja.visible = false;
    if (entre(t, c.pasa - 0.15, c.rojo - 0.1)) { const kk = (t - c.pasa + 0.15) / (c.rojo - c.pasa + 0.05); k.g.position.set(lerp(-3.0, 4.2, kk), 0.18, 0.6); k.g.rotation.y = Math.PI / 2; k.andar(t * 2.6, 1); this.bandeja.visible = true; mira = k.g.position; }
    else if (entre(t, c.minuto - 0.12, c.y - 0.1)) { const m2 = this.mesas[2].position; const kk = prog(t, c.minuto - 0.12, c.mesa - 0.25); k.g.position.set(lerp(3.7, m2.x + 0.75, kk), 0, lerp(1.5, m2.z - 0.5, kk)); this.bandeja.visible = t < c.mesa - 0.05;
      if (kk < 1) { k.g.rotation.y = Math.atan2(m2.x + 0.75 - 3.7, m2.z - 0.5 - 1.5); k.andar(t * 2.4, 1); } else { k.g.rotation.y = Math.atan2(-0.75, 0.5); k.respirar(t, 2); k.bD.hombro.rotation.x = -1.0; k.hablar(t, 0.5); } }
    else if (t < c.minuto) { k.g.position.set(-0.5, 0.18, -2.3); k.g.rotation.y = 0; k.respirar(t, 2); }
    else k.g.visible = false;
    if (this.bandeja.visible) { k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15); }
    this.pedMesa.forEach(o => (o.visible = t > c.mesa - 0.05));
    yo.cabeza.rotation.y = mira ? clamp(Math.atan2(mira.x - yo.g.position.x, mira.z - yo.g.position.z), -1.2, 1.2) * 0.8 : Math.sin(t * 0.6) * 0.15;
    // plancha con humo
    this.espPlancha.visible = entre(t, c.tintos, c.minuto + 0.5); this.humo.forEach((v, i) => { const f = (t * 0.7 + i / 4) % 1; v.visible = this.espPlancha.visible; v.position.set(5.3 + Math.sin(t * 2 + i) * 0.08, 1.1 + f * 0.6, -4.0 + (i - 1.5) * 0.06); v.scale.setScalar(0.6 + f * 1.5); v.material.opacity = 0.3 * Math.sin(Math.PI * f); });
    // paseantes por la orilla mientras espera
    this.paseantes.forEach((m, i) => { m.reset(); m.g.visible = rapido; if (!rapido) return; const f = ((t * 0.5 + i * 0.37) % 1); const z = [5.6, 6.6, -6.4][i], dir = i % 2 ? -1 : 1;
      m.g.position.set(lerp(-8, 9, dir > 0 ? f : 1 - f), 0, z); m.g.rotation.y = dir * Math.PI / 2; m.andar(t * 3.2, 1); });
    // gaviota que se le posa en la mano al final
    yo.g.updateMatrixWorld(true); const pm = yo.bD.mano.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
    const kg = prog(t, c.y - 0.1, c.sigue + 0.2); this.gav.visible = t > c.y - 0.1; this.gav.position.copy(new THREE.Vector3(-1.5, 4.2, -1.0).lerp(pm, kg)); this.gav.rotation.y = kg < 1 ? Math.atan2(pm.x + 1.5, pm.z + 1.0) : 0.6 + Math.sin(t * 2) * 0.2; this.gav.userData.aletear(t, kg < 1);
    // la de la sombrilla: toca la tarjeta y pide
    const ella = this.ella; let movilVis = false; ella.g.visible = !entre(t, c.tintos - 0.15, c.espetos - 0.1);
    if (entre(t, c.toca - 0.3, c.espetos)) { movilVis = true; ella.bD.hombro.rotation.x = -1.2; ella.bD.codo.rotation.x = -0.5; ella.cabeza.rotation.x = 0.3; }
    if (t > c.mesa) { ella.bD.hombro.rotation.x = -1.6 - 0.3 * Math.max(0, Math.sin(t * 5)); ella.bD.codo.rotation.x = -0.6; ella.hablar(t, 0.5); }
    this.mv.visible = movilVis;
    if (movilVis) { const kk = prog(t, c.toca - 0.2, c.tarjeta + 0.05); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv.position.copy(lejos).lerp(this.ph, kk); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      const sel = t > c.espetos + 0.05 ? 2 : t > c.tintos + 0.15 ? 1 : 0;
      this.mv.userData.pantalla(t > c.tarjeta + 0.25 ? 'cartaDesayuno' : 'bloqueo', t > c.tarjeta + 0.25 ? { mesa: 3, titulo: 'Chiringuito El Faro', sub: 'a pie de playa', sel, enviado: t > c.espetos + 0.45, totales: ['', '6,00', '15,50'],
        items: [['2 × Tinto de verano', '6,00 €', ['#c2304a', '#7d1630']], ['Espetos de sardinas', '9,50 €', ['#9fb3c8', '#4a5a6e']], ['Caña', '2,50 €', ['#f6c453', '#e09a2b']], ['Agua', '1,50 €', ['#bfe6ff', '#5fb0f0']]] } : { hora: '14:20' }); }
    this.on.userData.actualizar(t, movilVis && entre(t, c.tarjeta - 0.05, c.tintos) ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.espetos + 0.1 ? { nuevo: true, mesa: 3, detalle: '2 × Tinto de verano', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.espetos + 0.1 ? { nuevo: true, mesa: 3, detalle: '1 × Espetos', estado: 'EN MARCHA', pulso } : { nuevo: false });
    this.desenfoque = camara2(t, this.tomas); if (t > c.fin - 0.3) this.desenfoque = Math.max(this.desenfoque, 14 * prog(t, c.fin - 0.3, c.fin));
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.cuarenta, c.gamba, c.mesa]) { const d = t - g; if (d >= 0 && d < 0.3) temblor = Math.max(temblor, (1 - d / 0.3) * 14); }
    let zoom = 1; { const d = t - c.cuarenta; if (d >= 0 && d < 0.4) zoom = 1 + 0.08 * (1 - d / 0.4); } return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos();
    const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    pildora('EL SEÑOR DE LA MANO · PARTE 2', W / 2, 62, 1, { tono: 'oscuro', tam: 26 });
    const dos = t >= c.sombrilla - 0.1, X1 = dos ? lerp(W / 2, 278, prog(t, c.sombrilla - 0.1, c.sombrilla + 0.2)) : W / 2;
    cronoPanel(X1, 'SEÑOR · ESPERANDO', mmss(this.t1(t)), '#ff4d5e', (entre(t, c.cuarenta, c.cuarenta + 0.3) ? 1.12 : 1) * (dos ? lerp(1, 0.9, prog(t, c.sombrilla - 0.1, c.sombrilla + 0.2)) : 1));
    if (dos) { const parado = t >= c.mesa; cronoPanel(W - 278, parado ? 'SOMBRILLA 3 · SERVIDA' : 'SOMBRILLA 3 · TARJETA', mmss(this.t2(t)), '#3ddc84', entra(t, c.sombrilla - 0.1) * 0.9 * (parado && t - c.mesa < 0.3 ? 1.12 : 1), parado); }
    gancho(['¿CUÁNTO TARDA UN', 'CHIRINGUITO EN AGOSTO?'], 1 - prog(t, 2.1, 2.35));
    if (entre(t, c.cuarenta, c.toca - 0.1)) pildora('¿Lo máximo que has esperado tú?', W / 2, 1640, entra(t, c.cuarenta), { icono: 'reloj', tono: 'marca', tam: 46 });
    if (entre(t, c.minuto, c.y - 0.1)) pildora('Etiqueta al que siempre levanta la mano', W / 2, 1640, entra(t, c.minuto), { icono: 'mano', tono: 'oscuro', tam: 40 });
  },
};

// ---------- POV del dueño: ve cómo las mesas se cansan de esperar y se van (bar de tapas moderno de noche) ----------
V['dueno'] = { ...comunCapa, estilo: 'moderno',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['dueno', 'sabado', 'cuatro', 'seis', 'sesenta', 'euros', 'puerta', 'tarjeta', 'mesa', 'mesas', 'cero', 'llega'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#0d1114'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#ffe9d0'); hemi.groundColor.set('#3a2a22'); hemi.intensity = 1.35;
    const sol = new THREE.DirectionalLight('#ffd7a8', 0.9); sol.position.set(3, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.22; scene.add(cam); const luzPuerta = new THREE.PointLight('#ffd7a8', 9, 7, 1.4); luzPuerta.position.set(1.6, 2.9, 2.6); scene.add(luzPuerta); cam.rotation.order = 'YXZ';
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'moderno' }); Object.assign(this, r);
    r.mesas[0].gente = [0, 1]; r.placa.visible = false; r.tj.visible = false; r.mundo.children.forEach(o => { if (o.position.distanceTo(new THREE.Vector3(-2.4, 1.13, -5.35)) < 0.05) o.visible = false; }); r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const pers = (idx, a) => { const m = r.mesas[idx]; return this.gente.find(g => Math.abs(g.g.position.x - m.x) < 0.01 && (a ? g.g.position.z > m.z : g.g.position.z < m.z)); };
    // las dos mesas que se van: mesa 4 (derecha) y mesa 6 (izquierda)
    this.se = [[pers(4, 0), pers(4, 1)], [pers(3, 0), pers(3, 1)]]; this.asiento = new Map(); this.se.flat().forEach(m => this.asiento.set(m, [m.g.position.x, m.g.position.z, m.g.rotation.y]));
    this.cliente2 = pers(2, 1);
    // tarjetas MENÚ en todas las mesas (aparecen al ponerlas)
    this.cartas = r.mesas.map(m => { const tj = tarjetaMenu(); tj.position.set(m.x + 0.28, 0.79, m.z + 0.1); tj.rotation.y = 0.3; tj.scale.setScalar(0.3); r.mundo.add(tj); return tj; });
    r.mundo.updateMatrixWorld(true); this.cen = this.cartas.map(tj => tj.userData.centro().clone());
    this.servido = []; [0, 1, 2, 3, 4, 5].forEach(i => { const m = r.mesas[i]; for (let j = 0; j < 2; j++) { const c = cana(); c.position.set(m.x - 0.18 + j * 0.2, 0.79, m.z - 0.05 + j * 0.08); r.mundo.add(c); this.servido.push(c); } });
    // manos del dueño: móvil (derecha) y tarjeta (izquierda)
    this.mv = movil('#20232c'); const h = manosPOV(cam, this.mv, { manga: '#2b2f3a', piel: '#e3a87f' }); this.D = h.D; this.I = h.I; this.colocarBrazo = h.colocarBrazo; this.I.visible = false;
    this.tjMano = tarjetaMenu(); this.tjMano.scale.setScalar(0.42); this.tjMano.traverse(m => { if (m.isMesh) m.castShadow = false; }); cam.add(this.tjMano);
    this.mv2 = movil(); this.mv2.scale.setScalar(0.38); this.mv2.visible = false; r.mundo.add(this.mv2); this.on = ondas();
    const c = this.c = { dueno: cue('dueno'), sabado: cue('sabado'), cuatro: cue('cuatro'), cansa: cue('cansa'), va: cue('va'), seis: cue('seis'), igual: cue('igual'), sesenta: cue('sesenta'), puerta: cue('puerta'),
      pongo: cue('pongo'), tarjeta: cue('tarjeta'), cada: cue('cada', 2), piden: cue('piden'), llega: cue('llega'), aqui: cue('aqui'), mesas: cue('mesas'), cero: cue('cero') };
    duracion = palabras[palabras.length - 1].fin + 0.15; c.fin = duracion;
    this.ojo = new THREE.Vector3(-3.45, 1.62, -6.0);
    const ph = this.cen[2].clone().add(new THREE.Vector3(0.03, 0.03, 0.06));
    const tc = (v, a, b = 0, lado = 1) => ({ a, barrido: b, de: [v.x + 1.0 * lado, v.y + 0.55, v.z + 1.2], a2: [v.x + 0.78 * lado, v.y + 0.42, v.z + 0.95], mira: [v.x - 0.12 * lado, v.y - 0.05, v.z], mira2: [v.x - 0.12 * lado, v.y - 0.05, v.z], fov: 40 });
    this.tomas = {
      B: [{ a: c.cuatro - 0.1, barrido: 0, de: [2.1, 1.55, 1.7], a2: [2.45, 1.5, 1.35], mira: [3.4, 1.25, -0.2], mira2: [3.4, 1.3, -0.2], fov: 44 }],
      C: [{ a: c.cansa - 0.05, barrido: 0, de: [3.7, 1.95, -1.9], a2: [3.0, 1.85, -0.7], mira: [3.0, 1.15, 1.0], mira2: [1.7, 1.2, 3.6], fov: 52 }],
      E: [{ a: c.sesenta - 0.1, barrido: 0, de: [-0.3, 1.6, 0.9], a2: [0.2, 1.5, 1.7], mira: [1.3, 1.2, 3.4], mira2: [1.6, 1.25, 3.9], fov: 50 }],
      G: [tc(this.cen[4], c.tarjeta - 0.08, 0, 1), (v => ({ a: c.cada - 0.08, barrido: 0.14, de: [v.x + 1.05, v.y + 0.5, v.z + 0.25], a2: [v.x + 0.8, v.y + 0.4, v.z + 0.2], mira: [v.x, v.y - 0.05, v.z], mira2: [v.x, v.y - 0.05, v.z], fov: 40 }))(this.cen[3])],
      H: [{ a: c.piden - 0.1, barrido: 0, de: [ph.x + 0.25, ph.y + 0.3, ph.z + 0.8], a2: [ph.x + 0.15, ph.y + 0.2, ph.z + 0.6], mira: ph.toArray(), mira2: ph.toArray(), fov: 38 }],
    };
    this.obj = { m4: new THREE.Vector3(3.4, 1.1, -0.2), m6: new THREE.Vector3(-3.6, 1.1, 0.2), puerta: new THREE.Vector3(1.6, 1.3, 3.8), sala: new THREE.Vector3(0.2, 0.95, 0.4) };
    efectos = [['whoosh', c.cuatro - 0.15], ['whoosh', c.va - 0.15], ['pop', c.va + 0.3], ['whoosh', c.seis - 0.15], ['pop', c.seis + 0.5], ['whoosh', c.sesenta - 0.15], ['hit', c.sesenta], ['whoosh', c.pongo - 0.15],
      ['whoosh', c.tarjeta - 0.12], ['pop', c.tarjeta], ['whoosh', c.cada - 0.12], ['pop', c.cada], ['whoosh', c.piden - 0.15], ['tap', c.piden + 0.15], ['whoosh', c.llega - 0.15], ['buzz', c.llega + 0.05], ['ding', c.llega + 0.1],
      ['whoosh', c.mesas - 0.15], ['hit', c.cero], ['whoosh', c.fin - 0.3]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.4;
  },
  seg(t) { const c = this.c; return t < c.cuatro - 0.1 ? 'A' : t < c.cansa - 0.05 ? 'B' : t < c.seis - 0.1 ? 'C' : t < c.sesenta - 0.1 ? 'D' : t < c.pongo - 0.1 ? 'E' : t < c.tarjeta - 0.08 ? 'F' : t < c.piden - 0.1 ? 'G' : t < c.llega - 0.1 ? 'H' : t < c.mesas - 0.1 ? 'I' : 'J'; },
  mirar(v) { const E = this.ojo, dx = v.x - E.x, dy = v.y - E.y, dz = v.z - E.z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; },
  perdido(t) { const c = this.c; return t >= c.sesenta ? 60 : t >= c.seis + 0.5 ? 40 : t >= c.va + 0.3 ? 20 : 0; },
  actualizar(t) {
    const c = this.c, s = this.seg(t), caos = t < c.pongo;
    // gente
    this.gente.forEach((p, i) => { if (this.asiento.has(p)) return; p.reset(); p.respirar(t, p.g.position.x); if (Math.sin(t * 1.1 + i * 2) > 0.4) p.hablar(t + i, 0.5);
      if (caos && Math.sin(t * 1.6 + i * 1.9) > 0.2) { p.bD.hombro.rotation.x = -2.7; p.bD.hombro.rotation.z = -0.15 + Math.sin(t * 7 + i) * 0.2; }
      if (!caos && t > c.mesas - 0.2) { p.bD.hombro.rotation.x = -1.5 - 0.3 * Math.max(0, Math.sin(t * 5 + i)); p.bD.codo.rotation.x = -0.6; } });
    // las mesas que se van: se levantan, cruzan la sala y salen por la puerta; luego vuelven a estar ocupadas
    const salida = [[c.cansa - 0.1, c.seis + 0.2], [c.seis - 0.05, c.sesenta + 0.6]], puertaXZ = [1.6, 3.55];
    let abierta = 0;
    this.se.forEach((par, j) => par.forEach((m, k) => {
      const [x0, z0, r0] = this.asiento.get(m); const [a, b] = salida[j]; m.reset(); m.g.visible = true;
      if (t < a || t >= c.pongo) { m.sentar(); m.g.position.set(x0, 0, z0); m.g.rotation.y = r0; m.respirar(t, j * 2 + k); if (caos) { m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); m.bI.hombro.rotation.x = -1.0; m.bI.codo.rotation.x = -1.3; } return; }
      m.sentado = false; const kk = clamp((t - a - k * 0.12) / (b - a)); const fuera = [puertaXZ[0] + (k - 0.5) * 0.3, 4.8];
      const pts = [[x0 + (k ? 0 : 0) , z0], [lerp(x0, puertaXZ[0], 0.5), 2.2], [puertaXZ[0] + (k - 0.5) * 0.3, puertaXZ[1]], fuera];
      const seg = Math.min(2, Math.floor(kk * 3)), f = kk * 3 - seg; const P0 = pts[seg], P1 = pts[seg + 1];
      m.g.position.set(lerp(P0[0], P1[0], f), 0, lerp(P0[1], P1[1], f)); m.g.rotation.y = Math.atan2(P1[0] - P0[0], P1[1] - P0[1]); m.andar(t * 2.2, 1); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3));
      if (m.g.position.z > 3.0) abierta = Math.max(abierta, 1); if (kk >= 1) m.g.visible = false; }));
    this._abre = lerp(this._abre ?? 0, abierta, 0.35); if (this.puerta) this.puerta.rotation.y = -1.25 * this._abre;
    // camarero corriendo en el caos, tranquilo después
    const k = this.camarero; k.reset(); k.g.visible = true; k.bandeja.visible = true;
    if (caos) { const f = (t * 0.33) % 1, ang = f * Math.PI * 2; k.g.position.set(Math.cos(ang) * 2.2 + 0.2, 0, Math.sin(ang) * 1.6 - 1.6); k.g.rotation.y = ang + Math.PI; k.andar(t * 2.6, 1); }
    else { k.g.position.set(1.0, 0, -1.4); k.g.rotation.y = -0.6; k.respirar(t, 2); k.hablar(t, 0.3); }
    k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15);
    this.cocinero.reset(); this.cocinero.andar(t * 0.4, 0.3);
    this.servido.forEach(x => (x.visible = t > c.llega));
    // tarjetas
    this.cartas.forEach((tj, i) => { const tp = i === 4 ? c.tarjeta : i === 3 ? c.cada : c.tarjeta - 0.1; const kk = t < tp ? 0 : rebote(clamp((t - tp) / 0.35)); tj.visible = kk > 0.001; tj.scale.setScalar(0.3 * Math.max(0.001, kk)); });
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    this.pantBarra.userData.pintar('barra', t > c.llega ? { nuevo: true, mesa: 4, detalle: '2 × Caña', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.llega ? { nuevo: true, mesa: 4, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    const V0 = new THREE.Vector3();
    // ---- planos en 3.ª persona ----
    if (['B', 'C', 'E', 'G', 'H'].includes(s)) {
      this.D.visible = this.tjMano.visible = false; this.colocarBrazo();
      this.desenfoque = camara2(t, this.tomas[s]); const a0 = this.tomas[s][0].a; if (t - a0 < 0.18) this.desenfoque = Math.max(this.desenfoque, 12 * (1 - (t - a0) / 0.18));
      if (s === 'H') { const q = this.cliente2; q.bD.hombro.rotation.set(-1.35, 0, -0.1); q.bD.codo.rotation.x = -0.3;
        movilEnTarjeta({ mv: this.mv2, on: this.on }, t, this.cartas[2], c.piden + 0.15, c.piden - 0.1, c.llega, 'bloqueo', 'cartaV', { hora: '22:15', mesa: 2, sel: t > c.piden + 0.45 ? 2 : 1, enviado: t > c.piden + 0.7 }); }
      else { this.mv2.visible = false; this.on.userData.actualizar(t, 0, V0, V0); }
      return;
    }
    this.mv2.visible = false; this.on.userData.actualizar(t, 0, V0, V0);
    // ---- primera persona: el dueño detrás de la barra ----
    const O = this.obj; let [yaw, pitch] = this.mirar(O.m4), desen = 0, s0 = 0;
    if (s === 'A') { [yaw, pitch] = this.mirar(O.m4); yaw += 0.08 * (1 - prog(t, 0, 1.2)); }
    else if (s === 'D') { s0 = c.seis - 0.1; const kk = prog(t, c.seis - 0.1, c.seis + 0.15); const A = this.mirar(O.puerta), B = this.mirar(O.m6); [yaw, pitch] = [lerp(A[0], B[0], kk), lerp(A[1], B[1], kk)]; const B2 = this.mirar(O.puerta); yaw = lerp(yaw, B2[0], prog(t, c.igual, c.sesenta - 0.1) * 0.8); desen = Math.sin(Math.PI * kk) * 14; }
    else if (s === 'F') { s0 = c.pongo - 0.1; [yaw, pitch] = this.mirar(O.sala); pitch -= 0.1; }
    else if (s === 'I') { s0 = c.llega - 0.1; [yaw, pitch] = this.mirar(O.sala); pitch -= 0.15; }
    else if (s === 'J') { s0 = c.mesas - 0.1; const kk = prog(t, c.mesas, c.fin - 0.2); const A = this.mirar(O.sala), B = this.mirar(O.m4); [yaw, pitch] = [lerp(A[0], B[0], kk), lerp(A[1], B[1], kk)]; yaw += 0.08 * prog(t, c.fin - 0.3, c.fin); desen = 14 * prog(t, c.fin - 0.3, c.fin); }
    if (s0 && t - s0 < 0.18) desen = Math.max(desen, 14 * (1 - (t - s0) / 0.18));
    const amp = caos ? 2 : 1, temb = (a, b, c2) => (Math.sin(t * a) * 0.006 + Math.sin(t * b + 1) * 0.004 + Math.sin(t * c2 + 2) * 0.003) * amp;
    cam.position.copy(this.ojo).add(new THREE.Vector3(temb(1.3, 2.1, 3.7), temb(1.7, 2.9, 4.1), 0)); cam.rotation.set(pitch + temb(0.9, 1.6, 2.3), yaw + temb(0.7, 1.3, 2.9), 0); cam.up.set(0, 1, 0);
    if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true); this.desenfoque = desen;
    // tarjeta en la mano (F)
    this.tjMano.visible = s === 'F'; const kt = prog(t, c.pongo - 0.1, c.pongo + 0.25); this.tjMano.position.set(lerp(-0.12, -0.04, kt), lerp(-0.6, -0.28, kt), -0.55); this.tjMano.rotation.set(-0.05, 0.15, 0.05);
    // móvil del dueño (I)
    const oculto = new THREE.Vector3(0.24, -0.62, -0.42), vista = new THREE.Vector3(0.02, -0.055, -0.36);
    let pos = oculto.clone(); if (s === 'I') { pos = oculto.clone().lerp(vista, prog(t, c.llega - 0.1, c.llega + 0.2)); if (entre(t, c.llega, c.llega + 0.5)) pos.x += Math.sin(t * 90) * 0.003; } else if (s === 'J') pos = vista.clone().lerp(oculto, prog(t, c.mesas - 0.1, c.mesas + 0.3));
    pos.y += Math.sin(t * 2.3) * 0.004; this.D.visible = s === 'I' || s === 'J'; this.D.position.copy(pos); this.D.rotation.set(0, 0, 0); this.D.updateMatrixWorld(true); this.colocarBrazo();
    this.mv.userData.pantalla(t > c.llega - 0.05 ? 'pedidoCamarero' : 'bloqueo', t > c.llega - 0.05 ? { mesa: 4, lineas: [['2 × Caña', 'bebida'], ['1 × Patatas bravas', 'comida']], resumen: 'ahora · 3 productos · 11,50 €', confirmado: t > c.aqui + 0.4 } : { hora: '22:15' });
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.sesenta, c.cero]) { const d = t - g; if (d >= 0 && d < 0.35) temblor = Math.max(temblor, (1 - d / 0.35) * 14); }
    let zoom = 1; { const d = t - c.cero; if (d >= 0) zoom = 1 + 0.06 * (1 - clamp(d / 0.4)); } return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos(); const s = this.seg(t);
    if (t < c.cero) { const n = this.perdido(t), cambios = [c.va + 0.3, c.seis + 0.5, c.sesenta]; const ult = cambios.filter(x => t >= x).pop();
      marcador('PERDIDO ESTE SÁBADO', n ? `−${n} €` : '0 €', '#ff4d5e', ult && t - ult < 0.35 ? rebote(clamp((t - ult) / 0.35)) * 1.1 : 1); }
    else marcador('MESAS QUE SE VAN', '0', '#3ddc84', rebote(clamp((t - c.cero) / 0.35)));
    if (t < 2.35) { pildora('POV: ERES EL DUEÑO', W / 2, 470, 1 - prog(t, 2.1, 2.35), { tono: 'rojo', tam: 40 }); gancho(['¿CUÁNTO PIERDE UN BAR', 'CADA SÁBADO?'], 1 - prog(t, 2.1, 2.35)); }
    // −20 € sobre los que se van
    const etq = (txt, quien, a, b) => { if (!entre(t, a, b) || !quien.g.visible) return; const v = quien.g.position.clone(); v.y = 2.05; etiquetaPlano(txt, v, entra(t, a), 'rojo', 'recibo'); };
    if (['C', 'D'].includes(s)) { etq('−20 €', this.se[0][0], c.va + 0.3, c.seis + 0.2); etq('−20 €', this.se[1][0], c.seis + 0.5, c.sesenta); }
    if (entre(t, c.cansa, c.pongo - 0.1)) pildora('¿Te has ido de un bar por esperar?', W / 2, 1640, entra(t, c.cansa), { icono: 'reloj', tono: 'marca', tam: 44 });
    if (entre(t, c.piden, c.fin)) pildora('Mándaselo a un dueño de bar', W / 2, 1640, entra(t, c.piden), { icono: 'usuario', tono: 'oscuro', tam: 42 });
  },
};

// ---------- POV del dueño v2: historia en tres actos (sábado malo → el lunes → sábado siguiente) y la pareja vuelve ----------
PANT.pedidosLista = (x, w, h, s) => {
  x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.55)'; x.font = `600 24px ${SANS}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('VISAX · Pedidos', 34, 70);
  x.fillStyle = '#fff'; x.font = `600 50px ${SERIF}`; x.fillText(`${s.n || 0} pedidos nuevos`, 34, 150);
  const L = [['Mesa 4', '2 × Caña · 1 × Bravas'], ['Mesa 2', '2 × Caña'], ['Mesa 6', '1 × Patatas bravas'], ['Mesa 1', '2 × Tinto de verano'], ['Mesa 5', '1 × Croquetas']];
  for (let i = 0; i < Math.min(s.n || 0, 5); i++) { const k = (s.n || 0) - 1 - i; const [m, d] = L[k]; const y = 190 + i * 150, nuevo = i === 0;
    x.fillStyle = nuevo ? grad(x, 24, 0, w - 24, 0, [VX.cian, VX.azul, VX.violeta]) : 'rgba(255,255,255,0.07)'; rr(x, 24, y, w - 48, 130, 26); x.fill();
    x.fillStyle = '#fff'; x.font = `900 40px ${SANS}`; x.fillText(m, 52, y + 56); x.font = `600 28px ${SANS}`; x.fillStyle = nuevo ? '#fff' : 'rgba(255,255,255,0.65)'; x.fillText(d, 52, y + 100);
    x.textAlign = 'right'; x.font = `800 24px ${SANS}`; x.fillStyle = nuevo ? VX.amarillo : 'rgba(255,255,255,0.4)'; x.fillText(nuevo ? 'AHORA' : 'hace 1 min', w - 52, y + 56); x.textAlign = 'left'; }
};
V['dueno2'] = { ...V['dueno'],
  async montar() {
    await V['dueno'].montar.call(this);
    ['bar', 'lleno', 'veinte', 'lunes', 'siguiente', 'pareja', 'vuelto'].forEach(w => CLAVES.add(w));
    const r = this; r.cocineroBase = this.cocinero.g.position.clone();
    // el dueño como personaje (se ve en los planos de fuera)
    const d = this.duenoM = muneco({ camisa: '#2b2f3a', pantalon: '#1d1b22', pelo: '#3a2418', peinado: 'corto', piel: '#e3a87f' }); this.mundo.add(d.g);
    const c = this.c = { bar: cue('bar'), lleno: cue('lleno'), pero: cue('pero'), cuatro: cue('cuatro'), veinte: cue('veinte'), esperando: cue('esperando'), va: cue('va'), seis: cue('seis'), igual: cue('igual'), sesenta: cue('sesenta'), puerta: cue('puerta'), noche: cue('noche'),
      lunes: cue('lunes'), pongo: cue('pongo'), tarjeta: cue('tarjeta'), cada: cue('cada'), sab2: cue('sabado', 2), tocan: cue('tocan'), piden: cue('piden'), llega: cue('llega'), aqui: cue('aqui'), mesas: cue('mesas'), cero: cue('cero'), pareja: cue('pareja'), vuelto: cue('vuelto') };
    duracion = palabras[palabras.length - 1].fin + 0.35; c.fin = duracion;
    c.L = c.lunes - 0.12; c.S2 = c.sab2 - 0.12;
    const ph = this.cen[2].clone().add(new THREE.Vector3(0.03, 0.03, 0.06));
    const T = (a, de, a2, mira, mira2, fov = 46, barrido = 0) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    this.tomas = {
      A2: [T(c.lleno - 0.12, [4.8, 3.0, 3.4], [2.2, 3.05, 3.6], [0.0, 0.7, -2.0], [-1.5, 0.7, -2.6], 56)],
      B: [T(c.pero - 0.1, [1.9, 1.6, 0.9], [4.6, 1.55, 1.1], [3.4, 1.2, -0.2], [3.4, 1.25, -0.2], 44)],
      B2: [T(c.veinte - 0.1, [4.45, 1.5, 0.3], [4.15, 1.42, 0.05], [3.4, 1.28, -0.55], [3.4, 1.3, -0.6], 40)],
      C: [T(c.va - 0.15, [3.7, 1.95, -1.9], [3.0, 1.85, -0.7], [3.0, 1.15, 1.0], [1.7, 1.2, 3.6], 52)],
      E: [T(c.sesenta - 0.1, [-0.3, 1.6, 0.9], [0.2, 1.5, 1.7], [1.3, 1.2, 3.4], [1.6, 1.25, 3.9], 50)],
      E2: [T(c.noche - 0.15, [-3.0, 1.75, -4.4], [-3.25, 1.65, -4.95], [-3.45, 1.4, -6.0], [-3.45, 1.4, -6.0], 42)],
      F: [T(c.L, [-4.2, 2.3, 1.6], [3.4, 2.3, 1.6], [-3.6, 0.9, -1.8], [3.8, 0.9, -1.8], 50)],
      F2: [T(c.cada - 0.1, [5.2, 3.0, 3.3], [3.0, 3.05, 3.6], [-0.5, 0.5, -2.0], [-0.8, 0.5, -2.2], 58)],
      G: [T(c.S2, [1.6, 2.2, 3.6], [0.2, 2.9, 1.6], [-1.0, 1.0, -2.5], [-1.6, 1.0, -3.0], 54)],
      H: [T(c.tocan - 0.1, [ph.x + 0.35, ph.y + 0.35, ph.z + 0.95], [ph.x + 0.15, ph.y + 0.22, ph.z + 0.65], ph.toArray(), ph.toArray(), 40)],
      H2: [T(c.piden - 0.1, [ph.x + 0.1, ph.y + 0.06, ph.z + 0.48], [ph.x + 0.04, ph.y + 0.04, ph.z + 0.38], ph.toArray(), ph.toArray(), 36)],
      K: [T(c.pareja - 0.12, [3.7, 1.85, -0.7], [3.25, 1.75, 0.15], [1.7, 1.3, 3.6], [2.2, 1.2, 2.0], 50)],
      K2: [T(c.vuelto - 0.15, [2.0, 1.7, 1.6], [4.7, 1.6, 1.3], [3.4, 1.2, -0.2], [3.4, 1.25, -0.2], 46)],
    };
    // tarjetas: el lunes aparecen al pasar el dueño (de izquierda a derecha)
    this.orden = this.mesas.map((m, i) => [m.x, i]).sort((a, b) => a[0] - b[0]);
    this.popT = []; this.orden.forEach(([x, i], k) => { this.popT[i] = lerp(c.L + 0.25, c.cada + 0.05, k / (this.orden.length - 1)); });
    efectos = [['whoosh', c.lleno - 0.15], ['whoosh', c.pero - 0.12], ['whoosh', c.veinte - 0.12], ['tick', c.veinte + 0.1], ['tick', c.veinte + 0.4], ['whoosh', c.va - 0.18], ['pop', c.va + 0.3], ['whoosh', c.seis - 0.15], ['pop', c.seis + 0.5],
      ['whoosh', c.sesenta - 0.15], ['hit', c.sesenta], ['whoosh', c.noche - 0.18], ['riser', c.L - 1.0], ['whoosh', c.L - 0.05], ...this.popT.map(t => ['pop', t]), ['whoosh', c.cada - 0.12], ['ding', c.cada + 0.3],
      ['whoosh', c.S2 - 0.05], ['whoosh', c.tocan - 0.12], ['tap', c.tocan + 0.2], ['whoosh', c.piden - 0.12], ['tick', c.piden + 0.15], ['pop', c.piden + 0.4], ['whoosh', c.llega - 0.18],
      ...[0, 1, 2, 3, 4].map(k => ['ding', c.llega + k * 0.22]), ['buzz', c.llega], ['whoosh', c.mesas - 0.12], ['hit', c.cero], ['whoosh', c.pareja - 0.15], ['whoosh', c.vuelto - 0.18], ['pop', c.vuelto + 0.3]];
  },
  seg(t) { const c = this.c; const L = [['A', 0], ['A2', c.lleno - 0.12], ['B', c.pero - 0.1], ['B2', c.veinte - 0.1], ['C', c.va - 0.15], ['D', c.seis - 0.1], ['E', c.sesenta - 0.1], ['E2', c.noche - 0.15], ['F', c.L], ['F2', c.cada - 0.1], ['G', c.S2], ['H', c.tocan - 0.1], ['H2', c.piden - 0.1], ['I', c.llega - 0.15], ['J', c.mesas - 0.1], ['K', c.pareja - 0.12], ['K2', c.vuelto - 0.15]];
    let s = 'A'; for (const [n, a] of L) if (t >= a) s = n; return s; },
  perdido(t) { const c = this.c; return t >= c.sesenta ? 60 : t >= c.seis + 0.5 ? 40 : t >= c.va + 0.3 ? 20 : 0; },
  actualizar(t) {
    const c = this.c, s = this.seg(t), fase = t < c.L ? 1 : t < c.S2 ? 2 : 3, caos = fase === 1;
    // gente: sábado 1 con manos arriba, lunes vacío, sábado 2 tranquilo
    this.gente.forEach((p, i) => { if (this.asiento.has(p)) return; p.g.visible = fase !== 2; p.reset(); p.respirar(t, p.g.position.x); if (Math.sin(t * 1.1 + i * 2) > 0.4) p.hablar(t + i, 0.5);
      if (caos && Math.sin(t * 1.6 + i * 1.9) > 0.2) { p.bD.hombro.rotation.x = -2.7; p.bD.hombro.rotation.z = -0.15 + Math.sin(t * 7 + i) * 0.2; }
      if (fase === 3 && t > c.llega) { p.bD.hombro.rotation.x = -1.5 - 0.3 * Math.max(0, Math.sin(t * 5 + i)); p.bD.codo.rotation.x = -0.6; } });
    // parejas: la 4 y la 6 se van el sábado 1; el sábado 2 la 6 está sentada y la 4 vuelve por la puerta
    const pz = [1.6, 3.55]; let abierta = 0;
    const camino = (m, k, x0, z0, kk, entrar) => { const pts = [[x0, z0], [lerp(x0, pz[0], 0.5), 2.2], [pz[0] + (k - 0.5) * 0.3, pz[1]], [pz[0] + (k - 0.5) * 0.3, 4.8]]; if (entrar) pts.reverse();
      const sg = Math.min(2, Math.floor(kk * 3)), f = kk * 3 - sg, P0 = pts[sg], P1 = pts[sg + 1]; m.sentado = false; m.g.position.set(lerp(P0[0], P1[0], f), 0, lerp(P0[1], P1[1], f)); m.g.rotation.y = Math.atan2(P1[0] - P0[0], P1[1] - P0[1]); m.andar(t * 2.2, 1);
      if (m.g.position.z > 3.0) abierta = 1; };
    const salida = [[c.va - 0.3, c.seis + 0.45], [c.seis - 0.05, c.sesenta + 0.6]];
    this.se.forEach((par, j) => par.forEach((m, k) => { const [x0, z0, r0] = this.asiento.get(m); m.reset(); m.g.visible = fase !== 2;
      const sentado = () => { m.sentar(); m.g.position.set(x0, 0, z0); m.g.rotation.y = r0; m.respirar(t, j * 2 + k); };
      if (fase === 1) { const [a, b] = salida[j]; if (t < a) { sentado(); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); m.bI.hombro.rotation.x = -1.0; m.bI.codo.rotation.x = -1.3; if (k === 0 && t > c.veinte - 0.2) { m.bI.hombro.rotation.x = -1.3; m.bI.codo.rotation.x = -1.5; m.cabeza.rotation.x = 0.35; } return; }
        const kk = clamp((t - a - k * 0.12) / (b - a)); camino(m, k, x0, z0, kk, false); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); if (kk >= 1) m.g.visible = false; return; }
      if (fase === 3) { if (j === 1 || t >= c.vuelto - 0.2) { sentado(); if (j === 0) { m.hablar(t + k, 0.6); m.bD.hombro.rotation.x = -2.4 - 0.3 * Math.sin(t * 9 + k); m.bD.hombro.rotation.z = -0.3; } return; }
        if (t < c.pareja - 0.35) { m.g.visible = false; return; } camino(m, k, x0, z0, clamp((t - c.pareja + 0.35 - k * 0.1) / (c.vuelto - c.pareja + 0.15)), true); m.hablar(t, 0.4); } }));
    this._abre = lerp(this._abre ?? 0, abierta, 0.35); if (this.puerta) this.puerta.rotation.y = -1.25 * this._abre;
    // camarero y cocinero
    const k = this.camarero; k.reset(); k.g.visible = fase !== 2; k.bandeja.visible = true;
    if (caos) { const f = (t * 0.33) % 1, ang = f * Math.PI * 2; k.g.position.set(Math.cos(ang) * 2.2 + 0.2, 0, Math.sin(ang) * 1.6 - 1.6); k.g.rotation.y = ang + Math.PI; k.andar(t * 2.6, 1); }
    else { k.g.position.set(1.0, 0, -1.4); k.g.rotation.y = -0.6; k.respirar(t, 2); k.hablar(t, 0.3); }
    k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15);
    this.cocinero.reset(); this.cocinero.andar(t * 0.4, 0.3); this.cocinero.g.visible = fase !== 2;
    this.servido.forEach(x => (x.visible = fase === 3 && t > c.llega));
    // el dueño: triste tras la barra, el lunes pone tarjetas, el sábado 2 sonríe
    const d = this.duenoM; d.reset(); d.g.visible = !['A', 'D', 'I', 'J'].includes(s);
    if (fase === 2) { const kx = prog(t, c.L, c.cada + 0.15); d.g.position.set(lerp(-4.3, 4.2, kx), 0, -1.75); d.g.rotation.y = Math.PI / 2; d.andar(t * 2.4, 1);
      if (this.popT.some(p => entre(t, p - 0.12, p + 0.12))) { d.bD.hombro.rotation.x = -1.2; d.bD.hombro.rotation.z = -0.4; } if (t > c.cada) { d.g.rotation.y = 0.2; d.respirar(t, 1); d.bD.hombro.rotation.x = -2.6; d.hablar(t, 0.4); } }
    else { d.g.position.set(-3.45, 0, -6.0); d.g.rotation.y = 0; d.respirar(t, 1);
      if (fase === 1 && t > c.sesenta) { d.cabeza.rotation.x = 0.45; d.bI.hombro.rotation.x = -2.2; d.bI.codo.rotation.x = -1.6; d.bI.hombro.rotation.z = 0.3; }
      if (fase === 3 && t > c.vuelto - 0.2) { d.bD.hombro.rotation.x = -2.6; d.bD.hombro.rotation.z = -0.2 + Math.sin(t * 9) * 0.25; d.hablar(t, 0.5); } }
    // tarjetas
    this.cartas.forEach((tj, i) => { const tp = this.popT[i]; const kk = fase === 1 ? 0 : t < tp ? 0 : rebote(clamp((t - tp) / 0.35)); tj.visible = kk > 0.001; tj.scale.setScalar(0.3 * Math.max(0.001, kk)); });
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    this.pantBarra.userData.pintar('barra', fase === 3 && t > c.llega ? { nuevo: true, mesa: 2, detalle: '2 × Caña', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', fase === 3 && t > c.llega ? { nuevo: true, mesa: 6, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    const V0 = new THREE.Vector3();
    // ---- planos en 3.ª persona ----
    if (this.tomas[s]) {
      this.D.visible = this.tjMano.visible = false; this.colocarBrazo();
      this.desenfoque = camara2(t, this.tomas[s]); const a0 = this.tomas[s][0].a; if (t - a0 < 0.18) this.desenfoque = Math.max(this.desenfoque, 13 * (1 - (t - a0) / 0.18));
      if (s === 'H' || s === 'H2') { const q = this.cliente2; q.bD.hombro.rotation.set(-1.35, 0, -0.1); q.bD.codo.rotation.x = -0.3; q.g.visible = s === 'H';
        movilEnTarjeta({ mv: this.mv2, on: this.on }, t, this.cartas[2], c.tocan + 0.2, c.tocan - 0.1, c.llega, 'bloqueo', 'cartaV', { hora: '22:15', mesa: 2, sel: t > c.piden + 0.3 ? 2 : t > c.piden + 0.1 ? 1 : 0, enviado: t > c.piden + 0.4 }); }
      else { this.mv2.visible = false; this.on.userData.actualizar(t, 0, V0, V0); }
      return;
    }
    this.mv2.visible = false; this.on.userData.actualizar(t, 0, V0, V0);
    // ---- primera persona (dueño tras la barra) ----
    const O = this.obj; let [yaw, pitch] = this.mirar(O.sala), desen = 0, s0 = 0;
    if (s === 'A') { const kk = prog(t, 0, c.lleno - 0.12); [yaw, pitch] = this.mirar(O.m4); yaw += 0.18 * (1 - kk); pitch -= 0.04 * (1 - kk); }
    else if (s === 'D') { s0 = c.seis - 0.1; const kk = prog(t, c.seis - 0.1, c.seis + 0.15); const A = this.mirar(O.puerta), B = this.mirar(O.m6); [yaw, pitch] = [lerp(A[0], B[0], kk), lerp(A[1], B[1], kk)]; yaw = lerp(yaw, this.mirar(O.puerta)[0], prog(t, c.igual, c.sesenta - 0.1) * 0.8); desen = Math.sin(Math.PI * kk) * 14; }
    else if (s === 'I') { s0 = c.llega - 0.15; [yaw, pitch] = this.mirar(O.sala); pitch -= 0.15; yaw += 0.1 * Math.sin(t * 2); }
    else if (s === 'J') { s0 = c.mesas - 0.1; const kk = prog(t, c.mesas - 0.1, c.pareja - 0.12); const A = this.mirar(O.sala), B = this.mirar(O.m4); [yaw, pitch] = [lerp(A[0], B[0], kk), lerp(A[1], B[1], kk)]; }
    if (s0 && t - s0 < 0.18) desen = Math.max(desen, 14 * (1 - (t - s0) / 0.18));
    const amp = caos ? 2 : 1, temb = (a, b, c2) => (Math.sin(t * a) * 0.006 + Math.sin(t * b + 1) * 0.004 + Math.sin(t * c2 + 2) * 0.003) * amp;
    cam.position.copy(this.ojo).add(new THREE.Vector3(temb(1.3, 2.1, 3.7), temb(1.7, 2.9, 4.1), 0)); cam.rotation.set(pitch + temb(0.9, 1.6, 2.3), yaw + temb(0.7, 1.3, 2.9), 0); cam.up.set(0, 1, 0);
    if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true); this.desenfoque = desen; this.tjMano.visible = false;
    const oculto = new THREE.Vector3(0.24, -0.62, -0.42), vista = new THREE.Vector3(0.02, -0.055, -0.36);
    let pos = oculto.clone(); if (s === 'I') { pos = oculto.clone().lerp(vista, prog(t, c.llega - 0.15, c.llega + 0.15)); if (entre(t, c.llega, c.llega + 1.1)) pos.x += Math.sin(t * 90) * 0.002; } else if (s === 'J') pos = vista.clone().lerp(oculto, prog(t, c.mesas - 0.1, c.mesas + 0.25));
    pos.y += Math.sin(t * 2.3) * 0.004; this.D.visible = s === 'I' || s === 'J'; this.D.position.copy(pos); this.D.rotation.set(0, 0, 0); this.D.updateMatrixWorld(true); this.colocarBrazo();
    this.mv.userData.pantalla('pedidosLista', { n: t < c.llega ? 0 : Math.min(5, 1 + Math.floor((t - c.llega) / 0.22)) });
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.sesenta, c.cero]) { const d = t - g; if (d >= 0 && d < 0.35) temblor = Math.max(temblor, (1 - d / 0.35) * 14); }
    let zoom = 1; for (const g of [c.cero, c.L, c.S2]) { const d = t - g; if (d >= 0 && d < 0.45) zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.45)); } return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos(); const s = this.seg(t);
    if (t < c.L) { const n = this.perdido(t), cambios = [c.va + 0.3, c.seis + 0.5, c.sesenta]; const ult = cambios.filter(x => t >= x).pop();
      marcador('PERDIDO ESTE SÁBADO', n ? `−${n} €` : '0 €', '#ff4d5e', ult && t - ult < 0.35 ? rebote(clamp((t - ult) / 0.35)) * 1.1 : 1); }
    else if (t >= c.mesas - 0.1) marcador('MESAS QUE SE VAN', t >= c.cero ? '0' : '…', '#3ddc84', t >= c.cero ? rebote(clamp((t - c.cero) / 0.35)) : 1);
    if (t < 2.35) { pildora('POV: ERES EL DUEÑO', W / 2, 470, 1 - prog(t, 2.1, 2.35), { tono: 'rojo', tam: 40 }); gancho(['¿CUÁNTO PIERDE UN BAR', 'CADA SÁBADO?'], 1 - prog(t, 2.1, 2.35)); }
    if (entre(t, c.L, c.L + 1.0)) gancho(['EL LUNES'], entra(t, c.L, 0.25) * (1 - prog(t, c.L + 0.8, c.L + 1.0)));
    if (entre(t, c.S2, c.S2 + 1.0)) gancho(['SÁBADO SIGUIENTE'], entra(t, c.S2, 0.25) * (1 - prog(t, c.S2 + 0.8, c.S2 + 1.0)));
    const etq = (txt, quien, a, b) => { if (!entre(t, a, b) || !quien.g.visible) return; const v = quien.g.position.clone(); v.y = 2.05; etiquetaPlano(txt, v, entra(t, a), 'rojo', 'recibo'); };
    if (['C', 'D'].includes(s)) { etq('−20 €', this.se[0][0], c.va + 0.3, c.seis + 0.3); etq('−20 €', this.se[1][0], c.seis + 0.5, c.sesenta); }
    if (s === 'B2') pildora('20 min esperando', W / 2, 1460, entra(t, c.veinte - 0.05), { icono: 'reloj', tono: 'rojo', tam: 46 });
    if (entre(t, c.pero, c.L - 0.1)) pildora('¿Te has ido de un bar por esperar?', W / 2, 1640, entra(t, c.pero), { icono: 'reloj', tono: 'marca', tam: 44 });
    if (entre(t, c.tocan, c.fin)) pildora('Mándaselo a un dueño de bar', W / 2, 1640, entra(t, c.tocan), { icono: 'usuario', tono: 'oscuro', tam: 42 });
  },
};

// ---------- Así viaja tu pedido: un solo plano continuo tipo dron FPV siguiendo el pedido (bar en miniatura) ----------
function catmull(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); }
function rutaKF(K, t, clave) { let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++; const a = K[i], b = K[i + 1], u = ease(clamp((t - a.t) / Math.max(0.001, b.t - a.t)) * 0.5 + 0.25) * 0, uu = clamp((t - a.t) / Math.max(0.001, b.t - a.t));
  const p0 = (K[i - 1] || a)[clave], p3 = (K[i + 2] || b)[clave]; return new THREE.Vector3(...[0, 1, 2].map(j => catmull(p0[j], a[clave][j], b[clave][j], p3[j], uu))); }
function orbe(color = VX.cian) {
  const g = new THREE.Group(); const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); g.add(nucleo);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.scale.set(0.9, 0.9, 1); g.add(halo); nucleo.scale.setScalar(1.6);
  const luz = new THREE.PointLight(color, 6, 3, 1.6); g.add(luz); const estela = [];
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBokeh.tex, color, transparent: true, opacity: 0.5 * (1 - i / 10), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.setScalar(0.32 * (1 - i / 12)); scene.add(s); estela.push(s); }
  scene.add(g); const hist = [];
  g.userData.poner = (p, vis = true) => { g.position.copy(p); g.visible = vis; hist.unshift(p.clone()); if (hist.length > 40) hist.pop(); estela.forEach((s, i) => { const h = hist[Math.min(hist.length - 1, i * 2 + 1)]; s.position.copy(h || p); s.visible = vis && hist.length > 2; }); };
  return g;
}
V['viaje'] = { ...comunCapa, estilo: 'miniatura',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['pedido', 'tarjeta', 'movil', 'bar', 'pantalla', 'barra', 'canas', 'bravas', 'cocina', 'freidora', 'plato', 'camarero', 'mesa'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a120c'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff1dc'); hemi.groundColor.set('#7a4a2a'); hemi.intensity = 1.35;
    const sol = new THREE.DirectionalLight('#ffe2b8', 1.5); sol.position.set(3, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.08;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada }); Object.assign(this, r); r.placa.visible = false; r.mesas[0].gente = [0, 1];
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.cocinero.g.position.set(1.8, 0, -7.75);
    // freidora en la cocina
    const fr = new THREE.Group(); fr.position.set(3.25, 0, -8.15); r.mundo.add(fr);
    { const cuerpoF = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.92, 0.5), new THREE.MeshStandardMaterial({ color: '#b9c0c7', metalness: 0.6, roughness: 0.3 })); cuerpoF.position.y = 0.46; fr.add(cuerpoF); }
    const aceite = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.4), new THREE.MeshStandardMaterial({ color: '#e0a83a', roughness: 0.15, emissive: '#5a3200', emissiveIntensity: 0.5 })); aceite.position.y = 0.92; fr.add(aceite);
    this.cesta = new THREE.Group(); const malla = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.26), new THREE.MeshStandardMaterial({ color: '#7a7f86', metalness: 0.7, roughness: 0.4, wireframe: true })); this.cesta.add(malla);
    for (let i = 0; i < 10; i++) { const c = caja(0.045, 0.04, 0.045, i % 3 ? '#e7a64a' : '#d88a2e', 0.012); c.position.set((i % 4 - 1.5) * 0.06, -0.02 + Math.floor(i / 4) * 0.03, (i % 3 - 1) * 0.06); this.cesta.add(c); }
    const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), matJ('#2a2420')); mango.rotation.x = Math.PI / 2; mango.position.set(0, 0.06, 0.25); this.cesta.add(mango); fr.add(this.cesta);
    this.burbujas = [...Array(12)].map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.8 })); fr.add(b); return b; });
    // pedido: cañas en la barra, bravas en el pase, y en la mesa
    this.canasBarra = [cana(), cana()]; this.canasBarra.forEach((c, i) => { c.position.set(-2.55 + i * 0.2, 1.13, -5.15); r.mundo.add(c); });
    this.platoPase = bravas(); this.platoPase.position.set(2.6, 1.05, -6.42); r.mundo.add(this.platoPase);
    this.canasMesa = [cana(), cana()]; this.canasMesa.forEach((c, i) => { c.position.set(-0.05 + i * 0.16, 0.79, -0.05 - i * 0.05); r.mundo.add(c); });
    this.bravasMesa = bravas(); this.bravasMesa.position.set(0.1, 0.79, -0.55); r.mundo.add(this.bravasMesa);
    const k = this.camarero; k.bandeja.children.slice(1).forEach(o => (o.visible = true)); this.bravasBand = bravas(); this.bravasBand.scale.setScalar(0.7); this.bravasBand.position.set(0, 0.012, 0.12); k.bandeja.add(this.bravasBand);
    // móvil del cliente y orbes
    this.mv = movil(); this.mv.scale.setScalar(0.38); r.mundo.add(this.mv); this.on = ondas();
    this.o1 = orbe(VX.cian); this.o2 = orbe('#ffb27a');
    const c = this.c = { tocas: cue('tocas'), mesa: cue('mesa'), sale: cue('sale'), cruza: cue('cruza'), volando: cue('volando'), aparece: cue('aparece'), barra: cue('barra'), dos: cue('dos'), bravas: cue('bravas'), cocina: cue('cocina'),
      freidora: cue('freidora'), plato: cue('plato'), camarero: cue('camarero'), mesa2: cue('mesa', 2), todo: cue('todo'), guardar: cue('guardar'), movil2: cue('movil', 2) };
    duracion = palabras[palabras.length - 1].fin + 0.25; c.fin = duracion;
    const tj = r.tj.userData.centro().clone(); this.tjC = tj; const pB = new THREE.Vector3(-4.7, 1.65, -5.2), pC = new THREE.Vector3(2.8, 2.55, -6.4);
    // keyframes de cámara (posición p, mira l, giro roll)
    const K = this.K = [
      { t: 0, p: [0.35, 1.08, 0.3], l: [tj.x, tj.y, tj.z] },
      { t: c.tocas + 0.4, p: [0.18, 1.0, -0.05], l: [tj.x, tj.y + 0.02, tj.z] },
      { t: c.sale + 0.2, p: [0.1, 1.25, -0.1], l: [tj.x, 1.6, tj.z - 0.3] },
      { t: c.cruza + 0.1, p: [-0.4, 2.3, -0.6], l: [-2.0, 1.9, -3.0], roll: 0.25 },
      { t: c.volando + 0.4, p: [-2.4, 2.25, -2.6], l: [-4.2, 1.7, -4.8], roll: -0.3 },
      { t: c.aparece + 0.3, p: [-4.25, 1.75, -4.15], l: [pB.x, pB.y, pB.z] },
      { t: c.dos - 0.05, p: [-4.15, 1.72, -4.35], l: [pB.x, pB.y - 0.05, pB.z] },
      { t: c.dos + 0.5, p: [-2.5, 1.55, -4.3], l: [-2.45, 1.2, -5.15] },
      { t: c.bravas + 0.2, p: [-1.2, 1.95, -4.4], l: [1.0, 1.8, -6.0], roll: 0.3 },
      { t: c.cocina + 0.25, p: [1.9, 1.7, -5.6], l: [2.8, 1.5, -6.6] },
      { t: c.freidora - 0.1, p: [2.75, 1.55, -7.0], l: [3.2, 1.0, -8.1], roll: -0.15 },
      { t: c.plato - 0.1, p: [3.0, 1.45, -7.55], l: [3.25, 0.95, -8.15] },
      { t: c.camarero - 0.15, p: [2.6, 1.45, -7.1], l: [2.6, 1.1, -6.4] },
      { t: c.camarero + 0.4, p: [3.4, 2.3, -4.5], l: [2.0, 1.0, -4.1], roll: 0.15 },
      { t: c.mesa2 - 0.05, p: [2.0, 2.2, 0.7], l: [0.6, 0.9, -0.4], roll: -0.1 },
      { t: c.todo + 0.1, p: [0.55, 1.2, 0.35], l: [0.0, 0.85, -0.35] },
      { t: c.fin, p: [0.38, 1.08, 0.32], l: [tj.x, tj.y, tj.z] },
    ];
    this.ruta = { pB, pC };
    efectos = [['tap', c.tocas + 0.1], ['ding', c.tocas + 0.3], ['whoosh', c.sale], ['whoosh', c.cruza], ['whoosh', c.volando + 0.3], ['ding', c.aparece + 0.25], ['pop', c.dos + 0.1], ['tick', c.dos + 0.35], ['whoosh', c.bravas], ['whoosh', c.cocina], ['ding', c.cocina + 0.25],
      ['buzz', c.freidora], ['pop', c.plato + 0.1], ['whoosh', c.camarero + 0.1], ['whoosh', c.mesa2 - 0.3], ['pop', c.mesa2 + 0.15], ['tap', c.guardar], ['whoosh', c.fin - 0.25]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.42;
  },
  actualizar(t) {
    const c = this.c, r = this.ruta;
    this.gente.forEach((p, i) => { p.reset(); p.respirar(t, i); if (Math.sin(t * 1.2 + i * 2) > 0.4) p.hablar(t + i, 0.5); });
    this.cocinero.reset(); this.cocinero.respirar(t, 3); if (entre(t, c.freidora - 0.3, c.plato + 0.5)) { this.cocinero.bD.hombro.rotation.x = -1.2; this.cocinero.cabeza.rotation.x = 0.3; }
    // móvil del cliente: toca la tarjeta al principio y se guarda al final
    const tj = this.tjC; const lejos = tj.clone().add(new THREE.Vector3(0.12, -0.05, 0.42)), cerca = tj.clone().add(new THREE.Vector3(0.03, 0.03, 0.06));
    let k = 0; if (t < c.sale + 0.4) k = prog(t, 0.0, c.tocas + 0.1); else if (t > c.todo - 0.2) k = 1 - prog(t, c.guardar - 0.1, c.guardar + 0.5); else k = 0;
    const visMv = t < c.sale + 0.6 || t > c.todo - 0.2; this.mv.visible = visMv; this.mv.position.copy(lejos).lerp(cerca, k); if (t > c.guardar) this.mv.position.y -= prog(t, c.guardar, c.guardar + 0.6) * 0.5; this.mv.rotation.set(-0.1, 0.35, 0);
    this.mv.userData.pantalla(t > c.tocas + 0.3 && t < c.todo ? 'cartaV' : t >= c.todo ? 'cartaV' : 'bloqueo', { hora: '22:15', sel: 2, enviado: t > c.tocas + 0.5 });
    this.on.userData.actualizar(t, entre(t, c.tocas, c.sale) ? 1 : 0, this.mv.localToWorld(new THREE.Vector3(0, 0, -0.05)), tj);
    // orbe 1: del móvil a la pantalla de la barra
    const k1 = prog(t, c.sale, c.aparece + 0.3); const o1 = new THREE.CatmullRomCurve3([cerca.clone().add(new THREE.Vector3(0, 0.1, 0.05)), new THREE.Vector3(-0.3, 2.2, -1.0), new THREE.Vector3(-2.4, 2.1, -2.9), new THREE.Vector3(-3.9, 1.8, -4.6), r.pB.clone().add(new THREE.Vector3(0, 0, 0.08))]);
    this.o1.userData.poner(o1.getPoint(k1), entre(t, c.sale, c.aparece + 0.32));
    // orbe 2: de la barra a la cocina
    const k2 = prog(t, c.bravas, c.cocina + 0.3); const o2 = new THREE.CatmullRomCurve3([r.pB.clone().add(new THREE.Vector3(0.2, 0, 0.1)), new THREE.Vector3(-1.5, 2.2, -4.6), new THREE.Vector3(1.2, 2.0, -5.9), new THREE.Vector3(2.8, 1.6, -6.6), new THREE.Vector3(3.2, 1.2, -7.9)]);
    this.o2.userData.poner(o2.getPoint(k2), entre(t, c.bravas, c.cocina + 0.32));
    // pantallas
    const pulso = Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4;
    this.pantBarra.userData.pintar('barra', t > c.aparece + 0.25 ? { nuevo: true, detalle: '2 × Caña', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', t > c.cocina + 0.2 ? { nuevo: true, detalle: '1 × Patatas bravas', estado: 'EN MARCHA', pulso } : { nuevo: false });
    this.canasBarra.forEach((x, i) => { const kk = t < c.dos + i * 0.12 ? 0 : rebote(clamp((t - c.dos - i * 0.12) / 0.3)); x.visible = kk > 0.01 && t < c.camarero; x.scale.setScalar(Math.max(0.01, kk)); });
    // freidora: burbujas y cesta que sube
    this.burbujas.forEach((b, i) => { const f = (t * 1.7 + i / 12) % 1; b.position.set(((i * 37) % 9 - 4) * 0.045, 0.93 + f * 0.04, ((i * 53) % 7 - 3) * 0.05); b.visible = t < c.plato + 0.3; });
    this.cesta.position.set(0, lerp(0.92, 1.15, prog(t, c.freidora + 0.1, c.plato - 0.05)), 0); this.cesta.rotation.x = -0.2 * prog(t, c.plato - 0.2, c.plato + 0.1);
    this.platoPase.visible = entre(t, c.plato, c.camarero + 0.2); if (this.platoPase.visible) this.platoPase.scale.setScalar(Math.max(0.01, rebote(clamp((t - c.plato) / 0.3))));
    // camarero: recoge en el pase y lleva a la mesa
    const kc = this.camarero; kc.reset(); kc.g.visible = t > c.camarero - 0.5 && t < c.todo + 0.8; kc.bandeja.visible = t < c.mesa2 + 0.1;
    const pts = [[2.6, -5.85], [1.3, -2.4], [0.75, -0.45]]; const kk = prog(t, c.camarero, c.mesa2 - 0.1); const sg = kk < 0.6 ? 0 : 1, f = sg ? (kk - 0.6) / 0.4 : kk / 0.6;
    kc.g.position.set(lerp(pts[sg][0], pts[sg + 1][0], f), 0, lerp(pts[sg][1], pts[sg + 1][1], f));
    if (kk > 0 && kk < 1) { kc.g.rotation.y = Math.atan2(pts[sg + 1][0] - pts[sg][0], pts[sg + 1][1] - pts[sg][1]); kc.andar(t * 2.4, 1); } else if (kk >= 1) { kc.g.rotation.y = -Math.PI / 2; kc.respirar(t, 2); kc.hablar(t, 0.5); } else kc.g.rotation.y = 0;
    kc.bI.codo.rotation.x = Math.min(kc.bI.codo.rotation.x, -1.45); kc.bI.hombro.rotation.x = Math.min(kc.bI.hombro.rotation.x, -0.15);
    this.canasMesa.forEach(x => (x.visible = t > c.mesa2 + 0.05)); this.bravasMesa.visible = t > c.mesa2 + 0.05;
    // cámara continua
    const pos = rutaKF(this.K, t, 'p'), mira = rutaKF(this.K, t, 'l'); let i = 0; while (i < this.K.length - 2 && t >= this.K[i + 1].t) i++;
    const roll = lerp(this.K[i].roll || 0, this.K[i + 1].roll || 0, ease(clamp((t - this.K[i].t) / (this.K[i + 1].t - this.K[i].t))));
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(mira); cam.rotateZ(roll); if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); }
    const vel = this._prev ? pos.distanceTo(this._prev) * 30 : 0; this._prev = pos.clone(); this.desenfoque = clamp((vel - 2.5) * 1.2, 0, 7);
  },
  fx(t) { return { desenfoque: this.desenfoque }; },
  capa(t) {
    const c = this.c; velos();
    gancho(['¿QUÉ PASA CUANDO', 'TOCAS LA TARJETA?'], 1 - prog(t, 2.1, 2.4));
    if (entre(t, c.freidora - 0.2, c.fin)) { const k = entra(t, c.freidora - 0.2); C.save(); C.globalAlpha = clamp(k); C.font = `800 44px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      ['Sígueme si quieres saber más', 'sobre la tecnología NFC'].forEach((l, i) => { const y = 1590 + i * 70, w = C.measureText(l).width + 48; C.fillStyle = 'rgba(11,18,32,0.8)'; rr(C, W / 2 - w / 2, y - 32, w, 64, 18); C.fill(); C.fillStyle = '#fff'; C.fillText(l, W / 2, y + 2); }); C.restore(); }
  },
};

// ---------- Gran Premio del desayuno: el camarero narrado como una carrera de F1 (cafetería, rótulos de tele) ----------
const F1R = '#e10600';
function rotuloTV(txt, X, Y, k, { fondo = 'rgba(12,12,16,0.9)', color = '#fff', tam = 40, acento = F1R, al = 'center' } = {}) {
  if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 2); C.font = `italic 900 ${tam}px Inter, ${FUENTE}`; const w = C.measureText(txt).width + tam * 1.2, h = tam * 1.6;
  const x0 = al === 'center' ? X - w / 2 : X; C.translate(lerp(-60, 0, ease(clamp(k))), 0);
  C.fillStyle = fondo; C.beginPath(); C.moveTo(x0 + 14, Y - h / 2); C.lineTo(x0 + w, Y - h / 2); C.lineTo(x0 + w - 14, Y + h / 2); C.lineTo(x0, Y + h / 2); C.closePath(); C.fill();
  C.fillStyle = acento; C.fillRect(x0, Y + h / 2 - 6, w - 10, 6); C.fillStyle = color; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(txt, x0 + tam * 0.6, Y + 2); C.restore();
}
function torreF1(filas, k) {
  if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 2); const X = 26, Y = 400;
  C.fillStyle = 'rgba(12,12,16,0.88)'; rr(C, X, Y, 330, 56 + filas.length * 54, 14); C.fill(); C.fillStyle = F1R; rr(C, X, Y, 330, 50, 14); C.fill();
  C.fillStyle = '#fff'; C.font = `italic 900 26px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText('CLASIFICACIÓN', X + 18, Y + 26);
  filas.forEach(([pos, nom, col, extra], i) => { const y = Y + 82 + i * 54; C.fillStyle = 'rgba(255,255,255,0.12)'; C.fillRect(X + 12, y - 22, 40, 44); C.fillStyle = '#fff'; C.font = `900 28px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillText(String(pos), X + 32, y + 1);
    C.fillStyle = col; C.fillRect(X + 60, y - 18, 6, 36); C.textAlign = 'left'; C.fillStyle = '#fff'; C.font = `800 26px Inter, ${FUENTE}`; C.fillText(nom, X + 76, y + 1); if (extra) { C.textAlign = 'right'; C.fillStyle = extra.startsWith('+') ? '#ffd23a' : '#b388ff'; C.fillText(extra, X + 318, y + 1); } });
  C.restore();
}
function semaforo(t, t0, t1) {
  if (t > t1 + 0.25) return; const n = clamp(Math.floor((t - t0) / ((t1 - t0) / 5)) + 1, 0, 5), fuera = t >= t1;
  C.save(); const X0 = W / 2 - 2 * 150, Y = 900; C.fillStyle = 'rgba(10,10,12,0.92)'; rr(C, X0 - 75, Y - 85, 750, 170, 24); C.fill();
  for (let i = 0; i < 5; i++) { C.fillStyle = !fuera && i < n ? F1R : '#2a2a30'; if (!fuera && i < n) { C.shadowColor = F1R; C.shadowBlur = 40; } C.beginPath(); C.arc(X0 + i * 150, Y, 52, 0, 7); C.fill(); C.shadowBlur = 0; }
  C.restore();
}
function banderaCuadros(k) {
  if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 1.5); const s = 60, ox = (k * 200) % (s * 2);
  for (let y = 0; y < 3; y++) for (let x = -2; x < W / s + 2; x++) { C.fillStyle = (x + y) % 2 ? '#111' : '#fff'; C.fillRect(x * s + ox - s, 1680 + y * s + Math.sin(x * 0.6 + k * 8) * 14, s, s); }
  C.restore();
}
V['f1'] = { ...comunCapa, estilo: 'tele',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['camarero', 'boxes', 'cafes', 'barra', 'tostadas', 'libreta', 'box', 'tarjeta', 'pedido', 'segundo', 'vuelta', 'rapida', 'cuatro', 'siete', 'nueve'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#dfe9f0'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#ffffff'); hemi.groundColor.set('#b9a58a'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#fff4e2', 2.3); sol.position.set(-6, 9, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.12;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'cafeteria' }); Object.assign(this, r); r.placa.visible = false; r.mesas[0].gente = [0, 1];
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const pers = (idx, a) => { const m = r.mesas[idx]; return this.gente.find(g => Math.abs(g.g.position.x - m.x) < 0.01 && (a ? g.g.position.z > m.z : g.g.position.z < m.z)); };
    this.manos = [pers(4, 0), pers(1, 0), pers(3, 0)]; this.cliente2 = pers(0, 1);
    // camarero con bandeja de tres cafés y tostadas
    const k = this.camarero; k.bandeja.children.slice(1).forEach(o => (o.visible = false));
    [[-0.09, 0.03], [0.07, -0.05], [0.0, 0.1]].forEach(([x, z]) => { const tz = tazaCafe(); tz.position.set(x, 0.012, z); tz.scale.setScalar(0.85); k.bandeja.add(tz); });
    this.tostB = tostadaTomate(); this.tostB.scale.setScalar(0.6); this.tostB.position.set(0.12, 0.012, 0.06); k.bandeja.add(this.tostB);
    this.libreta = caja(0.14, 0.19, 0.02, '#f4efe2', 0.005); r.mundo.add(this.libreta);
    // rival lento (cliente que va al baño)
    this.rival = muneco({ camisa: '#ffd23a', pantalon: '#2b2f3a', pelo: '#7a3d1d', peinado: 'largo', piel: '#e9b48c' }); r.mundo.add(this.rival.g);
    this.mv = movil(); this.mv.scale.setScalar(0.38); r.mundo.add(this.mv); this.on = ondas();
    const c = this.c = { desayuno: cue('desayuno'), sale: cue('sale'), boxes: cue('boxes'), cafes: cue('cafes'), adelanta: cue('adelanta'), seis: cue('seis'), interior: cue('interior'), curva: cue('curva'), derrape: cue('derrape'), tostadas: cue('tostadas'),
      pero: cue('pero'), cuatro: cue('cuatro'), siete: cue('siete'), nueve: cue('nueve'), levantan: cue('levantan'), cae: cue('cae'), libreta: cue('libreta'), box: cue('box'), ultima: cue('ultima'), tarjeta: cue('tarjeta'), dos: cue('dos'), pedido: cue('pedido'), segundo: cue('segundo'), vuelta2: cue('vuelta', 2), rapida: cue('rapida') };
    duracion = palabras[palabras.length - 1].fin + 0.5; c.fin = duracion;
    // trazado del camarero (x, z) por tramos con tiempo
    this.tramos = [[c.sale - 0.1, c.adelanta, [[-1.7, -4.6], [-1.0, -1.7], [1.5, -1.6]]], [c.adelanta, c.curva, [[1.5, -1.6], [1.9, 1.3], [-1.2, 1.6]]], [c.curva, c.pero, [[-1.2, 1.6], [-1.6, -1.7], [-1.0, -2.0]]], [c.box, c.ultima, [[-0.6, -1.9], [-1.4, -3.4], [-1.7, -4.6]]]];
    const tj = r.tj.userData.centro().clone(); this.tjC = tj;
    const T = (a, de, a2, mira, mira2, fov = 46, barrido = 0.14) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    this.tomas = [
      T(0, [0.0, 3.1, 3.4], [-0.6, 2.6, 1.2], [-1.6, 0.8, -4.4], [-1.7, 0.9, -4.5], 56, 0),
      T(c.sale - 0.1, [1.0, 1.0, -4.4], [1.8, 1.1, -3.2], [-1.6, 1.0, -4.0], [1.2, 1.0, -1.7], 54),
      T(c.adelanta - 0.1, [0.5, 1.6, -2.8], [0.6, 1.6, 0.9], [2.0, 1.0, -1.3], [2.0, 1.0, 1.5], 52),
      { a: c.curva - 0.1, onboard: true, barrido: 0.12, fov: 70, de: [-1.4, 2.1, -1.4], mira: [-1.7, 1.2, -3.2] },
      T(c.pero - 0.1, [0.2, 3.0, 3.2], [0.8, 2.8, 2.6], [0.0, 1.0, -1.4], [0.0, 1.0, -1.4], 60),
      T(c.cuatro - 0.1, [2.6, 1.7, 1.4], [2.8, 1.6, 1.0], [3.4, 1.6, -0.9], [3.4, 1.7, -0.9], 42),
      T(c.siete - 0.1, [-1.4, 1.7, -1.4], [-1.7, 1.6, -1.7], [-2.6, 1.6, -3.6], [-2.6, 1.7, -3.6], 42),
      T(c.nueve - 0.1, [-2.2, 1.7, 1.6], [-2.6, 1.6, 1.3], [-3.6, 1.6, -0.5], [-3.6, 1.7, -0.5], 42),
      T(c.levantan - 0.1, [1.2, 1.5, 0.4], [0.6, 1.4, 0.0], [-1.0, 1.4, -2.0], [-1.0, 1.4, -2.0], 46),
      { a: c.cae - 0.15, sigueLib: true, barrido: 0.12, fov: 44, de: [-0.2, 0.4, -0.9], mira: [-0.6, 0.1, -1.4] },
      T(c.box - 0.1, [-3.6, 1.6, -3.0], [-3.2, 1.6, -3.4], [-1.2, 1.1, -3.2], [-1.7, 1.1, -4.4], 50),
      T(c.ultima - 0.1, [0.9, 1.4, 1.4], [0.6, 1.25, 0.9], [tj.x, tj.y, tj.z], [tj.x, tj.y, tj.z], 44),
      T(c.tarjeta - 0.1, [tj.x + 0.35, tj.y + 0.25, tj.z + 0.75], [tj.x + 0.2, tj.y + 0.15, tj.z + 0.5], tj.toArray(), tj.toArray(), 40),
      T(c.vuelta2 - 0.15, [2.4, 2.9, 3.4], [-2.6, 2.9, 3.4], [0.0, 0.8, -1.2], [0.0, 0.8, -1.2], 58),
    ];
    efectos = [['tick', 0.05], ['tick', 0.27], ['tick', 0.49], ['tick', 0.71], ['tick', 0.93], ['hit', 1.15], ['whoosh', c.sale - 0.15], ['whoosh', c.adelanta - 0.15], ['whoosh', c.curva - 0.15], ['whoosh', c.derrape], ['whoosh', c.pero - 0.15],
      ['pop', c.cuatro], ['pop', c.siete], ['pop', c.nueve], ['whoosh', c.levantan - 0.15], ['whoosh', c.cae - 0.2], ['hit', c.libreta + 0.3], ['buzz', c.box], ['whoosh', c.ultima - 0.15], ['riser', c.tarjeta - 0.6], ['tap', c.pedido], ['ding', c.segundo],
      ['whoosh', c.vuelta2 - 0.2], ['hit', c.rapida], ['ding', c.rapida + 0.1]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.38;
  },
  posCam(t) { for (const [a, b, P] of this.tramos) if (entre(t, a, b)) { const kk = clamp((t - a) / (b - a)), sg = kk < 0.5 ? 0 : 1, f = sg ? (kk - 0.5) * 2 : kk * 2; return [new THREE.Vector3(lerp(P[sg][0], P[sg + 1][0], f), 0, lerp(P[sg][1], P[sg + 1][1], f)), true]; }
    const c = this.c; if (t < c.sale - 0.1) return [new THREE.Vector3(-1.7, 0, -4.6), false]; if (t < c.box) return [new THREE.Vector3(-0.6, 0, -1.9), false]; return [new THREE.Vector3(-1.7, 0, -4.6), false]; },
  actualizar(t) {
    const c = this.c, k = this.camarero;
    this.gente.forEach((p, i) => { p.reset(); p.respirar(t, i); if (Math.sin(t * 1.2 + i * 2) > 0.4) p.hablar(t + i, 0.5); });
    this.manos.forEach((m, i) => { const t0 = [c.cuatro, c.siete, c.nueve][i]; if (entre(t, t0 - 0.05, c.ultima)) { m.bD.hombro.rotation.x = -2.8; m.bD.hombro.rotation.z = -0.15 + Math.sin(t * 9 + i) * 0.3; m.hablar(t, 1); } });
    // camarero
    k.reset(); k.g.visible = true; k.bandeja.visible = t < c.box + 0.2; const [P, corre] = this.posCam(t), [P2] = this.posCam(t + 0.08);
    k.g.position.copy(P); if (corre && P2.distanceTo(P) > 0.001) { k.g.rotation.y = Math.atan2(P2.x - P.x, P2.z - P.z); k.andar(t * 3.2, 1.2); k.raiz.rotation.x = 0.12; }
    else if (t < c.sale - 0.1) { k.g.rotation.y = 0.2; k.respirar(t, 2); k.raiz.position.y -= 0.05; }
    else if (t < c.box) { k.respirar(t, 2); const quien = t > c.nueve ? 2 : t > c.siete ? 1 : t > c.cuatro ? 0 : -1; if (quien >= 0) { const m = this.manos[quien].g.position; k.g.rotation.y = Math.atan2(m.x - P.x, m.z - P.z); } k.hablar(t, 0.6); }
    else { k.g.rotation.y = Math.PI; k.respirar(t, 2); k.cabeza.rotation.x = 0.4; }
    if (entre(t, c.derrape, c.tostadas + 0.5)) { k.raiz.rotation.z = 0.25 * Math.sin(Math.PI * prog(t, c.derrape, c.tostadas + 0.5)); this.tostB.position.x = 0.12 + 0.06 * Math.sin(t * 20); }
    if (k.bandeja.visible) { k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15); }
    // libreta: en la mano derecha hasta que se le cae (a cámara lenta)
    k.g.updateMatrixWorld(true); const pm = k.bD.mano.getWorldPosition(new THREE.Vector3());
    if (t < c.cae) { this.libreta.position.copy(pm).add(new THREE.Vector3(0, 0.05, 0.04)); this.libreta.rotation.set(-0.6, k.g.rotation.y, 0); this.libreta.visible = t > c.pero - 0.2; }
    else { const kk = prog(t, c.cae, c.libreta + 0.4); const p0 = this._pm || pm; if (!this._pm) this._pm = pm.clone(); this.libreta.position.set(p0.x - 0.2 * kk, lerp(p0.y, 0.012, kk * kk), p0.z + 0.45 * kk); this.libreta.rotation.set(-0.6 + kk * 2.2, k.g.rotation.y, kk * 3.5); this.libreta.visible = t < c.ultima; }
    // rival al que adelanta
    const rv = this.rival; rv.reset(); rv.g.visible = entre(t, c.sale, c.curva); const kr = prog(t, c.cafes, c.curva + 0.6); rv.g.position.set(lerp(2.25, 2.45, kr), 0, lerp(-1.6, 1.4, kr)); rv.g.rotation.y = 0.05; rv.andar(t * 1.2, 0.6);
    // tarjeta de la mesa dos
    movilEnTarjeta({ mv: this.mv, on: this.on }, t, this.tj, c.pedido, c.tarjeta - 0.15, c.vuelta2 - 0.15, 'bloqueo', 'cartaDesayuno', { hora: '08:47', mesa: 2, sel: 2, enviado: t > c.segundo, totales: ['', '1,30', '3,80'] });
    const q = this.cliente2; if (entre(t, c.tarjeta - 0.2, c.vuelta2)) { q.bD.hombro.rotation.set(-1.35, 0, -0.1); q.bD.codo.rotation.x = -0.3; }
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.segundo ? { nuevo: true, mesa: 2, detalle: '1 × Café con leche', estado: 'NUEVO', pulso } : { nuevo: false });
    // cámara
    let i = 0; for (let n = 0; n < this.tomas.length; n++) if (t >= this.tomas[n].a) i = n; const T0 = this.tomas[i];
    if (T0.onboard) { const [A] = this.posCam(t), [B] = this.posCam(t + 0.25); const dir = B.clone().sub(A); if (dir.length() < 1e-3) dir.set(0, 0, -1); dir.normalize();
      cam.position.copy(A).add(new THREE.Vector3(0, 2.1, 0)).addScaledVector(dir, -0.55); cam.up.set(0, 1, 0); cam.lookAt(A.clone().addScaledVector(dir, 2.0).add(new THREE.Vector3(0, 1.15, 0))); cam.rotateZ(0.3 * Math.sin(Math.PI * prog(t, c.curva, c.pero)));
      if (cam.fov !== T0.fov) { cam.fov = T0.fov; cam.updateProjectionMatrix(); } this.desenfoque = t - T0.a < 0.15 ? 12 * (1 - (t - T0.a) / 0.15) : 1.5; }
    else if (T0.sigueLib) { const L = this.libreta.position; const kk = prog(t, T0.a, c.box); cam.position.set(L.x + 0.55 - 0.15 * kk, Math.max(0.25, L.y + 0.15), L.z + 0.75 - 0.1 * kk); cam.up.set(0, 1, 0); cam.lookAt(L); if (cam.fov !== T0.fov) { cam.fov = T0.fov; cam.updateProjectionMatrix(); } this.desenfoque = 0; }
    else this.desenfoque = camara2(t, this.tomas);
    if (t - T0.a < 0.12 && i > 0) this.desenfoque = Math.max(this.desenfoque, 12);
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [1.15, c.libreta + 0.3, c.rapida]) { const d = t - g; if (d >= 0 && d < 0.35) temblor = Math.max(temblor, (1 - d / 0.35) * 14); }
    let zoom = 1; { const d = t - c.rapida; if (d >= 0) zoom = 1 + 0.06 * (1 - clamp(d / 0.5)); } return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos();
    // marcador de vueltas y cartel de salida
    rotuloTV(t >= c.ultima ? 'ÚLTIMA VUELTA' : `VUELTA ${t < c.sale ? 1 : t < c.pero ? 2 : 3}/50`, W - 330, 170, 1, { tam: 34, acento: t >= c.ultima ? '#ffffff' : F1R, al: 'left' });
    if (t < 2.0) { gancho(['GRAN PREMIO', 'DEL DESAYUNO'], 1 - prog(t, 1.8, 2.0)); semaforo(t, 0, 1.15); }
    const pos = t < c.segundo ? [[1, 'CAMARERO', F1R, ''], [2, 'MESA 6', '#3d7fd6', '+2,1'], [3, 'TARJETA NFC', '#7c5cff', '+0,0']] : [[1, 'TARJETA NFC', '#7c5cff', '0:01.0'], [2, 'CAMARERO', F1R, '+14:52']];
    if (entre(t, c.sale, c.pero) || t >= c.ultima) torreF1(pos, entra(t, t >= c.ultima ? c.ultima : c.sale));
    if (entre(t, c.sale + 0.2, c.adelanta)) rotuloTV(`${Math.round(18 + 16 * prog(t, c.sale, c.cafes))} km/h`, 40, 1500, entra(t, c.sale + 0.2), { tam: 54, al: 'left' });
    if (entre(t, c.seis, c.curva - 0.1)) rotuloTV('ADELANTAMIENTO', W / 2, 1500, entra(t, c.seis), { tam: 48 });
    if (entre(t, c.derrape, c.pero - 0.1)) rotuloTV('CÁMARA A BORDO', 40, 1500, entra(t, c.curva), { tam: 40, al: 'left', acento: '#ffd23a' });
    if (entre(t, c.cuatro, c.levantan + 0.3)) { const n = t > c.nueve ? 'MESA 9' : t > c.siete ? 'MESA 7' : 'MESA 4'; rotuloTV(`${n} · MANO ARRIBA`, W / 2, 1500, entra(t, t > c.nueve ? c.nueve : t > c.siete ? c.siete : c.cuatro, 0.2), { tam: 46, acento: '#ffd23a' }); }
    if (entre(t, c.cae - 0.15, c.box - 0.1)) { C.save(); C.fillStyle = 'rgba(0,0,0,0.25)'; C.fillRect(0, 0, W, H); C.restore(); rotuloTV('● REPETICIÓN', 40, 470, 1, { tam: 40, al: 'left' }); }
    if (entre(t, c.box, c.ultima)) rotuloTV('RADIO: “BOX, BOX, BOX”', W / 2, 1500, entra(t, c.box), { tam: 44, acento: '#3ddc84' });
    if (entre(t, c.segundo, c.fin)) rotuloTV('VUELTA RÁPIDA · 0:01.0', W / 2, 1500, entra(t, c.segundo), { tam: 50, fondo: 'rgba(124,92,255,0.95)', acento: '#ffffff' });
    if (t > c.vuelta2 - 0.15) banderaCuadros(prog(t, c.vuelta2 - 0.15, c.fin) * 3);
    if (entre(t, c.ultima, c.fin)) pildora('Etiqueta al camarero más rápido que conozcas', W / 2, 1620, entra(t, c.ultima), { icono: 'usuario', tono: 'oscuro', tam: 34 });
  },
};

// ---------- comunes: el señor de la mano en una mesa con su tarjeta ----------
function senorDeLaMano() { const yo = muneco({ camisa: '#ffffff', chaleco: '#34405e', pantalon: '#34405e', pelo: '#5a4a3a', peinado: 'corto', piel: '#f0c29a' }); yo.sentar(); const corbata = caja(0.06, 0.24, 0.02, '#c0263a', 0.01); corbata.position.set(0, 1.2, 0.19); yo.raiz.add(corbata); return yo; }
function montarMesaSenor(v, r, idx) {
  const m = r.mesas[idx]; v.gente.filter(g => Math.abs(g.g.position.x - m.x) < 0.01).forEach(g => (g.g.visible = false)); v.gente = v.gente.filter(g => g.g.visible);
  const yo = v.yo = senorDeLaMano(); yo.g.position.set(m.x, 0, m.z - 0.72); r.mundo.add(yo.g);
  const tj = v.tjS = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(m.x + 0.24, 0.79, m.z - 0.28); tj.rotation.y = Math.PI - 0.3; r.mundo.add(tj);
  r.mundo.updateMatrixWorld(true); v.cenS = tj.userData.centro().clone(); v.nrmS = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3));
  v.phS = v.cenS.clone().addScaledVector(v.nrmS, 0.07).add(new THREE.Vector3(0, 0.02, 0));
  v.mvS = movil(); v.mvS.scale.setScalar(0.38); v.mvS.visible = false; r.mundo.add(v.mvS); v.onS = ondas();
  v.canaS = cana(); v.canaS.position.set(m.x - 0.12, 0.79, m.z - 0.38); v.canaS.visible = false; r.mundo.add(v.canaS);
  v.yoP = [m.x, 1.35, m.z - 0.72]; v.manoP = [m.x + 0.25, 1.75, m.z - 0.62]; v.mS = m;
}
function senorAnim(v, t, manoArriba, cansancio = 1) { const yo = v.yo; yo.reset(); yo.respirar(t, 1); if (manoArriba) { const k = Math.max(0, Math.sin(t * 1.1)) * 0.22 * cansancio; yo.bD.hombro.rotation.x = -2.85 + k; yo.bD.hombro.rotation.z = -0.15; yo.bD.codo.rotation.x = -0.1 - k * 0.6; yo.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * 0.25)); } }
function movilSenor(v, t, t0, tToque, t1, despues, est) { const vis = entre(t, t0, t1); v.mvS.visible = vis; if (!vis) { v.onS.userData.actualizar(t, 0, new THREE.Vector3(), new THREE.Vector3()); return; }
  const kk = prog(t, t0, tToque); const lejos = v.phS.clone().addScaledVector(v.nrmS, 0.4).add(new THREE.Vector3(0, -0.05, 0)); v.mvS.position.copy(lejos).lerp(v.phS, kk); v.mvS.lookAt(v.mvS.position.clone().add(v.nrmS));
  v.mvS.userData.pantalla(t > tToque + 0.25 ? despues : 'bloqueo', t > tToque + 0.25 ? est : { hora: '22:15' }); v.onS.userData.actualizar(t, entre(t, tToque - 0.05, tToque + 0.7) ? 1 : 0, v.mvS.getWorldPosition(new THREE.Vector3()), v.cenS);
  v.yo.bD.hombro.rotation.set(-1.2, 0, -0.1); v.yo.bD.codo.rotation.x = -0.5; v.yo.cabeza.rotation.x = 0.3; }
function follaje(t, k = 1) { if (k <= 0) return; C.save(); C.globalAlpha = k; C.filter = 'blur(22px)';
  const hojas = [[-60, 260, 260, 140, 0.4], [80, 120, 200, 90, -0.3], [W + 40, 380, 280, 130, 2.6], [W - 60, 1500, 300, 160, 2.2], [-40, 1620, 320, 150, -0.6], [140, 1750, 220, 110, 0.5], [W - 160, 1800, 240, 120, 2.9]];
  hojas.forEach(([x, y, a, b, r], i) => { C.fillStyle = i % 2 ? 'rgba(28,58,22,0.92)' : 'rgba(40,82,30,0.9)'; C.beginPath(); C.ellipse(x + Math.sin(t * 0.8 + i) * 8, y + Math.cos(t * 0.6 + i) * 6, a, b, r, 0, 7); C.fill(); });
  C.restore(); C.filter = 'none'; }
function etiquetaEspecie(lat, sub, k) { if (k <= 0) return; C.save(); C.globalAlpha = clamp(k * 1.6); const X = 70, Y = 1430;
  C.fillStyle = 'rgba(0,0,0,0.35)'; C.fillRect(X - 20, Y - 70, 760, 140); C.fillStyle = '#f3e6c4'; C.fillRect(X, Y - 46, 4, 92);
  C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillStyle = '#ffffff'; C.font = `italic 600 54px Fraunces, Georgia, serif`; C.fillText(lat, X + 26, Y - 12);
  C.fillStyle = 'rgba(243,230,196,0.9)'; C.font = `600 26px Inter, ${FUENTE}`; C.letterSpacing = '3px'; C.fillText(sub.toUpperCase(), X + 28, Y + 38); C.letterSpacing = '0px'; C.restore(); }

// ---------- Documental de naturaleza: «El cliente en su hábitat» (taberna, teleobjetivo, susurro) ----------
V['docu'] = { ...comunCapa, estilo: 'documental',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['cliente', 'habitat', 'bar', 'mano', 'camarero', 'especie', 'evolucionado', 'movil', 'tarjeta', 'cana', 'naturaleza'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a120c'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff1dc'); hemi.groundColor.set('#7a4a2a'); hemi.intensity = 1.3;
    const sol = new THREE.DirectionalLight('#ffd9a0', 1.7); sol.position.set(-4, 8, 6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.05;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); montarMesaSenor(this, r, 3);
    const c = this.c = { cliente: cue('cliente'), habitat: cue('habitat'), bar: cue('bar'), sabado: cue('sabado'), lleva: cue('lleva'), doce: cue('doce'), el: cue('el'), camarero: cue('camarero'), pasa: cue('pasa'), sin: cue('sin'), pero: cue('pero'),
      acerca: cue('acerca'), tarjeta: cue('tarjeta'), pide: cue('pide'), treinta: cue('treinta'), despues: cue('despues'), cana: cue('cana'), la3: cue('naturaleza') - 0.1, naturaleza: cue('naturaleza'), sabia: cue('sabia') };
    duracion = palabras[palabras.length - 1].fin + 0.3; c.fin = duracion;
    const m = this.mS, yoP = this.yoP, mano = this.manoP, P = this.phS, n = this.nrmS, cen = this.cenS, fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]];
    const T = (a, de, a2, mira, mira2, fov, barrido = 0) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    this.tomas = [
      T(0, [0.6, 1.5, 4.6], [0.2, 1.48, 4.2], yoP, [m.x, 1.45, m.z - 0.72], 14),
      T(c.habitat - 0.3, [3.5, 3.0, 3.6], [2.0, 3.0, 3.6], [-1.0, 0.8, -2.0], [-1.8, 0.8, -2.2], 48),
      T(c.lleva - 0.2, [m.x + 0.9, 0.95, m.z + 1.4], [m.x + 0.75, 1.05, m.z + 1.2], [m.x + 0.2, 1.6, m.z - 0.6], mano, 28),
      T(c.el - 0.15, [1.5, 1.4, 5.0], [1.2, 1.4, 5.0], [-2.6, 1.2, 1.2], [-4.6, 1.2, 1.2], 20),
      T(c.pero - 0.2, [m.x + 0.5, 1.45, m.z + 2.0], [m.x + 0.25, 1.42, m.z + 1.1], yoP, yoP, 22),
      T(c.acerca - 0.15, fr(cen, [0.75, 0.45, -0.95]), fr(cen, [0.55, 0.32, -0.75]), cen.toArray(), cen.toArray(), 30),
      T(c.pide - 0.15, fr(P, [n.x * 0.62 + 0.12, 0.14, n.z * 0.62]), fr(P, [n.x * 0.5, 0.1, n.z * 0.5 - 0.06]), P.toArray(), P.toArray(), 32),
      T(c.treinta - 0.15, [0.4, 1.5, 4.2], [0.1, 1.48, 3.9], [m.x + 0.3, 1.1, m.z], [m.x, 1.1, m.z - 0.2], 16),
      T(c.cana - 0.2, [m.x + 0.55, 1.05, m.z + 0.6], [m.x + 0.4, 1.0, m.z + 0.45], [m.x - 0.12, 0.88, m.z - 0.38], [m.x - 0.12, 0.88, m.z - 0.38], 30),
      T(c.la3 - 0.05, [m.x + 1.2, 1.6, m.z + 2.0], [m.x + 2.2, 2.2, m.z + 3.4], yoP, yoP, 34),
    ];
    efectos = [['whoosh', c.habitat - 0.35], ['whoosh', c.el - 0.2], ['tap', c.tarjeta + 0.05], ['ding', c.tarjeta + 0.35], ['tick', c.pide + 0.3], ['pop', c.cana + 0.05], ['ding', c.cana + 0.15]];
    this.musica = 'ambient_b'; this.volMusica = 0.5;
  },
  actualizar(t) {
    const c = this.c, k = this.camarero;
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); if (Math.sin(t * 1.0 + i * 2) > 0.4) g.hablar(t + i, 0.4); });
    const arriba = t < c.pero + 0.6; senorAnim(this, t, arriba);
    if (!arriba) { this.yo.cabeza.rotation.x = 0.25; this.yo.cabeza.rotation.y = 0.2; }
    movilSenor(this, t, c.acerca - 0.2, c.tarjeta, c.treinta, 'cartaV', { mesa: 3, sel: t > c.pide + 0.3 ? 2 : 1, enviado: t > c.pide + 0.6 }); this.yo.g.visible = !entre(t, c.pide - 0.15, c.treinta - 0.15);
    if (t > c.cana) { this.yo.bD.hombro.rotation.x = -1.4 - 0.2 * prog(t, c.naturaleza, c.fin); this.yo.bD.codo.rotation.x = -0.9; this.yo.hablar(t, 0.15); }
    this.canaS.visible = t > c.cana - 0.1;
    // camarero: pasa sin mirar y luego trae la caña
    k.reset(); k.g.visible = true; k.bandeja.visible = false;
    if (entre(t, c.el - 0.2, c.pero - 0.2)) { const kk = prog(t, c.el - 0.2, c.pero - 0.2); k.g.position.set(lerp(-0.8, -6.0, kk), 0, 1.25); k.g.rotation.y = -Math.PI / 2; k.andar(t * 1.6, 1); k.cabeza.rotation.y = -0.9; }
    else if (entre(t, c.treinta - 0.2, c.la3)) { const m = this.mS; const kk = prog(t, c.treinta - 0.2, c.cana - 0.3); k.g.position.set(lerp(-1.2, m.x + 0.55, kk), 0, lerp(1.6, m.z - 0.6, kk)); k.bandeja.visible = t < c.cana - 0.1;
      if (kk < 1) { k.g.rotation.y = Math.atan2(m.x + 0.55 + 1.2, m.z - 0.6 - 1.6); k.andar(t * 1.6, 1); } else { k.g.rotation.y = -Math.PI / 2; k.respirar(t, 2); k.bD.hombro.rotation.x = -1.0; } }
    else k.g.visible = false;
    if (k.bandeja.visible) { k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15); }
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    this.desenfoque = camara2(t, this.tomas); const sh = Math.sin(t * 1.3) * 0.002; cam.position.y += sh;
  },
  fx(t) { return { desenfoque: this.desenfoque }; },
  capa(t) {
    const c = this.c;
    const tele = t < c.habitat - 0.3 || entre(t, c.el - 0.15, c.pero - 0.2) || entre(t, c.treinta - 0.15, c.cana - 0.2);
    follaje(t, tele ? 1 : 0);
    velos();
    gancho(['EL CLIENTE DE BAR', 'EN SU HÁBITAT NATURAL'], 1 - prog(t, 2.2, 2.5));
    if (entre(t, 0.5, c.lleva - 0.25)) etiquetaEspecie('Cliens sedientus', 'Cliente común · Hábitat: bar', prog(t, 0.5, 0.9));
    if (entre(t, c.doce, c.el - 0.2)) etiquetaEspecie('12 minutos', 'Récord de la especie: 47 min', prog(t, c.doce, c.doce + 0.4));
    if (entre(t, c.camarero, c.pero - 0.25)) etiquetaEspecie('Camarerus esquivus', 'Depredador · Visión selectiva', prog(t, c.camarero, c.camarero + 0.4));
    if (entre(t, c.pero, c.acerca - 0.2)) etiquetaEspecie('Cliens tecnologicus', 'Subespecie evolucionada', prog(t, c.pero + 0.3, c.pero + 0.7));
    if (entre(t, c.treinta, c.la3)) etiquetaEspecie('30 segundos', 'Tiempo de alimentación', prog(t, c.treinta, c.treinta + 0.4));
    if (entre(t, c.la3, c.fin)) pildora('Etiqueta a un «cliens sedientus»', W / 2, 1640, entra(t, c.la3), { icono: 'usuario', tono: 'oscuro', tam: 40 });
  },
};

// ---------- Tráiler de película: «LA MANO LEVANTADA» (bar moderno de noche, bandas de cine, rótulos) ----------
function cartelCine(lineas, k, { tam = 120, sub = null, brillo = false, fondo = 1 } = {}) {
  if (k <= 0) return; C.save(); C.fillStyle = `rgba(0,0,0,${clamp(k * 1.5) * fondo})`; C.fillRect(0, 0, W, H); C.globalAlpha = clamp(k * 1.5); const s = lerp(1.08, 1.0, ease(clamp(k)));
  C.translate(W / 2, H / 2); C.scale(s, s); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `800 ${tam}px Fraunces, Georgia, serif`;
  if (brillo) { C.shadowColor = '#ffb46a'; C.shadowBlur = 50; }
  lineas.forEach((l, i) => { const y = (i - (lineas.length - 1) / 2) * tam * 1.12; const g = C.createLinearGradient(0, y - tam / 2, 0, y + tam / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, brillo ? '#f0c27a' : '#cfd6e0'); C.fillStyle = g; C.fillText(l, 0, y); });
  C.shadowBlur = 0; if (sub) { C.font = `600 34px Inter, ${FUENTE}`; C.letterSpacing = '8px'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText(sub, 0, lineas.length * tam * 0.62 + 40); C.letterSpacing = '0px'; }
  C.restore(); }
V['trailer'] = { ...comunCapa, estilo: 'cine',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-ExtraBold.ttf', '800', 'normal']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    scene.background = new THREE.Color('#06080b'); scene.fog = new THREE.Fog('#0a0d12', 6, 18); pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#9fb6d6'); hemi.groundColor.set('#2a2018'); hemi.intensity = 1.05;
    const sol = new THREE.DirectionalLight('#ffb070', 1.6); sol.position.set(-6, 5, -2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -0.0005; scene.add(sol);
    const contraluz = new THREE.SpotLight('#ffd9a8', 60, 14, 0.5, 0.6, 1.4); contraluz.position.set(-3.6, 3.2, -3.0); contraluz.target.position.set(-3.6, 0.8, 0.0); scene.add(contraluz, contraluz.target);
    renderer.toneMappingExposure = 1.3;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'moderno' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); montarMesaSenor(this, r, 3);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 48), new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); r.mundo.add(this.halo);
    const c = this.c = { mundo: cue('mundo'), donde: cue('donde'), camareros: cue('camareros'), hombre: cue('hombre'), levanto: cue('levanto'), mano: cue('mano'), veinte: cue('veinte'), cuarenta: cue('cuarenta'), una: cue('una'), hora: cue('hora'), nadie: cue('nadie'),
      hasta: cue('hasta'), descubrio: cue('descubrio'), tarjeta: cue('tarjeta'), este: cue('este'), espera: cue('espera'), termina: cue('termina'), mano2: cue('mano', 2), levantada: cue('levantada'), proximamente: cue('proximamente'), bar: cue('bar') };
    duracion = palabras[palabras.length - 1].fin + 0.15; c.fin = duracion;
    const m = this.mS, yoP = this.yoP, mano = this.manoP, cen = this.cenS, P = this.phS, n = this.nrmS, fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]];
    const T = (a, de, a2, mira, mira2, fov = 38, barrido = 0) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    const mont = c.este - 0.1, paso = (c.mano2 - 0.25 - mont) / 6;
    this.tomas = [
      T(0, [0.5, 1.7, 3.2], [0.2, 1.65, 2.6], [-1.0, 1.2, -1.5], [-1.4, 1.2, -1.8], 40),
      T(c.donde - 0.1, [-0.4, 0.75, 3.4], [0.2, 0.8, 3.1], [-2.0, 1.3, 0.9], [0.4, 1.3, 0.9], 32),
      T(c.hombre - 0.15, [m.x + 1.4, 1.35, m.z + 1.6], [m.x + 0.8, 1.35, m.z + 0.9], yoP, yoP, 30),
      T(c.levanto - 0.15, [m.x + 0.8, 1.05, m.z + 0.95], [m.x + 0.6, 1.15, m.z + 0.7], [m.x + 0.2, 1.45, m.z - 0.6], mano, 40),
      T(c.veinte + 0.35, [m.x + 0.6, 1.45, m.z + 0.5], [m.x + 0.5, 1.42, m.z + 0.35], yoP, yoP, 30),
      T(c.cuarenta + 0.35, [m.x - 1.2, 1.9, m.z + 1.8], [m.x - 1.0, 1.85, m.z + 1.5], yoP, yoP, 30),
      T(c.hora + 0.35, [m.x + 0.4, 1.6, m.z + 0.55], [m.x + 0.32, 1.58, m.z + 0.42], [m.x + 0.2, 1.65, m.z - 0.6], mano, 34),
      T(c.nadie - 0.1, [1.6, 1.1, 3.4], [1.6, 1.15, 2.6], [1.4, 1.0, -4.0], [1.4, 1.0, -4.0], 34),
      T(c.hasta - 0.15, fr(cen, [1.1, 0.45, -1.6]), fr(cen, [0.55, 0.25, -0.8]), cen.toArray(), cen.toArray(), 30),
      T(c.tarjeta - 0.1, fr(cen, [0.3, 0.1, -0.45]), fr(cen, [0.22, 0.06, -0.35]), cen.toArray(), cen.toArray(), 30),
      T(mont, fr(P, [n.x * 0.55 + 0.1, 0.12, n.z * 0.55]), fr(P, [n.x * 0.45, 0.08, n.z * 0.45]), P.toArray(), P.toArray(), 34),
      T(mont + paso, [-3.8, 2.1, -3.4], [-4.0, 2.0, -3.8], [-4.7, 1.62, -5.25], [-4.7, 1.62, -5.25], 36),
      T(mont + paso * 2, [-0.6, 0.6, -0.6], [-1.4, 0.6, -0.2], [-2.4, 1.1, 0.4], [-3.0, 1.1, 0.3], 44),
      T(mont + paso * 3, [m.x + 0.55, 1.05, m.z + 0.6], [m.x + 0.4, 1.0, m.z + 0.45], [m.x - 0.12, 0.88, m.z - 0.38], [m.x - 0.12, 0.88, m.z - 0.38], 32),
      T(mont + paso * 4, [m.x + 0.6, 1.45, m.z + 0.5], [m.x + 0.45, 1.42, m.z + 0.3], yoP, yoP, 30),
      T(mont + paso * 5, [3.0, 2.6, 3.4], [-1.5, 3.0, 3.6], [-2.0, 0.8, -1.0], [-3.0, 0.8, -1.2], 46),
    ];
    this.mont = mont; this.paso = paso;
    efectos = [['riser', c.mundo - 0.2], ['hit', c.hombre], ['hit', c.mano + 0.1], ['hit', c.veinte], ['tick', c.veinte + 0.4], ['hit', c.cuarenta], ['tick', c.cuarenta + 0.4], ['hit', c.hora], ['whoosh', c.nadie - 0.15], ['riser', c.hasta],
      ['hit', c.tarjeta + 0.05], ['ding', c.tarjeta + 0.15], ...[0, 1, 2, 3, 4, 5].map(i => ['whoosh', mont + paso * i]), ['tap', mont + 0.1], ['hit', c.mano2 - 0.25], ['riser', c.levantada + 0.3], ['hit', c.proximamente - 0.05]];
    this.musica = 'ambient_b'; this.volMusica = 0.55;
  },
  actualizar(t) {
    const c = this.c, k = this.camarero, mont = this.mont, paso = this.paso;
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); });
    const resuelto = t > mont; senorAnim(this, t, !resuelto && t > c.levanto - 0.1, 1.6);
    if (entre(t, c.levanto - 0.1, c.mano + 0.2)) { const kk = prog(t, c.levanto - 0.1, c.mano + 0.2); this.yo.bD.hombro.rotation.x = lerp(-0.2, -2.85, kk); this.yo.bD.codo.rotation.x = lerp(-0.4, -0.1, kk); }
    if (resuelto) { this.yo.bD.hombro.rotation.x = -1.4; this.yo.bD.codo.rotation.x = -0.9; this.yo.hablar(t, 0.2); }
    movilSenor(this, t, mont - 0.2, mont + 0.15, mont + paso, 'cartaV', { mesa: 3, sel: 2, enviado: t > mont + 0.3 });
    this.canaS.visible = t > mont + paso * 3 - 0.05;
    // camarero: pasa a cámara lenta y luego corre con la caña
    k.reset(); k.g.visible = true; k.bandeja.visible = false;
    if (entre(t, c.donde - 0.2, c.hombre)) { const kk = prog(t, c.donde - 0.2, c.hombre); k.g.position.set(lerp(-2.4, 0.6, kk), 0, 0.9); k.g.rotation.y = Math.PI / 2; k.andar(t * 0.7, 0.8); k.cabeza.rotation.y = 0.6; }
    else if (entre(t, mont + paso * 2, mont + paso * 3)) { const kk = prog(t, mont + paso * 2, mont + paso * 3); k.g.position.set(lerp(-1.2, -3.0, kk), 0, lerp(0.6, 0.15, kk)); k.g.rotation.y = -1.8; k.andar(t * 3, 1.2); k.bandeja.visible = true; }
    else k.g.visible = false;
    if (k.bandeja.visible) { k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15); }
    // la tarjeta brilla al descubrirla
    this.halo.position.copy(this.cenS).addScaledVector(this.nrmS, 0.02); this.halo.lookAt(this.halo.position.clone().add(this.nrmS)); const kh = entre(t, c.hasta, mont) ? prog(t, c.hasta, c.tarjeta) : 0; this.halo.material.opacity = 0.8 * kh; this.halo.scale.setScalar(1 + 0.2 * Math.sin(t * 5));
    const pulso = 0.5 + 0.5 * Math.sin(t * 8); this.pantBarra.userData.pintar('barra', t > mont + paso ? { nuevo: true, mesa: 3, detalle: '1 × Caña', estado: 'NUEVO', pulso } : { nuevo: false });
    this.desenfoque = camara2(t, this.tomas) * 0.5; cam.position.x += Math.sin(t * 0.9) * 0.004; cam.position.y += Math.sin(t * 1.3) * 0.003;
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.hombre, c.veinte, c.cuarenta, c.hora, c.tarjeta, c.mano2 - 0.25]) { const d = t - g; if (d >= 0 && d < 0.3) temblor = Math.max(temblor, (1 - d / 0.3) * 10); } return { desenfoque: this.desenfoque, temblor }; },
  capa(t) {
    const c = this.c;
    // etalonaje frío/cálido
    C.save(); C.globalCompositeOperation = 'soft-light'; const g = C.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,90,120,0.55)'); g.addColorStop(0.6, 'rgba(20,60,90,0.2)'); g.addColorStop(1, 'rgba(255,140,40,0.45)'); C.fillStyle = g; C.fillRect(0, 0, W, H); C.restore();
    vineta();
    // rótulos de tráiler
    const card = (a, b, lineas, op = {}) => { if (entre(t, a, b)) cartelCine(lineas, Math.min(prog(t, a, a + 0.15), 1 - prog(t, b - 0.12, b)), op); };
    card(0, c.donde - 0.1, ['EN UN', 'MUNDO…'], { tam: 130 });
    card(c.veinte - 0.05, c.veinte + 0.35, ['20 MIN'], { tam: 190 });
    card(c.cuarenta - 0.05, c.cuarenta + 0.35, ['40 MIN'], { tam: 190 });
    card(c.una - 0.05, c.hora + 0.35, ['1 HORA'], { tam: 190 });
    card(c.este - 0.35, c.este - 0.1, ['ESTE SÁBADO'], { tam: 110 });
    card(c.mano2 - 0.25, c.proximamente - 0.15, ['LA MANO', 'LEVANTADA'], { tam: 150, brillo: true, sub: 'BASADO EN HECHOS REALES', fondo: 0.55 });
    card(c.proximamente - 0.15, c.fin, ['PRÓXIMAMENTE'], { tam: 104, sub: 'EN TU BAR', fondo: 0.45 });
    // bandas de cine
    C.fillStyle = '#000'; C.fillRect(0, 0, W, 250); C.fillRect(0, H - 250, W, 250);
  },
};

// ---------- Speedrun: pedir un café en un bar (marcador de tramos tipo directo de videojuego) ----------
// Avisa en consola si la cámara se mete en un muñeco (cabeza, cuerpo o manos): así los planos rotos salen en las muestras.
function vigilarCamara(t, munecos) {
  const v = new THREE.Vector3();
  for (const m of munecos) { if (!m || !m.g.visible) continue; m.g.updateMatrixWorld(true);
    const puntos = [[m.cabeza, 0.36], [m.raiz, 0.0], [m.bD.mano, 0.2], [m.bI.mano, 0.2]];
    for (let [o, r] of puntos) { o.getWorldPosition(v); if (o === m.raiz) { v.y += 1.08; r = 0.42; } const d = v.distanceTo(cam.position); if (d < r) console.warn(`CHOQUE t=${t.toFixed(2)} d=${d.toFixed(2)}`); }
  }
}
// Avisa si un muñeco atraviesa una mesa, una silla o a otra persona (para corregir trayectorias en las muestras).
function vigilarPaso(t, m, mesas, otros = []) {
  if (!m || !m.g.visible || m.sentado) return; const p = m.g.position;
  for (const me of mesas) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 0.75 && p.y < 0.75) console.warn(`CRUCE mesa t=${t.toFixed(2)} d=${d.toFixed(2)}`);
    for (const dz of [-0.78, 0.78]) { const dc = Math.hypot(p.x - me.x, p.z - (me.z + dz)); if (dc < 0.45 && p.y < 0.9) console.warn(`CRUCE silla t=${t.toFixed(2)} d=${dc.toFixed(2)}`); } }
  for (const o of otros) { if (!o || o === m || !o.g.visible) continue; const q = o.g.position; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 0.5 && Math.abs(p.y - q.y) < 1.4) console.warn(`CRUCE persona t=${t.toFixed(2)} d=${d.toFixed(2)}`); }
}
function mosca() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), matJ('#15151a', 0.4)));
  const ala = new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const alas = [-1, 1].map(s => { const a = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), ala); a.position.set(0.02 * s, 0.015, 0); a.rotation.x = -Math.PI / 2; g.add(a); return a; });
  g.userData.aletear = t => alas.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * Math.sin(t * 60) * 0.6)); return g;
}
function trofeo(x, y, s, color = '#ffd34d') {
  C.save(); C.translate(x, y); C.scale(s, s); C.fillStyle = color; C.strokeStyle = color; C.lineWidth = 5;
  C.beginPath(); C.moveTo(-18, -20); C.lineTo(18, -20); C.quadraticCurveTo(17, 6, 0, 10); C.quadraticCurveTo(-17, 6, -18, -20); C.fill();
  C.beginPath(); C.arc(-18, -10, 8, Math.PI * 0.5, Math.PI * 1.5); C.stroke(); C.beginPath(); C.arc(18, -10, 8, -Math.PI * 0.5, Math.PI * 0.5); C.stroke();
  C.fillRect(-3, 9, 6, 9); C.fillRect(-12, 17, 24, 6); C.restore();
}
function confeti(t, t0, semilla = 7) {
  if (t < t0) return; const r = azar(semilla), d = t - t0; if (d > 2.6) return;
  const cols = ['#ffd34d', '#22d3ee', '#ff4d8d', '#7c3aed', '#3ddc84', '#ffffff'];
  C.save(); for (let i = 0; i < 140; i++) { const x0 = r() * W, vy = 520 + r() * 700, vx = (r() - 0.5) * 500, giro = r() * 12, c = cols[i % cols.length], tam = 14 + r() * 16, del = r() * 0.25;
    const dd = d - del; if (dd < 0) continue; const x = x0 + vx * dd * 0.5, y = -40 + vy * dd + 300 * dd * dd - r() * 200;
    C.save(); C.translate(x, y); C.rotate(giro * dd + i); C.scale(1, Math.abs(Math.cos(dd * 9 + i))); C.fillStyle = c; C.fillRect(-tam / 2, -tam / 4, tam, tam / 2); C.restore(); }
  C.restore();
}
// panel de tramos (estilo LiveSplit): cabecera, filas con tiempo y diferencia, cronómetro grande
function panelSplits(k, { titulo, sub, filas, tiempo, color, brillo = 0, tachado = 0 }) {
  if (k <= 0) return; const X = 36, Y = 150, w = 620, fila = 66, h = 124 + filas.length * fila + 132;
  C.save(); C.translate(X, Y); C.globalAlpha = clamp(k * 1.5); C.translate(-(1 - k) * 160, 0);
  C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 30; C.fillStyle = 'rgba(10,8,22,0.86)'; rr(C, 0, 0, w, h, 26); C.fill(); C.shadowBlur = 0;
  C.lineWidth = 4; C.strokeStyle = color; rr(C, 0, 0, w, h, 26); C.stroke();
  C.fillStyle = '#fff'; C.font = `900 42px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(titulo, 28, 50);
  C.fillStyle = color; C.font = `800 28px Inter, ${FUENTE}`; C.fillText(sub, 28, 94);
  filas.forEach(([nombre, valor, delta, tono], i) => { const y = 124 + i * fila + fila / 2;
    if (tono === 'activa') { C.fillStyle = 'rgba(124,58,237,0.35)'; rr(C, 12, y - fila / 2 + 4, w - 24, fila - 8, 12); C.fill(); }
    C.fillStyle = tono === 'pendiente' ? 'rgba(255,255,255,0.45)' : '#fff'; C.font = `700 33px Inter, ${FUENTE}`; C.textAlign = 'left'; C.fillText(nombre, 28, y);
    C.textAlign = 'right'; C.font = `800 33px "DejaVu Sans Mono", monospace`;
    if (delta) { C.fillStyle = tono === 'oro' ? '#ffd34d' : tono === 'verde' ? '#3ddc84' : '#ff4d5e'; C.fillText(delta, w - 150, y); }
    C.fillStyle = tono === 'oro' ? '#ffd34d' : '#fff'; C.fillText(valor, w - 26, y); });
  const yT = 124 + filas.length * fila + 66; C.textAlign = 'right'; C.font = `900 112px "DejaVu Sans Mono", monospace`;
  C.shadowColor = color; C.shadowBlur = 18 + brillo * 40; C.fillStyle = color; C.fillText(tiempo, w - 24, yT); C.shadowBlur = 0;
  if (tachado > 0) { C.globalAlpha *= clamp(tachado); C.strokeStyle = '#ff4d5e'; C.lineWidth = 10; C.beginPath(); C.moveTo(24, yT); C.lineTo(24 + (w - 48) * clamp(tachado * 1.4), yT); C.stroke(); }
  C.restore();
}
function sello(txt, k, color, rot = -0.12, tam = 120, Y = 980) {
  if (k <= 0) return; const s = k < 1 ? lerp(2.2, 1, ease(k)) : 1; C.save(); C.translate(W / 2, Y); C.rotate(rot); C.scale(s, s); C.globalAlpha = clamp(k * 3);
  C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w = C.measureText(txt).width + 70, h = tam * 1.35;
  C.fillStyle = 'rgba(10,8,22,0.55)'; rr(C, -w / 2, -h / 2, w, h, 20); C.fill(); C.lineWidth = 12; C.strokeStyle = color; rr(C, -w / 2, -h / 2, w, h, 20); C.stroke();
  C.fillStyle = color; C.fillText(txt, 0, 6); C.restore();
}
V['speedrun'] = { ...comunCapa, estilo: 'speedrun',
  async montar() {
    ['speedrun', 'cafe', 'mano', 'camarero', 'cinco', 'diez', 'muerta', 'truco', 'tarjeta', 'pedido', 'mesa', 'cuarenta', 'segundos', 'record', 'mundial', 'runner', 'levantada'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#2a1d18'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff3e0'); hemi.groundColor.set('#6b3f2a'); hemi.intensity = 1.55;
    const sol = this.sol = new THREE.DirectionalLight('#ffe6c4', 2.1); sol.position.set(-5, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    const rim = new THREE.DirectionalLight('#b48cff', 0.9); rim.position.set(6, 4, -6); scene.add(rim);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'clasico' }); Object.assign(this, r);
    r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const M1 = this.M1 = r.mesas[3], M2 = this.M2 = r.mesas[4];
    this.gente.filter(g => [M1, M2].some(m => Math.abs(g.g.position.x - m.x) < 0.01)).forEach(g => (g.g.visible = false));
    this.gente = this.gente.filter(g => g.g.visible);
    const yo = this.yo = senorDeLaMano(); yo.g.position.set(M1.x, 0, M1.z - 0.72); r.mundo.add(yo.g);
    const ella = this.ella = muneco({ camisa: '#22b8cf', pantalon: '#2b2f3a', pelo: '#2a1a12', peinado: 'mono', piel: '#e9b48c' }); ella.sentar(); ella.g.position.set(M2.x, 0, M2.z - 0.72); r.mundo.add(ella.g);
    const tj = this.tj2 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M2.x + 0.24, 0.79, M2.z - 0.3); tj.rotation.y = Math.PI - 0.3; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3));
    this.mv2 = movil(); this.mv2.scale.setScalar(0.38); r.mundo.add(this.mv2); this.on = ondas();
    this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0));
    this.tazaMesa = tazaCafe(); this.tazaMesa.position.set(M2.x - 0.05, 0.79, M2.z - 0.38); r.mundo.add(this.tazaMesa);
    const k = this.camarero; k.bandeja.children.slice(1).forEach(o => (o.visible = false));
    this.tazaBand = tazaCafe(); this.tazaBand.position.set(0, 0.012, 0); k.bandeja.add(this.tazaBand);
    this.mosca = mosca(); r.mundo.add(this.mosca);
    this.paseantes = [{ camisa: '#ff4d8d', pelo: '#2a1a12' }, { camisa: '#ffd34d', pelo: '#7a3d1d', peinado: 'largo' }, { camisa: '#7c3aed', pelo: '#111111' }].map((o, i) => { const m = muneco({ pantalon: '#2b2f3a', piel: ['#f0c29a', '#e9b48c', '#c98d63'][i], ...o }); r.mundo.add(m.g); return m; });
    const c = this.c = { cafe: cue('cafe'), arranca: cue('arranca'), mano: cue('mano'), camarero: cue('camarero'), pasa2: cue('pasa', 2), cinco: cue('cinco'), diez: cue('diez'), esta: cue('esta'), muerta: cue('muerta'),
      pero: cue('pero'), mesa: cue('mesa'), truco: cue('truco'), toca: cue('toca'), tarjeta: cue('tarjeta'), cafe2: cue('cafe', 2), pedido: cue('pedido'), mesa2: cue('mesa', 2), cuarenta: cue('cuarenta'),
      record: cue('record'), mundial: cue('mundial'), y: cue('y', 3), runner: cue('runner'), sigue: cue('sigue'), levantada: cue('levantada') };
    duracion = palabras[palabras.length - 1].fin + 0.15; c.fin = duracion;
    const P = this.ph, n = this.nrm, cen = this.cen, fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]];
    const yoP = this.yoP = [M1.x, 1.4, M1.z - 0.72], mano = [M1.x + 0.42, 1.85, M1.z - 0.5], ellaP = [M2.x, 1.4, M2.z - 0.72], taza = this.tazaMesa.position;
    const T = (a, de, a2, mira, mira2, fov = 44, barrido = 0.16) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    this.tomas = [
      T(0, [-1.9, 1.75, 2.4], [-2.75, 1.55, 1.45], [-3.5, 1.45, -0.5], yoP, 46, 0),
      T(c.cafe - 0.1, [0.6, 2.7, 2.6], [-0.6, 2.3, 2.0], [-3.4, 1.2, -0.4], [-3.5, 1.3, -0.4], 48),
      T(c.arranca - 0.08, [-3.0, 1.55, 1.6], [-3.35, 1.5, 0.75], yoP, yoP, 40),
      T(c.mano - 0.08, [-2.4, 1.05, 1.0], [-2.7, 1.15, 0.65], [M1.x + 0.1, 1.45, M1.z - 0.72], [M1.x + 0.25, 1.6, M1.z - 0.65], 48),
      T(c.camarero - 0.1, [-5.0, 1.6, 4.1], [-2.3, 1.55, 4.1], [-4.6, 1.0, 0.6], [-2.1, 1.0, 0.6], 46),
      T(c.pasa2 - 0.1, [-2.1, 1.65, 4.1], [-4.8, 1.6, 4.1], [-2.2, 1.0, 0.6], [-4.6, 1.0, 0.6], 46),
      T(c.cinco - 0.08, [-0.8, 5.6, 2.6], [-1.9, 5.2, 1.7], [-3.0, 0.4, -1.0], [-3.3, 0.4, -0.8], 52),
      T(c.diez - 0.06, [-2.55, 1.35, 1.35], [-2.8, 1.4, 1.05], [-3.5, 1.5, -0.5], [-3.5, 1.55, -0.5], 40),
      T(c.esta - 0.06, [-3.6, 1.15, 1.7], [-3.6, 1.22, 1.2], [-3.6, 1.5, -0.5], [-3.6, 1.42, -0.5], 44, 0.12),
      T(c.pero - 0.08, [1.2, 1.9, 1.4], [2.7, 1.5, 0.3], [3.4, 1.2, -0.9], [3.4, 1.25, -0.9], 46, 0.2),
      T(c.mesa - 0.08, [4.4, 1.65, 1.1], [4.05, 1.55, 0.6], ellaP, [M2.x, 1.35, M2.z - 0.72], 42),
      T(c.toca - 0.08, fr(cen, [0.75, 0.45, -0.95]), fr(cen, [0.45, 0.3, -0.7]), cen.toArray(), cen.toArray(), 42),
      T(c.cafe2 - 0.1, fr(P, [n.x * 0.62 + 0.15, 0.16, n.z * 0.62]), fr(P, [n.x * 0.5, 0.1, n.z * 0.5 - 0.08]), P.toArray(), P.toArray(), 38),
      T(c.pedido - 0.08, [-3.6, 2.15, -3.1], [-3.95, 2.0, -3.5], [-4.7, 1.62, -5.25], [-4.7, 1.62, -5.25], 38),
      T(c.mesa2 - 0.3, [5.0, 2.3, 1.7], [4.65, 2.0, 1.15], [2.6, 1.0, -0.9], [2.95, 1.0, -0.5], 46),
      T(c.cuarenta - 0.06, fr(taza, [0.25, 0.42, 0.85]), fr(taza, [0.16, 0.3, 0.62]), fr(taza, [0, 0.05, 0]), fr(taza, [0, 0.05, 0]), 40),
      T(c.record - 0.08, [4.7, 1.9, 1.0], [2.6, 1.75, 1.3], [3.4, 1.3, -0.9], [3.4, 1.45, -0.9], 46, 0.14),
      T(c.mundial - 0.05, [2.0, 2.7, 1.8], [2.4, 2.45, 1.35], [3.3, 1.3, -0.7], [3.3, 1.35, -0.7], 46, 0.1),
      T(c.y - 0.1, [-1.2, 1.7, 1.6], [-2.6, 1.55, 0.7], yoP, yoP, 44, 0.2),
      T(c.sigue - 0.08, [-2.5, 1.5, 1.2], [-2.85, 1.7, 0.75], yoP, mano, 44),
    ];
    efectos = [['whoosh', c.cafe - 0.15], ['whoosh', c.arranca - 0.12], ['hit', c.arranca], ['whoosh', c.mano - 0.12], ['ding', c.mano + 0.1], ['whoosh', c.camarero - 0.15], ['whoosh', c.pasa2 - 0.15],
      ['whoosh', c.cinco - 0.12], ['hit', c.cinco], ['whoosh', c.diez - 0.1], ['hit', c.diez], ['whoosh', c.esta - 0.1], ['buzz', c.muerta], ['hit', c.muerta],
      ['whoosh', c.pero - 0.12], ['whoosh', c.mesa - 0.12], ['pop', c.truco], ['whoosh', c.toca - 0.12], ['tap', c.tarjeta + 0.05], ['ding', c.tarjeta + 0.12], ['whoosh', c.cafe2 - 0.12], ['ding', c.cafe2 + 0.2],
      ['whoosh', c.pedido - 0.12], ['ding', c.pedido + 0.15], ['whoosh', c.mesa2 - 0.32], ['ding', c.mesa2], ['whoosh', c.cuarenta - 0.1], ['riser', c.record - 1.0], ['whoosh', c.record - 0.12], ['hit', c.record], ['pop', c.record + 0.05],
      ['pop', c.mundial], ['whoosh', c.mundial - 0.08], ['whoosh', c.y - 0.12], ['whoosh', c.sigue - 0.1], ['whoosh', c.fin - 0.3]];
    for (let s = c.arranca; s < c.pero; s += 0.5) efectos.push(['tick', s]);
    for (let s = c.tarjeta; s < c.mesa2; s += 0.25) efectos.push(['tick', s]);
    this.musica = 'guitarra_bar'; this.volMusica = 0.4;
  },
  // segundos de cada cronómetro (cámara rápida)
  t1(t) { const c = this.c; if (t < c.arranca) return 0; return t < c.cinco ? (t - c.arranca) / (c.cinco - c.arranca) * 300 : t < c.diez ? lerp(300, 600, prog(t, c.cinco, c.diez)) : 600 + (t - c.diez) * 70; },
  t2(t) { const c = this.c; return clamp((t - c.tarjeta) / (c.mesa2 - c.tarjeta)) * 40; },
  actualizar(t) {
    const c = this.c, yo = this.yo, ella = this.ella, k = this.camarero, rapido = entre(t, c.arranca, c.pero);
    const a = 2.4 + this.t1(t) * 0.0012; this.sol.position.set(Math.cos(a) * 8, 9, Math.sin(a) * 8 + 2); this.sol.target.position.set(0, 0, -1);
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t * (rapido ? 3 : 1), i); if (Math.sin(t * (rapido ? 4 : 1.2) + i * 2) > 0.3) g.hablar(t * (rapido ? 2 : 1) + i); });
    // el señor: mano arriba y hacia fuera (no atraviesa la cabeza)
    yo.reset(); yo.respirar(t, 1); const canso = Math.max(0, Math.sin(t * 1.3)) * 0.18; const arriba = t > c.mano - 0.25 || t < c.arranca;
    if (arriba) { yo.bD.hombro.rotation.set(-2.8 + canso, 0, 0.32); yo.bD.codo.rotation.x = -0.12 - canso * 0.5; } else { yo.bD.hombro.rotation.x = -0.3; }
    yo.cejas.forEach((ce, s) => { ce.rotation.z = (s ? -1 : 1) * 0.25; });
    if (entre(t, c.diez - 0.06, c.esta - 0.06)) { yo.bI.hombro.rotation.set(-1.25, 0, -0.1); yo.bI.codo.rotation.x = -1.35; yo.cabeza.rotation.x = 0.18; }
    if (entre(t, c.esta - 0.06, c.pero)) { yo.cabeza.rotation.x = 0.45; yo.raiz.rotation.x = 0.08; }
    let mira = null;
    // camarero
    k.reset(); k.g.visible = true; k.bandeja.visible = false;
    const pasar = (t0, t1, x0, x1, z, band) => { if (!entre(t, t0, t1)) return false; const kk = (t - t0) / (t1 - t0); k.g.position.set(lerp(x0, x1, kk), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 2.8, 1); k.bandeja.visible = band; this.tazaBand.visible = band; mira = k.g.position; return true; };
    if (pasar(c.camarero - 0.15, c.pasa2 - 0.1, -5.6, -1.4, 1.25, false) || pasar(c.pasa2 - 0.1, c.cinco - 0.08, -1.6, -5.8, 1.25, true)) {}
    else if (entre(t, c.pedido + 0.12, c.y - 0.1)) { const kk = prog(t, c.pedido + 0.2, c.mesa2 - 0.15); k.g.position.set(lerp(0.2, 2.65, kk), 0, lerp(-2.6, -0.62, kk)); k.bandeja.visible = t < c.mesa2 - 0.05; this.tazaBand.visible = true;
      if (kk < 1) { k.g.rotation.y = Math.atan2(2.45, 1.98); k.andar(t * 2.6, 1); } else { k.g.rotation.y = Math.PI / 2; k.respirar(t, 2); k.bD.hombro.rotation.x = -1.0; k.hablar(t, 0.5); if (t > c.record) { k.bD.hombro.rotation.set(-2.6, 0, 0.3); k.bI.hombro.rotation.set(-2.6, 0, -0.3); } } }
    else k.g.visible = false;
    if (k.bandeja.visible) { k.bI.codo.rotation.x = Math.min(k.bI.codo.rotation.x, -1.45); k.bI.hombro.rotation.x = Math.min(k.bI.hombro.rotation.x, -0.15); }
    this.tazaMesa.visible = t > c.mesa2 - 0.05; this.tazaMesa.userData.actualizar(t, 1); this.tazaBand.userData.actualizar(t, 1);
    yo.cabeza.rotation.y += mira ? clamp(Math.atan2(mira.x - yo.g.position.x, mira.z - yo.g.position.z), -1.2, 1.2) * 0.8 : Math.sin(t * 0.6) * 0.12;
    // gente entrando y saliendo a cámara rápida
    this.paseantes.forEach((m, i) => { m.reset(); m.g.visible = entre(t, c.cinco - 0.1, c.pero - 0.12); if (!m.g.visible) return; const f = ((t * 0.6 + i * 0.37) % 1); const z = [2.0, -1.7, 2.7][i], dir = i % 2 ? -1 : 1;
      m.g.position.set(lerp(-5.5, 5.5, dir > 0 ? f : 1 - f), 0, z); m.g.rotation.y = dir * Math.PI / 2; m.andar(t * 3.4, 1); });
    // mosca dando vueltas a la mano al final
    yo.g.updateMatrixWorld(true); const pm = yo.bD.mano.getWorldPosition(new THREE.Vector3());
    this.mosca.visible = t > c.y - 0.1; this.mosca.position.set(pm.x + Math.cos(t * 7) * 0.16, pm.y + 0.08 + Math.sin(t * 11) * 0.04, pm.z + Math.sin(t * 7) * 0.16); this.mosca.rotation.y = -t * 7; this.mosca.userData.aletear(t);
    // chica: toca la tarjeta, pide y celebra el récord
    ella.reset(); ella.respirar(t, 3); let movilVis = false;
    if (entre(t, c.toca - 0.3, c.pedido + 0.4)) { movilVis = true; ella.bD.hombro.rotation.x = -1.2; ella.bD.codo.rotation.x = -0.5; ella.cabeza.rotation.x = 0.3; }
    if (t > c.record - 0.05) { const b = Math.sin(t * 14) * 0.15; ella.bD.hombro.rotation.set(-2.7 + b, 0, 0.35); ella.bI.hombro.rotation.set(-2.7 - b, 0, -0.35); ella.bD.codo.rotation.x = ella.bI.codo.rotation.x = -0.2; ella.hablar(t, 1); ella.raiz.position.y = Math.abs(Math.sin(t * 9)) * 0.05; }
    else if (t > c.mesa2) { ella.hablar(t, 0.5); ella.cabeza.rotation.x = 0.15; }
    this.mv2.visible = movilVis; ella.bD.hombro.visible = !entre(t, c.cafe2 - 0.1, c.pedido + 0.15);
    if (movilVis) { const kk = prog(t, c.toca - 0.2, c.tarjeta + 0.05); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv2.position.copy(lejos).lerp(this.ph, kk); this.mv2.lookAt(this.mv2.position.clone().add(this.nrm));
      const sel = t > c.cafe2 + 0.25 ? 1 : 0; this.mv2.userData.pantalla(t > c.tarjeta + 0.2 ? 'cartaDesayuno' : 'bloqueo', t > c.tarjeta + 0.2 ? { mesa: 2, sel, enviado: t > c.pedido } : { hora: '08:47' }); }
    this.on.userData.actualizar(t, movilVis && entre(t, c.tarjeta - 0.05, c.cafe2) ? 1 : 0, this.mv2.getWorldPosition(new THREE.Vector3()), this.cen);
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    this.pantBarra.userData.pintar('barra', t > c.pedido ? { nuevo: true, mesa: 2, detalle: '1 × Café con leche', estado: 'NUEVO', pulso } : { nuevo: false });
    this.pantCoc.userData.pintar('cocina', { nuevo: false });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    this.desenfoque = camara2(t, this.tomas); if (t > c.fin - 0.3) this.desenfoque = Math.max(this.desenfoque, 14 * prog(t, c.fin - 0.3, c.fin));
    vigilarCamara(t, [yo, ella, k, ...this.gente, ...this.paseantes]);
  },
  fx(t) { const c = this.c; let temblor = 0; for (const g of [c.arranca, c.cinco, c.diez, c.muerta, c.record]) { const d = t - g; if (d >= 0 && d < 0.3) temblor = Math.max(temblor, (1 - d / 0.3) * 14); }
    let zoom = 1; for (const g of [c.arranca, c.cinco, c.diez, c.record, c.mundial]) { const d = t - g; if (d >= 0 && d < 0.4) zoom = Math.max(zoom, 1 + 0.09 * (1 - d / 0.4)); }
    const flash = t >= c.record && t < c.record + 0.18 ? 0.55 * (1 - (t - c.record) / 0.18) : 0; return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; velos();
    const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, mmssd = s => `${mmss(s)}.${Math.floor((s % 1) * 10)}`;
    // run muerta: viñeta roja
    if (entre(t, c.muerta - 0.05, c.pero)) { C.save(); C.globalAlpha = 0.35 * prog(t, c.muerta - 0.05, c.muerta + 0.1); C.fillStyle = '#c01030'; C.globalCompositeOperation = 'multiply'; C.fillRect(0, 0, W, H); C.restore(); }
    const fase2 = entre(t, c.pero - 0.1, c.y - 0.1), cambio = t >= c.pero - 0.1 && t < c.pero + 0.25 ? prog(t, c.pero - 0.1, c.pero + 0.25) : 1;
    if (!fase2) {
      const t1 = this.t1(t), muerta = t > c.muerta - 0.05;
      const filas = [['Sentarse', t > c.arranca ? '0:02' : '—', t > c.arranca ? '-0:01' : '', t > c.arranca ? 'verde' : 'pendiente'],
        ['Levantar la mano', t > c.mano ? '0:05' : '—', t > c.mano ? '-0:02' : '', t > c.mano ? 'verde' : t > c.arranca ? 'activa' : 'pendiente'],
        ['Que te vea', '—', t > c.camarero ? `+${mmss(Math.max(0, t1 - 5))}` : '', t > c.mano ? 'activa' : 'pendiente'],
        ['Café en la mesa', '—', '', 'pendiente']];
      panelSplits(t < c.arranca ? 0 : t < c.y ? Math.min(1, entra(t, c.arranca)) : entra(t, c.y - 0.1), { titulo: 'PEDIR UN CAFÉ', sub: t > c.y ? 'MESA 1 · SIGUE ESPERANDO' : 'ANY% · MESA 1 · SIN TARJETA', filas, tiempo: mmss(t1), color: t1 > 240 ? '#ff4d5e' : '#ffffff', tachado: muerta && t < c.pero ? prog(t, c.muerta - 0.05, c.muerta + 0.25) : 0 });
    } else {
      const t2 = this.t2(t), oro = s => t > s;
      const filas = [['Tocar la tarjeta', oro(c.tarjeta) ? '0:01' : '—', oro(c.tarjeta) ? '-4:59' : '', oro(c.tarjeta) ? 'oro' : 'activa'],
        ['Pedir', oro(c.pedido) ? '0:06' : '—', oro(c.pedido) ? '-9:54' : '', oro(c.pedido) ? 'oro' : oro(c.tarjeta) ? 'activa' : 'pendiente'],
        ['Que te vea', oro(c.pedido + 0.2) ? '0:07' : '—', oro(c.pedido + 0.2) ? 'SKIP' : '', oro(c.pedido + 0.2) ? 'oro' : 'pendiente'],
        ['Café en la mesa', oro(c.mesa2) ? '0:40' : '—', oro(c.mesa2) ? '-14:52' : '', oro(c.mesa2) ? 'oro' : oro(c.pedido + 0.2) ? 'activa' : 'pendiente']];
      panelSplits(cambio, { titulo: 'PEDIR UN CAFÉ', sub: 'ANY% · MESA 2 · CON TARJETA', filas, tiempo: mmssd(t2), color: t >= c.mesa2 ? '#ffd34d' : '#3ddc84', brillo: t >= c.mesa2 ? 0.5 + 0.5 * Math.sin(t * 10) : 0 });
    }
    gancho(['SPEEDRUN:', 'PEDIR UN CAFÉ', 'EN UN BAR'], 1 - prog(t, c.arranca - 0.25, c.arranca - 0.05));
    if (entre(t, c.arranca, c.arranca + 0.55)) golpeIOS('¡GO!', W / 2, 900, prog(t, c.arranca, c.arranca + 0.18) * 1.01, 230, true);
    if (entre(t, c.muerta - 0.05, c.pero - 0.1)) sello('RUN MUERTA', prog(t, c.muerta - 0.05, c.muerta + 0.15) * 1.01, '#ff4d5e', -0.12, 120, 1150);
    if (entre(t, c.truco - 0.05, c.toca + 0.05)) sello('ATAJO', prog(t, c.truco - 0.05, c.truco + 0.12) * 1.01, '#22d3ee', 0.08, 140, 1150);
    if (entre(t, c.record - 0.05, c.y - 0.12)) { const kk = prog(t, c.record - 0.05, c.record + 0.15) * 1.01; sello('RÉCORD MUNDIAL', kk, '#ffd34d', -0.06, 104, 1190); if (kk > 0.6) { trofeo(W / 2, 1040, 2.6 + 0.15 * Math.sin(t * 9)); } }
    confeti(t, c.record);
    if (entre(t, c.cuarenta - 0.1, c.y - 0.12)) pildora('¿Tu récord esperando en un bar?', W / 2, 1560, entra(t, c.cuarenta - 0.1), { tono: 'oscuro', tam: 44 });
    if (t > c.y - 0.1) pildora('Etiqueta al que siempre levanta la mano', W / 2, 1560, entra(t, c.y - 0.1), { tono: 'oscuro', tam: 40 });
  },
};

// ---------- «Cosas que solo pasan en los bares de España»: 5 gags, cada uno en un bar (solo se ve el bar activo) ----------
V['cosas'] = { ...comunCapa, estilo: 'cosas',
  async montar() {
    ['cosas', 'españa', 'cuenta', 'firmando', 'aire', 'ahora', 'voy', 'vuelve', 'tapa', 'ibas', 'amigos', 'pagar', 'tarjeta', 'caña', 'nadie'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1c1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff3e0'); hemi.groundColor.set('#6b4a3a'); hemi.intensity = 1.6;
    const sol = this.sol = new THREE.DirectionalLight('#ffe6c4', 2.0); sol.position.set(-5, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    renderer.toneMappingExposure = 1.1;
    const bar = tema => { const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema }); r.placa.visible = false; r.tj.visible = false; const p = poblar(r.mundo, r.mesas); return { ...r, ...p }; };
    const quitar = (B, idx) => { const m = B.mesas[idx]; B.gente.filter(g => Math.abs(g.g.position.x - m.x) < 0.01 && Math.abs(g.g.position.z - m.z) < 1).forEach(g => (g.g.visible = false)); B.gente = B.gente.filter(g => g.g.visible); };
    const A = this.A = bar('taberna'), B = this.B = bar('moderno'), Cc = this.Cc = bar('clasico'), D = this.D = bar('cafeteria');
    this.bares = [A, B, Cc, D];
    // 1 · taberna: firma en el aire (mesa 3) · 5 · tarjeta (mesa 4)
    quitar(A, 3); quitar(A, 4);
    const cli1 = this.cli1 = muneco({ camisa: '#e85d4a', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#e9b48c' }); cli1.sentar(); cli1.g.position.set(A.mesas[3].x, 0, A.mesas[3].z - 0.72); A.mundo.add(cli1.g);
    const cli5 = this.cli5 = muneco({ camisa: '#22b8cf', pantalon: '#2b2f3a', pelo: '#7a3d1d', peinado: 'mono', piel: '#f0c29a' }); cli5.sentar(); cli5.g.position.set(A.mesas[4].x, 0, A.mesas[4].z - 0.72); A.mundo.add(cli5.g);
    const M5 = A.mesas[4]; const tj = this.tj5 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M5.x + 0.24, 0.79, M5.z - 0.3); tj.rotation.y = Math.PI - 0.3; A.mundo.add(tj);
    A.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3));
    this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0)); this.mv = movil(); this.mv.scale.setScalar(0.38); A.mundo.add(this.mv); this.on = ondas();
    this.cana5 = cana(); this.cana5.position.set(M5.x - 0.15, 0.79, M5.z - 0.42); A.mundo.add(this.cana5);
    // 2 · moderno: «¡ahora voy!» (mesa 4)
    quitar(B, 4); const cli2 = this.cli2 = muneco({ camisa: '#7c3aed', pantalon: '#2b2f3a', pelo: '#111111', peinado: 'corto', piel: '#c98d63' }); cli2.sentar(); cli2.g.position.set(B.mesas[4].x, 0, B.mesas[4].z - 0.72); B.mundo.add(cli2.g);
    // 3 · clásico: la tapa llega cuando te ibas (mesa 3, de pie)
    quitar(Cc, 3); this.cli3 = [{ camisa: '#2e9e5b', pelo: '#5a3a26', piel: '#f2c49b' }, { camisa: '#ffd34d', pelo: '#7a3d1d', peinado: 'largo', piel: '#e9b48c' }].map((o, i) => { const m = muneco({ pantalon: '#2f3a56', ...o }); m.g.position.set(-3.0 + i * 0.75, 0, 1.0 - i * 0.4); m.g.rotation.y = Math.PI / 2; Cc.mundo.add(m.g); return m; });
    this.tapa = bravas(); this.tapa.position.set(-3.4, 0.79, 0.15); Cc.mundo.add(this.tapa); Cc.camarero.bandeja.children.slice(1).forEach(o => (o.visible = false)); this.tapaBand = bravas(); this.tapaBand.scale.setScalar(0.9); this.tapaBand.position.set(0, 0.012, 0); Cc.camarero.bandeja.add(this.tapaBand);
    // 4 · cafetería: tres amigos peleándose por pagar en la barra
    this.amigos = [{ camisa: '#ff4d8d', pelo: '#2a1a12' }, { camisa: '#3f7dfb', pelo: '#111111', peinado: 'mono' }, { camisa: '#ffb020', pelo: '#5a3a26' }].map((o, i) => { const m = muneco({ pantalon: '#2b2f3a', piel: ['#f0c29a', '#c98d63', '#e9b48c'][i], ...o }); m.g.position.set(-4.1 + i * 0.8, 0, -4.45); m.g.rotation.y = Math.PI; D.mundo.add(m.g);
      const tc = caja(0.14, 0.09, 0.012, ['#ffd34d', '#22d3ee', '#3ddc84'][i], 0.01); tc.position.set(0, -0.32, 0.03); tc.rotation.x = Math.PI / 2; m.bD.codo.add(tc); return m; });
    D.camarero.g.visible = false; this.barman = muneco({ camisa: '#ffffff', chaleco: '#1f6b54', pantalon: '#1d1b22', pelo: '#3a2418', piel: '#eab48a' }); this.barman.g.position.set(-3.3, 0, -6.0); D.mundo.add(this.barman.g);
    const c = this.c = { pasan: cue('pasan'), bares: cue('bares'), una: cue('una'), cuenta: cue('cuenta'), firmando: cue('firmando'), dos: cue('dos'), camarero: cue('camarero'), ahora: cue('ahora'), no: cue('no'), vuelve: cue('vuelve'),
      tres: cue('tres'), tapa: cue('tapa'), llega: cue('llega'), cuando: cue('cuando'), ibas: cue('ibas'), cuatro: cue('cuatro'), amigos: cue('amigos'), peleandose: cue('peleandose'), pagar: cue('pagar'),
      cinco: cue('cinco'), tocas: cue('tocas'), tarjeta: cue('tarjeta'), cana: cue('caña'), llega2: cue('llega', 2), antes: cue('antes'), nadie: cue('nadie') };
    duracion = palabras[palabras.length - 1].fin + 0.15; c.fin = duracion;
    const fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]], P = this.ph, cen = this.cen, cp = this.cana5.position;
    const T = (a, bar, de, a2, mira, mira2, fov = 44, barrido = 0.16) => ({ a, bar, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    const m1 = A.mesas[3], cara1 = [m1.x, 1.42, m1.z - 0.72], mano1 = [m1.x + 0.42, 1.75, m1.z - 0.45];
    this.tomas = [
      T(0, 0, [0.5, 2.6, 3.6], [-1.2, 2.0, 2.4], [-2.5, 1.0, -1.5], [-3.2, 1.1, -1.0], 50, 0),
      T(c.pasan - 0.05, 3, [3.5, 3.0, 3.2], [1.4, 2.6, 3.4], [-1.0, 0.8, -2.0], [-2.0, 0.9, -2.5], 50, 0),
      T(c.bares - 0.05, 1, [-3.0, 2.4, 3.2], [-1.0, 2.1, 3.4], [1.0, 0.9, -2.0], [2.0, 1.0, -1.5], 50, 0),
      T(c.una - 0.05, 0, [-2.2, 1.6, 2.2], [-2.55, 1.55, 1.7], [-3.5, 1.5, -0.4], [-3.45, 1.55, -0.4], 44, 0),
      T(c.firmando - 0.08, 0, [-2.1, 1.8, 1.4], [-2.35, 1.8, 1.05], [-3.3, 1.65, -0.2], [-3.3, 1.7, -0.15], 46),
      T(c.dos - 0.05, 1, [-2.6, 1.6, 3.55], [1.2, 1.6, 3.55], [-2.2, 1.1, 0.9], [1.9, 1.1, 0.9], 48, 0),
      T(c.ahora - 0.08, 1, [3.95, 1.75, -1.55], [3.88, 1.7, -1.38], [2.75, 1.5, 0.9], [2.75, 1.55, 0.9], 40),
      T(c.no - 0.06, 1, [4.7, 1.9, 1.7], [4.5, 1.8, 1.4], [2.6, 1.2, -2.5], [2.7, 1.2, -3.5], 46),
      T(c.vuelve - 0.04, 1, [2.5, 1.95, 1.1], [2.7, 1.85, 0.8], [3.4, 1.0, -0.7], [3.4, 1.0, -0.75], 42),
      T(c.tres - 0.05, 2, [-0.6, 1.8, 3.3], [-1.3, 1.7, 2.8], [-3.0, 1.2, 0.3], [-2.8, 1.2, 0.4], 46, 0),
      T(c.llega - 0.08, 2, [-0.2, 1.9, 3.2], [-0.6, 1.8, 2.8], [-2.4, 1.0, -0.6], [-2.9, 1.0, -0.1], 46),
      T(c.cuando - 0.06, 2, [-4.7, 1.8, -1.0], [-4.45, 1.72, -0.75], [-2.5, 1.45, 0.8], [-2.5, 1.45, 0.75], 44),
      T(c.cuatro - 0.05, 3, [0.3, 1.9, -2.4], [-0.3, 1.8, -2.9], [-3.3, 1.3, -5.0], [-3.3, 1.3, -5.1], 46, 0),
      T(c.amigos - 0.06, 3, [-5.4, 2.3, -3.9], [-5.1, 2.2, -4.1], [-3.3, 1.3, -5.2], [-3.3, 1.3, -5.2], 44),
      T(c.peleandose - 0.06, 3, [-0.8, 1.8, -3.7], [-1.1, 1.72, -3.95], [-3.4, 1.3, -5.1], [-3.4, 1.3, -5.1], 46),
      T(c.pagar - 0.05, 3, [-3.05, 2.35, -3.75], [-3.1, 2.25, -3.95], [-3.3, 1.55, -6.0], [-3.3, 1.55, -6.0], 40),
      T(c.cinco - 0.05, 0, [0.8, 2.0, 3.0], [1.8, 1.8, 2.4], [3.4, 1.1, -0.6], [3.4, 1.1, -0.7], 46, 0),
      T(c.tocas - 0.06, 0, fr(cen, [0.75, 0.45, -0.95]), fr(cen, [0.45, 0.3, -0.7]), cen.toArray(), cen.toArray(), 42),
      T(c.cana - 0.08, 0, [-0.6, 1.55, 2.0], [1.4, 1.55, 1.8], [-0.5, 1.1, -2.4], [2.3, 1.1, -0.9], 48),
      T(c.llega2 - 0.06, 0, fr(cp, [0.3, 0.42, 0.85]), fr(cp, [0.2, 0.3, 0.62]), fr(cp, [0, 0.08, 0]), fr(cp, [0, 0.08, 0]), 42),
      T(c.antes - 0.08, 0, [4.7, 1.95, 0.7], [4.4, 1.85, 0.4], [2.4, 1.4, -3.0], [2.4, 1.45, -3.0], 46),
    ];
    efectos = [['whoosh', c.pasan - 0.1], ['whoosh', c.bares - 0.1], ['hit', c.una], ['pop', c.una + 0.05], ['whoosh', c.firmando - 0.1], ['tick', c.firmando + 0.2], ['tick', c.firmando + 0.4],
      ['hit', c.dos], ['pop', c.dos + 0.05], ['whoosh', c.ahora - 0.1], ['pop', c.ahora], ['whoosh', c.no - 0.08], ['buzz', c.vuelve], ['whoosh', c.vuelve - 0.06],
      ['hit', c.tres], ['pop', c.tres + 0.05], ['whoosh', c.llega - 0.1], ['whoosh', c.cuando - 0.08], ['pop', c.cuando + 0.1],
      ['hit', c.cuatro], ['pop', c.cuatro + 0.05], ['whoosh', c.amigos - 0.08], ['whoosh', c.peleandose - 0.08], ['whoosh', c.pagar - 0.07], ['tap', c.peleandose + 0.3], ['tap', c.pagar + 0.2],
      ['hit', c.cinco], ['pop', c.cinco + 0.05], ['whoosh', c.tocas - 0.08], ['tap', c.tarjeta + 0.05], ['ding', c.tarjeta + 0.15], ['whoosh', c.cana - 0.1], ['whoosh', c.llega2 - 0.08], ['ding', c.llega2 + 0.1], ['pop', c.llega2 + 0.12], ['whoosh', c.antes - 0.1], ['whoosh', c.fin - 0.3]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.4;
  },
  gag(t) { const c = this.c; return t < c.una ? -1 : t < c.dos ? 0 : t < c.tres ? 1 : t < c.cuatro ? 2 : t < c.cinco ? 3 : 4; },
  manoFirma(t) { const m = this.cli1; m.bD.hombro.rotation.set(-2.25 + 0.13 * Math.sin(t * 15), 0, 0.45 + 0.14 * Math.sin(t * 7.5)); m.bD.codo.rotation.x = -0.55 + 0.1 * Math.sin(t * 15 + 1); },
  actualizar(t) {
    const c = this.c; const T = this.tomas; let i = 0; for (let k = 0; k < T.length; k++) if (t >= T[k].a) i = k; const activo = T[i].bar;
    this.bares.forEach((b, k) => (b.mundo.visible = k === activo));
    const A = this.A, B = this.B, Cc = this.Cc, D = this.D;
    for (const b of this.bares) { b.gente.forEach((g, j) => { g.reset(); g.respirar(t, j); if (Math.sin(t * 1.3 + j * 2) > 0.3) g.hablar(t + j); }); b.cocinero.reset(); b.cocinero.respirar(t, 4); b.camarero.reset(); b.camarero.g.visible = b !== D; b.camarero.g.position.set(-1.6, 0, -4.4); b.camarero.respirar(t, 2); b.camarero.bandeja.visible = false; }
    // 1 · firma en el aire
    const c1 = this.cli1; c1.reset(); c1.respirar(t, 1); c1.cabeza.rotation.y = 0.45; if (entre(t, c.una - 0.1, c.dos)) { this.manoFirma(t); c1.hablar(t, 0.6); c1.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * -0.15)); }
    // 5 · tarjeta y caña antes que nadie (misma taberna)
    const c5 = this.cli5; c5.reset(); c5.respirar(t, 3); let movilVis = false;
    if (entre(t, c.tocas - 0.3, c.cana)) { movilVis = true; c5.bD.hombro.rotation.x = -1.2; c5.bD.codo.rotation.x = -0.5; c5.cabeza.rotation.x = 0.3; }
    if (t > c.llega2 + 0.1) { c5.bD.hombro.rotation.set(-2.2, 0, 0.2); c5.bD.codo.rotation.x = -0.9; c5.hablar(t, 0.8); c5.cabeza.rotation.y = 0; }
    c5.bD.hombro.visible = !entre(t, c.tarjeta + 0.3, c.cana); this.mv.visible = movilVis; if (movilVis) { const kk = prog(t, c.tocas - 0.2, c.tarjeta + 0.05); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv.position.copy(lejos).lerp(this.ph, kk); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      this.mv.userData.pantalla(t > c.tarjeta + 0.15 ? 'cartaDesayuno' : 'bloqueo', t > c.tarjeta + 0.15 ? { mesa: 4, sel: 1, enviado: t > c.tarjeta + 0.6 } : { hora: '22:14' }); }
    this.on.userData.actualizar(t, movilVis && entre(t, c.tarjeta - 0.05, c.tarjeta + 0.8) ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    this.cana5.visible = t > c.llega2 + 0.05;
    const kA = A.camarero; if (entre(t, c.cana - 0.12, c.fin)) { const kk = prog(t, c.cana - 0.1, c.llega2 + 0.05); kA.g.position.set(lerp(-0.6, 2.65, kk), 0, lerp(-2.6, -0.62, kk)); kA.bandeja.visible = kk < 1; kA.bandeja.children[1].visible = true;
      if (kk < 1) { kA.g.rotation.y = Math.atan2(3.25, 1.98); kA.andar(t * 3.6, 1); } else { kA.g.rotation.y = Math.PI / 2; kA.respirar(t, 2); kA.bD.hombro.rotation.x = -1.0; } }
    if (kA.bandeja.visible) { kA.bI.codo.rotation.x = -1.5; kA.bI.hombro.rotation.x = -0.15; kA.bandeja.rotation.x = 1.65; }
    if (t > c.antes - 0.1 && activo === 0) A.gente.forEach((g, j) => { g.bD.hombro.rotation.set(-2.75, 0, 0.3); g.bD.codo.rotation.x = -0.15; const d = new THREE.Vector3().subVectors(c5.g.position, g.g.position); g.cabeza.rotation.y = clamp(Math.atan2(d.x, d.z) - g.g.rotation.y, -1.2, 1.2); g.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * 0.25)); });
    // 2 · «¡ahora voy!» y no vuelve
    const c2 = this.cli2; c2.reset(); c2.respirar(t, 2); const kB = B.camarero;
    if (t < c.vuelve - 0.04) { c2.bD.hombro.rotation.set(t > c.camarero ? -2.7 : -0.3, 0, 0.3); c2.cabeza.rotation.y = -0.4; }
    else { c2.raiz.rotation.x = 0.35; c2.cabeza.rotation.x = 0.55; c2.bD.hombro.rotation.set(-1.4, 0, 0.1); c2.bI.hombro.rotation.set(-1.4, 0, -0.1); }
    if (entre(t, c.dos - 0.1, c.vuelve - 0.04)) { const t0 = c.dos - 0.1;
      if (t < c.ahora - 0.1) { const kk = prog(t, t0, c.ahora - 0.1); kB.g.position.set(lerp(-3.0, 2.7, kk), 0, 0.9); kB.g.rotation.y = Math.PI / 2; kB.andar(t * 2.8, 1); }
      else if (t < c.no - 0.06) { kB.g.position.set(2.75, 0, 0.9); kB.g.rotation.y = Math.PI / 2; kB.respirar(t, 2); kB.cabeza.rotation.y = 1.0; kB.bI.hombro.rotation.set(-2.3, 0, -0.35); kB.bI.codo.rotation.x = -0.9; kB.hablar(t, 1); }
      else { const kk = prog(t, c.no - 0.06, c.vuelve); kB.g.position.set(lerp(2.75, 2.8, kk), 0, lerp(0.9, -5.6, kk)); kB.g.rotation.y = Math.PI; kB.andar(t * 3.2, 1.2); } }
    else kB.g.visible = activo !== 1 ? true : t < c.dos;
    if (activo === 1 && t > c.vuelve - 0.04) kB.g.visible = false; else kB.g.visible = true;
    // 3 · la tapa llega cuando te ibas
    const kC = Cc.camarero; this.tapa.visible = t > c.cuando - 0.15;
    this.cli3.forEach((m, j) => { m.reset(); if (t < c.llega) { m.andar(t * 2.2 + j * 0.3, 0.8); m.g.position.x = -3.0 + j * 0.75 + (t - c.tres) * 0.25; } else { m.g.position.x = -3.0 + j * 0.75 + (c.llega - c.tres) * 0.25; m.respirar(t, j); const objetivo = Math.atan2(-3.6 - m.g.position.x, 0.2 - m.g.position.z); m.g.rotation.y = lerp(Math.PI / 2, objetivo, prog(t, c.llega, c.llega + 0.4)); m.cabeza.rotation.x = 0.35; if (t > c.ibas - 0.1) { m.hablar(t + j, 0.8); m.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * -0.2)); } } });
    if (entre(t, c.tres, c.cuatro)) { const kk = prog(t, c.tapa - 0.2, c.cuando - 0.2); kC.g.position.set(lerp(-1.0, -2.75, kk), 0, lerp(-3.4, -0.35, kk)); kC.bandeja.visible = t < c.cuando - 0.15; kC.bandeja.children[1].visible = false;
      if (kk < 1) { kC.g.rotation.y = Math.atan2(-1.75, 3.05); kC.andar(t * 2.6, 1); } else { kC.g.rotation.y = -Math.PI / 2 + 0.4; kC.respirar(t, 2); kC.bD.hombro.rotation.x = -0.9; kC.hablar(t, 0.4); } }
    if (kC.bandeja.visible) { kC.bI.codo.rotation.x = -1.5; kC.bI.hombro.rotation.x = -0.15; kC.bandeja.rotation.x = 1.65; }
    // 4 · la pelea por pagar
    const bm = this.barman; bm.reset(); bm.respirar(t, 5); bm.cabeza.rotation.y = Math.sin(t * 6) * 0.5; bm.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * 0.3)); bm.bD.hombro.rotation.set(-0.8, 0, -0.6); bm.bI.hombro.rotation.set(-0.8, 0, 0.6);
    this.amigos.forEach((m, j) => { m.reset(); const f = t * 9 + j * 2.1; m.bD.hombro.rotation.set(-1.45 + 0.25 * Math.sin(f), 0, (1 - j) * 0.25); m.bD.codo.rotation.x = -0.1; m.bI.hombro.rotation.set(-0.9, 0, (j - 1) * 0.6 + 0.3 * Math.sin(f + 1)); m.raiz.position.x = 0.07 * Math.sin(f * 0.7); m.raiz.rotation.z = 0.08 * Math.sin(f * 0.5); m.hablar(t + j, 1); m.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * -0.2)); m.cabeza.rotation.y = 0.4 * Math.sin(f * 0.4); });
    this.desenfoque = camara2(t, this.tomas); if (t > c.fin - 0.3) this.desenfoque = Math.max(this.desenfoque, 14 * prog(t, c.fin - 0.3, c.fin));
    const vis = [c1, c5, this.cli2, ...this.cli3, ...this.amigos, this.barman, ...this.bares[activo].gente, this.bares[activo].camarero];
    vigilarCamara(t, vis.filter(m => this.bares[activo].mundo.children.includes(m.g)));
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1; for (const g of [c.una, c.dos, c.tres, c.cuatro, c.cinco, c.vuelve, c.llega2]) { const d = t - g; if (d >= 0 && d < 0.3) temblor = Math.max(temblor, (1 - d / 0.3) * 12); if (d >= 0 && d < 0.4) zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.4)); }
    let flash = 0; for (const g of [c.una, c.dos, c.tres, c.cuatro, c.cinco]) { const d = t - g + 0.05; if (d >= 0 && d < 0.15) flash = Math.max(flash, 0.5 * (1 - d / 0.15)); } return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; velos(); const g = this.gag(t);
    gancho(['COSAS QUE SOLO', 'PASAN EN LOS', 'BARES DE ESPAÑA'], 1 - prog(t, c.una - 0.25, c.una - 0.05));
    if (g >= 0) { capitulosIOS(['1', '2', '3', '4', '5'], g);
      const ini = [c.una, c.dos, c.tres, c.cuatro, c.cinco][g], tit = ['LA CUENTA EN EL AIRE', '«¡AHORA VOY!»', 'LA TAPA TARDÍA', 'LA PELEA POR PAGAR', 'LA TARJETA'][g];
      const k = entra(t, ini - 0.05); C.save(); C.translate(W / 2, 250); C.scale(k, k); C.globalAlpha = clamp(k * 2);
      C.font = `900 54px Inter, ${FUENTE}`; const w = C.measureText(tit).width + 150; C.fillStyle = '#c60b1e'; rr(C, -w / 2, -48, w, 96, 48); C.fill();
      C.fillStyle = '#ffc400'; C.beginPath(); C.arc(-w / 2 + 48, 0, 40, 0, 7); C.fill(); C.fillStyle = '#c60b1e'; C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(String(g + 1), -w / 2 + 48, 3);
      C.fillStyle = '#fff'; C.fillText(tit, 35, 3); C.restore(); }
    // rastro de la firma en el aire
    if (entre(t, c.firmando - 0.08, c.dos - 0.05)) { const pts = []; const v = new THREE.Vector3(); for (let k = 0; k <= 14; k++) { const tt = t - k * 0.035; this.manoFirma(tt); this.cli1.g.updateMatrixWorld(true); this.cli1.bD.mano.getWorldPosition(v); const [x, y, ok] = proyectar(v); if (ok) pts.push([x, y]); } this.manoFirma(t);
      C.save(); C.strokeStyle = '#ffffff'; C.lineCap = 'round'; C.lineJoin = 'round'; C.shadowColor = '#ffd34d'; C.shadowBlur = 20; for (let k = 1; k < pts.length; k++) { C.globalAlpha = 1 - k / pts.length; C.lineWidth = 16 - k * 0.8; C.beginPath(); C.moveTo(...pts[k - 1]); C.lineTo(...pts[k]); C.stroke(); } C.restore(); }
    if (entre(t, c.ahora - 0.06, c.no - 0.06)) { const v = new THREE.Vector3(); this.B.camarero.cabeza.getWorldPosition(v); v.y += 0.45; const [x, y] = proyectar(v); bocadillo('¡AHORA VOY!', clamp(x, 240, W - 240), clamp(y, 420, 1200), prog(t, c.ahora - 0.06, c.ahora + 0.1) * 1.01); }
    if (entre(t, c.vuelve - 0.04, c.tres - 0.05)) sello('3 HORAS DESPUÉS', prog(t, c.vuelve - 0.04, c.vuelve + 0.12) * 1.01, '#ffffff', -0.08, 92, 700);
    if (entre(t, c.llega2 + 0.05, c.fin)) sello('EN 58 SEGUNDOS', prog(t, c.llega2 + 0.05, c.llega2 + 0.2) * 1.01, '#3ddc84', 0.06, 96, 700);
    if (t > c.tres - 0.05) pildora('¿Cuál te ha pasado a ti?', W / 2, 1560, entra(t, c.tres - 0.05), { tono: 'oscuro', tam: 44 });
  },
};

// ---------- «Satisfactorio»: sin voz, solo imágenes que gustan (caña perfecta, cañas en cadena, tarjetas, platos, pirámide) ----------
function vasoLlenable() {
  const g = new THREE.Group(), h = 0.2;
  const vidrio = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, h, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); vidrio.position.y = h / 2; g.add(vidrio);
  const fondo = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.4 })); fondo.position.y = 0.006; g.add(fondo);
  const gc = new THREE.CylinderGeometry(0.054, 0.043, h * 0.96, 24); gc.translate(0, h * 0.48, 0);
  const cerveza = new THREE.Mesh(gc, new THREE.MeshStandardMaterial({ color: '#f2a91f', roughness: 0.2, emissive: '#6a3a00', emissiveIntensity: 0.45 })); cerveza.position.y = 0.01; g.add(cerveza);
  const espuma = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.056, 1, 24), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.9 })); g.add(espuma);
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.userData.nivel = (k, kEsp = null) => { k = clamp(k); cerveza.visible = k > 0.01; cerveza.scale.y = Math.max(0.001, k * 0.86); const e = kEsp ?? clamp((k - 0.55) / 0.45) * 0.16; espuma.visible = k > 0.05; espuma.scale.y = Math.max(0.004, e * h * 0.5 + 0.004); espuma.position.y = 0.01 + k * 0.86 * h * 0.96 + espuma.scale.y / 2; };
  g.userData.nivel(0); return g;
}
V['satisfactorio'] = { ...comunCapa, estilo: 'moderno',
  async montar() {
    scene.background = new THREE.Color('#14181b'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0;
    hemi.color.set('#fff0e6'); hemi.groundColor.set('#4a3a40'); hemi.intensity = 1.9;
    const sol = new THREE.DirectionalLight('#ffe2c4', 2.0); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    const focoBarra = new THREE.SpotLight('#ffd9a8', 30, 8, 0.6, 0.5, 1.4); focoBarra.position.set(-3.2, 3.2, -3.8); focoBarra.target.position.set(-3.2, 1.1, -5.3); scene.add(focoBarra, focoBarra.target);
    renderer.toneMappingExposure = 1.12;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'moderno' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.camarero.g.visible = false;
    const Y = 1.13;
    // barra propia, despejada, delante de las mesas (la del bar tiene caja y pantallas)
    const bs = new THREE.Group(); bs.position.set(-1.4, 0, 2.5); r.mundo.add(bs);
    bs.add(en3(caja(3.6, 1.05, 0.6, '#1b2326', 0.04), 0, 0.525, 0)); bs.add(en3(caja(3.8, 0.08, 0.74, '#8a5a33', 0.03, 0.35), 0, 1.09, 0));
    for (let x = -1.6; x <= 1.6; x += 0.45) bs.add(en3(caja(0.36, 0.7, 0.03, '#2b3337', 0.02), x, 0.52, 0.31));
    bs.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    // 1 · grifo y caña perfecta
    this.G0 = vasoLlenable(); this.G0.position.set(-3.0, Y, 2.5); r.mundo.add(this.G0);
    const grifo = new THREE.Group(); grifo.position.set(-3.0, Y, 2.5); r.mundo.add(grifo);
    const cromo = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 0.9, roughness: 0.18 });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 16), cromo); col.position.set(0, 0.25, -0.16); grifo.add(col);
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 12), cromo); brazo.rotation.x = Math.PI / 2; brazo.position.set(0, 0.46, -0.08); grifo.add(brazo);
    const boca = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.06, 12), cromo); boca.position.set(0, 0.42, 0); grifo.add(boca);
    this.palanca = new THREE.Group(); this.palanca.position.set(0, 0.52, -0.14); grifo.add(this.palanca); const pal = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.16, 10), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.4 })); pal.position.y = 0.08; this.palanca.add(pal);
    this.chorro = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 1, 10), new THREE.MeshStandardMaterial({ color: '#f5b52e', emissive: '#7a4200', emissiveIntensity: 0.5, roughness: 0.1 })); r.mundo.add(this.chorro);
    // 2 · fila de cañas en cadena
    this.fila = [0, 1, 2, 3, 4, 5].map(i => { const v = vasoLlenable(); v.position.set(-0.4 - i * 0.4, Y, 2.66); r.mundo.add(v); return v; });
    // 3 · tarjetas cayendo en cada mesa con aro de luz
    this.tjs = [0, 4, 3, 1, 2, 5].map(n => r.mesas[n]).map((m, i) => { const t = tarjetaMenu(); t.scale.setScalar(0.42); t.rotation.y = i * 1.1; r.mundo.add(t);
      const aro = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 40), new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); aro.rotation.x = -Math.PI / 2; aro.position.set(m.x, 0.8, m.z); r.mundo.add(aro); return { t, aro, m }; });
    // 4 · platos deslizándose a su sitio
    this.platos = [0, 1, 2, 3, 4].map(i => { const b = bravas(); b.position.set(0.35, Y, 2.3); r.mundo.add(b); return b; });
    // 5 · pirámide de cañas en la mesa del centro
    const M0 = r.mesas[0]; this.piramide = []; for (let fila = 0; fila < 4; fila++) for (let k = 0; k < 4 - fila; k++) { const v = vasoLlenable(); v.userData.nivel(1, 0.16); v.userData.dest = new THREE.Vector3(M0.x + (k - (3 - fila) / 2) * 0.122, 0.795 + fila * 0.212, M0.z); r.mundo.add(v); this.piramide.push(v); }
    duracion = 15.0; const c = this.c = { cana: 0, fila: 2.6, tarjetas: 5.0, platos: 7.5, pira: 9.9, final: 12.6, vuelta: 14.15, fin: 15.0 };
    const T = (a, de, a2, mira, mira2, fov = 40, barrido = 0.16, up) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido, up });
    const g0 = [-3.0, Y + 0.12, 2.5];
    this.tomas = [
      T(0, [-2.55, 1.42, 3.15], [-2.65, 1.38, 3.02], g0, g0, 34, 0),
      T(1.25, [-2.82, 1.2, 2.86], [-2.86, 1.23, 2.8], [-3.0, Y + 0.15, 2.5], [-3.0, Y + 0.19, 2.5], 30),
      T(c.fila, [0.55, 1.42, 2.95], [0.3, 1.38, 2.85], [-1.4, 1.18, 2.66], [-1.6, 1.18, 2.66], 38),
      T(c.tarjetas, [0.95, 1.65, 0.95], [0.78, 1.52, 0.72], [0.1, 0.95, -0.45], [0.1, 0.92, -0.45], 46),
      T(c.tarjetas + 0.8, [2.35, 1.75, 1.15], [2.5, 1.62, 0.95], [3.5, 0.95, -0.3], [3.5, 0.92, -0.3], 46),
      T(c.tarjetas + 1.6, [-2.3, 1.75, 1.55], [-2.45, 1.62, 1.35], [-3.5, 0.95, 0.1], [-3.5, 0.92, 0.1], 46),
      T(c.platos, [0.95, 1.36, 2.35], [0.78, 1.34, 2.4], [-1.4, 1.15, 2.3], [-1.4, 1.15, 2.3], 40),
      T(c.pira, [0.95, 1.05, 0.95], [-0.6, 1.2, 1.0], [0.0, 1.05, -0.35], [0.0, 1.1, -0.35], 40),
      T(c.final, [4.6, 3.15, 3.3], [4.1, 3.1, 2.95], [-0.6, 0.6, -2.0], [-0.6, 0.6, -2.0], 56),
      T(c.vuelta, [-1.6, 2.1, 3.7], [-2.55, 1.42, 3.15], [-2.4, 1.0, 2.5], g0, 40, 0.1),
      T(c.fin, [-2.55, 1.42, 3.15], [-2.55, 1.42, 3.15], g0, g0, 34, 0),
    ];
    efectos = [['tap', 0.15], ['chorro', 0.2], ['clink', 2.25]];
    for (let i = 0; i < 6; i++) { efectos.push(['chorro_corto', c.fila + 0.1 + i * 0.3]); efectos.push(['clink', c.fila + 0.62 + i * 0.3]); }
    [0, 1, 2].forEach(i => { efectos.push(['pop', c.tarjetas + 0.2 + i * 0.8 + 0.32]); efectos.push(['whoosh', c.tarjetas + 0.7 + i * 0.8]); });
    this.platos.forEach((_, i) => { efectos.push(['whoosh', c.platos + 0.1 + i * 0.4]); efectos.push(['tap', c.platos + 0.1 + i * 0.4 + 0.42]); });
    this.piramide.forEach((_, i) => efectos.push(['clink', c.pira + 0.1 + i * 0.2 + 0.24])); efectos.push(['ding', c.pira + 0.1 + 9 * 0.2 + 0.3]);
    for (let s = c.final + 0.3; s < c.vuelta; s += 0.5) efectos.push(['tick', s]);
    efectos.push(['whoosh', c.fila - 0.1], ['whoosh', c.tarjetas - 0.1], ['whoosh', c.platos - 0.1], ['whoosh', c.pira - 0.1], ['whoosh', c.final - 0.1], ['whoosh', c.vuelta - 0.1]);
    this.musica = 'guitarra_bar'; this.volMusica = 0.3;
  },
  actualizar(t) {
    const c = this.c;
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); if (Math.sin(t * 1.2 + i * 2) > 0.4) g.hablar(t + i); }); this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // 1 · caña perfecta (y vacía otra vez al final: bucle)
    const lleno = t < c.vuelta ? prog(t, 0.25, 2.15) : 0; this.G0.userData.nivel(lleno); this.G0.visible = t < c.fila || t > c.vuelta - 0.2;
    const abierto = entre(t, 0.18, 2.1); this.palanca.rotation.x = abierto ? -0.55 : 0; const yb = 1.13 + 0.42 - 0.03, yl = 1.13 + 0.01 + lleno * 0.17;
    this.chorro.visible = abierto; this.chorro.scale.y = Math.max(0.01, yb - yl); this.chorro.position.set(-3.0, (yb + yl) / 2, 2.5);
    // 2 · fila en cadena
    this.fila.forEach((v, i) => { v.userData.nivel(prog(t, c.fila + 0.1 + i * 0.3, c.fila + 0.62 + i * 0.3)); v.visible = t < c.vuelta + 0.25; });
    // 3 · tarjetas caen con rebote y aro de luz (y laten juntas al final)
    this.tjs.forEach(({ t: tj, aro, m }, i) => { const t0 = c.tarjetas + (i < 3 ? 0.2 + i * 0.8 : 1.9 + i * 0.1), k = clamp((t - t0) / 0.32); const y = k < 1 ? lerp(3.2, 0.79, k * k) : 0.79 + Math.max(0, Math.sin((t - t0 - 0.32) * 18) * 0.06 * Math.exp(-(t - t0 - 0.32) * 8));
      tj.visible = t > t0 && !(i === 0 && t > c.pira - 0.12); tj.position.set(m.x + 0.1, y, m.z - 0.1); tj.rotation.y = [0.53, -0.67, 0.7][i] ?? i * 1.1; tj.rotation.y += (1 - k) * 3;
      const latido = t > c.final ? 0.5 + 0.5 * Math.sin((t - c.final) * 7) : 0; aro.material.opacity = t > t0 + 0.32 ? Math.max(0.9 * Math.exp(-(t - t0 - 0.32) * 3), latido * 0.9) : 0; aro.scale.setScalar(1 + (t > c.final ? latido * 0.4 : (t - t0) * 0.6)); });
    // 4 · platos al sitio exacto
    this.platos.forEach((b, i) => { const t0 = c.platos + 0.1 + i * 0.4, k = prog(t, t0, t0 + 0.42); b.visible = t > t0 - 0.05 && t < c.vuelta + 0.25; b.position.x = lerp(0.35, -0.2 - i * 0.55, k); b.rotation.y = k * 2.0; });
    // 5 · pirámide
    this.piramide.forEach((v, i) => { const t0 = c.pira + 0.1 + i * 0.2, k = clamp((t - t0) / 0.24); v.visible = t > t0; const d = v.userData.dest; v.position.set(d.x, d.y + (1 - k * k) * 0.7 + (k >= 1 ? Math.max(0, Math.sin((t - t0 - 0.24) * 22) * 0.012 * Math.exp(-(t - t0 - 0.24) * 10)) : 0), d.z); });
    this.desenfoque = camara2(t, this.tomas);
  },
  fx(t) { const c = this.c; const fin = c.pira + 0.1 + 9 * 0.2 + 0.3; let temblor = 0, zoom = 1; { const d = t - fin; if (d >= 0 && d < 0.35) { temblor = (1 - d / 0.35) * 8; zoom = 1 + 0.06 * (1 - d / 0.35); } } return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c; velos();
    if (t < c.pira) pildora('ESPERA A LA PIRÁMIDE', W / 2, 250, 1, { tono: 'marca', tam: 50 });
    else if (t < c.final) { const n = this.piramide.filter((v, i) => t > c.pira + 0.1 + i * 0.2 + 0.24).length; C.save(); C.font = `900 150px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineWidth = 14; C.strokeStyle = 'rgba(0,0,0,0.75)'; C.strokeText(`${n}/10`, W / 2, 300); C.fillStyle = n === 10 ? '#ffd34d' : '#fff'; C.fillText(`${n}/10`, W / 2, 300); C.restore(); }
    if (t > c.final - 0.05 && t < c.fin - 0.15) pildora('¿Cuántas veces lo has visto?', W / 2, 1560, entra(t, c.final - 0.05), { tono: 'oscuro', tam: 44 });
  },
};

// ---------- «¿Qué pasa si… levantan la mano a la vez?»: 1 · 10 · 100 · 1.000 · 1.000.000 y la tarjeta ----------
// Multitud barata: cada parte del muñeco es un InstancedMesh (miles de personas con 6 mallas).
function multitud(n, colocar, { escala = 1, semilla = 5 } = {}) {
  const R = azar(semilla), g = new THREE.Group(), dummy = new THREE.Object3D();
  const camisas = ['#e85d4a', '#3f7dfb', '#2e9e5b', '#ffb020', '#7c3aed', '#22b8cf', '#ff4d8d', '#f2f2f2', '#34405e'], pieles = ['#f2c49b', '#e9b48c', '#c98d63', '#8d5a3b'];
  const mk = (geo, color) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8, color: color || '#ffffff' }), n); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; g.add(m); return m; };
  const piernas = mk(new THREE.CapsuleGeometry(0.17, 0.5, 3, 8), '#2b2f3a'), cuerpo = mk(new THREE.CapsuleGeometry(0.23, 0.42, 3, 10)), cabeza = mk(new THREE.SphereGeometry(0.21, 12, 10)), pelo = mk(new THREE.SphereGeometry(0.222, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  const brazo = mk(new THREE.CapsuleGeometry(0.07, 0.48, 3, 6)), mano = mk(new THREE.SphereGeometry(0.08, 8, 6));
  const datos = []; const col = new THREE.Color();
  for (let i = 0; i < n; i++) { const p = colocar(i, R); datos.push({ ...p, fase: R() * 6.28, lado: R() > 0.5 ? 1 : -1 });
    col.set(camisas[Math.floor(R() * camisas.length)]); cuerpo.setColorAt(i, col); brazo.setColorAt(i, col);
    col.set(pieles[Math.floor(R() * pieles.length)]); cabeza.setColorAt(i, col); mano.setColorAt(i, col); col.set(['#2a1a12', '#5a3a26', '#111111', '#7a3d1d', '#c9a16a'][Math.floor(R() * 5)]); pelo.setColorAt(i, col); }
  [cuerpo, brazo, cabeza, mano, pelo].forEach(m => (m.instanceColor.needsUpdate = true));
  g.userData.actualizar = (t, arriba = 1, salto = 0) => {
    datos.forEach((d, i) => { const s = escala * (d.s || 1), y0 = (d.y || 0) + Math.max(0, Math.sin(t * 9 + d.fase)) * salto * 0.15 * s;
      const put = (m, x, y, z, rx = 0, rz = 0) => { dummy.position.set(d.x + x * s, y0 + y * s, d.z + z * s); dummy.rotation.set(rx, d.r || 0, rz); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
      put(piernas, 0, 0.42, 0); put(cuerpo, 0, 1.05, 0); put(cabeza, 0, 1.62, 0); put(pelo, 0, 1.66, -0.01);
      const ola = Math.sin(t * 6 + d.fase) * 0.15, a = lerp(0.15, Math.PI - 0.25 + ola, arriba), sx = 0.27 * d.lado;
      const bx = sx + Math.sin(a) * 0.3 * d.lado, by = 1.36 - Math.cos(a) * 0.3; put(brazo, bx, by, 0, 0, a * d.lado);
      put(mano, sx + Math.sin(a) * 0.6 * d.lado, 1.36 - Math.cos(a) * 0.6, 0); });
    [piernas, cuerpo, cabeza, pelo, brazo, mano].forEach(m => (m.instanceMatrix.needsUpdate = true)); };
  return g;
}
function texturaTierra() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#1d4f91'); g.addColorStop(0.5, '#2c6fbf'); g.addColorStop(1, '#1d4f91'); x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
  const P = (lon, lat) => [(lon + 180) / 360 * 2048, (90 - lat) / 180 * 1024];
  const tierra = (pts, color) => { x.fillStyle = color; x.beginPath(); pts.forEach(([lo, la], i) => { const [a, b] = P(lo, la); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); };
  tierra([[-10, 54], [-4, 59], [5, 62], [12, 66], [25, 71], [40, 68], [60, 70], [90, 75], [140, 72], [175, 66], [160, 58], [140, 50], [130, 40], [120, 30], [105, 20], [95, 15], [80, 8], [72, 20], [57, 25], [48, 30], [36, 36], [28, 41], [20, 40], [15, 38], [12, 44], [8, 44], [3, 43], [-2, 44], [-5, 48], [-3, 51]], '#7fae4f');
  tierra([[-17, 21], [-16, 28], [-10, 31], [-6, 35.8], [0, 35.5], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [20, -35], [17, -28], [12, -16], [9, -1], [9, 4], [-8, 4], [-15, 10]], '#c9a85c');
  tierra([[-9.3, 43], [-8, 43.7], [-1.8, 43.4], [3.2, 42.3], [3.3, 41.9], [0.8, 40.7], [0, 39], [-0.5, 38.3], [-2.1, 36.7], [-5.6, 36], [-7.4, 37.2], [-8.9, 37], [-8.8, 38.7], [-9.5, 39.4], [-8.9, 42]], '#e2c24a');
  tierra([[-168, 66], [-140, 70], [-95, 72], [-75, 62], [-60, 55], [-65, 45], [-75, 35], [-81, 25], [-97, 18], [-105, 22], [-117, 32], [-124, 40], [-125, 49], [-140, 59], [-160, 59]], '#7fae4f');
  tierra([[-80, 10], [-60, 8], [-35, -7], [-40, -22], [-58, -38], [-68, -55], [-75, -45], [-71, -18], [-81, -3]], '#7fae4f');
  x.fillStyle = 'rgba(255,255,255,0.55)'; const R = azar(9); for (let i = 0; i < 70; i++) { x.beginPath(); x.ellipse(R() * 2048, R() * 1024, 40 + R() * 120, 10 + R() * 25, R() * 0.5, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const dirLatLon = (lat, lon) => { const phi = (lon + 180) * Math.PI / 180, th = (90 - lat) * Math.PI / 180; return new THREE.Vector3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)); };
V['escala'] = { ...comunCapa, estilo: 'escala',
  async montar() {
    ['persona', 'mano', 'nada', 'diez', 'camarero', 'agobia', 'cien', 'tiembla', 'mil', 'calle', 'millon', 'espacio', 'tarjeta', 'silencio', 'todo'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1c1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e0'); hemi.groundColor.set('#6b4a3a'); hemi.intensity = 1.6;
    const sol = this.sol = new THREE.DirectionalLight('#ffe6c4', 2.0); sol.position.set(-5, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol, sol.target);
    renderer.toneMappingExposure = 1.1;
    // --- el bar
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'clasico' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const yo = this.yo = muneco({ camisa: '#ffb020', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f2c49b' }); yo.sentar(); yo.g.position.set(r.mesas[0].x, 0, r.mesas[0].z - 0.72); r.mundo.add(yo.g);
    this.sentados = [yo, ...this.gente];
    // 100: el bar a reventar (de pie entre las mesas)
    const libres = []; const R0 = azar(21); while (libres.length < 90) { const x = -5.3 + R0() * 10.6, z = -4.6 + R0() * 7.8; if (r.mesas.some(m => Math.hypot(m.x - x, m.z - z) < 1.15) || (x < -0.6 && z < -4.2) || libres.some(q => Math.hypot(q.x - x, q.z - z) < 0.55)) continue; libres.push({ x, z, r: (R0() - 0.5) * 1.5 }); }
    this.lleno = multitud(libres.length, i => libres[i], { semilla: 3 }); r.mundo.add(this.lleno);
    // tarjetas y pedidos (final)
    this.tjs = r.mesas.map((m, i) => { const t = tarjetaMenu(); t.scale.setScalar(0.3); t.position.set(m.x + 0.22, 0.79, m.z - 0.05); t.rotation.y = 0.3; r.mundo.add(t); return t; });
    this.pedidos = r.mesas.map((m, i) => { const g = new THREE.Group(); const a = cana(); a.position.set(-0.15, 0, -0.25); const b = cana(); b.position.set(0.12, 0, 0.25); const c = bravas(); c.position.set(-0.1, 0, 0.05); g.add(a, b, c); g.position.set(m.x, 0.79, m.z); r.mundo.add(g); return g; });
    const M4 = r.mesas[4], tj4 = this.tjs[4]; tj4.position.set(M4.x + 0.24, 0.79, M4.z - 0.3); tj4.rotation.y = Math.PI - 0.3; r.mundo.updateMatrixWorld(true);
    this.cen = tj4.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0));
    this.mv = movil(); this.mv.scale.setScalar(0.38); r.mundo.add(this.mv); this.on = ondas();
    this.clienteTj = this.gente.find(g => Math.abs(g.g.position.x - M4.x) < 0.01 && g.g.position.z < M4.z);
    // --- la calle (1.000), lejos del bar
    const calle = this.calle = new THREE.Group(); calle.position.set(200, 0, 0); scene.add(calle);
    const asf = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#3a3d44', roughness: 0.95 })); asf.rotation.x = -Math.PI / 2; calle.add(asf);
    const acera = new THREE.Mesh(new THREE.BoxGeometry(200, 0.15, 5), new THREE.MeshStandardMaterial({ color: '#a8a39a', roughness: 0.9 })); acera.position.set(0, 0.075, 2.5); calle.add(acera);
    const R1 = azar(7); for (let k = -9; k <= 9; k++) { if (k === 0) continue; const h = 6 + R1() * 10, w = 11.4; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), new THREE.MeshStandardMaterial({ color: ['#d9a48a', '#e8d2a8', '#b9c7cf', '#c98d63', '#efe2c8', '#9fb39a'][Math.abs(k) % 6], roughness: 0.9 })); b.position.set(k * 12, h / 2, -5); calle.add(b);
      for (let fx = 0; fx < 3; fx++) for (let fy = 0; fy < Math.floor(h / 3); fy++) { const v = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ color: R1() > 0.4 ? '#ffd98a' : '#2a3140' })); v.position.set(k * 12 - 3.5 + fx * 3.5, 2.2 + fy * 3, 0.02); calle.add(v); } }
    const fach = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5, 10), new THREE.MeshStandardMaterial({ color: '#7a2a22', roughness: 0.85 })); fach.position.set(0, 2.5, -5); calle.add(fach);
    const ventanas = [-3.8, 3.8].map(x => { const v = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ color: '#ffcf7a' })); v.position.set(x, 2.0, 0.02); calle.add(v); return v; });
    const puerta = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.8), new THREE.MeshBasicMaterial({ color: '#ffcf7a' })); puerta.position.set(0, 1.4, 0.02); calle.add(puerta);
    const cartel = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.1), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#1b1420'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffd34d'; x.font = '900 92px Inter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAR', 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() })); cartel.position.set(0, 4.1, 0.05); calle.add(cartel);
    const cola = []; const R2 = azar(13); for (let i = 0; i < 1000; i++) { const f = i / 1000; let x, z; if (i < 60) { x = (R2() - 0.5) * 10; z = 0.6 + R2() * 1.6; } else { x = 2 + f * 110 + (R2() - 0.5) * 2.2; z = 1.2 + R2() * 3.4 + (f > 0.5 ? (R2()) * 6 : 0); } cola.push({ x, z, r: (R2() - 0.5) * 2, y: 0.15 }); }
    for (let i = 0; i < 1000; i++) if (i % 2) cola[i].x = -cola[i].x * 0.9;
    this.cola = multitud(1000, i => cola[i], { semilla: 8 }); calle.add(this.cola);
    // --- la ciudad (1.000.000) vista desde arriba
    const ciudad = this.ciudad = new THREE.Group(); ciudad.position.set(0, 0, 600); scene.add(ciudad);
    const sueloC = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: '#4a4d55' })); sueloC.rotation.x = -Math.PI / 2; ciudad.add(sueloC);
    const nB = 50 * 50, ed = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), nB); const dm = new THREE.Object3D(), cc = new THREE.Color(); const R3 = azar(4); let k = 0;
    for (let i = 0; i < 50; i++) for (let j = 0; j < 50; j++) { const h = 6 + R3() * R3() * 40; dm.position.set((i - 25) * 22, h / 2, (j - 25) * 22); dm.scale.set(15, h, 15); dm.updateMatrix(); ed.setMatrixAt(k, dm.matrix); cc.set(['#d9a48a', '#e8d2a8', '#b9c7cf', '#c98d63', '#efe2c8'][Math.floor(R3() * 5)]); ed.setColorAt(k++, cc); }
    ciudad.add(ed);
    const nP = 60000, pos = new Float32Array(nP * 3), cols = new Float32Array(nP * 3); const pal = ['#ffd34d', '#ff4d8d', '#22d3ee', '#ffffff', '#3ddc84', '#ff8a3d'].map(c => new THREE.Color(c));
    for (let i = 0; i < nP; i++) { const calleX = R3() > 0.5; const a = (Math.floor(R3() * 50) - 25) * 22 + 11 + (R3() - 0.5) * 5, b = (R3() - 0.5) * 1100; pos[i * 3] = calleX ? a : b; pos[i * 3 + 1] = 0.6; pos[i * 3 + 2] = calleX ? b : a; const q = pal[Math.floor(R3() * pal.length)]; cols.set([q.r, q.g, q.b], i * 3); }
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gp.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    ciudad.add(new THREE.Points(gp, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true })));
    // --- la Tierra con manos saliendo de España
    const tierra = this.tierra = new THREE.Group(); tierra.position.set(0, 0, -3000); scene.add(tierra);
    const globo = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 64), new THREE.MeshStandardMaterial({ map: texturaTierra(), roughness: 0.85 })); tierra.add(globo); this.globo = globo;
    const atm = new THREE.Mesh(new THREE.SphereGeometry(10.5, 64, 48), new THREE.MeshBasicMaterial({ color: '#7cc7ff', transparent: true, opacity: 0.16, side: THREE.BackSide })); tierra.add(atm);
    const estrellas = new Float32Array(3000 * 3); const R4 = azar(2); for (let i = 0; i < 3000; i++) { const v = new THREE.Vector3(R4() - 0.5, R4() - 0.5, R4() - 0.5).normalize().multiplyScalar(400); estrellas.set([v.x, v.y, v.z], i * 3); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(estrellas, 3)); tierra.add(new THREE.Points(ge, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: '#ffffff' })));
    this.manosTierra = new THREE.Group(); globo.add(this.manosTierra); const R5 = azar(6);
    for (let i = 0; i < 55; i++) { const lat = 36.5 + R5() * 6.5, lon = -8.5 + R5() * 11; const d = dirLatLon(lat, lon); const h = new THREE.Group(); h.position.copy(d.clone().multiplyScalar(10)); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      const L = 0.8 + R5() * 0.7; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, L, 8), matJ(['#e85d4a', '#3f7dfb', '#2e9e5b', '#ffb020', '#ff4d8d'][i % 5])); b.position.y = L / 2; h.add(b); const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), matJ(['#f2c49b', '#e9b48c', '#c98d63'][i % 3])); m.position.y = L + 0.04; h.add(m); h.userData.L = L; this.manosTierra.add(h); }
    this.espana = dirLatLon(40, -3.5);
    const c = this.c = { mano: cue('mano'), nada: cue('nada'), y: cue('y'), diez: cue('diez'), camarero: cue('camarero'), agobia: cue('agobia'), cien: cue('cien'), tiembla: cue('tiembla'), mil: cue('mil'), calle: cue('calle'),
      millon: cue('millon'), espacio: cue('se', 3), y2: cue('y', 2), tocan: cue('tocan'), tarjeta: cue('tarjeta'), silencio: cue('silencio'), llega: cue('llega'), todo: cue('todo') };
    duracion = palabras[palabras.length - 1].fin + 0.2; c.fin = duracion;
    const T = (a, de, a2, mira, mira2, fov = 44, barrido = 0.16) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    const M0 = r.mesas[0], cara = [M0.x, 1.45, M0.z - 0.72], X = 200, CZ = 600, E = this.espana, TZ = -3000;
    const fr = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]], P = this.ph, cen = this.cen;
    const tierraCam = k => { const d = E.clone(); return [d.x * (14 + k) + 0, d.y * (14 + k), TZ + d.z * (14 + k)]; };
    this.tomas = [
      T(0, [0.95, 1.55, 1.35], [0.62, 1.5, 0.95], [0, 1.5, -1.0], [0.05, 1.55, -1.0], 42, 0),
      T(c.nada - 0.05, [3.6, 2.3, 3.2], [3.35, 2.2, 2.95], [-1.0, 1.0, -3.2], [-1.2, 1.0, -3.3], 50),
      T(c.y - 0.08, [-4.6, 1.25, 1.75], [3.4, 1.25, 1.75], [-4.2, 1.6, -1.2], [3.8, 1.6, -1.2], 48),
      T(c.camarero - 0.06, [1.9, 1.75, -0.4], [1.65, 1.7, -0.75], [0.5, 1.5, -2.0], [0.5, 1.55, -2.0], 42),
      T(c.cien - 0.06, [-4.6, 2.75, 2.4], [2.4, 2.65, -0.4], [-2.0, 1.6, -1.5], [4.0, 1.5, -3.0], 52),
      T(c.tiembla - 0.06, [-3.4, 1.95, -3.9], [-2.9, 1.85, -3.4], [0.5, 1.7, 0.6], [0.6, 1.7, 0.8], 50),
      T(c.mil - 0.08, [X, 1.7, 6.5], [X + 4, 4.5, 17], [X, 2.0, 0], [X, 2.4, 0], 46, 0),
      T(c.calle - 0.06, [X + 10, 7, 14], [X + 22, 12, 24], [X + 30, 0, 4], [X + 55, 0, 5], 50),
      T(c.millon - 0.08, [11, 70, CZ + 40], [11, 420, CZ + 140], [11, 0, CZ + 11], [11, 0, CZ + 11], 55, 0),
      T(c.espacio - 0.06, tierraCam(30), tierraCam(14), [0, 0, TZ], [0, 0, TZ], 45, 0),
      T(c.y2 - 0.06, fr(cen, [0.85, 0.5, -1.05]), fr(cen, [0.5, 0.32, -0.75]), cen.toArray(), cen.toArray(), 42, 0),
      T(c.silencio - 0.05, [4.2, 2.8, 3.4], [3.9, 2.65, 3.0], [-0.6, 0.9, -1.8], [-0.7, 0.9, -1.9], 52),
      T(c.llega - 0.08, [2.2, 1.7, 1.2], [2.35, 1.6, 0.95], [3.4, 0.95, -0.25], [3.4, 0.95, -0.25], 44),
      T(c.fin - 0.42, [0.95, 1.55, 1.35], [0.9, 1.55, 1.3], [0, 1.5, -1.0], [0, 1.5, -1.0], 42, 0.12),
    ];
    efectos = [['hit', c.diez], ['murmullo1', c.y], ['hit', c.cien], ['murmullo2', c.cien - 0.1], ['riser', c.mil - 1.0], ['hit', c.mil], ['murmullo3', c.mil - 0.1], ['whoosh', c.millon - 0.1], ['hit', c.millon], ['whoosh', c.espacio - 0.1], ['hit', c.espacio],
      ['whoosh', c.nada - 0.08], ['whoosh', c.camarero - 0.08], ['pop', c.agobia + 0.1], ['whoosh', c.tiembla - 0.08], ['whoosh', c.calle - 0.08], ['whoosh', c.y2 - 0.08], ['tap', c.tarjeta + 0.05], ['ding', c.tarjeta + 0.15],
      ['pop', c.llega], ['pop', c.llega + 0.15], ['pop', c.llega + 0.3], ['ding', c.todo], ['whoosh', c.fin - 0.45]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.42; this.silencioMusica = [c.silencio - 0.05, c.llega - 0.1];
  },
  nivel(t) { const c = this.c; return t < c.y - 0.08 ? 0 : t < c.cien - 0.06 ? 1 : t < c.mil - 0.08 ? 2 : t < c.millon - 0.08 ? 3 : t < c.espacio - 0.06 ? 4 : t < c.y2 - 0.06 ? 5 : 6; },
  actualizar(t) {
    const c = this.c, n = this.nivel(t);
    const enBar = n <= 2 || n === 6; this.mundo.visible = enBar; this.calle.visible = n === 3; this.ciudad.visible = n === 4; this.tierra.visible = n === 5; this.sol.visible = n !== 5;
    scene.background.set(n === 3 ? '#ff9a6b' : n === 4 ? '#8fc3ea' : n === 5 ? '#02030a' : '#1c1512'); hemi.intensity = n === 5 ? 1.5 : 1.6;
    const final = n === 6, bajan = final && t > c.silencio - 0.1;
    // sentados: mano arriba (1 → 10)
    this.sentados.forEach((m, i) => { m.reset(); m.respirar(t, i); const sube = i === 0 ? prog(t, 0.2, c.mano + 0.1) : n >= 1 ? prog(t, c.y + i * 0.03, c.y + 0.2 + i * 0.03) : 0;
      const k = bajan ? 1 - prog(t, c.silencio - 0.1, c.silencio + 0.25) : (final ? 1 : sube); if (t > c.fin - 0.45) { if (i === 0) { m.bD.hombro.rotation.set(-2.8 * prog(t, c.fin - 0.42, c.fin - 0.1), 0, 0.3); } return; }
      m.bD.hombro.rotation.set(lerp(-0.1, -2.8 + Math.sin(t * 5 + i) * 0.12, k), 0, 0.32 * k); m.bD.codo.rotation.x = -0.15; if (k > 0.5) m.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * 0.25)); if (n === 2) m.hablar(t + i, 1); });
    // camarero: tranquilo, luego agobiado, luego sirve
    const k = this.camarero; k.reset(); k.bandeja.visible = false; k.bandeja.rotation.set(0, 0, 0);
    if (n === 0) { k.g.position.set(-1.6, 0, -4.4); k.g.rotation.y = 0; k.respirar(t, 2); k.bD.hombro.rotation.set(-1.1, 0, 0.3); k.bD.codo.rotation.x = -1.2 + Math.sin(t * 6) * 0.3; }
    else if (n <= 2) { k.g.position.set(0.5, 0, -2.0); k.respirar(t, 2); k.g.rotation.y = Math.sin(t * 9) * 1.4; k.cabeza.rotation.y = Math.sin(t * 13) * 0.7; k.bandeja.visible = t < c.agobia + 0.05; k.bI.codo.rotation.x = -1.5; k.bandeja.rotation.set(1.65, 0, t > c.agobia - 0.2 ? Math.min(1.4, (t - c.agobia + 0.2) * 5) : 0); if (t > c.agobia) { k.bD.hombro.rotation.set(-2.6, 0, 0.5); k.bI.hombro.rotation.set(-2.6, 0, -0.5); } k.cejas.forEach((ce, s) => (ce.rotation.z = (s ? -1 : 1) * 0.35)); k.hablar(t, 1); }
    else { const kk = prog(t, c.llega - 0.3, c.llega + 0.1); k.g.position.set(lerp(1.6, 2.7, kk), 0, lerp(-1.6, -0.62, kk)); k.g.rotation.y = kk < 1 ? 0.8 : Math.PI / 2; if (kk < 1) k.andar(t * 3.6, 1); else k.respirar(t, 2); }
    this.gente.forEach(g => (g.g.visible = true));
    // multitud de pie (100)
    this.lleno.visible = n === 2; if (n === 2) this.lleno.userData.actualizar(t, 1, t > c.tiembla - 0.1 ? 1 : 0.4);
    if (n === 3) this.cola.userData.actualizar(t, 1, 0.5);
    if (n === 5) { this.globo.rotation.y = (t - c.espacio) * 0.12; this.manosTierra.children.forEach((h, i) => (h.scale.y = 0.6 + 0.4 * Math.abs(Math.sin(t * 5 + i)))); }
    // tarjetas, móvil y pedidos
    this.tjs.forEach(tj => (tj.visible = final)); this.pedidos.forEach((g, i) => (g.visible = final && t > c.llega - 0.12 + (i === 4 ? 0 : 0.1 + i * 0.06)));
    let movilVis = final && entre(t, c.y2 - 0.1, c.silencio); this.mv.visible = movilVis; const ct = this.clienteTj;
    if (movilVis) { const kk = prog(t, c.tocan - 0.2, c.tarjeta + 0.05); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv.position.copy(lejos).lerp(this.ph, kk); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      this.mv.userData.pantalla(t > c.tarjeta + 0.15 ? 'cartaDesayuno' : 'bloqueo', t > c.tarjeta + 0.15 ? { mesa: 4, sel: 1, enviado: t > c.tarjeta + 0.5 } : { hora: '22:14' }); if (ct) { ct.bD.hombro.rotation.set(-1.2, 0, 0); ct.bD.codo.rotation.x = -0.5; ct.bD.hombro.visible = t < c.tarjeta + 0.3; } }
    else if (ct) ct.bD.hombro.visible = true;
    this.on.userData.actualizar(t, movilVis && entre(t, c.tarjeta - 0.05, c.tarjeta + 0.7) ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    const lejos = n === 4 ? 3000 : n === 5 ? 1000 : 60; if (cam.far !== lejos) { cam.far = lejos; cam.near = n === 4 ? 1 : n === 5 ? 0.1 : 0.01; cam.updateProjectionMatrix(); }
    this.desenfoque = camara2(t, this.tomas); if (t > c.fin - 0.2) this.desenfoque = Math.max(this.desenfoque, 10 * prog(t, c.fin - 0.2, c.fin));
    if (enBar) vigilarCamara(t, [this.yo, k, ...this.gente]);
  },
  fx(t) { const c = this.c, n = this.nivel(t); let temblor = n === 2 ? (t > c.tiembla - 0.1 ? 16 : 5) : 0, zoom = 1; for (const g of [c.diez, c.cien, c.mil, c.millon, c.espacio]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * 14); zoom = Math.max(zoom, 1 + 0.08 * (1 - d / 0.35)); } }
    return { desenfoque: this.desenfoque, temblor, zoom }; },
  capa(t) {
    const c = this.c, n = this.nivel(t); velos();
    const val = ['1', '10', '100', '1.000', '1.000.000', '1.000.000', '0'][n], ini = [0, c.y, c.cien, c.mil, c.millon, c.millon, c.y2][n], color = n === 6 ? '#3ddc84' : n >= 3 ? '#ffd34d' : '#ffffff';
    const kk = n === 0 ? 1 : prog(t, ini - 0.05, ini + 0.18), tam = val.length > 6 ? 118 : 150;
    C.save(); C.translate(W / 2, 250); C.scale(lerp(1.5, 1, kk), lerp(1.5, 1, kk)); C.globalAlpha = clamp(kk * 2);
    C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w = C.measureText(val).width; icono('mano', -w / 2 - 70, 0, 110, color);
    C.lineWidth = 16; C.strokeStyle = 'rgba(0,0,0,0.8)'; C.lineJoin = 'round'; C.strokeText(val, 35, 6); C.fillStyle = color; C.fillText(val, 35, 6); C.restore();
    if (entre(t, c.mil - 0.05, c.y2 - 0.1)) pildora('¿El bar más lleno en el que has estado?', W / 2, 1560, entra(t, c.mil - 0.05), { tono: 'oscuro', tam: 40 });
  },
};

const fr3 = (v, d) => [v.x + d[0], v.y + d[1], v.z + d[2]];
// ---------- «Yo pidiendo la cuenta un sábado»: el camarero pasa de largo de 6 formas imposibles y al final la tarjeta ----------
function patinete() { const g = new THREE.Group(); const gris = '#2a2d33';
  g.add(en3(caja(0.75, 0.05, 0.18, '#e85d4a', 0.02), 0, 0.12, 0)); [-0.32, 0.32].forEach(x => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16), matJ('#111111', 0.6)); r.rotation.x = Math.PI / 2; r.position.set(x, 0.07, 0); g.add(r); });
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), matJ(gris, 0.4)); palo.position.set(0.32, 0.58, 0); palo.rotation.z = 0.12; g.add(palo);
  const man = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), matJ(gris, 0.4)); man.rotation.x = Math.PI / 2; man.position.set(0.27, 1.04, 0); g.add(man); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g; }
function mochilaCohete() { const g = new THREE.Group(); [-0.1, 0.1].forEach(x => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.38, 14), matJ('#c9ccd2', 0.25)); t.position.set(x, 1.1, -0.24); g.add(t);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 12), new THREE.MeshBasicMaterial({ color: '#ffb020' })); f.rotation.x = Math.PI; f.position.set(x, 0.74, -0.24); f.userData.llama = true; g.add(f); }); return g; }
function ticketCuenta() { const g = new THREE.Group(); const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.012, 24), matJ('#ffffff', 0.3)); plato.position.y = 0.006; g.add(plato);
  const c = document.createElement('canvas'); c.width = 128; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 128, 200); x.fillStyle = '#222'; x.font = '900 22px Inter, Arial'; x.textAlign = 'center'; x.fillText('CUENTA', 64, 30);
  x.fillStyle = '#999'; for (let i = 0; i < 6; i++) x.fillRect(16, 50 + i * 18, 70 + (i * 13) % 26, 6); x.fillStyle = '#222'; x.font = '900 24px Inter, Arial'; x.fillText('7,40 €', 64, 180);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.003, 0.14), [matJ('#fffdf6'), matJ('#fffdf6'), new THREE.MeshStandardMaterial({ map: tx }), matJ('#fffdf6'), matJ('#fffdf6'), matJ('#fffdf6')]); p.position.y = 0.016; p.rotation.y = 0.2; g.add(p); return g; }
V['esquivo'] = { ...comunCapa, estilo: 'esquivo',
  async montar() {
    ['perdona', 'oye', 'jefe', 'disculpa', 'favor', 'cuenta'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1c1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e0'); hemi.groundColor.set('#6b4a3a'); hemi.intensity = 1.6;
    const sol = new THREE.DirectionalLight('#ffe6c4', 2.0); sol.position.set(-5, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const M = this.M = r.mesas[0]; const yo = this.yo = muneco({ camisa: '#3f7dfb', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f2c49b' }); yo.sentar(); yo.g.position.set(M.x, 0, M.z - 0.72); r.mundo.add(yo.g);
    const tj = this.tj0 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.24, 0.79, M.z - 0.3); tj.rotation.y = Math.PI - 0.3; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0));
    this.mv = movil(); this.mv.scale.setScalar(0.38); r.mundo.add(this.mv); this.on = ondas();
    this.ticket = ticketCuenta(); this.ticket.scale.setScalar(1.7); this.ticket.position.set(M.x + 0.05, 0.79, M.z + 0.12); r.mundo.add(this.ticket);
    const k = this.camarero; this.pat = patinete(); r.mundo.add(this.pat); this.jet = mochilaCohete(); k.raiz.add(this.jet);
    this.humo = [0, 1, 2, 3, 4, 5].map(() => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#dddddd', transparent: true, opacity: 0.5, depthWrite: false })); r.mundo.add(v); return v; });
    this.flash = [0, 1].map(() => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), new THREE.MeshBasicMaterial({ color: '#7fe8ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); r.mundo.add(v); return v; });
    const pal = palabras; const s = this.s = [0, 1, 2, 3, 4, 5].map(i => [0, 1, 2, 3, 4, 6].map(j => pal[j].t)[i]);
    const cl = pal.filter(w => w.q !== 'k'), kk = pal.filter(w => w.q === 'k'); const c = this.c = { s, cuentaFin: cl[cl.length - 1].fin, toca: cl[cl.length - 1].fin + 0.25 }; c.cae = c.toca + 0.85; c.fin = Math.max(c.cae + 1.25, kk.length ? kk[kk.length - 1].fin + 0.45 : 0); duracion = c.fin;
    const cara = [M.x, 1.42, M.z - 0.72], mano = [M.x + 0.38, 1.85, M.z - 0.6];
    const T = (a, de, a2, mira, mira2, fov = 44, barrido = 0.12) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    const caras = [[[0.9, 1.55, 0.95], [0.7, 1.5, 0.7]], [[-0.85, 1.6, 0.85], [-0.65, 1.55, 0.65]], [[0.2, 1.25, 1.0], [0.15, 1.3, 0.75]], [[1.05, 1.75, 0.55], [0.85, 1.7, 0.35]], [[-1.0, 1.4, 0.6], [-0.8, 1.42, 0.42]], [[0.0, 1.5, 0.95], [0.0, 1.48, 0.55]]];
    const accion = [
      [[-2.2, 1.2, 3.95], [2.2, 1.2, 3.95], [-2.0, 1.0, 1.65], [2.4, 1.0, 1.65], 50],
      [[1.3, 0.55, 2.0], [1.5, 0.6, 1.8], [-0.6, 1.8, -0.5], [0.8, 1.8, -0.5], 54],
      [[0.5, 0.75, 3.8], [-0.5, 0.75, 3.8], [0.7, 0.8, 2.2], [-0.7, 0.8, 2.2], 64],
      [[0.0, 1.9, 4.2], [0.0, 1.8, 3.85], [0.0, 1.0, -0.4], [0.0, 1.0, -0.4], 54],
      [[0.9, 1.15, 1.2], [0.7, 1.2, 1.0], [-1.0, 2.1, -1.7], [1.0, 2.1, -1.7], 62],
    ];
    this.tomas = []; for (let i = 0; i < 6; i++) { this.tomas.push(T(s[i] - 0.05, caras[i][0], caras[i][1], cara, i === 5 ? mano : cara, 40, i === 0 ? 0 : 0.1)); if (i < 5) this.tomas.push(T(s[i] + 0.52, accion[i][0], accion[i][1], accion[i][2], accion[i][3], accion[i][4], 0.12)); }
    this.tomas.push(T(s[5] + 0.55, [1.6, 1.5, 1.2], [1.6, 1.5, 1.2], cara, cara, 46, 0)); // bullet time (la cámara la mueve actualizar)
    this.tomas.push(T(c.toca - 0.1, fr3(this.cen, [0.75, 0.45, -0.95]), fr3(this.cen, [0.45, 0.3, -0.7]), this.cen.toArray(), this.cen.toArray(), 42));
    this.tomas.push(T(c.cae - 0.1, [2.1, 1.95, 2.5], [1.9, 1.75, 2.2], [0.4, 1.2, -0.4], [0.3, 1.0, -0.4], 48));
    this.tomas.push(T(c.fin - 0.3, caras[0][0], caras[0][0], cara, cara, 40, 0.1));
    efectos = [];
    s.forEach((t0, i) => { if (i) efectos.push(['whoosh', t0 - 0.08]); efectos.push(['whoosh', t0 + 0.45]); });
    efectos.push(['riser', s[1] + 0.3], ['pop', s[1] + 1.0], ['whoosh', s[2] + 0.6], ['pop', s[3] + 0.9], ['pop', s[3] + 1.25], ['riser', s[4] + 0.3], ['hit', s[5] + 0.55], ['riser', s[5] + 0.6],
      ['tap', c.toca + 0.3], ['ding', c.toca + 0.45], ['whoosh', c.cae - 0.1], ['hit', c.cae + 0.35], ['pop', c.cae + 0.55], ['ding', c.cae + 0.6], ['whoosh', c.fin - 0.3]);
    this.musica = 'guitarra_bar'; this.volMusica = 0.4;
  },
  actualizar(t) {
    const c = this.c, s = c.s, k = this.camarero, yo = this.yo, M = this.M;
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); }); this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // cliente: mano arriba cada vez más desesperado
    yo.reset(); yo.respirar(t, 1); const idx = s.filter(x => t >= x - 0.1).length - 1, deses = clamp(idx / 5);
    const habla = palabras.some(w => w.q !== 'k' && t >= w.t && t < w.fin + 0.05), hablaK = palabras.some(w => w.q === 'k' && t >= w.t && t < w.fin + 0.05);
    if (t < c.toca) { const sac = Math.sin(t * (6 + idx * 3)) * (0.08 + deses * 0.2); yo.bD.hombro.rotation.set(-2.75 + sac, 0, 0.32); yo.bD.codo.rotation.x = -0.15; if (idx >= 3) { yo.bI.hombro.rotation.set(-2.6 - sac, 0, -0.3); } if (habla) yo.hablar(t, 1); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * (0.2 + deses * 0.15))); yo.raiz.rotation.x = -0.05 * deses; }
    // camarero: 6 maneras de pasar de largo
    k.reset(); k.g.visible = true; this.pat.visible = false; this.jet.visible = false; this.humo.forEach(h => (h.visible = false)); this.flash.forEach(f => (f.material.opacity = 0));
    k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0); k.cabeza.rotation.y = 0;
    const a = i => prog(t, s[i] + 0.5, s[i] + 1.75), en = i => entre(t, s[i] + 0.45, s[i] + 1.8);
    if (en(0)) { const q = (t - s[0] - 0.5) / 1.25; const x = lerp(-3.4, 3.6, q); k.g.position.set(x, 0.13, 1.65); k.g.rotation.y = Math.PI / 2; this.pat.visible = true; this.pat.position.set(x, 0, 1.65); this.pat.rotation.y = 0; k.raiz.rotation.z = -0.15; k.bD.hombro.rotation.set(-1.4, 0, 0.2); k.pI.cadera.rotation.x = 0.3; k.pD.cadera.rotation.x = -0.25; k.pD.rodilla.rotation.x = 0.4; k.cabeza.rotation.y = -0.4; }
    else if (en(1)) { const q = (t - s[1] - 0.5) / 1.25; const x = q < 0.5 ? lerp(-1.9, 0.1, q / 0.5) : lerp(0.1, 2.1, (q - 0.5) / 0.5); const u = q < 0.5 ? q / 0.5 : (q - 0.5) / 0.5; const base = q < 0.5 ? lerp(0, 0.8, u) : lerp(0.8, 0, u); const salto = base + Math.sin(u * Math.PI) * 0.75; k.g.position.set(x, salto, -0.05); k.g.rotation.y = Math.PI / 2; k.andar(t * 3, 1.3); k.pI.rodilla.rotation.x = 1.0; k.pD.rodilla.rotation.x = 1.0; k.raiz.rotation.x = Math.sin(q * Math.PI * 2) * 0.3; }
    else if (en(2)) { const q = (t - s[2] - 0.5) / 1.25; k.g.position.set(lerp(2.4, -2.6, q), -0.42, 2.2); k.g.rotation.y = -Math.PI / 2; [k.pI, k.pD].forEach(pp => { pp.cadera.rotation.x = 0; pp.rodilla.rotation.x = 1.6; }); k.raiz.rotation.x = -0.3; k.bD.hombro.rotation.set(-1.6, 0, 1.2); k.bI.hombro.rotation.z = -0.4; k.hablar(t, 1); }
    else if (en(3)) { const q = (t - s[3] - 0.5) / 1.25; const x = q < 0.4 ? lerp(-1.3, -0.5, q / 0.4) : q < 0.55 ? -99 : lerp(0.6, 1.4, (q - 0.55) / 0.45); k.g.visible = x > -50; k.g.position.set(x, 0, 0.9); k.g.rotation.y = Math.PI / 2; k.andar(t * 2.6, 1);
      const f0 = prog(t, s[3] + 0.5 + 0.4 * 1.25 - 0.05, s[3] + 0.5 + 0.55 * 1.25), f1 = prog(t, s[3] + 0.5 + 0.55 * 1.25 - 0.05, s[3] + 0.5 + 0.7 * 1.25);
      [[f0, -0.5], [f1, 0.6]].forEach(([f, px], j) => { const fl = this.flash[j]; fl.position.set(px, 1.0, 0.9); fl.scale.setScalar(0.3 + f * 1.4); fl.material.opacity = f > 0 && f < 1 ? 0.9 * (1 - f) : 0; }); }
    else if (en(4)) { const q = (t - s[4] - 0.5) / 1.25; k.g.position.set(lerp(-3.5, 3.5, q), 1.45 + Math.sin(q * Math.PI) * 0.2, -1.55); k.g.rotation.y = Math.PI / 2; this.jet.visible = true; this.jet.children.forEach(m => { if (m.userData.llama) m.scale.y = 0.8 + Math.random() * 0.6; });
      k.raiz.rotation.z = -0.25; [k.pI, k.pD].forEach((pp, j) => { pp.cadera.rotation.x = 0.2 + j * 0.2; pp.rodilla.rotation.x = 0.3; }); k.bD.hombro.rotation.set(-0.5, 0, 0.9);
      this.humo.forEach((h, j) => { h.visible = true; const dt = j * 0.07; h.position.set(lerp(-3.5, 3.5, q - dt * 0.8) , 1.45 + Math.sin((q - dt) * Math.PI) * 0.2 + 0.4, -1.7); h.scale.setScalar(0.6 + j * 0.35); h.material.opacity = 0.5 - j * 0.07; }); }
    else if (t >= s[5] + 0.45 && t < c.toca) { // bullet time: se echa hacia atrás esquivando la mano
      const q = prog(t, s[5] + 0.5, c.toca - 0.05); k.g.position.set(M.x + 0.75, 0, M.z - 0.2); k.g.rotation.y = Math.PI / 2 + 0.3; k.raiz.rotation.x = -0.15 - 0.85 * Math.sin(Math.min(1, q * 1.6) * Math.PI / 2);
      k.bD.hombro.rotation.set(-1.2 + Math.sin(t * 2) * 0.4, 0, 1.4); k.bI.hombro.rotation.set(-0.3, 0, -1.2); k.bI.codo.rotation.x = -1.5; k.pD.cadera.rotation.x = -0.5; k.pI.cadera.rotation.x = 0.4; k.cabeza.rotation.x = -0.3;
      yo.bD.hombro.rotation.set(-2.0, 0, 0.9); yo.bD.codo.rotation.x = -0.1; }
    else if (t >= c.cae - 0.15) { const q = clamp((t - c.cae + 0.15) / 0.4); k.g.position.set(M.x + 0.88, (1 - q * q) * 3.0, M.z - 0.2); k.g.rotation.y = Math.PI / 2 + 0.6; if (q >= 1) { const d = t - c.cae - 0.25; k.raiz.position.y = -Math.max(0, 0.2 - d * 0.6); [k.pI, k.pD].forEach(pp => { pp.cadera.rotation.x = -Math.max(0, 0.8 - d * 2); pp.rodilla.rotation.x = Math.max(0, 1.4 - d * 3.5); }); k.bD.hombro.rotation.set(-1.0, 0, 0.3); k.hablar(t, hablaK ? 1 : 0.2); } else { k.bD.hombro.rotation.set(-2.8, 0, 0.4); k.bI.hombro.rotation.set(-2.6, 0, -0.4); } }
    else { k.g.position.set(-1.6, 0, -4.4); k.g.rotation.y = 0; k.respirar(t, 2); }
    this.ticket.visible = t > c.cae + 0.35;
    // tarjeta: se rinde, toca y aviso enviado
    let movilVis = entre(t, c.toca - 0.15, c.cae + 0.2); this.mv.visible = movilVis;
    if (movilVis) { const q = prog(t, c.toca, c.toca + 0.3); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      this.mv.userData.pantalla(t > c.toca + 0.45 ? 'avisoEnviado' : 'bloqueo', t > c.toca + 0.45 ? {} : { hora: '23:52' }); yo.bD.hombro.rotation.set(-1.2, 0, 0); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.3; yo.bD.hombro.visible = t < c.toca + 0.4; }
    else yo.bD.hombro.visible = true;
    this.on.userData.actualizar(t, movilVis && entre(t, c.toca + 0.25, c.toca + 0.9) ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    if (!this._sinBarrido) { this.tomas.forEach(x => (x.barrido = 0)); this._sinBarrido = true; }
    this.desenfoque = camara2(t, this.tomas); { let ini = 0; for (const x of this.tomas) if (t >= x.a) ini = x.a; const d = t - ini; if (ini > 0 && d < 0.1) this.desenfoque = Math.max(this.desenfoque, 12 * (1 - d / 0.1)); }
    if (entre(t, s[5] + 0.55, c.toca - 0.1)) { const q = (t - s[5] - 0.55) / (c.toca - 0.1 - s[5] - 0.55); const ang = 0.9 + q * Math.PI * 1.6, cx = M.x + 0.4, cz = M.z - 0.45; cam.position.set(cx + Math.sin(ang) * 2.4, 1.45 + Math.sin(q * 3) * 0.15, cz + Math.cos(ang) * 2.4); cam.lookAt(cx, 1.3, cz); this.desenfoque = 0; }
    if (t > c.fin - 0.25) this.desenfoque = Math.max(this.desenfoque, 8 * prog(t, c.fin - 0.25, c.fin));
    vigilarCamara(t, [yo, k, ...this.gente]); vigilarPaso(t, k, this.mesas, [yo, ...this.gente]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1; { const d = t - (c.cae + 0.35); if (d >= 0 && d < 0.35) { temblor = (1 - d / 0.35) * 16; zoom = 1 + 0.08 * (1 - d / 0.35); } }
    const bullet = entre(t, c.s[5] + 0.55, c.toca - 0.1); const tp = [c.s[3] + 0.5 + 0.4 * 1.25, c.s[3] + 0.5 + 0.55 * 1.25].some(x => entre(t, x - 0.02, x + 0.1)); return { desenfoque: this.desenfoque, temblor, zoom, flash: entre(t, c.s[5] + 0.5, c.s[5] + 0.62) ? 0.5 : tp ? 0.7 : 0 }; },
  capa(t) {
    const c = this.c; velos();
    C.save(); C.font = `900 68px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; ['YO PIDIENDO LA CUENTA', 'UN SÁBADO:'].forEach((l, i) => { const y = 200 + i * 96, w = C.measureText(l).width + 48; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, W / 2 - w / 2, y - 46, w, 92, 14); C.fill(); C.fillStyle = '#111'; C.fillText(l, W / 2, y + 3); }); C.restore();
    if (entre(t, c.s[5] + 0.55, c.toca - 0.1)) { C.save(); C.globalCompositeOperation = 'multiply'; C.fillStyle = 'rgba(120,200,140,0.35)'; C.fillRect(0, 0, W, H); C.restore(); }
    if (entre(t, c.cae + 0.35, c.fin - 0.25)) sello('EN 1 SEGUNDO', prog(t, c.cae + 0.35, c.cae + 0.5) * 1.01, '#3ddc84', -0.06, 100, 560);
    if (entre(t, c.s[3], c.toca)) pildora('Etiqueta a quien le pasa siempre 👇', W / 2, 1560, entra(t, c.s[3]), { tono: 'oscuro', tam: 40 });
  },
};

// ---------- «¿Chasquear los dedos al camarero?»: mano con dedos para el primer plano, tiempo congelado y debate ----------
function manoDedos(piel = '#f2c49b') {
  const m = matJ(piel, 0.6), g = new THREE.Group(), capM = (r, l) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), m);
  const palma = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.12, 0.055, 4, 0.025), m); palma.position.y = 0.06; g.add(palma);
  const dedo = (x, largo) => { const base = new THREE.Group(); base.position.set(x, 0.115, 0); g.add(base); const s1 = capM(0.019, largo * 0.55); s1.position.y = largo * 0.4; base.add(s1);
    const nud = new THREE.Group(); nud.position.y = largo * 0.78; base.add(nud); const s2 = capM(0.018, largo * 0.4); s2.position.y = largo * 0.32; nud.add(s2); return { base, nud }; };
  const dedos = [dedo(0.045, 0.075), dedo(0.015, 0.085), dedo(-0.015, 0.08), dedo(-0.044, 0.065)]; // índice, corazón, anular, meñique
  const pul = new THREE.Group(); pul.position.set(0.07, 0.035, 0.01); g.add(pul); const p1 = capM(0.021, 0.04); p1.position.y = 0.035; pul.add(p1); const pn = new THREE.Group(); pn.position.y = 0.065; pul.add(pn); const p2 = capM(0.019, 0.03); p2.position.y = 0.025; pn.add(p2);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // k: 0 = preparada (pulgar contra el corazón), 1 = chasquido (el corazón golpea la palma)
  g.userData.pose = (k) => { const [ind, cor, anu, men] = dedos;
    ind.base.rotation.x = lerp(0.15, 1.5, k); ind.nud.rotation.x = lerp(0.1, 1.3, k); ind.base.rotation.z = -0.15; anu.base.rotation.x = 1.5; anu.nud.rotation.x = 1.4; men.base.rotation.x = 1.5; men.nud.rotation.x = 1.4;
    cor.base.rotation.x = lerp(0.85, 1.7, k); cor.nud.rotation.x = lerp(0.5, 1.3, k); cor.base.rotation.z = lerp(-0.2, 0, k);
    pul.rotation.set(lerp(0.75, 0.2, k), 0, lerp(0.55, -0.5, k)); pn.rotation.x = lerp(0.3, 0.0, k); };
  g.userData.pose(0); return g;
}
V['chasquido'] = { ...comunCapa, estilo: 'chasquido',
  async montar() {
    ['chasquear', 'dedos', 'camarero', 'perfecto', 'aceptable', 'peligro', 'error', 'tarjeta', 'llega'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#14181b'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff0e6'); hemi.groundColor.set('#4a3a40'); hemi.intensity = 1.8;
    const sol = new THREE.DirectionalLight('#ffe2c4', 2.0); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    this.luzRoja = new THREE.PointLight('#ff2a2a', 0, 6, 1.5); scene.add(this.luzRoja);
    renderer.toneMappingExposure = 1.12;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'moderno' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const M = this.M = r.mesas[0]; const yo = this.yo = muneco({ camisa: '#ff8a3d', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f2c49b' }); yo.sentar(); yo.g.position.set(M.x, 0, M.z - 0.72); r.mundo.add(yo.g);
    this.mano = manoDedos('#f2c49b'); this.mano.scale.setScalar(1.1); this.mano.rotation.z = Math.PI; this.mano.position.set(0, -0.24, 0); yo.bD.codo.add(this.mano);
    const tj = this.tj0 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.24, 0.79, M.z - 0.3); tj.rotation.y = Math.PI - 0.3; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(Math.PI - 0.3), 0, Math.cos(Math.PI - 0.3)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07).add(new THREE.Vector3(0, 0.02, 0));
    this.mv = movil(); this.mv.scale.setScalar(0.38); r.mundo.add(this.mv); this.on = ondas();
    this.canaVuela = cana(); r.mundo.add(this.canaVuela); this.canaMesa = new THREE.Vector3(M.x - 0.18, 0.79, M.z - 0.45);
    // brindis congelado en la mesa 4: dos cañas chocando y gotas en el aire
    const M4 = r.mesas[4]; this.brindis = [cana(), cana()]; this.brindis.forEach((b, i) => { b.position.set(M4.x + (i ? 0.09 : -0.09), 1.25, M4.z); b.rotation.z = (i ? 0.35 : -0.35); r.mundo.add(b); });
    this.gotas = Array.from({ length: 14 }, (_, i) => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.012 + (i % 3) * 0.006, 8, 6), new THREE.MeshStandardMaterial({ color: '#f5b52e', roughness: 0.1, emissive: '#6a3a00', emissiveIntensity: 0.4 })); r.mundo.add(v); return v; });
    const k = this.camarero; k.g.position.set(1.6, 0, -1.7);
    const w = palabras, c = this.c = { vamos: cue('vamos'), levantar: cue('levantar'), perfecto: cue('perfecto'), jefe: cue('jefe'), aceptable: cue('aceptable'), silbar: cue('silbar'), peligro: cue('peligro'),
      chasquear: cue('chasquear', 2), error: cue('error'), y: cue('y'), tocar: cue('tocar'), tarjeta: cue('tarjeta'), ni: cue('ni'), y2: cue('y', 2), llega: cue('llega') };
    c.snap1 = 0.62; c.snap2 = c.chasquear + 0.45; c.fin = w[w.length - 1].fin + 0.65; duracion = c.fin;
    const T = (a, de, a2, mira, mira2, fov = 42, barrido = 0.12) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido });
    const caraYo = [M.x, 1.45, M.z - 0.72], caraK = [1.6, 1.6, -1.7];
    this.tomas = [
      T(0, [0, 0, 0], [0, 0, 0], caraYo, caraYo, 38, 0), // mano (la mueve actualizar)
      T(c.vamos - 0.06, [-0.45, 1.85, -1.55], [-0.3, 1.8, -1.55], caraK, caraK, 36),
      T(c.levantar - 0.06, [2.4, 1.85, 1.7], [2.2, 1.8, 1.45], [0.8, 1.3, -1.4], [0.8, 1.3, -1.4], 50),
      T(c.jefe - 0.06, [0.95, 1.65, 0.45], [0.85, 1.6, 0.25], caraYo, caraYo, 40),
      T(c.aceptable - 0.06, [0.65, 1.78, -0.15], [0.75, 1.75, -0.35], caraK, caraK, 38),
      T(c.silbar - 0.06, [0.6, 1.52, 0.3], [0.5, 1.5, 0.1], caraYo, caraYo, 40),
      T(c.peligro - 0.06, [0.35, 1.3, -0.1], [0.45, 1.3, -0.3], [1.6, 1.2, -1.7], [1.6, 1.25, -1.7], 54),
      T(c.chasquear - 0.06, [0, 0, 0], [0, 0, 0], caraYo, caraYo, 38),
      T(c.error - 0.06, [0, 0, 0], [0, 0, 0], caraK, caraK, 38), // órbita alrededor del camarero
      T(c.y - 0.06, fr3(this.cen, [0.75, 0.45, -0.95]), fr3(this.cen, [0.45, 0.3, -0.7]), this.cen.toArray(), this.cen.toArray(), 42, 0),
      T(c.ni - 0.06, [2.8, 2.2, 1.9], [2.55, 2.1, 1.6], [0.6, 1.2, -1.8], [0.6, 1.2, -1.8], 48),
      T(c.y2 - 0.08, [0.9, 2.0, 1.8], [0.7, 1.75, 1.3], [-1.6, 1.8, -3.6], this.canaMesa.toArray(), 54),
      T(c.fin - 0.35, [0, 0, 0], [0, 0, 0], caraYo, caraYo, 38, 0.08),
    ];
    efectos = [['tick', 0.2], ['hit', c.snap1], ['pop', c.snap1 + 0.02], ['riser', c.snap1 + 0.05], ['whoosh', c.vamos - 0.08], ['whoosh', c.levantar - 0.08], ['ding', c.perfecto + 0.05],
      ['whoosh', c.jefe - 0.08], ['whoosh', c.aceptable - 0.08], ['tick', c.aceptable + 0.1], ['whoosh', c.silbar - 0.08], ['whoosh', c.peligro - 0.08], ['hit', c.peligro + 0.25], ['buzz', c.peligro + 0.1],
      ['whoosh', c.chasquear - 0.08], ['hit', c.snap2], ['pop', c.snap2 + 0.02], ['hit', c.error], ['buzz', c.error + 0.1], ['whoosh', c.y - 0.08], ['tap', c.tarjeta + 0.1], ['ding', c.tarjeta + 0.25],
      ['whoosh', c.ni - 0.08], ['whoosh', c.y2 - 0.1], ['pop', c.llega + 0.15], ['ding', c.llega + 0.2], ['whoosh', c.fin - 0.38]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.38;
  },
  congelado(t) { const c = this.c; return entre(t, c.snap1, c.vamos - 0.06) || entre(t, c.snap2, c.y - 0.06); },
  tAmb(t) { const c = this.c; if (entre(t, c.snap1, c.vamos - 0.06)) return c.snap1; if (entre(t, c.snap2, c.y - 0.06)) return c.snap2; return t; },
  opcion(t) { const c = this.c; return t < c.levantar - 0.06 ? -1 : t < c.jefe - 0.06 ? 0 : t < c.silbar - 0.06 ? 1 : t < c.chasquear - 0.06 ? 2 : t < c.y - 0.06 ? 3 : 4; },
  actualizar(t) {
    const c = this.c, k = this.camarero, yo = this.yo, M = this.M, ta = this.tAmb(t), op = this.opcion(t);
    this.gente.forEach((g, i) => { g.reset(); g.respirar(ta, i); if (Math.sin(ta * 1.3 + i * 2) > 0.2) g.hablar(ta + i); }); this.cocinero.reset(); this.cocinero.respirar(ta, 4);
    // brindis y gotas (se congelan con el chasquido)
    const fb = (ta * 0.9) % 1; this.gotas.forEach((g, i) => { const a = i * 2.4, v = 0.25 + (i % 4) * 0.05; g.position.set(this.brindis[0].position.x + 0.09 + Math.cos(a) * v * fb, 1.45 + Math.sin(fb * Math.PI) * 0.18 + (i % 3) * 0.03, this.brindis[0].position.z + Math.sin(a) * v * fb); g.visible = fb > 0.05; });
    // cliente
    yo.reset(); yo.respirar(ta, 1); this.mano.visible = false; yo.bD.mano.visible = true; let k01 = 0;
    const chasca = (t0, tSnap) => { yo.bD.hombro.rotation.set(-2.45, 0, 0.5); yo.bD.codo.rotation.x = -0.35; this.mano.visible = true; yo.bD.mano.visible = false; k01 = t < tSnap ? 0 : clamp((t - tSnap) / 0.06); this.mano.userData.pose(k01); yo.cabeza.rotation.y = 0.35; };
    if (t < c.vamos - 0.06) chasca(0, c.snap1);
    else if (op === 0) { yo.bD.hombro.rotation.set(-2.75, 0, 0.32); yo.bD.codo.rotation.x = -0.15; }
    else if (op === 1) { yo.bD.hombro.rotation.set(-2.2, 0, 0.6); yo.hablar(t, 1); yo.raiz.rotation.x = -0.08; }
    else if (op === 2) { yo.boca.scale.set(0.5, 0.9, 0.5); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * -0.15)); }
    else if (op === 3) chasca(c.chasquear, c.snap2);
    if (t > c.fin - 0.4) chasca(0, 99);
    if (op !== 2) yo.boca.scale.set(1.1, yo.boca.scale.y, 0.5);
    // camarero
    k.cejas.forEach(ce => (ce.rotation.z = 0)); yo.cejas.forEach(ce => (ce.rotation.z = 0));
    k.reset(); k.g.visible = true; k.g.position.set(1.6, 0, -1.7); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
    const hacia = Math.atan2(M.x - 1.6, (M.z - 0.72) - (-1.7)); let giro = Math.PI;
    if (t < c.vamos - 0.06) { giro = Math.PI; k.respirar(ta, 2); }
    else if (t < c.levantar - 0.06) { giro = lerp(Math.PI, hacia + Math.PI * 2, ease(prog(t, c.vamos, c.vamos + 1.3))); k.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.35 * prog(t, c.vamos + 0.6, c.vamos + 1.3))); }
    else if (op === 0) { giro = hacia; k.respirar(t, 2); k.boca.scale.set(1.3, 0.55, 0.5); k.bD.hombro.rotation.set(-1.4, 0, 0.2); k.bD.codo.rotation.x = -1.2; }
    else if (op === 1) { giro = hacia; k.respirar(t, 2); if (t > c.aceptable - 0.06) { k.cejas[1].rotation.z = -0.5; k.cejas[1].position.y = 0.12; k.cabeza.rotation.z = 0.12; } }
    else if (op === 2) { giro = hacia; k.respirar(t, 2); const caida = prog(t, c.peligro, c.peligro + 0.35); k.bandeja.visible = caida < 1; k.bandeja.rotation.set(1.65 + caida * 1.2, 0, caida * 0.8); k.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); k.bI.hombro.rotation.x = -0.15 + caida * 0.6; }
    else if (op === 3) { giro = hacia; k.respirar(ta, 2); k.cejas.forEach((ce, q) => { ce.rotation.z = (q ? 1 : -1) * 0.6; ce.position.y = 0.08; }); k.cabeza.rotation.x = 0.2; k.boca.scale.set(1.3, 0.18, 0.5); k.bandeja.visible = false; }
    else { giro = Math.PI; k.respirar(t, 2); k.boca.scale.set(0.5, 0.8, 0.5); k.cabeza.rotation.y = Math.sin(t * 2) * 0.2; k.bandeja.visible = false; }
    k.g.rotation.y = giro; if (op !== 1) k.cejas[1].position.y = 0.1;
    if (op === 3 || t < c.vamos - 0.06) {} else k.cejas[0].position.y = 0.1;
    // tarjeta y caña voladora
    const movilVis = op === 4 && entre(t, c.y - 0.1, c.ni); this.mv.visible = movilVis;
    if (movilVis) { const q = prog(t, c.tocar - 0.1, c.tarjeta + 0.15); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.4).add(new THREE.Vector3(0, -0.05, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      this.mv.userData.pantalla(t > c.tarjeta + 0.3 ? 'cartaDesayuno' : 'bloqueo', t > c.tarjeta + 0.3 ? { mesa: 1, sel: 1, enviado: t > c.tarjeta + 0.7 } : { hora: '22:31' }); yo.bD.hombro.rotation.set(-1.2, 0, 0); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.3; yo.bD.hombro.visible = t < c.tarjeta + 0.45; }
    else yo.bD.hombro.visible = true;
    this.on.userData.actualizar(t, movilVis && entre(t, c.tarjeta, c.tarjeta + 0.7) ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    const qv = prog(t, c.y2 - 0.05, c.llega + 0.15); this.canaVuela.visible = t > c.y2 - 0.1; const ini = new THREE.Vector3(-2.2, 1.25, -5.1);
    this.canaVuela.position.copy(ini).lerp(this.canaMesa, qv); this.canaVuela.position.y += Math.sin(qv * Math.PI) * 1.1; this.canaVuela.rotation.set(0, qv * 6, (1 - qv) * 0.6);
    if (op === 4 && t > c.llega + 0.15) { yo.bD.hombro.rotation.set(-1.0, 0, 0.1); yo.bD.codo.rotation.x = -1.3; yo.hablar(t, 0.5); }
    // cámara
    if (!this._sinBarrido) { this.tomas.forEach(x => (x.barrido = 0)); this._sinBarrido = true; }
    this.desenfoque = camara2(t, this.tomas); { let ini = 0; for (const x of this.tomas) if (t >= x.a) ini = x.a; const d = t - ini; if (ini > 0 && d < 0.1) this.desenfoque = Math.max(this.desenfoque, 12 * (1 - d / 0.1)); }
    yo.g.updateMatrixWorld(true); const pm = this.mano.getWorldPosition(new THREE.Vector3()).lerp(new THREE.Vector3(M.x, 1.45, M.z - 0.72), 0.35).add(new THREE.Vector3(0, 0.05, 0));
    const orbita = (centro, r, a0, a1, q, y = 0.05) => { const a = lerp(a0, a1, q); cam.position.set(centro.x + Math.sin(a) * r, centro.y + y, centro.z + Math.cos(a) * r); cam.lookAt(centro); this.desenfoque = 0; };
    if (t < c.vamos - 0.06) orbita(pm, 0.95, 0.7, t < c.snap1 ? 0.7 : 0.7 + 1.6, prog(t, c.snap1, c.vamos - 0.06));
    else if (entre(t, c.chasquear - 0.06, c.error - 0.06)) orbita(pm, 0.9, 0.4, t < c.snap2 ? 0.4 : 1.8, prog(t, c.snap2, c.error - 0.06));
    else if (entre(t, c.error - 0.06, c.y - 0.06)) { const ck = new THREE.Vector3(1.6, 1.6, -1.7); orbita(ck, 1.2, hacia + 0.15, hacia + 0.95, prog(t, c.error - 0.06, c.y - 0.06), 0.0); }
    else if (t > c.fin - 0.35) orbita(pm, 0.95, 0.7, 0.7, 0);
    this.luzRoja.position.set(1.6, 2.6, -1.0); this.luzRoja.intensity = entre(t, c.error - 0.06, c.y - 0.06) ? 18 * (0.6 + 0.4 * Math.sin(t * 40)) : 0;
    vigilarCamara(t, [k, ...this.gente]); vigilarPaso(t, k, this.mesas, [yo, ...this.gente]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [c.snap1, c.snap2, c.error]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 14); zoom = Math.max(zoom, 1 + 0.1 * (1 - d / 0.3)); } if (d >= 0 && d < 0.12) flash = Math.max(flash, 0.7 * (1 - d / 0.12)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, op = this.opcion(t); velos();
    if (this.congelado(t)) { C.save(); C.globalCompositeOperation = 'saturation'; C.fillStyle = 'rgba(128,128,128,0.75)'; C.fillRect(0, 0, W, H); C.restore(); C.save(); C.globalCompositeOperation = 'multiply'; C.fillStyle = 'rgba(150,190,255,0.35)'; C.fillRect(0, 0, W, H); C.restore(); }
    for (const g of [c.snap1, c.snap2]) { const d = t - g; if (d >= 0 && d < 0.45) { this.mano.updateMatrixWorld(true); const [x, y] = proyectar(this.mano.getWorldPosition(new THREE.Vector3())); C.save(); C.strokeStyle = `rgba(255,255,255,${1 - d / 0.45})`; C.lineWidth = 18 * (1 - d / 0.45) + 2; C.beginPath(); C.arc(x, y, 60 + d * 2600, 0, 7); C.stroke(); C.restore(); } }
    if (op === 3 && t > c.error - 0.06) { C.save(); C.globalCompositeOperation = 'multiply'; C.fillStyle = 'rgba(255,60,60,0.35)'; C.fillRect(0, 0, W, H); C.restore(); }
    if (t < c.levantar - 0.06) { C.save(); C.font = `900 76px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; ['¿CHASQUEAR LOS DEDOS', 'AL CAMARERO?'].forEach((l, i) => { const y = 220 + i * 104, w = C.measureText(l).width + 50; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, W / 2 - w / 2, y - 50, w, 100, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, W / 2, y + 3); }); C.restore(); }
    if (op >= 0 && t < c.fin - 0.35) { const ops = [['LEVANTAR LA MANO', 'PERFECTO', '#3ddc84', c.perfecto], ['«¡JEFE!»', 'ACEPTABLE', '#ffd34d', c.aceptable], ['SILBAR', 'PELIGRO', '#ff8a3d', c.peligro], ['CHASQUEAR', 'ERROR', '#ff3b4d', c.error], ['TOCAR LA TARJETA', 'NI SE ENTERA', '#22d3ee', c.ni]][op];
      const ini = [c.levantar, c.jefe, c.silbar, c.chasquear, c.y][op] - 0.06, k = entra(t, ini); C.save(); C.translate(W / 2, 230); C.scale(k, k); C.globalAlpha = clamp(k * 2);
      C.font = `900 60px Inter, ${FUENTE}`; const w = Math.max(C.measureText(ops[0]).width, 360) + 140; C.fillStyle = 'rgba(12,12,18,0.88)'; rr(C, -w / 2, -66, w, 132, 26); C.fill();
      C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(`${op + 1} · ${ops[0]}`, 0, -18);
      if (t > ops[3] - 0.05) { const kk = entra(t, ops[3] - 0.05); C.save(); C.scale(kk, kk); C.fillStyle = ops[2]; C.font = `900 40px Inter, ${FUENTE}`; C.fillText(ops[1], 20, 38); C.beginPath(); C.arc(-C.measureText(ops[1]).width / 2 - 8, 38, 14, 0, 7); C.fill(); C.restore(); }
      C.restore(); }
    if (t > c.llega + 0.1 && t < c.fin - 0.3) { const k = entra(t, c.llega + 0.1); C.save(); C.translate(W / 2, 640); C.scale(k, k); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      ['¿Cuál es de mala educación?', '1 · 2 · 3 · 4 · 5 👇'].forEach((l, i) => { const y = i * 96, w = C.measureText(l).width + 50; C.fillStyle = i ? '#ffd34d' : 'rgba(255,255,255,0.95)'; rr(C, -w / 2, y - 46, w, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, y + 3); }); C.restore(); }
  },
};

// ---------- «LA ÚLTIMA MESA»: historia con título, flashbacks en sepia y diálogo con bocas sincronizadas ----------
function bigote(m, color) { const b = caja(0.15, 0.035, 0.035, color, 0.015); b.position.set(0, -0.045, 0.2); m.cabeza.add(b); return b; }
function gafas(m) { const g = new THREE.Group(); const mt = matJ('#2a2420', 0.3); [-1, 1].forEach(s => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20), mt); r.position.set(0.075 * s, 0.03, 0.205); g.add(r); });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), mt); p.rotation.z = Math.PI / 2; p.position.set(0, 0.035, 0.21); g.add(p); m.cabeza.add(g); return g; }
function camareroDe(pelo, extra = {}) { const m = muneco({ camisa: '#ffffff', chaleco: '#1d1b22', pantalon: '#1d1b22', delantal: '#1d1b22', pajarita: '#7a1f2b', pelo, peinado: 'corto', piel: '#e9b48c', ...extra }); return m; }
V['ultima'] = { ...comunCapa, estilo: 'ultima',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['manolo', 'cuarenta', 'primera', 'mesa', 'última', 'dos'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#120c08'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#ffe2b8'); hemi.groundColor.set('#3a2418'); hemi.intensity = 1.25;
    const sol = this.sol = new THREE.DirectionalLight('#ffcf94', 1.4); sol.position.set(-4, 8, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.05;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.camarero.g.visible = false;
    const M = this.M = r.mesas[0];
    // sillas del cierre: patas arriba sobre las otras mesas
    // personajes de hoy
    const mano = this.manolo = camareroDe('#d8d8d8'); bigote(mano, '#e8e8e8'); mano.g.position.set(M.x + 0.8, 0, M.z - 0.35); r.mundo.add(mano.g);
    const cli = this.cliente = muneco({ camisa: '#6b4a3a', pantalon: '#4a4a52', pelo: '#f2f2f2', peinado: 'corto', piel: '#f0c29a' }); gafas(cli); r.mundo.add(cli.g);
    const baston = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8), matJ('#5a3a26', 0.5)); baston.position.set(0, -0.45, 0.02); cli.bI.mano.add(baston); this.baston = baston;
    // flashbacks: Manolo joven, maduro, mayor; el cliente joven
    this.m85 = camareroDe('#2a1a12'); this.m99 = camareroDe('#4a3a30'); bigote(this.m99, '#3a2a20'); this.m12 = camareroDe('#9a9a9a'); bigote(this.m12, '#8a8a8a');
    this.c85 = muneco({ camisa: '#3f7dfb', pantalon: '#2f3a56', pelo: '#3a2418', peinado: 'corto', piel: '#f0c29a' });
    [this.m85, this.m99, this.m12, this.c85].forEach(m => r.mundo.add(m.g));
    // cañas del brindis
    this.canas = [cana(), cana()]; this.canas[0].position.set(0, -0.08, 0.06); mano.bD.mano.add(this.canas[0]); this.canas[1].position.set(0, -0.08, 0.06); cli.bD.mano.add(this.canas[1]);
    this.canaF = cana(); this.canaF.position.set(0, -0.08, 0.06); this.cana85 = cana(); this.cana85.position.set(M.x - 0.05, 0.79, M.z + 0.15); r.mundo.add(this.cana85);
    const w = palabras, linea = q => { const out = []; let cur = null; w.forEach(x => { if (!cur || cur.q !== x.q || x.t - cur.fin > 0.25) { cur = { q: x.q, t: x.t, fin: x.fin }; out.push(cur); } else cur.fin = x.fin; }); return out; };
    const L = this.L = linea(); // 6 frases: m c m c m c
    const c = this.c = { titulo: 0, f1: 2.2, f2: 3.0, f3: 3.8, hoy: 4.6, L, sienta: L[0].fin - 0.3, flash85: L[3].t + 1.15, vuelta85: L[3].fin - 0.55, brindis: L[5].fin + 0.1 }; c.fin = c.brindis + 1.9; duracion = c.fin;
    const T = (a, de, a2, mira, mira2, fov = 40) => ({ a, de, a2, mira, mira2: mira2 || mira, fov, barrido: 0 });
    const caraM = [M.x + 0.8, 1.62, M.z - 0.35], caraC = [M.x, 1.32, M.z + 0.72];
    // plano por encima del hombro del cliente hacia Manolo, y desde el otro lado de la mesa hacia el cliente
    const otsM = [[-0.25, 1.72, 1.15], [-0.15, 1.7, 1.0]], frenteC = [[-0.95, 1.55, -0.75], [-0.8, 1.52, -0.6]];
    const mid = [M.x + 0.4, 1.45, M.z + 0.19], per = [0.62, 0, 0.79], dos = (d, y = 1.6) => [mid[0] + per[0] * d, y, mid[2] + per[2] * d];
    const fl = (x, z, g, d = 1.35) => [[x + Math.sin(g) * d, 1.62, z + Math.cos(g) * d], [x + Math.sin(g) * (d - 0.2), 1.6, z + Math.cos(g) * (d - 0.2)], [x, 1.52, z]];
    this.giros = { 1985: 0.4, 1999: -0.4, 2012: 0.6 }; const f85 = fl(-1.85, -2.6, 0.4), f99 = fl(1.65, -2.8, -0.4), f12 = fl(-2.85, 0.9, 0.6);
    this.tomas = [
      T(0, [2.6, 2.1, 2.6], [2.1, 1.85, 1.9], [0.5, 1.1, -0.4], [0.6, 1.2, -0.4], 46),
      T(c.f1, f85[0], f85[1], f85[2], f85[2], 40),
      T(c.f2, f99[0], f99[1], f99[2], f99[2], 40),
      T(c.f3, f12[0], f12[1], f12[2], f12[2], 40),
      T(c.hoy, [1.55, 1.85, -1.7], [1.45, 1.8, -1.5], [0.6, 1.35, 2.4], [0.3, 1.3, 1.2], 50),
      T(L[0].t + 1.3, [1.75, 1.68, 0.55], [1.65, 1.66, 0.4], caraM, caraM, 34),
      T(L[1].t - 0.1, frenteC[0], frenteC[1], caraC, caraC, 34),
      T(L[2].t - 0.1, otsM[1], [-0.1, 1.69, 0.9], caraM, caraM, 28),
      T(L[3].t - 0.1, frenteC[1], [-0.7, 1.5, -0.5], caraC, caraC, 30),
      T(c.flash85, dos(3.0), dos(2.7), mid, mid, 62),
      T(c.vuelta85, [-0.05, 1.68, 0.85], [0.0, 1.67, 0.75], caraM, caraM, 24),
      T(L[4].t + 0.9, dos(3.0), dos(2.7), mid, mid, 62),
      T(L[5].t - 0.1, frenteC[0], frenteC[1], caraC, caraC, 32),
      T(c.brindis, dos(2.7, 1.65), dos(3.8, 2.1), [mid[0], 1.55, mid[2]], mid, 62),
    ];
    efectos = [['riser', 1.0], ['hit', 2.15], ['tick', c.f1], ['tick', c.f2], ['tick', c.f3], ['whoosh', c.hoy - 0.05], ['tap', 5.2], ['tap', 5.9], ['tap', 6.6], ['hit', c.flash85], ['riser', L[4].t - 0.6], ['ding', c.brindis + 0.35], ['pop', c.brindis + 0.37]];
    this.musica = 'guitarra_bar'; this.volMusica = 0.42;
  },
  epoca(t) { const c = this.c; return t >= c.f1 && t < c.f2 ? 1985 : t >= c.f2 && t < c.f3 ? 1999 : t >= c.f3 && t < c.hoy ? 2012 : t >= c.flash85 && t < c.vuelta85 ? 851 : 0; },
  actualizar(t) {
    const c = this.c, L = this.L, M = this.M, ep = this.epoca(t), mano = this.manolo, cli = this.cliente;
    const habla = q => palabras.some(w => w.q === q && t >= w.t && t < w.fin + 0.04);
    const conGente = ep === 1985 || ep === 1999 || ep === 2012; this.gente.forEach((g, i) => { g.g.visible = conGente; g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0) g.hablar(t + i); });
    this.cocinero.g.visible = conGente; this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // épocas: quién se ve
    const viejo = ep === 0; mano.g.visible = viejo; cli.g.visible = viejo && t > c.hoy - 0.05;
    [this.m85, this.m99, this.m12, this.c85].forEach(m => { m.g.visible = false; m.reset(); });
    const sirve = (m, x, z, giro) => { m.g.visible = true; m.g.position.set(x, 0, z); m.g.rotation.y = giro + Math.sin(t * 2) * 0.1; m.respirar(t, 2); m.bD.hombro.rotation.set(-1.3, 0, 0.15); m.bD.codo.rotation.x = -0.5; m.hablar(t, 0.6); m.boca.scale.x = 1.4; m.cabeza.rotation.y = 0; this.canaF.visible = true; m.bD.mano.add(this.canaF); };
    this.canaF.visible = false;
    if (ep === 1985) sirve(this.m85, -1.85, -2.6, this.giros[1985]); else if (ep === 1999) sirve(this.m99, 1.65, -2.8, this.giros[1999]); else if (ep === 2012) sirve(this.m12, -2.85, 0.9, this.giros[2012]);
    if (ep === 851) { const m = this.m85; m.g.visible = true; m.g.position.set(M.x + 0.8, 0, M.z - 0.35); m.g.rotation.y = -0.45; m.respirar(t, 2); m.bD.hombro.rotation.set(-1.1, 0, 0.2); m.bD.codo.rotation.x = -0.6; m.boca.scale.set(1.4, 0.5, 0.5);
      const y = this.c85; y.g.visible = true; y.sentar(); y.g.position.set(M.x, 0, M.z + 0.72); y.g.rotation.y = Math.PI; y.respirar(t, 1); y.hablar(t, 0.3); }
    this.cana85.visible = ep === 851;
    // Manolo hoy: limpia la mesa, se gira, se emociona, brinda
    mano.reset(); mano.respirar(t, 2); mano.cejas.forEach(ce => (ce.rotation.z = 0));
    if (t < L[0].t) { mano.g.rotation.y = -Math.PI / 2 - 0.2; mano.bD.hombro.rotation.set(-0.9, 0, 0.1); mano.bD.codo.rotation.x = -0.9 + Math.sin(t * 5) * 0.25; mano.cabeza.rotation.x = 0.3; }
    else { mano.g.rotation.y = Math.atan2(cli.g.position.x - mano.g.position.x, cli.g.position.z - mano.g.position.z) * 0.85 + 0.1; }
    if (habla('m')) mano.hablar(t, 0.9);
    if (t > L[2].t - 0.1 && t < L[2].fin + 0.4) mano.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.2));
    if (t > c.vuelta85 - 0.1 && t < c.brindis) { mano.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); mano.cabeza.rotation.x = 0.15; if (!habla('m')) mano.boca.scale.set(1.3, 0.2, 0.5); }
    // cliente: entra con bastón, se sienta, habla
    cli.reset(); this.canas.forEach(k => (k.visible = t > c.brindis - 0.05));
    if (t < c.sienta) { const q = prog(t, c.hoy, c.sienta); cli.sentado = false; cli.g.position.set(M.x + lerp(0.6, 0, q), 0, lerp(3.4, M.z + 1.1, q)); cli.g.rotation.y = Math.PI; cli.andar(t * 1.1, 0.5); cli.bI.hombro.rotation.set(-0.5, 0, -0.1); }
    else { cli.sentar(); cli.g.position.set(M.x, 0, M.z + 0.72); cli.g.rotation.y = Math.PI; cli.respirar(t, 1); cli.bI.hombro.rotation.set(-0.3, 0, -0.2); cli.cabeza.rotation.y = 0.35; }
    if (habla('c')) cli.hablar(t, 0.9);
    if (t > c.brindis) { const k = prog(t, c.brindis, c.brindis + 0.35); [mano, cli].forEach(m => { m.bD.hombro.rotation.set(lerp(-0.5, -2.0, k), 0, 0.25); m.bD.codo.rotation.x = -0.8; }); mano.boca.scale.set(1.4, 0.45, 0.5); cli.boca.scale.set(1.4, 0.45, 0.5); }
    // cámara: cortes secos con un toque de desenfoque
    this.desenfoque = camara2(t, this.tomas); { let ini = 0; for (const x of this.tomas) if (t >= x.a) ini = x.a; const d = t - ini; if (ini > 0 && d < 0.12) this.desenfoque = Math.max(this.desenfoque, 9 * (1 - d / 0.12)); }
    if (t > c.fin - 0.5) this.desenfoque = Math.max(this.desenfoque, 6 * prog(t, c.fin - 0.5, c.fin));
    vigilarCamara(t, [mano, cli, ...this.gente]); vigilarPaso(t, cli, this.mesas, [mano]);
  },
  fx(t) { return { desenfoque: this.desenfoque, temblor: 0, zoom: 1 }; },
  capa(t) {
    const c = this.c, ep = this.epoca(t);
    if (ep) { C.save(); C.globalCompositeOperation = 'color'; C.fillStyle = 'rgba(112,66,20,0.85)'; C.fillRect(0, 0, W, H); C.restore(); C.save(); C.globalAlpha = 0.08; const R = azar(Math.floor(t * 24)); for (let i = 0; i < 900; i++) { C.fillStyle = R() > 0.5 ? '#000' : '#fff'; C.fillRect(R() * W, R() * H, 2, 2); } C.restore();
      const y = ep === 851 ? 1985 : ep; C.save(); C.font = `italic 600 96px Fraunces, Georgia, serif`; C.textAlign = 'center'; C.fillStyle = 'rgba(255,240,210,0.92)'; C.shadowColor = 'rgba(0,0,0,0.6)'; C.shadowBlur = 20; C.fillText(String(y), W / 2, 420); C.restore(); }
    vineta();
    // título de cine
    if (t < c.f1) { const k = Math.min(prog(t, 0.0, 0.5), 1 - prog(t, c.f1 - 0.3, c.f1)); C.save(); C.globalAlpha = k; C.fillStyle = 'rgba(0,0,0,0.45)'; C.fillRect(0, 0, W, H);
      C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#f6e7c8'; C.font = `600 132px Fraunces, Georgia, serif`; C.letterSpacing = '6px'; C.fillText('LA ÚLTIMA', W / 2, 830); C.fillText('MESA', W / 2, 980);
      C.font = `italic 600 46px Fraunces, Georgia, serif`; C.letterSpacing = '0px'; C.fillStyle = 'rgba(246,231,200,0.85)'; C.fillText('Manolo · 40 años de camarero · último turno', W / 2, 1110); C.restore(); }
    if (t > c.fin - 1.3) { const k = prog(t, c.fin - 1.3, c.fin - 0.9); C.save(); C.globalAlpha = k; C.textAlign = 'center'; C.fillStyle = '#f6e7c8'; C.font = `italic 600 92px Fraunces, Georgia, serif`; C.shadowColor = 'rgba(0,0,0,0.7)'; C.shadowBlur = 24; C.fillText('Gracias, Manolo.', W / 2, 760); C.restore(); }
    C.fillStyle = '#000'; C.fillRect(0, 0, W, 170); C.fillRect(0, H - 170, W, 170);
  },
};

// ---------- API para render.mjs ----------
let actual = null;
// ---------- «¿Cuántos km anda un camarero en un sábado?»: vista cenital con rastro de luz, contador y final con tarjeta ----------
function polilinea(pts) { const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = acc[acc.length - 1]; return { L, at(u) { const s = clamp(u) * L; let i = 1; while (i < acc.length - 1 && acc[i] < s) i++; const d = acc[i] - acc[i - 1] || 1, k = clamp((s - acc[i - 1]) / d); return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; } }; }
const enK = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function texK(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function cinta(muestras, ancho, color) { // rastro plano sobre el suelo; se revela con setDrawRange
  const n = muestras.length - 1, pos = new Float32Array(n * 18);
  for (let i = 0; i < n; i++) { const [ax, az] = muestras[i], [bx, bz] = muestras[i + 1]; let dx = bx - ax, dz = bz - az; const l = Math.hypot(dx, dz) || 1; const nx = -dz / l * ancho / 2, nz = dx / l * ancho / 2;
    const v = [ax + nx, az + nz, ax - nx, az - nz, bx + nx, bz + nz, bx - nx, bz - nz]; const o = i * 18; const y = 0.035;
    [[0, 1], [2, 3], [4, 5], [2, 3], [6, 7], [4, 5]].forEach(([p, q], j) => { pos[o + j * 3] = v[p]; pos[o + j * 3 + 1] = y; pos[o + j * 3 + 2] = v[q]; }); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setDrawRange(0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 2; m.frustumCulled = false;
  m.userData.hasta = k => geo.setDrawRange(0, Math.max(0, Math.min(n, Math.floor(k))) * 6); return m;
}
V['km'] = { ...comunCapa, estilo: 'km',
  async montar() {
    ['kilometros', 'camarero', 'sabado', 'abrimos', 'diez', 'quince', 'tarjeta', 'seis', 'menos'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#4a3a30'); hemi.intensity = 1.7;
    const sol = this.sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 12, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.08;
    this.focoK = new THREE.SpotLight('#fff1d6', 0, 9, 0.5, 0.5, 1.2); this.focoK.position.set(-0.8, 2.25, -2.7); this.focoK.target.position.set(-0.8, 1.35, -4.6); scene.add(this.focoK, this.focoK.target);
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    // vista cenital: fuera techo, vigas, lámparas y la pared de la calle (se cambia por un murete con hueco a la terraza)
    r.mundo.updateMatrixWorld(true); const bx = new THREE.Box3(); let silla0 = null;
    for (const ch of [...r.mundo.children]) { bx.setFromObject(ch); if (bx.min.y > 2.3) ch.visible = false; if (Math.abs(ch.position.z - 4) < 0.01 && Math.abs(ch.position.y - 1.7) < 0.01) ch.visible = false;
      if (Math.abs(ch.position.x + 2.6) < 0.01 && Math.abs(ch.position.z + 3.68) < 0.01) silla0 = ch; }
    const muro = (x0, x1) => { const m = caja(x1 - x0, 1.0, 0.12, '#f3ecdc', 0.02); m.position.set((x0 + x1) / 2, 0.5, 4.0); m.castShadow = m.receiveShadow = true; r.mundo.add(m); }; muro(-6, 1.0); muro(2.2, 6);
    const tTer = texK(512, 512, (x, w, h) => { x.fillStyle = '#cdb58e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = (i * 5 + j * 3) % 4; x.fillStyle = `rgb(${196 + k * 8},${170 + k * 6},${128 + k * 5})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }); tTer.wrapS = tTer.wrapT = THREE.RepeatWrapping; tTer.repeat.set(6, 2.5);
    const ter = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), new THREE.MeshStandardMaterial({ map: tTer, roughness: 0.8 })); ter.rotation.x = -Math.PI / 2; ter.position.set(0, 0.006, 6.5); ter.receiveShadow = true; r.mundo.add(ter);
    const calle = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), matJ('#4a4640', 0.95)); calle.rotation.x = -Math.PI / 2; calle.position.y = -0.01; calle.receiveShadow = true; r.mundo.add(calle);
    const mesaT = r.mesas[1].m; const extra = [];
    [[-1.5, 5.6], [3.2, 6.0]].forEach(([x, z]) => { const m = mesaT.clone(); m.position.set(x, 0, z); r.mundo.add(m); if (silla0) { const s1 = silla0.clone(); s1.position.set(x, 0, z - 0.78); r.mundo.add(s1); const s2 = silla0.clone(); s2.position.set(x, 0, z + 0.78); s2.rotation.y = Math.PI; r.mundo.add(s2); } extra.push([x, z]); });
    [[-5.2, 7.6], [-2.8, 7.8], [0.6, 7.7], [5.2, 7.6]].forEach(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.42, 16), matJ('#b8693a', 0.8)), 0, 0.21, 0)); for (let i = 0; i < 6; i++) { const h = enK(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), matJ(['#3b8a4a', '#2f7a3f', '#4c9a55'][i % 3], 0.8)), Math.cos(i) * 0.12, 0.55 + (i % 3) * 0.1, Math.sin(i * 1.7) * 0.12); p.add(h); } r.mundo.add(p); });
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const ropa = [['#3d7fd6', '#7a3d1d', 'largo'], ['#e0a826', '#2a1a12', 'corto'], ['#d6567a', '#111111', 'corto'], ['#5aa55e', '#d9a441', 'largo'], ['#7a5ad6', '#4a2c1a', 'corto'], ['#e86a3a', '#2a1a12', 'mono']];
    [[0, -0.35], ...extra].forEach(([x, z], i) => [0, 1].forEach(a => { const [cm, pe, pn] = ropa[(i * 2 + a) % ropa.length]; const q = muneco({ camisa: cm, pantalon: '#2f3a56', pelo: pe, peinado: pn, piel: ['#f0c29a', '#c98d63', '#e9b48c'][(i + a) % 3] });
      q.sentar(); q.g.position.set(x, 0, z + (a ? 0.72 : -0.72)); q.g.rotation.y = a ? Math.PI : 0; r.mundo.add(q.g); this.gente.push(q); }));
    this.mesasTodas = [...r.mesas.map(m => ({ x: m.x, z: m.z })), ...extra.map(([x, z]) => ({ x, z }))];
    // tarjetas NFC que aparecen en cada mesa
    this.tjs = this.mesasTodas.map(({ x, z }, i) => { const tj = tarjetaMenu(); tj.scale.setScalar(0.42); tj.position.set(x + 0.25, 0.79, z); tj.rotation.y = Math.PI / 2; tj.visible = false; r.mundo.add(tj); return tj; });
    this.mv = movil(); this.mv.scale.setScalar(0.38); r.mundo.add(this.mv); this.mv.visible = false; this.on = ondas();
    const k = this.camarero; k.g.position.set(-0.8, 0, -4.6);
    // recorridos (puntos de paso comprobados para no cruzar mesas ni sillas)
    const P = { B: [-0.8, -4.6], n1: [-1.2, -1.6], T3: [-2.75, 0.2], n2: [-1.2, 1.3], n3: [1.3, 1.3], T4: [2.55, -0.2], n4: [1.2, -1.6], n5: [-0.9, -2.2], n6: [-0.3, -5.7], K: [2.6, -5.9], n7: [1.2, -5.2],
      n8: [1.6, 2.6], n9: [1.6, 4.6], TS: [-0.65, 5.6], T2: [1.5, -3.2], T1: [-1.75, -2.9] }; this.P = P;
    const w = palabras, c = this.c = { abrimos: cue('abrimos'), tomar: cue('tomar'), llevar: cue('llevar'), barra: cue('barra'), cocina: cue('cocina'), terraza: cue('terraza'), diez: cue('diez'), quince: cue('quince'),
      y: cue('y'), mesa: cue('mesa'), tarjeta: cue('tarjeta'), sin: cue('sin'), sin2: cue('sin', 2), hasta: cue('hasta'), seis: cue('seis') };
    c.fin = w[w.length - 1].fin + 0.6; duracion = c.fin; c.rebobina = c.y; c.finReb = c.mesa - 0.35; c.tl1 = c.quince - 0.05;
    const tramo = (a, b, nombres, lineal = false, jit = 0) => ({ a, b, lineal, pl: polilinea(nombres.map((n, i) => { const q = P[n]; if (!jit || i === 0 || i === nombres.length - 1) return q; return [q[0] + Math.sin(i * 1.7 + jit) * 0.16, q[1] + Math.cos(i * 2.3 + jit) * 0.16]; })) });
    const vuelta = ['TS', 'n9', 'n8', 'n4', 'n5', 'B', 'n1', 'T3', 'n2', 'n3', 'T4', 'n4', 'T2', 'n4', 'n5', 'T1', 'n5', 'B', 'n6', 'K', 'n7', 'n4', 'n8', 'n9', 'TS'];
    const vuelta2 = [...vuelta.slice(0, -1), 'n9', 'n8', 'n4', 'n5', 'B'];
    const mitad = c.diez + (c.tl1 - c.diez) * 0.47;
    this.rutaA = [tramo(c.abrimos + 0.08, c.tomar, ['B', 'n1', 'T3']), tramo(c.tomar + 0.12, c.llevar + 0.05, ['T3', 'n2', 'n3', 'T4']), tramo(c.llevar + 0.12, c.barra, ['T4', 'n4', 'n5', 'B']),
      tramo(c.barra + 0.06, c.cocina + 0.02, ['B', 'n6', 'K']), tramo(c.cocina + 0.06, c.diez - 0.2, ['K', 'n7', 'n4', 'n8', 'n9', 'TS']), tramo(c.diez, mitad, vuelta, true, 1), tramo(mitad, c.tl1, vuelta2, true, 2.5)];
    this.rutaB = [tramo(c.sin + 0.05, c.sin2 - 0.1, ['B', 'n1', 'T3']), tramo(c.sin2 + 0.05, c.hasta - 0.25, ['T3', 'n2', 'n3', 'T4'])];
    const muestrea = (ruta, t0, t1) => { const out = []; for (let t = t0; t <= t1; t += 1 / 300) out.push(this.posRuta(ruta, t)); return out; };
    this.A0 = c.abrimos; this.A1 = c.tl1; this.B0 = c.sin; this.B1 = c.hasta;
    this.cintaA = cinta(muestrea(this.rutaA, this.A0, this.A1), 0.13, '#ff5a1f'); this.cintaB = cinta(muestrea(this.rutaB, this.B0, this.B1), 0.13, '#22e07a'); r.mundo.add(this.cintaA, this.cintaB);
    this.gotas = Array.from({ length: 5 }, () => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: '#9fdcff', roughness: 0.05, transparent: true, opacity: 0.9 })); g.scale.y = 1.4; k.cabeza.add(g); return g; });
    efectos = [['riser', 0.05], ['hit', 0.95], ['whoosh', 1.05], ['tick', 1.6], ['hit', c.abrimos], ['pop', c.abrimos + 0.05], ['pop', c.abrimos + 0.2], ['pop', c.abrimos + 0.35],
      ['whoosh', c.tomar - 0.1], ['ding', c.tomar], ['whoosh', c.llevar - 0.1], ['ding', c.llevar + 0.05], ['ding', c.barra], ['ding', c.cocina], ['whoosh', c.terraza - 0.1], ['ding', c.terraza + 0.25],
      ['riser', c.diez - 0.7], ['hit', c.diez], ['whoosh', c.diez + 0.05], ['hit', c.quince], ['buzz', c.quince + 0.05], ['riser', c.rebobina], ['whoosh', c.finReb - 0.05],
      ...this.tjs.map((_, i) => ['pop', c.mesa - 0.15 + i * 0.06]), ['tap', c.tarjeta], ['ding', c.tarjeta + 0.2], ['whoosh', c.sin - 0.1], ['tick', c.sin + 0.4], ['whoosh', c.sin2 - 0.1], ['tick', c.sin2 + 0.3],
      ['whoosh', c.hasta - 0.1], ['hit', c.seis], ['ding', c.seis + 0.1], ['pop', c.seis + 0.15]];
    this.musica = 'intenso_km'; this.volMusica = 0.5;
  },
  posRuta(ruta, t) { let p = ruta[0].pl.at(0); for (const r of ruta) { if (t < r.a) break; const u = clamp((t - r.a) / (r.b - r.a)); p = r.pl.at(r.lineal ? u : ease(u)); } return p; },
  tA(t) { const c = this.c; if (t < c.rebobina) return Math.min(t, this.A1); if (t < c.finReb) return lerp(this.A1, this.A0, ease(prog(t, c.rebobina, c.finReb))); return this.A0; },
  kmA(ta) { const c = this.c; if (ta < c.diez) return 1.8 * clamp((ta - c.abrimos) / (c.diez - c.abrimos)); if (ta < c.quince) return lerp(1.8, 10, (ta - c.diez) / (c.quince - c.diez)); return 10; },
  pos(t) { const c = this.c; if (t < c.finReb) return this.posRuta(this.rutaA, this.tA(t)); return this.posRuta(this.rutaB, t); },
  actualizar(t) {
    const c = this.c, k = this.camarero, abierto = t >= c.abrimos;
    this.sol.intensity = abierto ? 1.9 : 0.35; hemi.intensity = abierto ? 1.7 : 0.55; this.focoK.intensity = abierto ? 0 : 15;
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); const s = abierto ? clamp(rebote(clamp((t - c.abrimos - (i % 6) * 0.05) / 0.35))) : 0; g.g.visible = s > 0.01; g.g.scale.setScalar(Math.max(0.01, Math.min(1.08, s))); });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // camarero
    const [x, z] = this.pos(t), [x2, z2] = this.pos(t + 0.02); const v = Math.hypot(x2 - x, z2 - z) / 0.02; k.reset(); k.g.position.set(x, 0, z);
    if (v > 0.3) this.giro = Math.atan2(x2 - x, z2 - z); if (this.giro === undefined) this.giro = 0;
    let giro = this.giro; if (t < c.abrimos) giro = 0; if (t > c.hasta - 0.2) giro = lerp(this.giro, 0.15, prog(t, c.hasta - 0.2, c.hasta + 0.1)); k.g.rotation.y = giro;
    if (v > 0.3) { k.andar(t * (v > 15 ? 6 : 3.2), 1.25); k.raiz.rotation.x = 0.12; } else k.respirar(t, 2);
    k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
    k.cejas.forEach(ce => (ce.rotation.z = 0)); this.gotas.forEach(g => (g.visible = false));
    if (t < c.abrimos) { k.bandeja.visible = false; const s = Math.sin(t * 6); k.bD.hombro.rotation.set(-2.9, 0, -0.2); k.bI.hombro.rotation.set(-2.9, 0, 0.2); k.bI.codo.rotation.x = -0.6 - s * 0.2; k.bD.codo.rotation.x = -0.6 + s * 0.2; k.boca.scale.set(1.2, 0.5, 0.5); k.raiz.rotation.z = s * 0.08; }
    const cansado = entre(t, c.quince - 0.05, c.rebobina); if (cansado) { k.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.45)); k.boca.scale.set(1.3, 0.9 + Math.sin(t * 18) * 0.25, 0.5); k.raiz.rotation.x = 0.28; k.cabeza.rotation.x = -0.15 + Math.sin(t * 9) * 0.06; k.bandeja.rotation.set(1.65, 0, 0.5);
      this.gotas.forEach((g, i) => { const f = (t * 1.6 + i / 5) % 1; g.visible = true; g.position.set((i - 2) * 0.09, 0.15 - f * 0.4, 0.17 + (i % 2) * 0.04); }); }
    if (t > c.hasta - 0.1) { k.bandeja.visible = false; k.bD.hombro.rotation.set(-1.4, 0, 0.35); k.bD.codo.rotation.x = -1.1; k.boca.scale.set(1.5, 0.45, 0.5); k.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * -0.15)); }
    // rastros
    const ta = this.tA(t); this.cintaA.visible = t < c.finReb; this.cintaA.userData.hasta((ta - this.A0) * 300);
    this.cintaB.visible = t >= c.sin; this.cintaB.userData.hasta((Math.min(t, this.B1) - this.B0) * 300);
    // tarjetas en las mesas y el toque
    this.tjs.forEach((tj, i) => { const s = rebote(clamp((t - (c.mesa - 0.15 + i * 0.06)) / 0.3)); tj.visible = t > c.mesa - 0.15 + i * 0.06 && t > c.finReb; tj.scale.setScalar(0.42 * Math.max(0.01, s)); });
    const toque = entre(t, c.tarjeta - 0.45, c.sin - 0.05); this.mv.visible = toque; const tj4 = this.tjs[4]; tj4.updateMatrixWorld(true);
    const cen = tj4.userData.centro ? tj4.userData.centro().clone() : tj4.position.clone().add(new THREE.Vector3(0, 0.12, 0)); const nrm = new THREE.Vector3(1, 0, 0);
    if (toque) { const q = prog(t, c.tarjeta - 0.45, c.tarjeta); const ph = cen.clone().addScaledVector(nrm, 0.07); this.mv.position.copy(ph.clone().addScaledVector(nrm, 0.45).add(new THREE.Vector3(0, -0.05, 0))).lerp(ph, q); this.mv.lookAt(this.mv.position.clone().add(nrm));
      this.mv.userData.pantalla(t > c.tarjeta + 0.15 ? 'cartaDesayuno' : 'bloqueo', t > c.tarjeta + 0.15 ? { mesa: 4, sel: 1, enviado: t > c.tarjeta + 0.35 } : { hora: '13:05' }); }
    this.on.userData.actualizar(t, toque && t > c.tarjeta - 0.05 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), cen); this.cenTj = cen;
    // cámara (cortes secos + desenfoque breve)
    const kp = new THREE.Vector3(x, 0, z); cam.up.set(0, 1, 0); let fov = 45;
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const arriba = (cx, cz, h, f = 50, giro = 0) => { cam.position.set(cx + Math.sin(giro) * h * 0.28, h, cz + Math.cos(giro) * h * 0.28); cam.lookAt(cx, 0, cz); fov = f; };
    const sigue = (h = 6.5) => pon(x, h, z + h * 0.45, x, 0.6, z - 0.2, 45);
    const cortes = [0, 1.05, c.tomar - 0.08, c.llevar - 0.08, c.barra - 0.08, c.cocina - 0.08, c.terraza - 0.08, c.diez - 0.05, c.quince - 0.05, c.rebobina, c.mesa - 0.35, c.tarjeta - 0.5, c.sin - 0.1, c.sin2 - 0.1, c.hasta - 0.1, c.fin - 0.4];
    let n = 0; cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - cortes[n];
    switch (n) {
      case 0: pon(-0.8, 1.62, -2.6 - d * 0.25, -0.8, 1.62, -4.6, 46); break;
      case 1: arriba(0, -0.9, 20 - d * 1.2, 50); break;
      case 2: case 5: sigue(); break;
      case 3: pon(x - 1.4, 2.7, z + 2.4, x, 0.9, z, 48); break;
      case 4: arriba(-0.4, -3.2, 11 - d, 48); break;
      case 6: arriba(0, 0.6, 21 + d, 52); break;
      case 7: arriba(0, 0.4, 22.5, 52, d * 0.18); break;
      case 8: pon(x + Math.sin(giro) * 2.1, 1.55, z + Math.cos(giro) * 2.1, x, 1.2, z, 40); break;
      case 9: arriba(0, 0.4, 22.5, 52, -d * 0.12); break;
      case 10: arriba(0.2, -0.3, 17 - d * 1.5, 50); break;
      case 11: pon(cen.x + 1.25, 1.35, cen.z + 0.85, cen.x - 0.1, cen.y - 0.05, cen.z, 42); break;
      case 12: arriba(-0.6, -1.6, 13 - d * 0.6, 50); break;
      case 13: arriba(0.6, -0.4, 12.5 - d * 0.6, 50); break;
      case 14: case 15: { const fx2 = x + Math.sin(0.15) * 2.2, fz2 = z + Math.cos(0.15) * 2.2; pon(fx2, 1.65, fz2 + d * 0.08, x, 1.78, z, 46); break; }
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0; if (n === 7 || n === 9) this.desenfoque = Math.max(this.desenfoque, 0);
    vigilarCamara(t, [k, ...this.gente]); vigilarPaso(t, k, this.mesasTodas, this.gente);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [c.abrimos, c.diez, c.quince, c.seis]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.08 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.6 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; velos(); const kmf = v => v.toFixed(1).replace('.', ',');
    const reb = entre(t, c.rebobina, c.finReb);
    if (reb) { C.save(); C.globalCompositeOperation = 'saturation'; C.fillStyle = 'rgba(128,128,128,0.7)'; C.fillRect(0, 0, W, H); C.restore(); C.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = (t * 900) % 12; y < H; y += 12) C.fillRect(0, y, W, 3);
      const yb = (t * 1400) % H; C.fillStyle = 'rgba(255,255,255,0.18)'; C.fillRect(0, yb, W, 26); C.save(); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'left'; C.fillStyle = '#fff'; C.shadowColor = '#000'; C.shadowBlur = 12; C.fillText('◀◀ REBOBINA', 60, 560); C.restore(); }
    // título
    if (t < c.abrimos) { const k = entra(t, -0.45); C.save(); C.translate(W / 2, 230); C.scale(k, k); C.font = `900 76px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      ['¿CUÁNTOS KM ANDA', 'UN CAMARERO', 'EN UN SÁBADO?'].forEach((l, i) => { const y = i * 100, w = C.measureText(l).width + 50; C.fillStyle = i === 2 ? '#ffd34d' : 'rgba(255,255,255,0.95)'; rr(C, -w / 2, y - 48, w, 96, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, y + 3); }); C.restore(); }
    // marcador: reloj + km (rojo sin tarjeta, verde con tarjeta)
    const hud = t >= c.abrimos && t < c.hasta - 0.1;
    if (hud) { const ta = this.tA(t), nfc = t >= c.finReb; const km = nfc ? 0 : t < c.quince - 0.05 || t >= c.rebobina ? this.kmA(ta) : lerp(10, 15, prog(t, c.quince - 0.05, c.quince + 0.22)); const kmB = 9 * clamp((t - c.sin) / (c.hasta - 0.2 - c.sin));
      const horas = nfc ? lerp(12, 25.5, clamp((t - c.sin) / (c.hasta - 0.2 - c.sin))) : ta < c.diez ? lerp(12, 13.5, clamp((ta - c.abrimos) / (c.diez - c.abrimos))) : t < c.quince - 0.05 || t >= c.rebobina ? lerp(13.5, 22, clamp((ta - c.diez) / (c.quince - c.diez))) : lerp(22, 25.5, prog(t, c.quince - 0.05, c.quince + 0.22));
      const hh = Math.floor(horas) % 24, mm = Math.floor((horas % 1) * 60); const reloj = `SÁBADO ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      const ki = entra(t, c.abrimos); C.save(); C.translate(W / 2, 205); C.scale(ki, ki); C.textAlign = 'center'; C.textBaseline = 'middle';
      C.font = `800 38px "DejaVu Sans Mono", monospace`; const wr = C.measureText(reloj).width + 46; C.fillStyle = 'rgba(10,10,16,0.82)'; rr(C, -wr / 2, -150, wr, 62, 14); C.fill(); C.fillStyle = '#fff'; C.fillText(reloj, 0, -118);
      const caja2 = (txt, sub, X, color, grande) => { C.font = `900 ${grande ? 112 : 84}px Inter, ${FUENTE}`; const w = Math.max(C.measureText(txt).width + 60, 300); C.fillStyle = 'rgba(10,10,16,0.86)'; rr(C, X - w / 2, -70, w, 172, 24); C.fill(); C.lineWidth = 6; C.strokeStyle = color; rr(C, X - w / 2, -70, w, 172, 24); C.stroke();
        C.fillStyle = color; C.fillText(txt, X, 0); C.font = `800 28px Inter, ${FUENTE}`; C.fillStyle = 'rgba(255,255,255,0.85)'; C.fillText(sub, X, 70); };
      if (!nfc) caja2(`${kmf(km)} km`, 'ANDADOS', 0, km >= 14.9 ? '#ff3b4d' : '#ff8a3d', true);
      else { caja2('15,0 km', 'SIN TARJETA', -250, '#ff3b4d', false); if (t >= c.sin) caja2(`${kmf(kmB)} km`, 'CON TARJETA', 250, '#22e07a', false); }
      if (entre(t, c.diez - 0.05, c.quince)) { C.font = `900 44px Inter, ${FUENTE}`; C.fillStyle = '#ffd34d'; C.fillText('⏩ ×600', 0, 150); }
      C.restore(); }
    // paradas
    const paradas = [['TOMAR NOTA', 'T3', c.tomar, c.llevar], ['LLEVAR LA CARTA', 'T4', c.llevar, c.barra], ['BARRA', 'B', c.barra, c.cocina], ['COCINA', 'K', c.cocina, c.terraza], ['TERRAZA', 'TS', c.terraza, c.diez]];
    for (const [txt, pn, a, b] of paradas) if (entre(t, a - 0.05, b + 0.1)) { const q = this.P[pn]; etiquetaPlano(txt, new THREE.Vector3(q[0], 2.0, q[1]), entra(t, a - 0.05), 'claro'); }
    // con tarjeta: lo que ya no hace
    if (entre(t, c.sin - 0.1, c.hasta - 0.1)) { [['TOMAR NOTA', c.sin], ['LLEVAR LA CARTA', c.sin2]].forEach(([txt, a], i) => { const k = entra(t, a - 0.1); if (k <= 0) return; C.save(); C.translate(W / 2, 470 + i * 92); C.scale(k, k); C.font = `900 50px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      const w = C.measureText(txt).width + 120; C.fillStyle = 'rgba(255,255,255,0.94)'; rr(C, -w / 2, -40, w, 80, 14); C.fill(); C.fillStyle = '#111'; C.fillText(txt, 22, 3); C.fillStyle = '#ff3b4d'; C.fillText('✕', -w / 2 + 44, 3);
      const ks = prog(t, a + 0.15, a + 0.45); C.strokeStyle = '#ff3b4d'; C.lineWidth = 9; C.beginPath(); C.moveTo(-w / 2 + 80, 3); C.lineTo(-w / 2 + 80 + (w - 110) * ks, 3); C.stroke(); C.restore(); }); }
    // toque: «PEDIDO ENVIADO»
    if (entre(t, c.tarjeta + 0.2, c.sin - 0.05) && this.cenTj) { const [px, py] = proyectar(this.cenTj); pildora('PEDIDO ENVIADO ✓', px, py - 260, entra(t, c.tarjeta + 0.2), { tono: 'verde', tam: 44 }); }
    if (entre(t, c.mesa - 0.15, c.tarjeta - 0.5)) this.tjs.forEach((tj, i) => { const a = c.mesa - 0.15 + i * 0.06; if (t < a) return; const [px, py, vis] = proyectar(tj.getWorldPosition(new THREE.Vector3())); if (!vis) return; const d = (t - a) % 0.8; C.save(); C.strokeStyle = `rgba(34,211,238,${1 - d / 0.8})`; C.lineWidth = 6; C.beginPath(); C.arc(px, py, 20 + d * 110, 0, 7); C.stroke(); C.restore(); });
    // final: comparación
    if (t > c.hasta - 0.1) { const k = entra(t, c.hasta - 0.1); C.save(); C.translate(W / 2, 330); C.scale(k, k); C.textBaseline = 'middle';
      const barra = (lab, val, frac, color, y, a) => { const kb = prog(t, a, a + 0.4); C.font = `800 36px Inter, ${FUENTE}`; C.textAlign = 'left'; C.fillStyle = '#fff'; C.fillText(lab, -440, y - 44); C.fillStyle = 'rgba(255,255,255,0.15)'; rr(C, -440, y - 20, 880, 56, 28); C.fill();
        C.fillStyle = color; rr(C, -440, y - 20, Math.max(56, 880 * frac * kb), 56, 28); C.fill(); C.textAlign = 'right'; C.font = `900 40px Inter, ${FUENTE}`; C.fillStyle = '#fff'; C.fillText(val, 420, y + 8); };
      C.fillStyle = 'rgba(10,10,16,0.82)'; rr(C, -480, -110, 960, 330, 28); C.fill();
      barra('SIN TARJETA', '15 km', 1, '#ff3b4d', -10, c.hasta - 0.1); barra('CON TARJETA', '9 km', 0.6, '#22e07a', 130, c.hasta + 0.1); C.restore();
      sello('−6 KM', clamp((t - c.seis) / 0.25), '#22e07a', -0.08, 125, 760);
      if (t > c.seis + 0.2) { C.save(); C.globalAlpha = prog(t, c.seis + 0.2, c.seis + 0.5); C.font = `600 30px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = 'rgba(255,255,255,0.9)'; C.shadowColor = '#000'; C.shadowBlur = 10; C.fillText('*estimación para un sábado de mucho trabajo', W / 2, 600); C.restore(); } }
  },
};

// ---------- «MARTES, 23:58»: thriller de cocina a punto de cerrar; insultos, plato volando y giro: es un crítico ----------
V['martes'] = { ...comunCapa, estilo: 'martes',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['listo', 'doce', 'minutos', 'payaso', 'mar', 'critico', 'diez', 'postre'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#0d1013'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#cfe0ff'); hemi.groundColor.set('#2a2228'); hemi.intensity = 1.45;
    const sol = new THREE.DirectionalLight('#bcd2ff', 1.4); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 36 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'moderno' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.gente.forEach(g => (g.g.visible = false)); this.camarero.g.visible = false;
    const k = this.cocinero; k.cejas.forEach(ce => (ce.rotation.z = 0));
    // luz cálida de la cocina y foco sobre la mesa del crítico
    this.luzMesa = new THREE.SpotLight('#ffd9a0', 30, 8, 0.5, 0.6, 1.4); this.luzMesa.position.set(0.2, 3.3, -4.0); this.luzMesa.target.position.set(0.2, 0.8, -3.9); scene.add(this.luzMesa, this.luzMesa.target);
    const luzPuerta = new THREE.PointLight('#ffd9a8', 14, 7, 1.5); luzPuerta.position.set(1.4, 2.7, 2.4); scene.add(luzPuerta);
    this.fuegoLuz = new THREE.PointLight('#ff7a1a', 0, 4, 1.5); this.fuegoLuz.position.set(2.5, 1.5, -8.0); scene.add(this.fuegoLuz);
    // crítico: traje oscuro, gafas y bigote fino
    const cr = this.critico = muneco({ camisa: '#2b2f3a', pantalon: '#1d1b22', pelo: '#15151a', peinado: 'corto', piel: '#f0c29a' }); gafas(cr); bigote(cr, '#15151a'); r.mundo.add(cr.g);
    // carnet de crítico
    const tex = texK(512, 320, (x, w, h) => { x.fillStyle = '#f7f1e3'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a1f2b'; x.fillRect(0, 0, w, 70); x.fillStyle = '#fff'; x.font = '800 40px Inter, Arial'; x.textAlign = 'center'; x.fillText('CRÍTICO', w / 2, 50);
      x.fillStyle = '#1d1b22'; x.font = '800 44px Inter, Arial'; x.fillText('GASTRONÓMICO', w / 2, 150); x.fillStyle = '#c9a44a'; x.font = '900 70px Inter, Arial'; x.fillText('★ ★ ★', w / 2, 250); x.fillStyle = '#555'; x.font = '600 24px Inter, Arial'; x.fillText('ACREDITACIÓN 2026', w / 2, 300); });
    const carnet = this.carnet = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.125, 0.006), [matJ('#e8e0d0'), matJ('#e8e0d0'), matJ('#e8e0d0'), matJ('#e8e0d0'), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), matJ('#e8e0d0')]);
    carnet.rotation.y = Math.PI; carnet.scale.setScalar(1.3); r.mundo.add(carnet);
    // sartén con llamas y plato estrella
    const sarten = this.sarten = new THREE.Group(); sarten.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.05, 24), matJ('#26262b', 0.4)), 0, 0, 0)); const mango = enK(caja(0.04, 0.025, 0.3, '#1a1a1e', 0.01), 0, 0.01, -0.28); sarten.add(mango);
    this.trozos = Array.from({ length: 6 }, (_, i) => { const q = caja(0.05, 0.04, 0.05, i % 2 ? '#e7a64a' : '#c9361f', 0.012); sarten.add(q); return q; });
    sarten.position.set(0, -0.1, 0.32); k.bD.mano.add(sarten);
    this.llamas = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.05 + (i % 3) * 0.02, 0.3, 10), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb020' : '#ff5a1f', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false })); r.mundo.add(m); return m; });
    // la tarjeta VISAX en la mesa del crítico (solo marca: se ve un instante, nadie habla de ella)
    const tj = this.tjM = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(0.5, 0.79, -3.98); tj.rotation.y = 0.35; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cenM = tj.userData.centro().clone(); this.nrmM = new THREE.Vector3(Math.sin(0.35), 0, Math.cos(0.35)); this.phM = this.cenM.clone().addScaledVector(this.nrmM, 0.07);
    this.mvM = movil(); this.mvM.scale.setScalar(0.34); r.mundo.add(this.mvM); this.mvM.visible = false; this.onM = ondas();
    const plato = this.plato = bravas(); plato.scale.setScalar(1.25); r.mundo.add(plato);
    this.vapor = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false })); r.mundo.add(m); return m; });
    const w = palabras, c = this.c = { buenas: cue('buenas'), se: cue('se'), tu: cue('tu'), que: cue('que'), aun: cue('aun'), sera: cue('sera'), me: cue('me'), critico: cue('critico'), un: cue('un'), le: cue('le') };
    c.fin = w[w.length - 1].fin + 0.55; duracion = c.fin; c.sienta = 3.7; c.coc0 = c.sera + 0.05; c.fogon = c.sera + 0.45; c.coge = c.critico - 1.25; c.lanza = c.critico - 0.95; c.aterriza = c.critico - 0.4; c.reloj = c.me + 0.65;
    // recorrido del crítico (pasillo entre mesas, comprobado con vigilarPaso)
    this.ruta = polilinea([[1.6, 4.7], [1.6, 3.2], [1.4, 1.0], [1.4, -1.6], [1.15, -3.0], [0.8, -3.45]]);
    this.cortes = [0, c.se - 0.1, c.tu - 0.08, c.que - 0.06, c.aun - 0.1, c.sera - 0.08, c.fogon, c.me - 0.05, c.reloj, c.lanza, c.aterriza - 0.08, c.critico + 0.1, c.un - 0.08, c.le - 0.1, c.fin - 0.3];
    efectos = [['tick', 0.05], ['hit', 0.1], ['tick', 1.05], ['clink', 0.55], ['ding', 0.6], ['tick', 2.05], ['tick', 3.05], ['hit', c.tu], ['tick', 4.05], ['tick', 5.05], ['hit', c.que + 0.6], ['tick', 6.05], ['tick', 7.05],
      ['whoosh', c.sera - 0.1], ['riser', c.fogon - 0.5], ['hit', c.fogon], ['fuego', c.fogon], ['fuego', c.me], ['tick', c.reloj], ['tap', c.reloj + 0.3], ['ding', c.reloj + 0.42], ['whoosh', c.lanza], ['riser', c.lanza - 0.3],
      ['hit', c.aterriza], ['clink', c.aterriza + 0.02], ['tick', c.critico + 0.3], ['pop', c.critico + 0.6], ['ding', c.un + 0.1], ['hit', c.un], ['whoosh', c.le - 0.12], ['ding', c.fin - 0.35]];
    this.musica = 'thriller_martes'; this.volMusica = 0.6;
  },
  hora(t) { const c = this.c; const s = t < c.aterriza ? lerp(23 * 3600 + 58 * 60 + 2, 23 * 3600 + 59 * 60 + 59, clamp(t / c.aterriza)) : t < c.le ? 23 * 3600 + 59 * 60 + 59 : 24 * 3600;
    const hh = Math.floor(s / 3600) % 24, mm = Math.floor(s / 60) % 60, ss = Math.floor(s) % 60; return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`; },
  actualizar(t) {
    const c = this.c, k = this.cocinero, cr = this.critico, M = this.mesas[5];
    const habla = q => palabras.some(w => w.q === q && t >= w.t && t < w.fin + 0.04);
    // puerta
    if (this.puerta) this.puerta.rotation.y = -1.3 * Math.sin(Math.PI * clamp((t - 0.2) / 1.6));
    // crítico: entra, se sienta, espera, come, enseña el carnet
    cr.reset(); cr.cejas.forEach(ce => (ce.rotation.z = 0)); this.carnet.visible = t > c.critico - 0.05;
    if (t < c.sienta) { cr.sentado = false; const u = clamp((t - 0.25) / (c.sienta - 0.25)); const [x, z] = this.ruta.at(u); const [x2, z2] = this.ruta.at(Math.min(1, u + 0.01)); cr.g.position.set(x, 0, z); cr.g.rotation.y = Math.atan2(x2 - x, z2 - z); cr.andar(t * 1.7, 0.9); }
    else { cr.sentar(); const q = prog(t, c.sienta, c.sienta + 0.3); cr.g.position.set(lerp(0.8, 0.2, q), 0, lerp(-3.45, -3.48, q)); cr.g.rotation.y = lerp(Math.PI * 0.85, Math.PI, q); cr.respirar(t, 1); }
    const toca = entre(t, c.reloj - 0.05, c.lanza); this.mvM.visible = toca; const tToque = c.reloj + 0.3;
    if (toca) { const q = prog(t, c.reloj - 0.05, tToque); const lejos = this.phM.clone().addScaledVector(this.nrmM, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mvM.position.copy(lejos).lerp(this.phM, q); this.mvM.lookAt(this.mvM.position.clone().add(this.nrmM));
      this.mvM.userData.pantalla(t > tToque + 0.12 ? 'cartaDesayuno' : 'bloqueo', t > tToque + 0.12 ? { mesa: 5, sel: 2 } : { hora: '23:59', dia: 'martes, 17 de noviembre' }); cr.bD.hombro.rotation.set(-1.15, 0, -0.25); cr.bD.codo.rotation.x = -0.45; cr.cabeza.rotation.set(0.3, 0.2, 0); }
    this.onM.userData.actualizar(t, toca && t > tToque - 0.05 ? 1 : 0, this.mvM.getWorldPosition(new THREE.Vector3()), this.cenM);
    if (t > c.aterriza && t < c.critico) { cr.bD.hombro.rotation.set(-0.9 + Math.sin(t * 9) * 0.25, 0, 0); cr.bD.codo.rotation.x = -1.2; cr.cabeza.rotation.x = 0.3; }
    if (t > c.critico - 0.05) { const q = prog(t, c.critico - 0.05, c.critico + 0.25); cr.bD.hombro.rotation.set(lerp(-0.4, -1.35, q), 0, lerp(0, 0.45, q)); cr.bD.codo.rotation.x = lerp(-0.3, -0.6, q); this.carnet.position.set(lerp(0.1, 0.36, q), lerp(0.9, 1.2, q), -3.95); this.carnet.rotation.set(-0.15, Math.PI, 0.08); }
    if (t > c.un - 0.05) { cr.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * -0.2)); }
    if (habla('c')) cr.hablar(t, 0.75); else if (t > c.un + 0.6) cr.boca.scale.set(1.4, 0.35, 0.5);
    // cocinero: en el pase, se gira al fogón, cocina con llamas, lanza el plato, y al final… educadísimo
    k.reset(); k.cejas.forEach(ce => { ce.rotation.z = 0; ce.position.y = 0.1; }); k.boca.scale.set(1, 0.25, 0.5); this.sarten.visible = false;
    const pase = [2.8, -6.85], fogon = [2.35, -7.75]; let pos = pase, giro = 0;
    if (t < c.coc0) { giro = Math.atan2(cr.g.position.x - pase[0], cr.g.position.z - pase[1]) * (t < 0.6 ? 0 : 1); k.respirar(t, 4); }
    else if (t < c.fogon) { const q = prog(t, c.coc0, c.fogon); pos = [lerp(pase[0], fogon[0], q), lerp(pase[1], fogon[1], q)]; giro = lerp(0, Math.PI, q); k.andar(t * 3, 1); }
    else if (t < c.coge) { pos = fogon; giro = Math.PI; this.sarten.visible = true; const s = Math.sin(t * 16); k.bD.hombro.rotation.set(-1.0 + s * 0.35, 0, 0.1); k.bD.codo.rotation.x = -0.7; k.bI.hombro.rotation.set(-1.4, 0, -0.3 + Math.sin(t * 21) * 0.4); k.bI.codo.rotation.x = -1.0; k.raiz.rotation.z = Math.sin(t * 8) * 0.06;
      this.trozos.forEach((q, i) => { const f = (t * 2.2 + i / 6) % 1; q.position.set(Math.cos(i * 2.1) * 0.08, 0.04 + Math.sin(Math.PI * f) * 0.35, Math.sin(i * 2.1) * 0.08); q.rotation.set(t * 9 + i, t * 7, 0); }); }
    else if (t < c.aterriza + 0.2) { const q = prog(t, c.coge, c.lanza); pos = [lerp(fogon[0], pase[0], q), lerp(fogon[1], pase[1], q)]; giro = lerp(Math.PI, Math.atan2(0.2 - pase[0], -3.85 - pase[1]) + Math.PI * 2, q); if (t < c.lanza) k.andar(t * 3, 1);
      const qa = prog(t, c.lanza - 0.15, c.lanza + 0.15); k.bD.hombro.rotation.set(lerp(-0.6, -2.4, qa), 0, 0); k.bD.codo.rotation.x = lerp(-1.3, -0.1, qa); }
    else { pos = pase; giro = Math.atan2(cr.g.position.x - pase[0], cr.g.position.z - pase[1]); k.respirar(t, 4); }
    k.g.position.set(pos[0], 0, pos[1]); k.g.rotation.y = giro;
    const enfadado = t < c.coge; if (enfadado && t > c.tu - 0.1) { k.cejas.forEach((ce, q) => { ce.rotation.z = (q ? 1 : -1) * 0.6; ce.position.y = 0.08; }); }
    if (entre(t, c.tu, c.coc0)) { k.bD.hombro.rotation.set(-1.6, 0, 0.1); k.bD.codo.rotation.x = -0.3 + Math.sin(t * 10) * 0.15; }
    if (t > c.aterriza + 0.5 && t < c.le - 0.1) { k.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); k.boca.scale.set(1.0, 0.6, 0.5); k.cabeza.rotation.x = -0.05; }
    if (t > c.le - 0.1) { k.cejas.forEach((ce, q) => { ce.rotation.z = (q ? -1 : 1) * 0.3; ce.position.y = 0.13; }); k.bD.hombro.rotation.set(-0.5, 0, 0.6); k.bD.codo.rotation.x = -1.5; k.cabeza.rotation.z = 0.15; k.raiz.rotation.x = 0.1; if (!habla('k')) k.boca.scale.set(1.8, 0.35, 0.5); }
    if (habla('k')) k.hablar(t, 1); if (habla('k') && t < c.coge) k.boca.scale.x = 1.5;
    // llamas
    const fuego = entre(t, c.fogon, c.coge); this.fuegoLuz.intensity = fuego ? 10 + Math.sin(t * 37) * 4 : 0; k.g.updateMatrixWorld(true); const ps = this.sarten.getWorldPosition(new THREE.Vector3());
    this.llamas.forEach((m, i) => { m.visible = fuego; const f = (t * 3 + i / 7) % 1; m.position.set(ps.x + Math.cos(i * 2.3) * 0.08, ps.y + 0.12 + f * 0.35 * (1 + (i % 3) * 0.4), ps.z + Math.sin(i * 2.3) * 0.08); m.scale.setScalar(1.2 * (1 - f) + 0.2); m.material.opacity = 0.9 * (1 - f); });
    // plato: en la mano, vuela, aterriza
    const pl = this.plato, ini = new THREE.Vector3(2.75, 1.45, -6.45), fin = new THREE.Vector3(0.2, 0.8, -3.9); pl.visible = t > c.coge;
    if (t < c.lanza) { k.bD.mano.getWorldPosition(pl.position); pl.position.y += 0.05; pl.rotation.set(0, 0, 0); }
    else if (t < c.aterriza) { const q = (t - c.lanza) / (c.aterriza - c.lanza); pl.position.lerpVectors(ini, fin, q); pl.position.y += Math.sin(Math.PI * q) * 1.3; pl.rotation.set(0, q * Math.PI * 4, Math.sin(q * Math.PI) * 0.3); }
    else { pl.position.copy(fin); pl.rotation.set(0, 0, 0); }
    this.vapor.forEach((v, i) => { const f = (t * 0.7 + i / 5) % 1; v.visible = t > c.aterriza; v.position.set(fin.x + Math.sin(i * 2 + t) * 0.05, fin.y + 0.1 + f * 0.5, fin.z + Math.cos(i * 3) * 0.05); v.scale.setScalar(0.4 + f * 0.8); v.material.opacity = 0.22 * (1 - f); });
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 42; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cp = cr.g.position, kp = k.g.position;
    switch (n) {
      case 0: case 14: pon(-0.4, 1.7, -1.6 + (n ? 0 : d * 0.1), 1.5, 1.35, 3.6, 46); break;
      case 1: { const [x, z] = [cp.x, cp.z]; pon(x - 0.3, 1.65, z - 2.3, x, 1.4, z, 42); break; }
      case 2: pon(2.75, 1.65, -4.55 + d * 0.08, 2.8, 1.6, -6.85, 40); break;
      case 3: pon(2.2, 1.05, -4.7, 2.8, 1.6, -6.85, 44); break;
      case 4: pon(0.45, 1.45, -4.8 + d * 0.04, 0.2, 1.25, -3.48, 46); break;
      case 5: pon(3.5, 1.7, -5.1, 2.6, 1.35, -7.3, 46); break;
      case 6: pon(3.3, 1.95, -7.2, 2.4, 1.1, -8.1, 52); break;
      case 7: pon(2.5, 1.65, -8.6, 2.35, 1.4, -7.75, 56); break;
      case 8: { const q = this.cenM; pon(q.x + 0.55, q.y + 0.32, q.z + 0.35 - d * 0.05, q.x - 0.02, q.y, q.z + 0.05, 44); break; }
      case 9: { pl.updateMatrixWorld(true); const pp = pl.position; pon(-0.6, 1.9, -4.9, pp.x, pp.y, pp.z, 50); break; }
      case 10: pon(0.8, 1.1, -4.35, 0.2, 0.85, -3.9, 40); break;
      case 11: pon(0.55, 1.5, -4.95, 0.15, 1.2, -3.48, 50); break;
      case 12: pon(-0.45, 1.5, -4.9, 0.2, 1.15, -3.5, 48); break;
      case 13: pon(2.75, 1.65, -4.7 + d * 0.05, 2.8, 1.6, -6.85, 40); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [k, cr]); vigilarPaso(t, cr, this.mesas, [k]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [c.tu, c.fogon, c.aterriza, c.un]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; vineta();
    // reloj de suspense
    const tension = t < c.aterriza; const h = this.hora(t); C.save(); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `800 64px "DejaVu Sans Mono", monospace`;
    const rojo = tension && t > c.reloj - 0.1, late = Math.sin(t * Math.PI * 2) > 0; C.fillStyle = 'rgba(0,0,0,0.55)'; rr(C, W / 2 - 190, 200, 380, 92, 16); C.fill();
    C.fillStyle = t >= c.le ? '#22e07a' : rojo && late ? '#ff3b4d' : '#ffffff'; C.shadowColor = rojo ? '#ff3b4d' : 'rgba(0,0,0,0)'; C.shadowBlur = 20; C.fillText(h, W / 2, 248); C.restore();
    if (t < 1.7) { const k = Math.min(prog(t, 0, 0.35), 1 - prog(t, 1.4, 1.7)); C.save(); C.globalAlpha = k; C.fillStyle = 'rgba(0,0,0,0.3)'; C.fillRect(0, 0, W, H); C.textAlign = 'center'; C.textBaseline = 'middle';
      C.fillStyle = '#f2f2f2'; C.font = `600 150px Fraunces, Georgia, serif`; C.fillText('MARTES,', W / 2, 820); C.fillStyle = '#ff3b4d'; C.font = `600 170px "DejaVu Sans Mono", monospace`; C.fillText('23:58', W / 2, 1000);
      C.font = `italic 600 44px Fraunces, Georgia, serif`; C.fillStyle = 'rgba(255,255,255,0.8)'; C.fillText('La cocina cierra a las 00:00', W / 2, 1140); C.restore(); }
    if (t > c.un - 0.05 && t < c.le) sello('10 / 10', clamp((t - c.un + 0.05) / 0.25), '#ffd34d', -0.1, 130, 560);
    if (t > c.le + 0.4) { const k = entra(t, c.le + 0.4); C.save(); C.translate(W / 2, 430); C.scale(k, k); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Tú le habrías dado de cenar?'; const w2 = C.measureText(l).width + 50;
      C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
    C.fillStyle = '#000'; C.fillRect(0, 0, W, 150); C.fillRect(0, H - 150, W, 150);
  },
};

// ---------- «¿Cuánto tiempo de tu vida pasas esperando al camarero?»: el cliente envejece con la mano levantada ----------
function relojPared(r = 1.2) {
  const g = new THREE.Group();
  const cara = texK(512, 512, (x, w, h) => { x.fillStyle = '#fbf7ee'; x.beginPath(); x.arc(w / 2, h / 2, 250, 0, 7); x.fill(); x.lineWidth = 18; x.strokeStyle = '#1f2a2e'; x.stroke();
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, l = i % 5 ? 14 : 36; x.lineWidth = i % 5 ? 4 : 10; x.beginPath(); x.moveTo(w / 2 + Math.sin(a) * (232 - l), h / 2 - Math.cos(a) * (232 - l)); x.lineTo(w / 2 + Math.sin(a) * 232, h / 2 - Math.cos(a) * 232); x.stroke(); }
    x.fillStyle = '#1f2a2e'; x.font = '800 58px Inter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; [12, 3, 6, 9].forEach((n, i) => { const a = i * Math.PI / 2; x.fillText(String(n), w / 2 + Math.sin(a) * 175, h / 2 - Math.cos(a) * 175); }); });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.08, 64), matJ('#1f6b54', 0.4)).rotateX(Math.PI / 2));
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ map: cara, roughness: 0.6 })); f.position.z = 0.045; g.add(f);
  const aguja = (largo, ancho, color, z) => { const p = new THREE.Group(); const m = caja(ancho, largo, 0.02, color, 0.005); m.position.y = largo / 2 - 0.05; p.add(m); p.position.z = z; g.add(p); return p; };
  const hora = aguja(r * 0.55, 0.07, '#1f2a2e', 0.07), min = aguja(r * 0.8, 0.045, '#1f2a2e', 0.09), seg = aguja(r * 0.85, 0.015, '#d6283a', 0.11);
  g.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), matJ('#d6283a')).rotateX(Math.PI / 2), 0, 0, 0.12));
  g.userData.poner = minutos => { seg.rotation.z = -minutos * Math.PI * 2; min.rotation.z = -minutos / 60 * Math.PI * 2; hora.rotation.z = -minutos / 720 * Math.PI * 2; };
  return g;
}
V['espera'] = { ...comunCapa, estilo: 'espera',
  async montar() {
    ['meses', 'vida', 'mano', 'diez', 'minutos', 'cuenta', 'cincuenta', 'dias', 'tarjeta', 'reloj', 'para'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#dfeee8'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fffaf0'); hemi.groundColor.set('#6a5a50'); hemi.intensity = 1.7;
    const sol = this.sol = new THREE.DirectionalLight('#fff1dc', 2.0); sol.position.set(-4, 9, -3); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.12;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'cafeteria' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const M = this.M = r.mesas[0];
    // el cliente: sentado mirando a la barra, con la mano levantada toda la vida
    const yo = this.yo = muneco({ camisa: '#ff8a3d', pantalon: '#2f3a56', pelo: '#2b1b13', peinado: 'corto', piel: '#f2c49b' }); yo.sentar(); yo.g.position.set(M.x, 0, M.z + 0.72); yo.g.rotation.y = Math.PI; r.mundo.add(yo.g);
    this.pelo = []; yo.cabeza.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '2b1b13') { o.material = o.material.clone(); this.pelo.push(o); } });
    this.gafas = gafas(yo); this.bigote = bigote(yo, '#f2f2f2');
    const baston = this.baston = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8), matJ('#5a3a26', 0.5)); baston.position.set(M.x - 0.38, 0.45, M.z + 0.55); baston.rotation.z = 0.25; r.mundo.add(baston);
    // telarañas entre el brazo levantado y la cabeza
    const tela = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }); this.telas = new THREE.Group(); r.mundo.add(this.telas);
    for (let i = 0; i < 7; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 4), tela); this.telas.add(h); }
    // reloj gigante en la pared del fondo (detrás del cliente según la cámara de frente)
    const rel = this.reloj = relojPared(1.15); rel.position.set(0, 2.15, 3.93); rel.rotation.y = Math.PI; r.mundo.add(rel);
    // ticket interminable en la caja
    const impr = caja(0.22, 0.12, 0.2, '#2a2d33', 0.02); impr.position.set(-1.6, 1.19, -5.08); r.mundo.add(impr);
    this.ticket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.003), matJ('#fffdf6', 0.6)); r.mundo.add(this.ticket);
    // tarjeta, móvil y caña voladora
    const tj = this.tjE = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.42, 0.79, M.z + 0.2); tj.rotation.y = 0.5; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.5), 0, Math.cos(0.5)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    this.canaV = cana(); this.canaV.visible = false; r.mundo.add(this.canaV); this.canaMesa = new THREE.Vector3(M.x - 0.18, 0.79, M.z + 0.3);
    const w = palabras, c = this.c = { mano: cue('mano'), diez: cue('diez'), vean: cue('vean'), tomen: cue('tomen'), traigan: cue('traigan'), tres: cue('tres'), durante: cue('durante'), dias: cue('dias'), cin2: cue('cincuenta', 2), y: cue('y'), tocas: cue('tocas'), tarjeta: cue('tarjeta'), mesa: cue('mesa'), el: cue('el'), para: cue('para') };
    c.fin = w[w.length - 1].fin + 0.65; duracion = c.fin; c.para0 = c.el - 0.05;
    this.cortes = [0, c.mano - 0.06, c.diez - 0.06, c.vean - 0.08, c.tomen - 0.06, c.traigan - 0.06, c.tres - 0.06, c.durante - 0.06, c.cin2 - 0.06, c.y - 0.06, c.para0, c.fin - 0.3];
    efectos = [['tick', 0.0], ['hit', 0.02], ['tick', 0.5], ['tick', 1.0], ['whoosh', c.mano - 0.1], ['whoosh', c.diez - 0.1], ['ding', c.diez + 0.1], ['whoosh', c.vean - 0.1], ['whoosh', c.tomen - 0.1], ['whoosh', c.traigan - 0.1],
      ['riser', c.tres - 0.4], ['whoosh', c.tres - 0.08], ['whoosh', c.durante - 0.08], ['riser', c.cin2 - 1.0], ['hit', c.cin2], ['buzz', c.cin2 + 0.05], ['whoosh', c.y - 0.1], ['tap', c.tarjeta + 0.1], ['ding', c.tarjeta + 0.25], ['hit', c.para0], ['whoosh', c.para0 + 0.3], ['clink', c.para0 + 0.75], ['pop', c.para0 + 0.8]];
    this.musica = 'tictac_espera'; this.volMusica = 0.55;
  },
  anios(t) { const c = this.c; return clamp((t - c.tres) / (c.cin2 - c.tres)) * 50; },
  minutos(t) { const c = this.c; if (t < c.tres) return t * 2.6; if (t < c.para0) return c.tres * 2.6 + (t - c.tres) * (t < c.cin2 ? 900 : 300) * Math.min(1, (t - c.tres) / 0.8); return this._mStop ?? 0; },
  actualizar(t) {
    const c = this.c, M = this.M, yo = this.yo, k = this.camarero, viejo = clamp(this.anios(t) / 50);
    // reloj
    if (t < c.para0) this._mStop = this.minutos(t); this.reloj.userData.poner(this.minutos(t));
    // día y noche a cámara rápida durante los años
    const lapso = entre(t, c.tres, c.cin2); const dn = lapso ? 0.5 + 0.5 * Math.sin((t - c.tres) * 26) : 1; this.sol.intensity = 0.4 + 1.6 * dn; hemi.intensity = 0.7 + 1.0 * dn;
    // la gente aparece y desaparece mientras pasan los años
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); g.g.visible = !lapso || Math.sin((t - c.tres) * (9 + i * 3.1) + i) > -0.2; });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // cliente: envejece
    yo.reset(); yo.respirar(t, 1); yo.cejas.forEach(ce => (ce.rotation.z = 0));
    const colPelo = new THREE.Color('#2b1b13').lerp(new THREE.Color('#f4f4f4'), ease(viejo)); this.pelo.forEach(m => m.material.color.copy(colPelo));
    this.gafas.visible = viejo > 0.45; this.bigote.visible = viejo > 0.7; this.baston.visible = viejo > 0.85;
    const toca = entre(t, c.y - 0.06, c.para0);
    if (!toca) { yo.bD.hombro.rotation.set(-2.85, 0, -0.25); yo.bD.codo.rotation.x = -0.15 + (viejo > 0.6 ? 0.25 : 0); yo.bD.mano.rotation.z = Math.sin(t * 7) * 0.25 * (1 - viejo); }
    yo.cabeza.rotation.y = Math.sin(t * 1.7) * 0.2; yo.raiz.rotation.x = viejo * 0.18; yo.raiz.rotation.z = -viejo * 0.06;
    yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * (0.25 + 0.15 * viejo)));
    if (t > c.para0 + 0.75) { yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.15)); yo.boca.scale.set(1.6, 0.4, 0.5); yo.bD.hombro.rotation.set(-1.0, 0, 0.1); yo.bD.codo.rotation.x = -1.2; }
    // telarañas (a partir de los 54 días)
    yo.g.updateMatrixWorld(true); const pm = yo.bD.mano.getWorldPosition(new THREE.Vector3()), pc = yo.cabeza.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0));
    this.telas.visible = t > c.cin2 - 0.05 && t < c.para0 + 0.4; const Y = new THREE.Vector3(0, 1, 0);
    this.telas.children.forEach((h, i) => { const a = pm.clone().lerp(pc, i / 7).add(new THREE.Vector3(0, -0.05 * i, 0)); const b = pc.clone().add(new THREE.Vector3(Math.sin(i) * 0.1, -0.08 * i, Math.cos(i * 2) * 0.05)); const d = b.clone().sub(a);
      h.position.copy(a).addScaledVector(d, 0.5); h.scale.set(1, d.length(), 1); h.quaternion.setFromUnitVectors(Y, d.normalize()); });
    // camarero: pasa sin mirar, toma nota en otra mesa
    k.reset(); k.g.visible = true; k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
    if (t < c.tomen - 0.06) { const ida = t < c.vean - 0.08; const q = ida ? clamp((t - c.mano + 0.3) / 1.8) : clamp((t - c.vean + 0.3) / 0.9); const x = ida ? lerp(-4.2, 4.2, q) : lerp(4.2, -4.2, q);
      k.g.position.set(x, 0, 1.95); k.g.rotation.y = ida ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 2.6, 1); k.bandeja.rotation.set(1.65, 0, 0); k.bI.codo.rotation.x = -1.5; k.cabeza.rotation.y = ida ? 0.6 : -0.6; }
    else { k.g.position.set(2.55, 0, -0.2); k.g.rotation.y = Math.PI / 2; k.bandeja.visible = false; k.bD.hombro.rotation.set(-1.1, 0, 0.2); k.bD.codo.rotation.x = -1.1; k.bI.hombro.rotation.set(-1.0, 0, -0.2); k.bI.codo.rotation.x = -1.2 + Math.sin(t * 2) * 0.05; k.cabeza.rotation.x = 0.35; k.hablar(t, 0.3); }
    // ticket interminable
    const qt = clamp((t - c.traigan + 0.1) / (c.tres - c.traigan + 0.1)); const largo = 0.02 + qt * 1.15; this.ticket.visible = t > c.traigan - 0.2 && t < c.tres + 0.2; this.ticket.scale.y = largo; this.ticket.position.set(-1.6, 1.2 - largo / 2 + 0.02, -4.97); this.ticket.rotation.x = 0.04;
    // tarjeta y móvil
    this.tjE.visible = t > c.y - 0.1; this.mv.visible = toca; const tToque = c.tarjeta + 0.05;
    if (toca) { const q = prog(t, c.y - 0.06, tToque); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      this.mv.userData.pantalla(t > tToque + 0.15 ? 'cartaDesayuno' : 'bloqueo', t > tToque + 0.15 ? { mesa: 1, sel: 1, enviado: t > tToque + 0.4 } : { hora: '10:42', dia: 'dentro de 50 años' }); yo.bD.hombro.rotation.set(-1.2, 0, 0.1); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.3; }
    this.on.userData.actualizar(t, toca && t > tToque - 0.05 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    // la caña llega en cuanto se para el reloj
    const qc = prog(t, c.para0 + 0.25, c.para0 + 0.8); this.canaV.visible = t > c.para0 + 0.2; const ini = new THREE.Vector3(-2.2, 1.25, -5.1); this.canaV.position.copy(ini).lerp(this.canaMesa, qc); this.canaV.position.y += Math.sin(qc * Math.PI) * 0.9; this.canaV.rotation.set(0, qc * 6, (1 - qc) * 0.5);
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 42; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cara = [M.x, 1.25, M.z + 0.72];
    switch (n) {
      case 0: pon(M.x + 0.15, 1.42, M.z - 0.45 - d * 0.12, cara[0], 1.45, cara[2], 50); break;
      case 1: pon(M.x - 0.9, 1.25, M.z - 1.4, M.x + 0.3, 1.35, 1.6, 52); break;
      case 2: pon(0, 2.15, 2.6 - d * 0.15, 0, 2.15, 3.93, 50); break;
      case 3: pon(M.x + 0.6, 0.95, M.z - 0.9, M.x, 1.4, 1.9, 56); break;
      case 4: pon(4.45, 1.85, 0.55, 2.55, 1.3, -0.2, 42); break;
      case 5: pon(-0.95, 1.45, -4.05 + d * 0.05, -1.6, 0.75, -4.95, 50); break;
      case 6: pon(M.x, 1.5, M.z - 1.0 - d * 0.2, M.x, 1.75, 3.0, 54); break;
      case 7: { const a = 0.9 - d * 0.35; pon(M.x + Math.sin(a) * 2.0, 1.5, cara[2] - Math.cos(a) * 2.0, cara[0], 1.25, cara[2], 46); break; }
      case 8: pon(M.x + 0.35, 1.45, M.z - 0.35, cara[0], 1.4, cara[2], 48); break;
      case 9: { const q = this.cen; pon(q.x + 0.62, q.y + 0.32, q.z + 0.42, q.x, q.y, q.z, 44); break; }
      case 10: pon(M.x, 1.55, M.z - 1.35 - d * 0.1, M.x, 1.6, 3.0, 56); break;
      case 11: pon(M.x + 0.15, 1.42, M.z - 0.45, cara[0], 1.45, cara[2], 50); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0; if (lapso) this.desenfoque = Math.max(this.desenfoque, 1.5);
    vigilarCamara(t, [k, yo, ...this.gente]); vigilarPaso(t, k, this.mesas, [yo, ...this.gente]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.02, c.cin2, c.para0]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.08 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    if (entre(t, c.tres, c.cin2)) temblor = Math.max(temblor, 2.5); return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; velos(); const quieto = t >= c.para0 && t < c.para0 + 0.7;
    if (quieto) { C.save(); C.globalCompositeOperation = 'saturation'; C.fillStyle = 'rgba(128,128,128,0.8)'; C.fillRect(0, 0, W, H); C.restore(); }
    const pills = (lineas, Y, k, tam = 76) => { C.save(); C.translate(W / 2, Y); C.scale(k, k); C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      lineas.forEach(([l, col], i) => { const y = i * (tam + 26), w = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w / 2, y - tam * 0.64, w, tam * 1.28, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, y + 3); }); C.restore(); };
    if (t < c.diez - 0.06) pills([['VAS A PASAR', 'rgba(255,255,255,0.95)'], ['2 MESES DE TU VIDA', '#ffd34d'], ['ESPERANDO AL CAMARERO', 'rgba(255,255,255,0.95)']], 230, entra(t, -0.45), 64);
    // marcador
    if (t >= c.diez - 0.06 && t < c.fin - 0.35) { const ki = entra(t, c.diez - 0.06); C.save(); C.translate(W / 2, 250); C.scale(ki, ki); C.textAlign = 'center'; C.textBaseline = 'middle';
      const caja2 = (txt, sub, X, color, tam) => { C.font = `900 ${tam}px Inter, ${FUENTE}`; const w = Math.max(C.measureText(txt).width + 60, 320); C.fillStyle = 'rgba(10,10,16,0.86)'; rr(C, X - w / 2, -70, w, 172, 24); C.fill(); C.lineWidth = 6; C.strokeStyle = color; rr(C, X - w / 2, -70, w, 172, 24); C.stroke(); C.fillStyle = color; C.fillText(txt, X, 0); C.font = `800 28px Inter, ${FUENTE}`; C.fillStyle = 'rgba(255,255,255,0.85)'; C.fillText(sub, X, 70); };
      if (t < c.tres - 0.06) caja2(`+${Math.min(10, Math.floor(1 + (t - c.diez) * 4))} MIN`, 'CADA VISITA', 0, '#ffb020', 100);
      else { const a = this.anios(t), dias = Math.round(a * 54 / 50); caja2(`AÑO ${Math.max(1, Math.round(a))}`, '3 VISITAS / SEMANA', -250, '#ffffff', 78); caja2(`${dias} DÍAS`, 'ESPERANDO', 250, dias >= 54 ? '#ff3b4d' : '#ffb020', 78); }
      C.restore(); }
    // hojas de calendario volando
    if (entre(t, c.tres, c.cin2 + 0.2)) { const R = azar(3); for (let i = 0; i < 14; i++) { const v = 0.5 + R(), f = ((t - c.tres) * v * 1.4 + R()) % 1; const x = R() * W, y = 560 + f * 900; C.save(); C.translate(x + Math.sin(f * 7 + i) * 60, y); C.rotate(f * 4 + i); C.globalAlpha = 0.9 * (1 - f);
      C.fillStyle = '#fff'; rr(C, -50, -60, 100, 120, 8); C.fill(); C.fillStyle = '#d6283a'; C.fillRect(-50, -60, 100, 30); C.fillStyle = '#111'; C.font = `900 48px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillText(String(1 + Math.floor(R() * 28)), 0, 30); C.restore(); } }
    if (t > c.cin2 - 0.05 && t < c.y - 0.06) sello('54 DÍAS', clamp((t - c.cin2 + 0.05) / 0.25), '#ff3b4d', -0.1, 150, 820);
    if (entre(t, c.tarjeta + 0.45, c.para0)) { const [px, py] = proyectar(this.cen); pildora('PEDIDO ENVIADO ✓', px, py - 280, entra(t, c.tarjeta + 0.45), { tono: 'verde', tam: 44 }); }
    if (quieto || (t > c.para0 && t < c.fin - 0.3)) { const k = entra(t, c.para0 + 0.05); C.save(); C.translate(W / 2, 560); C.scale(k, k); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '⏸ RELOJ PARADO'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#22e07a'; rr(C, -w2 / 2, -48, w2, 96, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
    if (t > c.para0 + 0.6) { const k = entra(t, c.para0 + 0.6); pills([['¿Cuánto es lo máximo', 'rgba(255,255,255,0.95)'], ['que has esperado tú? 👇', '#ffd34d']], 760, k, 58);
      C.save(); C.globalAlpha = k; C.font = `600 28px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = 'rgba(255,255,255,0.92)'; C.shadowColor = '#000'; C.shadowBlur = 10; C.fillText('*estimación: 10 min por visita · 3 visitas/semana · 50 años', W / 2, 1270); C.restore(); }
  },
};

// ---------- «EL ÚLTIMO CROISSANT»: duelo del Oeste en una cafetería; la señora lo pide con la placa y se lo lleva ----------
function croissant(s = 1) { const g = new THREE.Group(); const oro = matJ('#e0a44a', 0.45), tostado = matJ('#b9732a', 0.5);
  [[-1, 0.03], [-0.5, 0.042], [0, 0.05], [0.5, 0.042], [1, 0.03]].forEach(([u, r], i) => { const a = u * 1.1; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), i % 2 ? tostado : oro); m.position.set(Math.sin(a) * 0.07, 0, -Math.cos(a) * 0.07 + 0.07); m.scale.set(1.25, 0.85, 1); m.rotation.y = a; g.add(m); });
  g.scale.setScalar(s); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const fzC = (t, c) => (t >= c.freeze && t < c.choque ? c.freeze - 0.01 : t);
V['croissant'] = { ...comunCapa, estilo: 'croissant',
  async montar() {
    for (const [f, peso, estilo] of [['Fraunces-SemiBold.ttf', '600', 'normal'], ['Fraunces-SemiBoldItalic.ttf', '600', 'italic']]) { const ff = new FontFace('Fraunces', `url(./fuentes/${f})`, { weight: peso, style: estilo }); await ff.load(); document.fonts.add(ff); }
    ['croissant', 'abuelo', 'chaval', 'desenfunda', 'pasmao', 'carcamal', 'mesa'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#f3e2c4'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff0d8'); hemi.groundColor.set('#7a5a40'); hemi.intensity = 1.6;
    const sol = new THREE.DirectionalLight('#ffd9a0', 2.2); sol.position.set(4, 8, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'clasico' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.gente.forEach(g => (g.g.visible = false)); this.camarero.g.visible = false;
    // despejar el suelo del duelo (mesa 1 y sus sillas)
    for (const ch of r.mundo.children) if (Math.abs(ch.position.x + 2.6) < 0.01 && Math.abs(ch.position.z + 2.9) < 0.8) ch.visible = false;
    // vitrina con el último croissant
    const vit = this.vitrina = new THREE.Group(); vit.position.set(-3.2, 1.13, -5.2); r.mundo.add(vit);
    vit.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32), matJ('#ffffff', 0.3)), 0, 0.01, 0));
    this.campana = new THREE.Mesh(new THREE.SphereGeometry(0.21, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false })); vit.add(this.campana);
    this.cr = croissant(1.2); r.mundo.add(this.cr); this.crCasa = new THREE.Vector3(-3.2, 1.19, -5.2);
    this.brillo = new THREE.PointLight('#ffd38a', 0, 2, 1.5); r.mundo.add(this.brillo);
    // personajes
    const ch = this.chaval = muneco({ camisa: '#ff8a00', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' });
    const gorra = new THREE.Group(); gorra.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.23, 0.12, 24), matJ('#1f4f9a', 0.6)), 0, 0.17, -0.01)); gorra.add(enK(caja(0.24, 0.02, 0.16, '#1f4f9a', 0.01), 0, 0.12, 0.2)); ch.cabeza.add(gorra);
    const ab = this.abuelo = muneco({ camisa: '#6b4a3a', pantalon: '#3a3a3a', pelo: '#d9d9d9', peinado: 'corto', piel: '#e9b48c' }); const bg = bigote(ab, '#cfcfcf'); bg.scale.set(1.5, 1.6, 1.2);
    const boina = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 12), matJ('#2a2a30', 0.8)); boina.scale.set(1.05, 0.38, 1.05); boina.position.set(0, 0.18, 0); ab.cabeza.add(boina);
    const se = this.senora = muneco({ camisa: '#9a4f7a', pantalon: '#4a3b6b', pelo: '#ececec', peinado: 'mono', piel: '#f2c49b' }); gafas(se); se.sentar();
    const ca = this.camarera = muneco({ camisa: '#ffffff', chaleco: '#1d1b22', pantalon: '#1d1b22', pelo: '#7a3d1d', peinado: 'largo', piel: '#e9b48c' });
    [ch, ab, se, ca].forEach(m => r.mundo.add(m.g));
    const M = this.M = r.mesas[0]; se.g.position.set(M.x, 0, M.z + 0.72); se.g.rotation.y = Math.PI + 0.5;
    ca.g.position.set(-3.2, 0, -5.95); this.taza = tazaCafe(); this.taza.position.set(M.x - 0.12, 0.79, M.z + 0.28); r.mundo.add(this.taza);
    const tj = this.tjS = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.22, 0.79, M.z + 0.02); tj.rotation.y = 0.5; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.5), 0, Math.cos(0.5)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    this.platoS = new THREE.Vector3(M.x + 0.02, 0.83, M.z + 0.22);
    // bola de paja
    const bp = this.paja = new THREE.Group(); bp.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshStandardMaterial({ color: '#b98a4a', wireframe: true }))); bp.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: '#a8783a', wireframe: true }))); r.mundo.add(bp);
    const w = palabras, c = this.c = { ese: cue('ese'), desenfunda: cue('desenfunda'), ponga: cue('pongame') };
    const L = []; w.forEach(x => { const u = L[L.length - 1]; if (!u || u.q !== x.q || x.t - u.fin > 0.3) L.push({ q: x.q, t: x.t, fin: x.fin }); else u.fin = x.fin; }); this.L = L;
    c.reb = 1.75; c.duelo = 2.25; c.salto = L[2].t; c.freeze = L[2].fin + 0.15; c.pide = c.freeze + 0.1; c.vuela = c.pide + 1.4; c.choque = L[3].t - 0.2; c.pelea = L[3].t; c.donde = L[5].t; c.sen = L[6].t; c.fin = w[w.length - 1].fin + 0.6; duracion = c.fin;
    this.A = { ch: [-4.5, -4.2], ab: [-1.9, -4.2] };
    this.cortes = [0, c.reb, c.duelo, L[1].t - 0.05, L[1].t + 1.15, L[1].fin + 0.05, c.salto - 0.55, c.salto - 0.05, c.freeze, c.pide + 0.05, c.vuela, c.choque, c.pelea - 0.05, c.donde - 0.05, c.sen - 0.1, c.fin - 0.3];
    efectos = [['whoosh', 0.02], ['hit', 0.05], ['riser', c.reb - 0.05], ['tick', c.duelo + 0.4], ['tick', c.duelo + 1.4], ['whoosh', c.duelo + 0.05], ['tick', L[1].fin + 0.1], ['tick', L[1].fin + 0.4], ['whoosh', c.salto - 0.1], ['hit', c.freeze], ['ding', c.pide + 0.75], ['tap', c.pide + 0.6], ['whoosh', c.vuela], ['pop', c.vuela + 1.2], ['hit', c.choque + 0.15], ['clink', c.choque + 0.2], ['whoosh', c.pelea + 0.1], ['hit', c.pelea + 0.5], ['tick', c.donde + 0.1], ['pop', c.sen + 0.3], ['ding', c.fin - 0.4]];
    this.musica = 'oeste_croissant'; this.volMusica = 0.55;
  },
  // salto hacia la vitrina: k 0 (de pie) → 1 (estampados en la barra)
  salto(m, desde, lado, k) { const fin = [-3.2 + lado * 0.7, -4.95]; const x = lerp(desde[0], fin[0], k), z = lerp(desde[1], fin[1], k), y = Math.sin(Math.PI * Math.min(k, 0.75) / 0.75 * 0.5) * 0.75 * Math.min(1, k * 2);
    m.g.position.set(x, y, z); m.g.rotation.order = 'YXZ'; m.g.rotation.y = -lado * Math.PI / 2 - lado * 0.25; m.g.rotation.x = 1.25 * clamp(k * 2.5);
    m.bI.hombro.rotation.set(-2.9, 0, 0.15); m.bD.hombro.rotation.set(-2.9, 0, -0.15); m.bI.codo.rotation.x = m.bD.codo.rotation.x = -0.1; m.pI.cadera.rotation.x = 0.5; m.pD.cadera.rotation.x = -0.2; m.pI.rodilla.rotation.x = 0.8; m.boca.scale.set(1.5, 0.9, 0.5);
    m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.5)); },
  actualizar(t) {
    const c = this.c, L = this.L, ch = this.chaval, ab = this.abuelo, se = this.senora, ca = this.camarera, A = this.A, M = this.M;
    const habla = (...qs) => palabras.some(w => qs.includes(w.q) && t >= w.t && t < w.fin + 0.04);
    [ch, ab, ca].forEach(m => { m.reset(); m.g.rotation.order = 'YXZ'; m.g.rotation.x = 0; m.g.position.y = 0; m.cejas.forEach(ce => (ce.rotation.z = 0)); });
    // gancho: forcejeo por el croissant (cada uno tira de una punta, sin tocarse entre ellos); rebobinado; duelo; corren a por él; congelado; tiran del aire; se insultan
    const TCH = [-3.84, -4.8], TAB = [-2.56, -4.8], fz = t >= c.freeze && t < c.choque ? c.freeze - 0.01 : t;
    const tira = (m, p, lado, tt) => { const s = Math.sin(tt * 9 + (lado > 0 ? Math.PI : 0)); m.g.position.set(p[0] - lado * s * 0.05, 0, p[1]); m.g.rotation.y = -lado * Math.PI / 2;
      m.bD.hombro.rotation.set(-1.45, 0, lado * -0.12); m.bI.hombro.rotation.set(-1.45, 0, lado * 0.12); m.bD.codo.rotation.x = m.bI.codo.rotation.x = -0.15; m.raiz.rotation.x = -0.12 - 0.08 * s; m.pI.cadera.rotation.x = 0.35; m.pD.cadera.rotation.x = -0.35;
      m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.55)); m.boca.scale.set(1.4, 0.45, 0.5); };
    const duelo = (m, p, lado) => { m.g.position.set(p[0], 0, p[1]); m.g.rotation.y = -lado * Math.PI / 2; m.respirar(t, lado); const tb = Math.sin(t * 60) * 0.06;
      m.bD.hombro.rotation.set(-0.25, 0, lado * 0.35 + tb); m.bI.hombro.rotation.set(-0.25, 0, -lado * 0.35 - tb); m.bD.codo.rotation.x = m.bI.codo.rotation.x = -0.4; m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.55)); };
    if (t < c.reb || (t >= c.salto + 0.65 && t < c.choque)) { tira(ch, TCH, -1, fz); tira(ab, TAB, 1, fz); }
    else if (t < c.duelo) { const q = ease((t - c.reb) / (c.duelo - c.reb)); tira(ch, TCH, -1, t); tira(ab, TAB, 1, t); ch.g.position.set(lerp(TCH[0], A.ch[0], q), 0, lerp(TCH[1], A.ch[1], q)); ab.g.position.set(lerp(TAB[0], A.ab[0], q), 0, lerp(TAB[1], A.ab[1], q)); }
    else if (t < c.salto) { duelo(ch, A.ch, -1); duelo(ab, A.ab, 1); }
    else if (t < c.salto + 0.65) { const q = ease((t - c.salto) / 0.65); [[ch, A.ch, TCH, -1], [ab, A.ab, TAB, 1]].forEach(([m, a0, a1, lado]) => { m.g.position.set(lerp(a0[0], a1[0], q), 0, lerp(a0[1], a1[1], q)); m.g.rotation.y = -lado * Math.PI / 2; m.andar(t * 3.5, 1.2); m.bD.hombro.rotation.set(-1.45 * q, 0, 0); m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? 1 : -1) * 0.55)); }); }
    else { // tiran del aire, retroceden y se insultan de lejos
      const q = ease(clamp((t - c.choque) / 0.35)); const PCH = [lerp(TCH[0], -3.98, q), -4.6], PAB = [lerp(TAB[0], -2.42, q), -4.6];
      ch.g.position.set(PCH[0], 0, PCH[1]); ch.g.rotation.y = Math.PI / 2; ab.g.position.set(PAB[0], 0, PAB[1]); ab.g.rotation.y = -Math.PI / 2;
      if (t < c.pelea) { [ch, ab].forEach((m, i) => { m.raiz.rotation.x = -0.25 * (1 - q * 0.5); m.bD.hombro.rotation.set(-2.3, 0, 0); m.bI.hombro.rotation.set(-2.3, 0, 0); m.boca.scale.set(1.2, 1.0, 0.5); m.cabeza.rotation.x = 0.3; }); }
      else if (t < c.donde - 0.05) { const s = Math.sin(t * 9); [ch, ab].forEach((m, i) => { const yo = habla(i ? 'a' : 'h'); m.respirar(t, i); m.bD.hombro.rotation.set(yo ? -1.45 + s * 0.12 : -0.3, 0, 0); m.bD.codo.rotation.x = -0.15; m.bI.hombro.rotation.set(-0.2, 0, (i ? -1 : 1) * 0.4); m.bI.codo.rotation.x = -1.4; m.raiz.rotation.x = yo ? 0.12 : -0.05; m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? 1 : -1) * 0.55)); }); }
      else { [ch, ab].forEach((m, i) => { m.respirar(t, i); m.cabeza.rotation.y = (i ? 1 : -1) * (0.9 + Math.sin(t * 3 + i) * 0.4); m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.3)); m.boca.scale.set(0.8, 0.8, 0.5); }); } }
    if (habla('h', 'x')) ch.hablar(t, 1); if (habla('a', 'x')) ab.hablar(t + 0.3, 1);
    // camarera: mira a uno y a otro; levanta la campana y lanza el croissant
    ca.g.position.set(-3.2, 0, -5.95); ca.g.rotation.y = 0; ca.respirar(t, 3); ca.cabeza.rotation.y = entre(t, c.duelo, c.salto) ? Math.sin(t * 5) * 0.6 : 0;
    if (entre(t, c.vuela - 0.3, c.vuela + 0.4)) { ca.bD.hombro.rotation.set(-2.2, 0, 0.2); ca.bD.codo.rotation.x = -0.3; }
    this.campana.position.y = entre(t, c.vuela - 0.3, c.choque) ? 0.35 : 0; this.campana.visible = !(t < c.duelo || t >= c.salto + 0.4);
    // croissant: brilla en la vitrina, vuela a la mesa de la señora, ella lo moja en el café
    const crs = this.cr, ini = this.crCasa, fin = this.platoS; this.brillo.position.copy(ini).add(new THREE.Vector3(0, 0.3, 0.3)); this.brillo.intensity = t < c.vuela ? 3 : 0;
    const enManos = t < c.duelo || (t >= c.salto + 0.6 && t < c.vuela); const pT = new THREE.Vector3(-3.2, 1.32, -4.85);
    if (t < c.vuela) { if (enManos) { const s2 = Math.sin(fzC(t, c) * 9); crs.position.copy(pT).add(new THREE.Vector3(s2 * 0.05, 0, 0)); crs.rotation.set(0, Math.PI / 2, 0); crs.scale.set(2.0 * (1 + 0.3 * Math.abs(s2)), 2.0, 2.0); } else { crs.position.copy(ini); crs.rotation.set(0, t * 1.5, 0); crs.scale.setScalar(1.2); } }
    else if (t < c.vuela + 1.25) { const q = (t - c.vuela) / 1.25; crs.scale.setScalar(1.2); crs.position.lerpVectors(pT, fin, q); crs.position.y += Math.sin(Math.PI * q) * 0.6; crs.rotation.set(q * 3, q * 9, q * 2); }
    else if (t < c.sen + 0.2) { crs.position.copy(fin); crs.rotation.set(0, 0.4, 0); }
    else { se.g.updateMatrixWorld(true); const boca = se.cabeza.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.08, -0.12, -0.24)); const taza = this.taza.position.clone().add(new THREE.Vector3(0, 0.12, 0)); const q = 0.5 + 0.5 * Math.sin((t - c.sen) * 3.2 - 1.2); crs.position.lerpVectors(taza, boca, q); crs.rotation.set(0.9, 0.4, 0.3 + q * 0.4); }
    // señora: tranquila; pide con la placa; moja el croissant y sonríe
    se.reset(); se.sentar(); se.respirar(t, 2); se.cejas.forEach(ce => (ce.rotation.z = 0)); se.g.position.set(M.x, 0, M.z + 0.72); se.g.rotation.y = Math.PI + 0.5;
    const toca = entre(t, c.freeze, c.vuela + 0.3); this.mv.visible = toca; const tToque = c.pide + 0.6;
    if (toca) { const q = prog(t, c.pide, tToque); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      const items = [['Croissant', '1,80 €', ['#e8c27a', '#b9822e']], ['Café con leche', '1,30 €', ['#c89b6d', '#7a4b2a']], ['Tostada con tomate', '2,50 €', ['#e0a24a', '#b9481f']], ['Zumo de naranja', '3,00 €', ['#ffb347', '#f57b2c']]];
      this.mv.userData.pantalla(t > tToque + 0.12 ? 'cartaDesayuno' : 'bloqueo', t > tToque + 0.12 ? { mesa: 1, sel: t > tToque + 0.35 ? 1 : 0, items, totales: ['', '1,80', '3,10'], enviado: t > tToque + 0.6 } : { hora: '08:00', dia: 'martes' }); se.bD.hombro.rotation.set(-1.15, 0, 0.1); se.bD.codo.rotation.x = -0.5; se.cabeza.rotation.x = 0.25; }
    this.on.userData.actualizar(t, toca && t > tToque - 0.05 && t < tToque + 0.8 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    if (t > c.sen - 0.1) { const moja = Math.sin((t - c.sen) * 3.2); const qm = 0.5 + 0.5 * Math.sin((t - c.sen) * 3.2 - 1.2); [se.bD, se.bI].forEach((b, i) => { if (i === 0) { b.hombro.rotation.set(-0.9 - 0.9 * qm, 0, 0.35); b.codo.rotation.x = -1.0; } }); se.cejas[0].rotation.z = -0.35; se.cabeza.rotation.z = 0.12; if (!habla('s')) se.boca.scale.set(1.6, 0.4, 0.5); }
    if (habla('s')) se.hablar(t, 0.7);
    // bola de paja
    const qp = clamp((t - c.duelo) / 2.4); this.paja.visible = entre(t, c.duelo, c.duelo + 2.4); this.paja.position.set(lerp(-5.6, -0.6, qp), 0.28 + Math.abs(Math.sin(qp * 14)) * 0.25, -3.55); this.paja.rotation.z = -qp * 18;
    // cámara (cortes secos)
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 45; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const orb = (cx, cy, cz, rr, a, y, f) => pon(cx + Math.sin(a) * rr, y, cz + Math.cos(a) * rr, cx, cy, cz, f);
    const ojos = (m, lado) => { m.g.updateMatrixWorld(true); const h = m.cabeza.getWorldPosition(new THREE.Vector3()); pon(h.x + lado * 1.05, h.y + 0.04, h.z + 0.12, h.x, h.y + 0.02, h.z, 28); };
    switch (n) {
      case 0: pon(-3.2 + Math.sin(t * 2) * 0.05, 1.55, -1.75 + t * 0.15, -3.2, 1.2, -4.8, 54); break;
      case 1: pon(-3.2, 1.55, -1.7, -3.2, 1.1, -4.6, 54); break;
      case 2: pon(-3.2, 1.05, -0.6, -3.2, 1.0, -4.4, 52); break;
      case 3: ojos(ab, -1); break;
      case 4: ojos(ch, 1); break;
      case 5: { ch.g.updateMatrixWorld(true); const h = ch.bD.mano.getWorldPosition(new THREE.Vector3()); pon(h.x + 0.35, h.y + 0.15, h.z + 0.55, h.x, h.y, h.z, 40); break; }
      case 6: pon(-3.2, 1.6, -4.85, -3.2, 1.55, -5.95, 44); break;
      case 7: pon(-3.2, 1.55, -1.9 - d * 0.2, -3.2, 1.1, -4.6, 54); break;
      case 8: orb(-3.2, 1.15, -4.8, 2.4, -0.1 + d * 1.2, 1.5, 52); break;
      case 9: { const q = this.cen; pon(q.x + 0.55, q.y + 0.35, q.z + 0.5, q.x, q.y, q.z, 44); break; }
      case 10: { const pp = this.cr.position; pon(pp.x + 1.1, pp.y + 0.35, pp.z + 1.2, pp.x, pp.y, pp.z, 52); break; }
      case 11: case 13: pon(-3.2, 1.65, -0.55, -3.2, 1.15, -4.6, 54); break;
      case 12: { const hab = t < L[4].t - 0.05 ? ab : ch, otro = hab === ab ? ch : ab; hab.g.updateMatrixWorld(true); otro.g.updateMatrixWorld(true); const h = hab.cabeza.getWorldPosition(new THREE.Vector3()), o = otro.cabeza.getWorldPosition(new THREE.Vector3()); const dir = o.clone().sub(h).normalize();
        pon(o.x + dir.x * 0.55, o.y + 0.12, o.z + 0.45, h.x, h.y - 0.05, h.z, 44); break; }
      case 14: pon(M.x - 0.45, 1.25, M.z - 0.5, M.x + 0.05, 1.0, M.z + 0.6, 52); break;
      case 15: pon(-3.2, 1.55, -1.75, -3.2, 1.2, -4.8, 54); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [ch, ab, se, ca]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.05, c.freeze, c.choque + 0.15, c.pelea + 0.5]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; vineta();
    const helado = entre(t, c.freeze, c.choque) , reb = entre(t, c.reb, c.duelo);
    if (helado) { C.save(); C.globalCompositeOperation = 'saturation'; C.fillStyle = 'rgba(128,128,128,0.55)'; C.fillRect(0, 0, W, H); C.restore(); }
    if (reb) { C.save(); C.globalCompositeOperation = 'saturation'; C.fillStyle = 'rgba(128,128,128,0.7)'; C.fillRect(0, 0, W, H); C.restore(); C.fillStyle = 'rgba(255,255,255,0.07)'; for (let y = (t * 900) % 12; y < H; y += 12) C.fillRect(0, y, W, 3);
      C.save(); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = '#fff'; C.shadowColor = '#000'; C.shadowBlur = 14; C.fillText('◀◀ 8:00 H · 10 SEGUNDOS ANTES', W / 2, 980); C.restore(); }
    const pills = (lineas, Y, k, tam = 82) => { if (k <= 0) return; C.save(); C.translate(W / 2, Y); C.scale(k, k); C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      lineas.forEach(([l, col], i) => { const y = i * (tam + 26), w = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w / 2, y - tam * 0.64, w, tam * 1.28, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, y + 3); }); C.restore(); };
    if (t < c.reb) pills([['2 TÍOS.', 'rgba(255,255,255,0.95)'], ['1 CROISSANT.', '#ffd34d']], 300, entra(t, -0.45));
    // duelo: formato panorámico del Oeste y título
    if (entre(t, c.duelo, c.freeze)) { C.fillStyle = '#000'; C.fillRect(0, 0, W, 330); C.fillRect(0, H - 330, W, 330); }
    if (entre(t, c.duelo, c.duelo + 1.3)) { const k = Math.min(prog(t, c.duelo, c.duelo + 0.25), 1 - prog(t, c.duelo + 1.05, c.duelo + 1.3)); C.save(); C.globalAlpha = k; C.fillStyle = 'rgba(0,0,0,0.72)'; C.fillRect(0, 660, W, 340); C.textAlign = 'center'; C.fillStyle = '#f6e7c8'; C.shadowColor = 'rgba(0,0,0,0.8)'; C.shadowBlur = 20;
      C.font = `600 104px Fraunces, Georgia, serif`; C.fillText('EL ÚLTIMO', W / 2, 760); C.fillText('CROISSANT', W / 2, 880); C.font = `italic 600 42px Fraunces, Georgia, serif`; C.fillText('Cafetería · 8:00 h', W / 2, 960); C.restore(); }
    if (helado && t < c.pide + 0.6) { const k = entra(t, c.freeze + 0.02); C.save(); C.translate(W / 2, 520); C.scale(k, k); C.textAlign = 'center'; C.fillStyle = '#fff'; C.shadowColor = '#000'; C.shadowBlur = 18; C.font = `italic 600 92px Fraunces, Georgia, serif`; C.fillText('Mientras tanto…', 0, 0); C.restore(); }
    if (entre(t, c.pide + 1.2, c.vuela + 0.3)) { const [px, py] = proyectar(this.cen); pildora('PEDIDO: 1 croissant ✓', px, py - 280, entra(t, c.pide + 1.2), { tono: 'verde', tam: 44 }); }
    if (t > c.sen + 1.6) pills([['¿Quién tenía razón? 👇', 'rgba(255,255,255,0.95)']], 330, entra(t, c.sen + 1.6), 64);
  },
};

// ---------- «03:33»: terror en el bar cerrado; la mesa 7 llama sola… era el gato pisando un móvil olvidado sobre la placa ----------
function gatoNegro() { const g = new THREE.Group(); const pelo = matJ('#16161b', 0.7);
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), pelo); cuerpo.scale.set(0.85, 1.05, 1.25); cuerpo.position.set(0, 0.13, 0); g.add(cuerpo);
  const cab = new THREE.Group(); cab.position.set(0, 0.3, 0.1); g.add(cab); cab.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), pelo));
  [-1, 1].forEach(s => { const o = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 10), pelo); o.position.set(0.05 * s, 0.08, -0.01); o.rotation.z = -0.25 * s; cab.add(o); });
  const ojos = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe14a', toneMapped: false })); e.scale.set(1, 1.1, 0.5); e.position.set(0.032 * s, 0.012, 0.075); cab.add(e); return e; });
  const pupilas = ojos.map(e => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), matJ('#000000')); p.scale.set(0.6, 2.2, 1); p.position.set(0, 0, 0.016); e.add(p); return p; });
  const hocico = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), matJ('#e07a8a')); hocico.position.set(0, -0.02, 0.083); cab.add(hocico);
  const pataI = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.16, 10), pelo); pataI.position.set(-0.045, 0.08, 0.1); g.add(pataI);
  const pataD = new THREE.Group(); pataD.position.set(0.045, 0.16, 0.1); g.add(pataD); const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.16, 10), pelo); pd.position.y = -0.08; pataD.add(pd);
  const cola = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 20, Math.PI * 1.1), pelo); cola.position.set(0.02, 0.1, -0.14); cola.rotation.set(0, Math.PI / 2, 0.3); g.add(cola);
  const lengua = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), matJ('#e05a6a')); lengua.scale.set(1, 0.4, 1.4); lengua.position.set(0, -0.045, 0.078); lengua.visible = false; cab.add(lengua);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData = { cab, ojos, pataD, lengua }; return g; }
V['gato'] = { ...comunCapa, estilo: 'gato',
  async montar() {
    ['paco', 'desgraciao', 'boquerones', 'limon'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#05070c'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#5a6a9a'); hemi.groundColor.set('#0a0a14'); hemi.intensity = 0.18;
    const luna = this.luna = new THREE.DirectionalLight('#8fa8ff', 0.55); luna.position.set(-8, 6, 2); luna.castShadow = true; luna.shadow.mapSize.set(2048, 2048); Object.assign(luna.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); scene.add(luna);
    renderer.toneMappingExposure = 1.15;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'moderno' }); Object.assign(this, r); r.tj.visible = false;
    this.luces = []; r.mundo.traverse(o => { if (o.isPointLight || o.isSpotLight) { this.luces.push([o, o.intensity]); } });
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.gente.forEach(g => (g.g.visible = false)); this.camarero.g.visible = false; this.cocinero.g.visible = false;
    const M = this.M = r.mesas[1]; // mesa 7
    // la silla que se mueve sola
    this.silla = r.mundo.children.find(ch => Math.abs(ch.position.x - M.x) < 0.01 && Math.abs(ch.position.z - (M.z + 0.78)) < 0.01);
    // placa de llamar al camarero mirando hacia el dueño, móvil olvidado delante, y el gato
    const pl = r.placa; pl.visible = true; pl.scale.setScalar(0.24); pl.position.set(M.x - 0.12, 0.79, M.z - 0.05); pl.rotation.y = -Math.PI / 2;
    this.mv = movil(); this.mv.scale.setScalar(0.3); this.mv.position.set(M.x - 0.38, 0.795, M.z - 0.12); this.mv.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.2); r.mundo.add(this.mv);
    const gt = this.gato = gatoNegro(); gt.scale.setScalar(1.25); gt.position.set(M.x - 0.12, 0.79, M.z - 0.42); gt.rotation.y = -Math.PI / 2 - 0.5; r.mundo.add(gt);
    this.luzPlaca = new THREE.PointLight('#4fa8ff', 0, 3, 1.6); this.luzPlaca.position.set(M.x - 0.4, 1.1, M.z - 0.1); scene.add(this.luzPlaca);
    this.luzPant = new THREE.PointLight('#7fd6ff', 3, 2.6, 1.5); this.luzCara = new THREE.PointLight('#7f9fff', 2.5, 3, 1.6); scene.add(this.luzCara); this.luzPant.position.set(-4.7, 1.55, -4.85); scene.add(this.luzPant);
    // el dueño: gruñón, bigote, rebeca; y su escoba
    const du = this.dueno = muneco({ camisa: '#5a4a6a', pantalon: '#2a2a32', pelo: '#9a9a9a', peinado: 'corto', piel: '#e9b48c' }); bigote(du, '#8a8a8a').scale.set(1.4, 1.5, 1.2); r.mundo.add(du.g);
    const escoba = this.escoba = new THREE.Group(); escoba.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), matJ('#c9a66b', 0.6)), 0, 0, 0)); escoba.add(enK(caja(0.26, 0.1, 0.06, '#c0392b', 0.01), 0, -0.62, 0)); escoba.position.set(0, -0.05, 0.05); escoba.rotation.x = Math.PI / 2 - 0.4; du.bD.mano.add(escoba);
    const w = palabras, c = this.c = { quien: cue('quien'), como: cue('como'), me: cue('me'), boq: cue('boquerones'), con: cue('con') };
    c.b1 = 0.02; c.b2 = c.me - 0.85; c.camina = c.me + 0.95; c.b3 = c.boq - 0.75; c.luz = c.boq + 1.0; c.pata = c.luz + 0.9; c.fin = w[w.length - 1].fin + 1.3; duracion = c.fin;
    this.P0 = [-4.7, -4.15]; this.P1 = [M.x - 0.95, M.z - 0.35];
    this.cortes = [0, c.quien + 0.95, c.como - 0.06, c.b2 - 0.04, c.me - 0.05, c.camina, c.b3 - 0.03, c.boq - 0.08, c.luz, c.pata, c.con - 0.1, c.fin - 0.3];
    efectos = [['ding', c.b1], ['hit', c.b1 + 0.02], ['whoosh', c.como - 0.1], ['ding', c.b2], ['hit', c.b2 + 0.02], ['buzz', c.b2 + 0.05], ['tick', c.camina + 0.3], ['tick', c.camina + 0.9], ['whoosh', c.camina + 0.8], ['ding', c.b3], ['hit', c.b3 + 0.02], ['hit', c.luz], ['miau', c.luz + 0.02], ['tap', c.pata + 0.2], ['tap', c.pata + 0.5], ['ding', c.pata + 0.65], ['pop', c.con + 1.4]];
    this.musica = 'terror_gato'; this.volMusica = 0.6;
  },
  actualizar(t) {
    const c = this.c, M = this.M, du = this.dueno, gt = this.gato;
    const habla = () => palabras.some(w => t >= w.t && t < w.fin + 0.04);
    // luz: oscuro; parpadeos con cada aviso; se enciende todo al final
    const enc = t >= c.luz; const parp = [c.b2, c.b3].some(b => entre(t, b, b + 0.6)) ? (Math.sin(t * 70) > 0.2 ? 1 : 0.15) : 1;
    hemi.intensity = enc ? 1.5 : 0.18 * parp; hemi.color.set(enc ? '#fff1dc' : '#5a6a9a'); this.luna.intensity = enc ? 1.4 : 0.55 * parp;
    this.luces.forEach(([l, i0]) => (l.intensity = enc ? i0 : 0));
    const aviso = [c.b1, c.b2, c.b3].some(b => entre(t, b, b + 1.3)); this.luzPlaca.intensity = !enc && aviso ? 6 + Math.sin(t * 12) * 2 : 0;
    this.pantBarra.userData.pintar(aviso || t < c.camina ? 'avisos' : 'avisos', aviso ? { mesa: 7, pulso: (Math.sin(t * 8) + 1) / 2 } : {});
    this.pantCoc.userData.pintar('cocina', t > c.b3 ? { nuevo: true, mesa: 7, detalle: '1 × Boquerones' } : {});
    this.luzPant.intensity = enc ? 0 : 3; 
    // silla que se mueve sola
    if (this.silla) { const q = prog(t, c.camina + 0.7, c.camina + 1.1); this.silla.rotation.y = Math.PI + q * 0.5; this.silla.position.x = M.x + q * 0.12; }
    // gato: ojos que brillan en la oscuridad, pata en el móvil, se relame
    const ud = gt.userData; ud.ojos.forEach(e => (e.visible = true)); ud.cab.rotation.set(0, Math.sin(t * 0.8) * 0.2, 0);
    ud.pataD.rotation.x = t > c.pata && t < c.con ? -0.9 + Math.abs(Math.sin((t - c.pata) * 7)) * 0.7 : -0.2; ud.lengua.visible = t > c.con + 0.9 && Math.sin(t * 9) > 0;
    if (t > c.luz && t < c.luz + 0.5) ud.cab.rotation.x = -0.3;
    // móvil olvidado: pantalla según lo que pisa el gato
    this.mv.userData.pantalla(t > c.pata + 0.6 ? 'cartaDesayuno' : 'avisoEnviado', t > c.pata + 0.6 ? { mesa: 7, sel: 1, items: [['Boquerones', '6,50 €', ['#c9d6e0', '#7a8a9a']], ['Croquetas', '7,00 €', ['#e0a24a', '#b9481f']], ['Caña', '2,50 €', ['#f2c94c', '#c88a1a']], ['Agua', '1,50 €', ['#9fdcff', '#3a7fc0']]], titulo: 'Bar', sub: 'mesa 7', totales: ['', '6,50', '13,50'], enviado: t > c.pata + 0.9 } : {});
    // el dueño
    du.reset(); du.cejas.forEach(ce => (ce.rotation.z = 0)); this.escoba.visible = t > c.me - 0.3;
    if (t < c.como - 0.1) { du.g.position.set(...[this.P0[0], 0, this.P0[1]]); du.g.rotation.y = Math.PI; du.respirar(t, 1); du.cabeza.rotation.y = t > c.quien + 0.6 ? 0.5 : 0; du.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); }
    else if (t < c.camina) { du.g.position.set(this.P0[0], 0, this.P0[1]); du.g.rotation.y = t < c.me - 0.3 ? 0.4 : 1.6; du.respirar(t, 1); const enf = t < c.b2; du.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * (enf ? 0.55 : -0.35)));
      if (enf) { du.bD.hombro.rotation.set(-1.7, 0, 0.2); du.bD.codo.rotation.x = -0.2; } else { du.bD.hombro.rotation.set(-1.0 + Math.sin(t * 40) * 0.04, 0, 0); du.bD.codo.rotation.x = -1.0; du.bI.hombro.rotation.set(-0.9, 0, 0); du.bI.codo.rotation.x = -1.1; } }
    else { const q = clamp((t - c.camina) / (c.b3 - c.camina)); const x = lerp(this.P0[0], this.P1[0], ease(q)), z = lerp(this.P0[1], this.P1[1], ease(q)); du.g.position.set(x, 0, z); du.g.rotation.y = Math.atan2(M.x - x, M.z - z);
      if (q < 1) du.andar(t * 1.1, 0.5); else du.respirar(t, 1); du.raiz.rotation.x = 0.12; du.bD.hombro.rotation.set(-1.2 + Math.sin(t * 40) * 0.04, 0, 0); du.bD.codo.rotation.x = -0.9; du.cejas.forEach((ce, q2) => (ce.rotation.z = (q2 ? -1 : 1) * 0.4));
      if (t > c.luz) { du.raiz.rotation.x = -0.15; du.cejas.forEach((ce, q2) => (ce.rotation.z = (q2 ? -1 : 1) * 0.5)); du.boca.scale.set(1.5, 1.0, 0.5); }
      if (t > c.con - 0.15) { du.raiz.rotation.x = 0; du.bD.hombro.rotation.set(-0.3, 0, 0.1); du.bD.codo.rotation.x = -0.2; du.cejas.forEach((ce, q2) => (ce.rotation.z = (q2 ? 1 : -1) * -0.2)); du.cabeza.rotation.z = 0.12; } }
    if (habla()) du.hablar(t, 0.9);
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 40; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    du.g.updateMatrixWorld(true); const h = du.cabeza.getWorldPosition(new THREE.Vector3()); const fr = du.g.getWorldDirection(new THREE.Vector3());
    this.luzCara.position.copy(h).addScaledVector(fr, 0.9).add(new THREE.Vector3(0, 0.4, 0)); this.luzCara.intensity = t >= c.luz ? 0 : 7;
    switch (n) {
      case 0: pon(h.x + 0.38, h.y - 0.08, h.z - 0.88 + d * 0.06, h.x, h.y, h.z, 44); break;
      case 1: pon(-3.75, 1.25, -3.85, M.x, 0.85, M.z, 44); break;
      case 2: pon(h.x + fr.x * 1.45, h.y + 0.05, h.z + fr.z * 1.45, h.x, h.y - 0.1, h.z, 42); break;
      case 3: pon(M.x - 0.75, 1.0, M.z - 0.55, M.x - 0.12, 0.95, M.z - 0.05, 44); break;
      case 4: pon(h.x + fr.x * 1.6, h.y - 0.1, h.z + fr.z * 1.6, h.x, h.y - 0.35, h.z, 46); break;
      case 5: pon(h.x - fr.x * 1.6 + 0.2, h.y + 0.45, h.z - fr.z * 1.6, M.x - 0.1, 0.95, M.z - 0.2, 46); break;
      case 6: pon(1.9, 2.25, -5.2, 2.8, 2.5, -6.45, 44); break;
      case 7: pon(h.x + fr.x * 1.05, h.y + 0.02, h.z + fr.z * 1.05, h.x, h.y, h.z, 40); break;
      case 8: pon(M.x - 1.55, 1.5, M.z - 1.35, M.x - 0.2, 0.95, M.z - 0.2, 46); break;
      case 9: { const q = this.mv.position; pon(q.x - 0.4, q.y + 0.5, q.z + 0.5, q.x + 0.2, q.y + 0.18, q.z - 0.22, 50); break; }
      case 10: pon(M.x + 0.3, 1.35, M.z - 0.9, M.x - 0.95, 1.4, M.z - 0.35, 50); break;
      case 11: pon(M.x + 0.3, 1.35, M.z - 0.9, M.x - 0.95, 1.4, M.z - 0.35, 50); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 8 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [du]); vigilarPaso(t, du, this.mesas, []);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [c.b1, c.b2, c.b3, c.luz]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * 14); zoom = Math.max(zoom, 1 + 0.08 * (1 - d / 0.35)); } }
    const dl = t - c.luz; if (dl >= 0 && dl < 0.25) flash = 0.9 * (1 - dl / 0.25); if (entre(t, c.camina, c.b3)) temblor = Math.max(temblor, 2); return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; if (t < c.luz) { vineta(); vineta(); } else vineta();
    // grano de película de miedo
    if (t < c.luz) { C.save(); C.globalAlpha = 0.07; const R = azar(Math.floor(t * 24)); for (let i = 0; i < 700; i++) { C.fillStyle = R() > 0.5 ? '#000' : '#fff'; C.fillRect(R() * W, R() * H, 2, 2); } C.restore(); }
    // gancho: hora y aviso
    if (t < c.como - 0.1) { const k = entra(t, -0.45); C.save(); C.translate(W / 2, 270); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle';
      C.font = `800 120px "DejaVu Sans Mono", monospace`; C.fillStyle = '#ff3b4d'; C.shadowColor = '#ff3b4d'; C.shadowBlur = 30; C.fillText('03:33', 0, 0); C.shadowBlur = 0;
      C.font = `900 54px Inter, ${FUENTE}`; const l = '🔔 MESA 7 LLAMA AL CAMARERO'; const w2 = C.measureText(l).width + 50; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, 80, w2, 86, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 125); C.restore(); }
    for (const b of [c.b2, c.b3]) if (entre(t, b, b + 1.2)) { const k = entra(t, b); C.save(); C.translate(W / 2, 300); C.scale(k, k); C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = b === c.b3 ? '🔔 MESA 7: 1 RACIÓN DE BOQUERONES' : '🔔 MESA 7 LLAMA AL CAMARERO'; const w2 = C.measureText(l).width + 50;
      C.fillStyle = 'rgba(214,40,57,0.95)'; rr(C, -w2 / 2, -43, w2, 86, 16); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore(); }
    if (t > c.con + 1.0 && t < c.fin - 0.3) { const k = entra(t, c.con + 1.0); C.save(); C.translate(W / 2, 330); C.scale(k, k); C.font = `900 60px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Te quedarías tú solo cerrando? 👇'; const w2 = C.measureText(l).width + 50;
      C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
  },
};

// ---------- «¿En qué país tardan más en ponerte un café?»: 5 bares, 5 cronómetros y una clasificación ----------
function pintaBandera(x, cod, X, Y, w, h) {
  x.save(); x.translate(X, Y);
  if (cod === 'it' || cod === 'fr') { const cs = cod === 'it' ? ['#009246', '#ffffff', '#ce2b37'] : ['#0055a4', '#ffffff', '#ef4135']; cs.forEach((cc, i) => { x.fillStyle = cc; x.fillRect(i * w / 3, 0, w / 3 + 1, h); }); }
  else if (cod === 'es') { x.fillStyle = '#c60b1e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc400'; x.fillRect(0, h / 4, w, h / 2); }
  else if (cod === 'jp') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#bc002d'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.3, 0, 7); x.fill(); }
  else if (cod === 'de') { ['#000000', '#dd0000', '#ffce00'].forEach((cc, i) => { x.fillStyle = cc; x.fillRect(0, i * h / 3, w, h / 3 + 1); }); }
  else if (cod === 'mx') { ['#006847', '#ffffff', '#ce1126'].forEach((cc, i) => { x.fillStyle = cc; x.fillRect(i * w / 3, 0, w / 3 + 1, h); }); x.fillStyle = '#8a5a2b'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.16, 0, 7); x.fill(); }
  else if (cod === 'us') { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#b22234'; x.fillRect(0, i * h / 7, w, h / 7 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * 0.42, h * 4 / 7); }
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); x.restore(); }
function banderita(cod) { const g = new THREE.Group(); const t = texK(192, 128, (x, w, h) => pintaBandera(x, cod, 0, 0, w, h));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.6 })); f.position.set(0.06, 0.2, 0); g.add(f);
  g.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 6), matJ('#d9c7a8')), 0, 0.125, 0)); return g; }
V['paises'] = { ...comunCapa, estilo: 'paises',
  async montar() {
    ['italia', 'japon', 'unidos', 'francia', 'espana', 'tarjeta', 'treinta'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.7;
    const sol = this.sol = new THREE.DirectionalLight('#ffe8cc', 1.8); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    renderer.toneMappingExposure = 1.1;
    // un bar por país, separados 40 m
    const temas = { es: 'taberna', it: 'cafeteria', jp: 'moderno', us: 'clasico', fr: 'cafeteria' }; this.bar = {}; this.OFF = { es: 0, it: 40, jp: 80, us: 120, fr: 160 };
    for (const [k, tema] of Object.entries(temas)) { const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema }); r.mundo.position.x = this.OFF[k]; r.placa.visible = false; r.tj.visible = false; this.bar[k] = r; if (k !== 'es') { this.mesas = this.mesas || []; } }
    this.mesas = this.bar.es.mesas; for (const k in this.bar) { this.bar[k].pantBarra.visible = false; this.bar[k].movCam.visible = false; }
    const B = this.bar, O = this.OFF;
    // gente del bar español (lleno)
    const p = poblar(B.es.mundo, B.es.mesas); this.gente = p.gente; this.camES = p.camarero; this.cocinero = p.cocinero;
    const nuevo = (op, k) => { const m = muneco(op); B[k].mundo.add(m.g); return m; };
    // Italia: barista y cliente de pie en la barra
    this.itB = camareroDe('#2a1a12', { pajarita: '#009246' }); bigote(this.itB, '#2a1a12'); B.it.mundo.add(this.itB.g); this.itC = nuevo({ camisa: '#2f3a56', pantalon: '#222', pelo: '#111', peinado: 'corto', piel: '#e9b48c' }, 'it'); gafas(this.itC);
    this.esp = cana(); this.espresso = new THREE.Group(); this.espresso.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.05, 16), matJ('#ffffff', 0.3)), 0, 0.025, 0)); this.espresso.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.004, 16), matJ('#5a3416', 0.4)), 0, 0.048, 0)); B.it.mundo.add(this.espresso);
    [['#009246', -1.6], ['#ffffff', -1.2], ['#ce2b37', -0.8]].forEach(([cc, x]) => { const b = caja(0.4, 0.9, 0.02, cc, 0.01); b.position.set(x + 1.4, 2.3, -6.45); B.it.mundo.add(b); });
    // Japón: camarero con reverencia y farolillos
    this.jpB = camareroDe('#111111', { pajarita: '#bc002d' }); B.jp.mundo.add(this.jpB.g); this.jpC = nuevo({ camisa: '#d6567a', pantalon: '#24324a', pelo: '#111', peinado: 'largo', piel: '#f2c49b' }, 'jp');
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: '#d62839', emissive: '#a01020', emissiveIntensity: 0.8, roughness: 0.6 })); f.scale.y = 1.3; f.position.set(-4.8 + i * 0.8, 2.5, -4.9); B.jp.mundo.add(f); }
    this.tazaJP = tazaCafe(); B.jp.mundo.add(this.tazaJP);
    // EE. UU.: cola y vaso gigante con el nombre mal escrito
    this.usB = camareroDe('#7a3d1d', { pajarita: '#3c3b6e' }); B.us.mundo.add(this.usB.g); this.usC = nuevo({ camisa: '#ff8a3d', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }, 'us');
    this.cola = [0, 1, 2, 3].map(i => nuevo(ROPA_P[i % ROPA_P.length], 'us'));
    const tv = texK(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a4a26'; x.fillRect(0, 110, w, 70); x.fillStyle = '#111'; x.font = '900 64px "Comic Sans MS", Inter, Arial'; x.textAlign = 'center'; x.fillText('HOSÉ', w / 2, 80); });
    this.vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.34, 24), [new THREE.MeshStandardMaterial({ map: tv, roughness: 0.6 }), matJ('#ffffff'), matJ('#ffffff')]); B.us.mundo.add(this.vaso);
    // Francia: camarero con boina que pasa de largo; cliente en una mesa
    this.frB = camareroDe('#2a1a12', { pajarita: '#0055a4' }); bigote(this.frB, '#2a1a12').scale.set(1.5, 1.2, 1); const boina = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 10), matJ('#1a1a22', 0.8)); boina.scale.set(1.05, 0.35, 1.05); boina.position.set(0.04, 0.2, 0); boina.rotation.z = -0.25; this.frB.cabeza.add(boina); B.fr.mundo.add(this.frB.g);
    this.frC = nuevo({ camisa: '#7a5ad6', pantalon: '#3a3a3a', pelo: '#4a2c1a', peinado: 'corto', piel: '#ab7450' }, 'fr'); this.frC.sentar();
    [['#0055a4', -1.6], ['#ffffff', -1.2], ['#ef4135', -0.8]].forEach(([cc, x]) => { const b = caja(0.4, 0.9, 0.02, cc, 0.01); b.position.set(x + 1.4, 2.3, -6.45); B.fr.mundo.add(b); });
    // España: cliente con la mano levantada en la mesa 0, tarjeta, móvil y café volador
    const M = this.M = B.es.mesas[0]; this.esC = muneco({ camisa: '#3fa34d', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); this.esC.sentar(); this.esC.g.position.set(M.x, 0, M.z + 0.72); this.esC.g.rotation.y = Math.PI; B.es.mundo.add(this.esC.g);
    const tj = this.tjE = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.35, 0.79, M.z + 0.15); tj.rotation.y = 0.6; B.es.mundo.add(tj);
    B.es.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.6), 0, Math.cos(0.6)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; B.es.mundo.add(this.mv); this.on = ondas();
    this.tazaV = tazaCafe(); B.es.mundo.add(this.tazaV);
    // gancho: 5 tazas en fila con banderitas en la barra española
    this.fila = ['it', 'jp', 'us', 'fr', 'es'].map((k, i) => { const g = new THREE.Group(); g.add(tazaCafe()); const b = banderita(k); b.scale.setScalar(2.2); b.position.set(0.1, 0, 0); g.add(b); g.position.set(-5.0 + i * 0.85, 1.13, -5.15); B.es.mundo.add(g); return g; });
    const w = palabras, c = this.c = { it: cue('italia'), jp: cue('japon'), us: cue('estados'), fr: cue('francia'), es: cue('espana'), ahora: cue('ahora'), ocho: cue('ocho'), pero: cue('pero'), treinta: cue('treinta'), solo: cue('solo') };
    c.fin = w[w.length - 1].fin + 0.6; duracion = c.fin;
    this.T = { it: 15, jp: 45, us: 180, fr: 360, es: 480 };
    this.cortes = [0, c.it - 0.08, c.jp - 0.08, c.us - 0.08, c.fr - 0.08, c.es - 0.08, c.ahora - 0.05, c.pero - 0.08, c.treinta - 0.1, c.solo - 0.08, c.fin - 0.3];
    efectos = [['whoosh', 0.02], ['hit', 0.04], ['tick', 0.4], ['tick', 0.8], ['tick', 1.2], ['whoosh', c.it - 0.1], ['ding', c.it + 0.6], ['whoosh', c.jp - 0.1], ['ding', c.jp + 0.9], ['whoosh', c.us - 0.1], ['ding', c.us + 1.1], ['whoosh', c.fr - 0.1], ['ding', c.fr + 1.1],
      ['whoosh', c.es - 0.1], ['buzz', c.ocho], ['hit', c.ocho + 0.05], ['whoosh', c.pero - 0.1], ['tap', c.pero + 0.75], ['ding', c.pero + 0.95], ['whoosh', c.treinta - 0.12], ['hit', c.treinta + 0.05], ['pop', c.treinta + 0.1], ['ding', c.solo + 0.3]];
    this.musica = 'carrera_paises'; this.volMusica = 0.5;
  },
  pais(t) { const c = this.c; return t < c.it - 0.08 ? 'gancho' : t < c.jp - 0.08 ? 'it' : t < c.us - 0.08 ? 'jp' : t < c.fr - 0.08 ? 'us' : t < c.es - 0.08 ? 'fr' : t < c.solo - 0.08 ? 'es' : 'it2'; },
  actualizar(t) {
    const c = this.c, B = this.B = this.bar, O = this.OFF, M = this.M, P = this.pais(t);
    // solo se ve el bar del país en pantalla (y sus luces)
    const vis = P === 'gancho' || P === 'es' ? 'es' : P === 'it2' ? 'it' : P; for (const k in B) B[k].mundo.visible = k === vis; this.on.visible = vis === 'es';
    const off = O[vis]; this.sol.position.set(off - 4, 9, 5); this.sol.target.position.set(off, 0, -2);
    this.gente.forEach((g, i) => { g.g.visible = P !== 'gancho'; g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); }); this.camES.g.visible = P !== 'gancho'; this.cocinero.reset(); this.cocinero.respirar(t, 4);
    const est = (m, x, z, giro) => { m.reset(); m.g.position.set(x, 0, z); m.g.rotation.y = giro; m.respirar(t, 1); };
    // Italia: café en la barra, de un trago y se va
    { const t0 = c.it - 0.08, q = t - t0; est(this.itB, -4.2, -5.95, 0); est(this.itC, -4.2, -4.55, Math.PI); this.espresso.position.set(-4.2, 1.13, -5.05);
      if (P === 'it') { if (q > 0.5) { this.itC.bD.hombro.rotation.set(-2.2, 0, 0.3); this.itC.bD.codo.rotation.x = -1.6; this.itC.cabeza.rotation.x = -0.35; this.espresso.visible = false; } else this.espresso.visible = true; if (q > 1.1) { const qq = clamp((q - 1.1) / 0.8); this.itC.g.position.z = -4.55 + qq * 1.6; this.itC.g.rotation.y = 0; this.itC.andar(t * 2.5, 1); } }
      if (P === 'it2') { this.itC.g.visible = false; this.itB.bD.hombro.rotation.set(-2.4, 0, 0.3); this.itB.bD.codo.rotation.x = -0.6; this.itB.boca.scale.set(1.6, 0.4, 0.5); this.itB.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * -0.25)); this.espresso.visible = true; this.itB.bD.mano.add(this.espresso); this.espresso.position.set(0, -0.08, 0.05); } }
    // Japón: reverencia perfecta
    { const q = t - (c.jp - 0.08); est(this.jpB, -4.2, -5.95, 0); est(this.jpC, -4.75, -4.45, Math.PI - 0.4); const rev = P === 'jp' ? Math.sin(Math.PI * clamp((q - 0.6) / 1.2)) : 0; this.jpB.raiz.rotation.x = rev * 0.8; this.jpB.cabeza.rotation.x = rev * 0.2;
      this.tazaJP.position.set(-4.2, 1.13, lerp(-5.45, -5.12, clamp(q / 0.6))); this.jpC.raiz.rotation.x = rev * 0.3; }
    // EE. UU.: cola y vaso «HOSÉ»
    { const q = t - (c.us - 0.08); est(this.usB, -4.2, -5.95, 0); est(this.usC, -4.2, -4.55, Math.PI); this.cola.forEach((m, i) => est(m, -4.2 + (i % 2 ? 0.15 : -0.1), -3.8 + i * 0.75, Math.PI));
      const dar = clamp((q - 1.0) / 0.4); this.usB.bD.hombro.rotation.set(-1.4 * dar, 0, 0); this.vaso.position.set(-4.2, 1.3, lerp(-5.6, -5.0, dar)); this.vaso.rotation.y = Math.PI;
      if (q > 1.5) { this.usC.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.35)); this.usC.boca.scale.set(0.8, 0.9, 0.5); this.usC.cabeza.rotation.z = 0.2; } }
    // Francia: pasa de largo con la nariz arriba
    { const q = t - (c.fr - 0.08); const mf = B.fr.mesas[0]; est(this.frC, mf.x, mf.z + 0.72, Math.PI); this.frC.sentar(); this.frC.respirar(t, 1); this.frC.bD.hombro.rotation.set(-2.7, 0, -0.2); this.frC.bD.mano.rotation.z = Math.sin(t * 8) * 0.3;
      const x = lerp(-2.6, 2.6, clamp(q / 1.8)); est(this.frB, x, mf.z + 1.6, Math.PI / 2); this.frB.andar(t * 1.6, 0.7); this.frB.cabeza.rotation.set(-0.35, 0.3, 0); this.frB.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * -0.2)); this.frB.bandeja && (this.frB.bandeja.visible = false); }
    // España: el camarero pasa gritando «¡ahora voy!»; el cliente toca la tarjeta y el café llega volando
    { const yo = this.esC; yo.reset(); yo.sentar(); yo.respirar(t, 2); yo.cejas.forEach(ce => (ce.rotation.z = 0));
      const k = this.camES; k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
      const qa = clamp((t - c.ahora + 0.3) / 1.4); k.g.position.set(lerp(-2.2, 3.2, qa), 0, M.z - 1.55); k.g.rotation.y = Math.PI / 2; k.andar(t * 2.6, 1); k.cabeza.rotation.y = -0.9; if (entre(t, c.ahora, c.ahora + 0.6)) k.hablar(t, 1);
      if (t < c.pero) { yo.bD.hombro.rotation.set(-2.85, 0, -0.25); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); }
      const toca = entre(t, c.pero - 0.08, c.treinta + 0.2); this.mv.visible = toca; const tT = c.pero + 0.75;
      if (toca) { const q = prog(t, c.pero - 0.05, tT); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
        this.mv.userData.pantalla(t > tT + 0.12 ? 'cartaDesayuno' : 'bloqueo', t > tT + 0.12 ? { mesa: 1, sel: 1, enviado: t > tT + 0.35 } : { hora: '10:30', dia: 'sábado' }); yo.bD.hombro.rotation.set(-1.15, 0, 0.1); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.25; }
      this.on.userData.actualizar(t, toca && t > tT - 0.05 && t < tT + 0.7 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
      const qv = prog(t, c.treinta - 0.45, c.treinta + 0.05); const ini = new THREE.Vector3(-2.4, 1.2, -5.1), fin = new THREE.Vector3(M.x - 0.12, 0.79, M.z + 0.32); this.tazaV.visible = t > c.treinta - 0.5; this.tazaV.position.lerpVectors(ini, fin, qv); this.tazaV.position.y += Math.sin(Math.PI * qv) * 0.9; this.tazaV.rotation.y = qv * 6;
      if (t > c.treinta + 0.1) { yo.bD.hombro.rotation.set(-0.9, 0, 0.1); yo.bD.codo.rotation.x = -1.2; yo.boca.scale.set(1.5, 0.4, 0.5); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * -0.2)); } }
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 44; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px + off, py, pz); cam.lookAt(lx + off, ly, lz); fov = f; };
    switch (n) {
      case 0: pon(-1.2 - d * 0.15, 1.6, -3.7, -3.4, 1.3, -5.15, 46); break;
      case 1: pon(-3.0, 1.6, -3.15 + d * 0.06, -4.25, 1.3, -5.15, 50); break;
      case 2: pon(-3.0, 1.6, -3.15, -4.25, 1.3, -5.2, 50); break;
      case 3: pon(-2.9, 1.75, -2.4, -4.2, 1.2, -4.6, 52); break;
      case 4: { const mf = B.fr.mesas[0]; pon(mf.x + 1.4, 1.35, mf.z - 1.1, mf.x - 0.3, 1.35, mf.z + 1.4, 52); break; }
      case 5: pon(M.x + 0.25, 1.4, M.z - 0.75, M.x, 1.25, M.z + 0.72, 48); break;
      case 6: if (t < c.ocho - 0.05) pon(M.x - 0.6, 1.4, M.z - 3.0, M.x + 0.4, 1.2, M.z - 1.55, 52); else pon(M.x + 0.2, 1.35, M.z - 0.55, M.x, 1.25, M.z + 0.72, 46); break;
      case 7: { const q = this.cen; pon(q.x + 0.6, q.y + 0.35, q.z + 0.55, q.x, q.y, q.z, 44); break; }
      case 8: pon(M.x + 0.9, 1.6, M.z - 1.2, M.x - 0.3, 0.95, M.z + 0.1, 52); break;
      case 9: pon(-3.4, 1.55, -3.6, -4.2, 1.45, -5.95, 46); break;
      case 10: pon(-1.2, 1.6, -3.7, -3.4, 1.3, -5.15, 46); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [this.esC, this.camES]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.04, c.ocho, c.treinta + 0.05]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, P = this.pais(t); velos();
    const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    if (P === 'gancho') { const k = entra(t, -0.45); C.save(); C.translate(W / 2, 250); C.scale(k, k); C.font = `900 70px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      [['5 PAÍSES. 1 CAFÉ.', 'rgba(255,255,255,0.95)'], ['¿QUIÉN TARDA MÁS?', '#ffd34d']].forEach(([l, col], i) => { const y = i * 96, w = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w / 2, y - 45, w, 90, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, y + 3); }); C.restore();
      // cronómetros sobre las tazas
      this.fila.forEach((g, i) => { const v = g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.45, 0)); const [x, y, vis] = proyectar(v); if (!vis) return; const s = t * [3, 9, 40, 80, 120][i]; C.save(); C.font = `800 44px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; const tx = mmss(s); const w2 = C.measureText(tx).width + 28; C.fillStyle = 'rgba(10,10,16,0.88)'; rr(C, x - w2 / 2, y - 32, w2, 60, 12); C.fill(); C.fillStyle = '#fff'; C.fillText(tx, x, y + 14); C.restore(); }); }
    // cronómetro del país actual
    const seg = { it: [c.it, 15, 1.0], jp: [c.jp, 45, 1.3], us: [c.us, 180, 1.5], fr: [c.fr, 360, 1.5], es: [c.es, 480, c.ocho - c.es + 0.1] }[P];
    if (seg && t < c.pero - 0.08) { const [a, total, dur] = seg; const q = clamp((t - a + 0.08) / dur); const val = total * ease(q); C.save(); C.translate(W / 2, 520); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `800 118px "DejaVu Sans Mono", monospace`;
      const rojo = P === 'es' && q >= 1; C.fillStyle = 'rgba(10,10,16,0.85)'; rr(C, -230, -78, 460, 156, 24); C.fill(); C.fillStyle = rojo ? '#ff3b4d' : q >= 1 ? '#3ddc84' : '#ffffff'; C.fillText(mmss(val), 0, 4); C.restore(); }
    if (P === 'es' && t > c.pero - 0.08) { const q = clamp((t - c.treinta + 0.4) / 0.4); const v = t < c.treinta - 0.4 ? 480 : lerp(480, 30, ease(q)); C.save(); C.translate(W / 2, 520); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `800 118px "DejaVu Sans Mono", monospace`; C.fillStyle = 'rgba(10,10,16,0.85)'; rr(C, -230, -78, 460, 156, 24); C.fill(); C.fillStyle = q >= 1 ? '#3ddc84' : '#ff3b4d'; C.fillText(mmss(v), 0, 4); C.restore(); }
    if (entre(t, c.ahora - 0.05, c.ahora + 0.9) && P === 'es') { const k = entra(t, c.ahora - 0.05); C.save(); C.translate(W / 2 + 150, 820); C.scale(k, k); C.rotate(-0.08); C.font = `900 76px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¡AHORA VOY!'; const w2 = C.measureText(l).width + 60; C.fillStyle = '#fff'; rr(C, -w2 / 2, -60, w2, 120, 40); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 4); C.restore(); }
    // clasificación
    if (P !== 'gancho') { const tabla = []; const add = (k, v, a) => { if (t > a) tabla.push([k, v]); };
      add('it', 15, c.it + 1.0); add('jp', 45, c.jp + 1.3); add('us', 180, c.us + 1.5); add('fr', 360, c.fr + 1.5); add('es', t > c.treinta + 0.05 ? 30 : 480, c.ocho + 0.1); tabla.sort((a, b) => a[1] - b[1]);
      C.save(); C.translate(70, 170); tabla.forEach(([k, v], i) => { const y = i * 52; C.fillStyle = k === 'es' ? 'rgba(255,211,77,0.92)' : 'rgba(10,10,16,0.8)'; rr(C, 0, y, 300, 44, 10); C.fill(); C.fillStyle = k === 'es' ? '#111' : '#fff'; C.font = `900 28px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(`${i + 1}.`, 12, y + 23); pintaBandera(C, k, 52, y + 8, 42, 28); C.textAlign = 'right'; C.fillText(mmss(v), 286, y + 23); }); C.restore(); }
    if (t > c.solo + 0.4) { const k = entra(t, c.solo + 0.4); C.save(); C.translate(W / 2, 760); C.scale(k, k); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Qué país falta? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -48, w2, 96, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*en clave de humor', W - 40, H - 60); C.restore();
  },
};
const ROPA_P = [{ camisa: '#3d7fd6', pantalon: '#2b2f3a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }, { camisa: '#e0a826', pantalon: '#4a3b6b', pelo: '#7a3d1d', peinado: 'largo', piel: '#e9b48c' }, { camisa: '#5aa55e', pantalon: '#2f3a56', pelo: '#111111', peinado: 'mono', piel: '#c98d63' }, { camisa: '#d6567a', pantalon: '#24324a', pelo: '#d9a441', peinado: 'largo', piel: '#f5cfac' }];

// ---------- «Este bar, un sábado»: antes (caos) y después (tarjeta en cada mesa), narrado ----------
V['antes'] = { ...comunCapa, estilo: 'antes',
  async montar() {
    ['caos', 'tres', 'cinco', 'ocho', 'explotar', 'tarjeta', 'movil', 'carta', 'pides', 'barra', 'cocina', 'esperar', 'gritar', 'sabado'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#4a3a30'); hemi.intensity = 1.7;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 12, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.08;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    r.mundo.updateMatrixWorld(true); { const bx = new THREE.Box3(); for (const ch of r.mundo.children) { bx.setFromObject(ch); if (bx.min.y > 2.3) ch.visible = false; } }
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p);
    const M0 = r.mesas[0]; [0, 1].forEach(a => { const q = muneco({ camisa: ['#3d7fd6', '#e0a826'][a], pantalon: '#2f3a56', pelo: ['#7a3d1d', '#111'][a], peinado: ['largo', 'corto'][a], piel: ['#f0c29a', '#c98d63'][a] }); q.sentar(); q.g.position.set(M0.x, 0, M0.z + (a ? 0.72 : -0.72)); q.g.rotation.y = a ? Math.PI : 0; r.mundo.add(q.g); this.gente.push(q); });
    this.mesasN = { 3: r.mesas[3], 5: r.mesas[4], 8: r.mesas[2] };
    const quien = n => { const m = this.mesasN[n]; return this.gente.reduce((b, g) => { const d = Math.hypot(g.g.position.x - m.x, g.g.position.z - m.z); return !b || d < b[1] ? [g, d] : b; }, null)[0]; };
    this.c3 = quien(3); this.c5 = quien(5); this.c8 = this.gente.filter(g => Math.hypot(g.g.position.x - this.mesasN[8].x, g.g.position.z - this.mesasN[8].z) < 1);
    this.cartas = this.c8.map(g => { const b = caja(0.22, 0.3, 0.02, '#7a1f2b', 0.01); g.bD.mano.add(b); b.position.set(0, -0.1, 0.12); b.rotation.x = -1.2; return b; });
    this.k2 = camareroDe('#7a3d1d'); r.mundo.add(this.k2.g); this.camarero.bandeja.visible = true;
    this.gotas = Array.from({ length: 5 }, () => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: '#9fdcff', roughness: 0.05, transparent: true, opacity: 0.9 })); g.scale.y = 1.4; this.camarero.cabeza.add(g); return g; });
    this.vapor = Array.from({ length: 6 }, () => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })); r.mundo.add(v); return v; });
    // el que pone las tarjetas y el dueño
    this.inst = muneco({ camisa: '#1f6feb', pantalon: '#1d1b22', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); r.mundo.add(this.inst.g);
    this.caja = caja(0.35, 0.22, 0.25, '#c9a66b', 0.02); this.inst.bI.mano.add(this.caja); this.caja.position.set(0, -0.12, 0.12);
    this.dueno = muneco({ camisa: '#ffffff', pantalon: '#2a2a32', pelo: '#3a2418', peinado: 'calvo', piel: '#e9b48c', delantal: '#1d1b22' }); bigote(this.dueno, '#2a1a12'); r.mundo.add(this.dueno.g);
    // una tarjeta por mesa
    this.tjs = r.mesas.map(m => { const tj = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(m.x + 0.3, 0.79, m.z); tj.rotation.y = Math.PI / 2; tj.visible = false; r.mundo.add(tj); return tj; });
    const tj3 = this.tjs[3]; tj3.position.set(this.mesasN[3].x + 0.2, 0.79, this.mesasN[3].z + 0.25); tj3.rotation.y = 0.4; r.mundo.updateMatrixWorld(true);
    this.cen = tj3.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.4), 0, Math.cos(0.4)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    // rutas de los camareros (pasillos comprobados en «km»)
    const P = { B: [-0.8, -4.6], n1: [-1.2, -1.6], T3: [-2.75, 0.2], n2: [-1.2, 1.3], n3: [1.3, 1.3], T4: [2.55, -0.2], n4: [1.2, -1.6], n5: [-0.9, -2.2], T2: [1.5, -3.2], T1: [-1.75, -2.9] };
    this.ruta1 = polilinea(['B', 'n1', 'T3', 'n2', 'n3', 'T4', 'n4', 'T2', 'n4', 'n5', 'B'].map(k => P[k])); this.ruta2 = polilinea(['T4', 'n3', 'n2', 'T3', 'n1', 'n5', 'T1', 'n5', 'n4', 'T4'].map(k => P[k]));
    this.rutaI = polilinea([[-0.8, 3.0], [1.3, 1.3], [1.2, -1.6], [-0.9, -2.2], [-1.2, -1.6], [-1.2, 1.3]]);
    const w = palabras, c = this.c = { caos: cue('caos'), la: cue('la'), cinco: cue('cinco'), y: cue('y'), los: cue('los'), hasta: cue('hasta'), tocas: cue('tocas'), carta: cue('carta'), pides: cue('pides'), pedido: cue('pedido', 2), cocina: cue('cocina'), sin: cue('sin'), el: cue('el', 3) };
    c.fin = w[w.length - 1].fin + 0.7; duracion = c.fin; c.calma = c.hasta + 1.2;
    this.cortes = [0, c.la - 0.08, c.cinco - 0.1, c.y - 0.08, c.los - 0.08, c.hasta - 0.08, c.tocas - 0.08, c.pedido - 0.2, c.cocina - 0.1, c.sin - 0.08, c.el - 0.08, c.fin - 0.3];
    efectos = [['hit', 0.02], ['buzz', 0.05], ['whoosh', c.la - 0.1], ['whoosh', c.cinco - 0.1], ['whoosh', c.y - 0.1], ['whoosh', c.los - 0.1], ['buzz', c.los + 0.3], ['riser', c.hasta - 0.6], ['hit', c.hasta],
      ...this.tjs.map((_, i) => ['tap', c.hasta + 0.35 + i * 0.22]), ['whoosh', c.tocas - 0.1], ['tap', c.tocas + 0.35], ['ding', c.carta], ['pop', c.pides + 0.1], ['ding', c.pedido + 0.2], ['ding', c.cocina + 0.1], ['whoosh', c.sin - 0.1], ['ding', c.el + 0.4]];
    this.musica = 'caos_calma'; this.volMusica = 0.5;
  },
  actualizar(t) {
    const c = this.c, k = this.camarero, k2 = this.k2, caos = t < c.calma;
    // gente: en el caos media sala con la mano levantada; luego tranquilos
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); g.cejas.forEach(ce => (ce.rotation.z = 0)); if (Math.sin(t * 1.3 + i * 2) > 0.3) g.hablar(t + i);
      if (caos && (i % 2 === 0 || g === this.c3)) { g.bD.hombro.rotation.set(-2.8, 0, -0.25 + Math.sin(t * 9 + i) * 0.06); g.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); }
      if (!caos) { g.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * -0.15)); } });
    if (caos) { const c5 = this.c5; c5.bD.hombro.rotation.set(-2.2, 0, -0.3); c5.bD.codo.rotation.x = -0.6; c5.bD.mano.rotation.z = Math.sin(t * 14) * 0.5; }
    this.c8.forEach((g, i) => { if (caos) { g.bD.hombro.rotation.set(-1.0, 0, 0); g.bD.codo.rotation.x = -1.1; g.cabeza.rotation.x = 0.35; g.boca.scale.set(1.0, 0.15, 0.5); } }); this.cartas.forEach(b => (b.visible = caos));
    // camareros: corren a lo loco; luego andan tranquilos
    const vel = caos ? 0.16 : 0.05; const [x1, z1] = this.ruta1.at((t * vel) % 1), [x1b, z1b] = this.ruta1.at((t * vel + 0.003) % 1); k.reset(); k.g.position.set(x1, 0, z1); k.g.rotation.y = Math.atan2(x1b - x1, z1b - z1); k.andar(t * (caos ? 3.4 : 1.6), caos ? 1.3 : 0.8);
    k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, caos ? Math.sin(t * 20) * 0.08 : 0);
    k.cejas.forEach((ce, q) => (ce.rotation.z = caos ? (q ? -1 : 1) * 0.45 : (q ? 1 : -1) * -0.15)); if (!caos) k.boca.scale.set(0.6, 0.6, 0.5);
    this.gotas.forEach((g, i) => { const f = (t * 1.6 + i / 5) % 1; g.visible = caos; g.position.set((i - 2) * 0.09, 0.15 - f * 0.4, 0.17 + (i % 2) * 0.04); });
    k.g.updateMatrixWorld(true); const hk = k.cabeza.getWorldPosition(new THREE.Vector3()); this.vapor.forEach((v, i) => { const f = (t * 1.2 + i / 6) % 1; v.visible = caos && t > c.los - 0.1; v.position.set(hk.x + Math.sin(i * 2 + t * 3) * 0.08, hk.y + 0.25 + f * 0.6, hk.z); v.scale.setScalar(0.6 + f); v.material.opacity = 0.5 * (1 - f); });
    const [x2, z2] = this.ruta2.at((t * vel * 1.1) % 1), [x2b, z2b] = this.ruta2.at((t * vel * 1.1 + 0.003) % 1); k2.reset(); k2.g.position.set(x2, 0, z2); k2.g.rotation.y = Math.atan2(x2b - x2, z2b - z2); k2.andar(t * (caos ? 3.4 : 1.6), caos ? 1.3 : 0.8); k2.g.visible = t < c.el - 0.1; if (t > c.el - 0.1) k.g.visible = false; else k.g.visible = true; k2.bD.hombro.rotation.set(caos ? -1.2 : -0.4, 0, 0);
    // el que pone las tarjetas: entra y recorre las mesas a cámara rápida
    const qi = clamp((t - c.hasta) / 1.9); this.inst.g.visible = entre(t, c.hasta - 0.1, c.hasta + 2.1); const [xi, zi] = this.rutaI.at(qi), [xib, zib] = this.rutaI.at(Math.min(1, qi + 0.01)); this.inst.reset(); this.inst.g.position.set(xi, 0, zi); this.inst.g.rotation.y = Math.atan2(xib - xi, zib - zi); this.inst.andar(t * 4, 1.1); this.inst.bI.hombro.rotation.set(-0.9, 0, 0); this.inst.bI.codo.rotation.x = -0.9;
    this.tjs.forEach((tj, i) => { const a = c.hasta + 0.35 + i * 0.22; const s = rebote(clamp((t - a) / 0.3)); tj.visible = t > a; tj.scale.setScalar(0.3 * Math.max(0.01, s)); });
    // dueño en la barra: agobiado y luego satisfecho
    const du = this.dueno; du.reset(); du.g.position.set(-1.5, 0, -4.15); du.g.rotation.y = 0.3; du.respirar(t, 3); if (caos) { du.bD.hombro.rotation.set(-2.4, 0, 0.4); du.bI.hombro.rotation.set(-2.4, 0, -0.4); du.bD.codo.rotation.x = du.bI.codo.rotation.x = -1.6; du.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.4)); }
    else { du.bD.hombro.rotation.set(-0.9, 0, -0.5); du.bI.hombro.rotation.set(-0.9, 0, 0.5); du.bD.codo.rotation.x = du.bI.codo.rotation.x = -1.7; du.boca.scale.set(1.5, 0.4, 0.5); du.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * -0.2)); }
    // el toque: tocas, ves la carta, pides
    const toca = entre(t, c.tocas - 0.1, c.pedido - 0.15); this.mv.visible = toca; const tT = c.tocas + 0.35;
    if (toca) { const q = prog(t, c.tocas - 0.08, tT); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
      this.mv.userData.pantalla(t > c.carta - 0.05 ? 'cartaDesayuno' : 'bloqueo', t > c.carta - 0.05 ? { mesa: 3, titulo: 'La Taberna', sub: 'carta', items: [['Caña', '2,00 €', ['#f2c94c', '#c88a1a']], ['Croquetas', '7,00 €', ['#e0a24a', '#b9481f']], ['Bravas', '5,50 €', ['#e8c27a', '#c9361f']], ['Tinto de verano', '2,50 €', ['#c0392b', '#7a1f2b']]], sel: t > c.pides ? 2 : 0, totales: ['', '2,00', '4,00'], enviado: t > c.pides + 0.3 } : { hora: '14:05', dia: 'sábado' }); }
    this.on.userData.actualizar(t, toca && t > tT - 0.05 && t < tT + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    const llega = t > c.pedido - 0.2; this.pantBarra.userData.pintar('barra', llega ? { nuevo: true, mesa: 3, detalle: '2 × Caña' } : {}); this.pantCoc.userData.pintar('cocina', t > c.cocina - 0.15 ? { nuevo: true, mesa: 3, detalle: '1 × Croquetas' } : {});
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const arriba = (cx, cz, h, f = 50, g = 0) => { cam.position.set(cx + Math.sin(g) * h * 0.3, h, cz + Math.cos(g) * h * 0.3); cam.lookAt(cx, 0, cz); fov = f; };
    const caraDe = g => { g.g.updateMatrixWorld(true); return g.cabeza.getWorldPosition(new THREE.Vector3()); };
    switch (n) {
      case 0: arriba(-0.3, -1.4, 8.5 - d * 0.8, 50, d * 0.15); break;
      case 1: { const h = caraDe(this.c3); const fr = this.c3.g.getWorldDirection(new THREE.Vector3()); pon(h.x + fr.x * 1.2 + 0.25, h.y + 0.2, h.z + fr.z * 1.2, h.x, h.y + 0.25, h.z, 46); break; }
      case 2: { const h = caraDe(this.c5); const fr = this.c5.g.getWorldDirection(new THREE.Vector3()); pon(h.x + fr.x * 1.2 - 0.25, h.y + 0.2, h.z + fr.z * 1.2, h.x, h.y + 0.2, h.z, 46); break; }
      case 3: { const m = this.mesasN[8]; pon(m.x - 1.7, 1.45, m.z + 0.1, m.x, 1.1, m.z, 50); break; }
      case 4: { const h = caraDe(k); const fr = k.g.getWorldDirection(new THREE.Vector3()); pon(h.x + fr.x * 1.3, h.y + 0.1, h.z + fr.z * 1.3, h.x, h.y + 0.05, h.z, 46); break; }
      case 5: arriba(0, -1.2, 10 + d * 0.4, 52); break;
      case 6: { const q = this.cen; pon(q.x + 0.6, q.y + 0.38, q.z + 0.5, q.x, q.y, q.z, 44); break; }
      case 7: pon(-3.0, 1.7, -3.9, -4.7, 1.6, -5.25, 40); break;
      case 8: pon(2.4, 2.2, -4.9, 2.8, 2.55, -6.45, 44); break;
      case 9: arriba(0, -1.2, 9.5, 50, -0.2 + d * 0.1); break;
      case 10: { const h = caraDe(this.dueno); const fr = this.dueno.g.getWorldDirection(new THREE.Vector3()); pon(h.x + fr.x * 1.75 + 0.2, h.y + 0.1, h.z + fr.z * 1.75, h.x, h.y - 0.25, h.z, 48); break; }
      case 11: arriba(0, -1.2, 10, 50); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [k, k2, this.inst, this.dueno, ...this.gente]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.02, c.hasta]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    if (t < c.hasta) temblor = Math.max(temblor, 2.5); return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, caos = t < c.calma; velos();
    const tinte = caos ? 1 : 1 - clamp((t - c.calma) / 0.6); if (t < c.calma + 0.6) { C.save(); C.globalCompositeOperation = 'multiply'; C.fillStyle = `rgba(255,${Math.round(120 + 135 * (1 - tinte))},${Math.round(120 + 135 * (1 - tinte))},${0.5 * tinte})`; C.fillRect(0, 0, W, H); C.restore(); }
    // bocadillos de gritos sobre la gente que levanta la mano
    if (t < c.hasta) { const gritos = ['¡JEFE!', '¡OIGA!', '¡LA CUENTA!', '¡CAMARERO!', '¡PSST!', '¡AQUÍ!']; this.gente.forEach((g, i) => { if (i % 2 && g !== this.c3) return; const f = (t * 1.4 + i * 0.37) % 1; if (f > 0.8) return; g.g.updateMatrixWorld(true); const [x, y, vis] = proyectar(g.cabeza.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.45, 0))); if (!vis || x < 60 || x > W - 60 || y < 330 || y > H - 380) return;
      C.save(); C.translate(x, y); C.scale(0.8 + f * 0.4, 0.8 + f * 0.4); C.font = `900 34px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = gritos[i % gritos.length]; const w2 = C.measureText(l).width + 30; C.fillStyle = '#fff'; rr(C, -w2 / 2, -26, w2, 52, 26); C.fill(); C.fillStyle = '#c8102e'; C.fillText(l, 0, 2); C.restore(); }); }
    // marcador de espera
    const esp = t < c.sin - 0.08 ? 18 : Math.round(lerp(18, 2, ease(clamp((t - c.sin + 0.08) / 0.7)))); { const k = entra(t, -0.45); C.save(); C.translate(W / 2, 230); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 72px Inter, ${FUENTE}`; const l = `ESPERA: ${esp} MIN ${esp > 5 ? '😤' : '😎'}`; const w2 = C.measureText(l).width + 60;
      C.fillStyle = esp > 5 ? 'rgba(214,40,57,0.95)' : 'rgba(22,163,74,0.95)'; rr(C, -w2 / 2, -54, w2, 108, 22); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 4); C.restore(); }
    // etiquetas de mesa
    const etq = (n, txt, a, b) => { if (!entre(t, a, b)) return; const m = this.mesasN[n]; etiquetaPlano(txt, new THREE.Vector3(m.x, 1.95, m.z), entra(t, a), 'rojo'); };
    etq(3, 'MESA 3 · 10 min', c.la - 0.05, c.cinco - 0.1); etq(5, 'MESA 5 · la cuenta', c.cinco - 0.08, c.y - 0.08); etq(8, 'MESA 8 · sin pedir', c.y - 0.06, c.los - 0.08);
    // pasos del toque
    const pasos = [['1', 'TOCAS', c.tocas - 0.05], ['2', 'VES LA CARTA', c.carta - 0.05], ['3', 'PIDES', c.pides - 0.05]]; if (entre(t, c.tocas - 0.08, c.pedido - 0.2)) pasos.forEach(([nn, txt, a], i) => { const k = entra(t, a); if (k <= 0) return; C.save(); C.translate(W / 2, 420 + i * 96); C.scale(k, k); C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 130;
      C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -40, w2, 80, 16); C.fill(); C.fillStyle = '#16a34a'; C.beginPath(); C.arc(-w2 / 2 + 44, 0, 28, 0, 7); C.fill(); C.fillStyle = '#fff'; C.textAlign = 'center'; C.fillText(nn, -w2 / 2 + 44, 2); C.fillStyle = '#111'; C.textAlign = 'left'; C.fillText(txt, -w2 / 2 + 88, 2); C.restore(); });
    if (t > c.el + 0.5 && t < c.fin - 0.3) { const k = entra(t, c.el + 0.5); C.save(); C.translate(W / 2, 1150); C.scale(k, k); C.font = `900 56px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; ['¿Tu bar es el de antes', 'o el de después? 👇'].forEach((l, i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = i ? '#ffd34d' : 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, i * 84 - 40, w2, 80, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 84 + 3); }); C.restore(); }
  },
};

// ---------- «EL BAR DE PACO»: 40 años, hoy no vino nadie; el nieto pone una tarjeta en cada mesa; un mes después, lleno ----------
V['paco'] = { ...comunCapa, estilo: 'paco',
  async montar() {
    ['nadie', 'abuelo', 'cierres', 'listo', 'viejos', 'pueblo', 'solos'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#4a3a30'); hemi.intensity = 1.6;
    const sol = this.sol = new THREE.DirectionalLight('#ffe8cc', 1.8); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.08;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    this.luces = []; r.mundo.traverse(o => { if (o.isPointLight) this.luces.push([o, o.intensity]); }); r.mundo.updateMatrixWorld(true); this.altos = []; { const bx = new THREE.Box3(); for (const ch of r.mundo.children) { bx.setFromObject(ch); if (bx.min.y > 2.3) this.altos.push(ch); } }
    // sillas subidas a las mesas
    this.sillas = []; for (const ch of r.mundo.children) for (const m of r.mesas) for (const s of [-1, 1]) if (Math.abs(ch.position.x - m.x) < 0.01 && Math.abs(ch.position.z - (m.z + s * 0.78)) < 0.01) this.sillas.push({ o: ch, m, s, y0: ch.position.y, z0: ch.position.z, r0: ch.rotation.y });
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.camarero.g.visible = false; this.cocinero.g.visible = false;
    const M0 = r.mesas[0]; [0, 1].forEach(a => { const q = muneco({ camisa: ['#d6567a', '#5aa55e'][a], pantalon: '#2f3a56', pelo: ['#d9a441', '#111'][a], peinado: ['largo', 'corto'][a], piel: ['#f5cfac', '#c98d63'][a] }); q.sentar(); q.g.position.set(M0.x, 0, M0.z + (a ? 0.72 : -0.72)); q.g.rotation.y = a ? Math.PI : 0; r.mundo.add(q.g); this.gente.push(q); });
    // Paco y su nieto
    const pa = this.paco = muneco({ camisa: '#ffffff', pantalon: '#2a2a32', pelo: '#e0e0e0', peinado: 'calvo', piel: '#e9b48c', delantal: '#1d1b22' }); bigote(pa, '#f0f0f0').scale.set(1.5, 1.6, 1.2); gafas(pa); r.mundo.add(pa.g);
    const ni = this.nieto = muneco({ camisa: '#3f7dfb', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); r.mundo.add(ni.g);
    this.caja = caja(0.35, 0.22, 0.25, '#c9a66b', 0.02); ni.bI.mano.add(this.caja); this.caja.position.set(0, -0.12, 0.12);
    this.vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.12, 16), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.55, roughness: 0.05 })); pa.bI.mano.add(this.vaso); this.vaso.position.set(0, -0.08, 0.06);
    this.trapo = caja(0.14, 0.03, 0.12, '#e8e0c8', 0.01); pa.bD.mano.add(this.trapo); this.trapo.position.set(0, -0.08, 0.05);
    this.canas = [0, 1, 2, 3].map(i => { const k = cana(); (i < 2 ? pa.bD.mano : pa.bI.mano).add(k); k.position.set((i % 2 ? 0.05 : -0.05), -0.08, 0.06); return k; });
    this.gotas = Array.from({ length: 4 }, () => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: '#9fdcff', roughness: 0.05, transparent: true, opacity: 0.9 })); g.scale.y = 1.4; pa.cabeza.add(g); return g; });
    // cartel «SE TRASPASA» en la pared de la entrada
    const tc = texK(512, 340, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8102e'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.fillStyle = '#c8102e'; x.font = '900 92px Inter, Arial'; x.textAlign = 'center'; x.fillText('SE', w / 2, 120); x.fillText('TRASPASA', w / 2, 220); x.fillStyle = '#333'; x.font = '700 36px Inter, Arial'; x.fillText('Tel. 600 000 000', w / 2, 295); });
    this.cartel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.53), new THREE.MeshStandardMaterial({ map: tc, roughness: 0.6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tc, emissiveIntensity: 0.45 })); this.cartel.position.set(1.6, 1.55, 3.96); this.cartel.rotation.y = Math.PI; r.mundo.add(this.cartel);
    // tarjetas en todas las mesas
    this.tjs = r.mesas.map(m => { const tj = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(m.x + 0.3, 0.79, m.z); tj.rotation.y = Math.PI / 2; tj.visible = false; r.mundo.add(tj); return tj; });
    const tj0 = this.tjs[3]; r.mundo.updateMatrixWorld(true); this.cen = tj0.userData.centro().clone(); this.nrm = new THREE.Vector3(1, 0, 0); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    const w = palabras, L = []; w.forEach(x => { const u = L[L.length - 1]; if (!u || u.q !== x.q || x.t - u.fin > 0.35) L.push({ q: x.q, t: x.t, fin: x.fin }); else u.fin = x.fin; }); this.L = L;
    const c = this.c = { y: cue('y'), abuelo: cue('abuelo'), quien: cue('quien'), los: cue('los'), tu: cue('tu'), dani: cue('dani'), pero: cue('pero'), nadie: cue('nadie', 2), han: cue('han') };
    c.mes = c.tu + 1.85; c.lleno = c.mes + 0.9; c.arranca = cue('solos') + 0.55; c.fin = c.arranca + 1.8; duracion = c.fin;
    this.cortes = [0, c.y - 0.05, c.abuelo - 0.1, c.quien - 0.06, c.los - 0.06, c.tu - 0.06, c.mes, c.lleno, c.dani - 0.06, c.nadie - 0.06, c.arranca - 0.1];
    efectos = [['tick', 0.4], ['tick', 1.4], ['tick', 2.4], ['whoosh', c.abuelo - 0.15], ['hit', c.abuelo], ...this.tjs.map((_, i) => ['tap', c.tu + 0.3 + i * 0.22]), ['whoosh', c.mes - 0.05], ['ding', c.lleno + 0.2], ['tap', c.lleno + 0.5], ['ding', c.lleno + 0.7], ['clink', c.dani + 0.1], ['pop', c.nadie + 0.2], ['hit', c.arranca], ['whoosh', c.arranca + 0.05], ['ding', c.arranca + 0.4]];
    this.musica = 'paco_bar'; this.volMusica = 0.5;
  },
  actualizar(t) {
    const c = this.c, pa = this.paco, ni = this.nieto, despues = t >= c.mes;
    const habla = q => palabras.some(w => w.q === q && t >= w.t && t < w.fin + 0.04);
    // luz: gris y triste antes; cálida y luminosa después
    hemi.intensity = despues ? 1.8 : 0.9; this.sol.intensity = despues ? 2.1 : 0.7; this.sol.color.set(despues ? '#ffe2b0' : '#b8c6d8'); this.luces.forEach(([l, i0]) => (l.intensity = despues ? i0 : i0 * 0.25));
    // sillas: subidas en las mesas hasta que el nieto las baja
    this.sillas.forEach((s, i) => { const baja = prog(t, c.tu + 0.2 + (i % 6) * 0.2, c.tu + 0.5 + (i % 6) * 0.2); const arriba = 1 - baja; s.o.position.y = s.y0 + arriba * 1.72; s.o.position.z = lerp(s.z0, s.m.z + s.s * 0.25, arriba); s.o.rotation.x = arriba * Math.PI; });
    // gente solo después
    this.gente.forEach((g, i) => { g.g.visible = despues; g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.1) g.hablar(t + i); g.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * -0.15)); });
    this.tjs.forEach((tj, i) => { const a = c.tu + 0.3 + i * 0.22; const s = rebote(clamp((t - a) / 0.3)); tj.visible = t > a; tj.scale.setScalar(0.3 * Math.max(0.01, s)); });
    // Paco
    pa.reset(); pa.cejas.forEach(ce => (ce.rotation.z = 0)); this.vaso.visible = this.trapo.visible = t < c.y; this.canas.forEach(k => (k.visible = false)); this.gotas.forEach(g => (g.visible = false));
    if (false) { pa.g.position.set(-3.2, 0, -5.95); pa.g.rotation.y = 0; pa.respirar(t, 1); pa.bD.hombro.rotation.set(-1.1, 0, 0.2); pa.bD.codo.rotation.x = -1.2 + Math.sin(t * 5) * 0.2; pa.bI.hombro.rotation.set(-1.1, 0, -0.2); pa.bI.codo.rotation.x = -1.3; pa.cabeza.rotation.x = 0.25; pa.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); }
    else if (t < c.mes) { pa.g.position.set(2.15, 0, 3.3); pa.respirar(t, 1); pa.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3));
      if (t < c.y) { pa.g.rotation.y = -0.5; pa.bD.hombro.rotation.set(-2.2, 0, 0.1); pa.bD.codo.rotation.x = -0.4; pa.bD.mano.rotation.z = Math.sin(t * 30) * 0.08; }
      else if (t < c.abuelo) { pa.g.rotation.y = Math.atan2(0.4 - 2.15, 2.0 - 3.3); pa.cabeza.rotation.x = 0.2; pa.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.4)); }
      else { pa.g.rotation.y = Math.atan2(1.1 - 2.15, 2.5 - 3.3); if (t > c.quien - 0.1) { pa.bD.hombro.rotation.set(-0.45, 0, -0.75); pa.bI.hombro.rotation.set(-0.45, 0, 0.75); pa.bD.codo.rotation.x = pa.bI.codo.rotation.x = -1.5; pa.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.5)); }
        if (t > c.tu - 0.1) { pa.g.rotation.y = Math.atan2(0 - 2.15, 0 - 3.3); pa.cabeza.rotation.y = 0.4; pa.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.25)); } } }
    else if (t < c.arranca - 0.1) { const q = (t - c.lleno) * 0.35; const [x, z] = [lerp(-1.0, 1.4, 0.5 + 0.5 * Math.sin(q * 6)), lerp(-2.0, -1.4, 0.5 + 0.5 * Math.cos(q * 6))]; pa.g.position.set(x, 0, z); pa.g.rotation.y = Math.cos(q * 6) > 0 ? Math.PI / 2 : -Math.PI / 2; pa.andar(t * 2.6, 0.9);
      this.canas.forEach(k => (k.visible = true)); pa.bD.hombro.rotation.set(-1.4, 0, 0.3); pa.bI.hombro.rotation.set(-1.4, 0, -0.3); pa.bD.codo.rotation.x = pa.bI.codo.rotation.x = -0.5; pa.boca.scale.set(1.5, 0.5, 0.5); pa.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.3));
      this.gotas.forEach((g, i) => { const f = (t * 1.6 + i / 4) % 1; g.visible = true; g.position.set((i - 1.5) * 0.1, 0.15 - f * 0.4, 0.17); }); if (t > c.dani - 0.1) { pa.g.position.set(-0.3, 0, -1.9); pa.g.rotation.y = 0.3; } }
    else { pa.g.position.set(2.15, 0, 3.3); const q = prog(t, c.arranca - 0.1, c.arranca + 0.25); pa.g.rotation.y = lerp(-0.5, Math.atan2(0.3 - 2.15, 2.4 - 3.3), prog(t, c.arranca + 0.35, c.arranca + 0.7)); pa.bD.hombro.rotation.set(lerp(-2.3, -0.4, q), 0, 0.3); pa.boca.scale.set(1.6, 0.4, 0.5); pa.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? 1 : -1) * -0.2)); }
    if (habla('p')) pa.hablar(t, 0.8);
    // cartel: colgado, y al final arrancado
    { const q = prog(t, c.arranca - 0.1, c.arranca + 0.25); this.cartel.position.set(1.6 + q * 0.4, 1.55 - q * 1.3, 3.96 - q * 0.5); this.cartel.rotation.set(q * 1.2, Math.PI, q * 2.5); this.cartel.visible = true; }
    // nieto
    ni.reset(); ni.cejas.forEach(ce => (ce.rotation.z = 0)); ni.g.visible = t > c.abuelo - 0.4; this.caja.visible = t < c.mes;
    if (t < c.tu) { const q = clamp((t - c.abuelo + 0.4) / 0.7); ni.g.position.set(lerp(-1.5, 1.1, q), 0, 2.5); ni.g.rotation.y = q < 1 ? -Math.PI / 2 : -Math.PI * 0.6 + Math.PI; ni.g.rotation.y = q < 1 ? Math.PI / 2 : Math.atan2(2.15 - 1.1, 3.3 - 2.5); if (q < 1) ni.andar(t * 3, 1.1); else ni.respirar(t, 2);
      if (entre(t, c.abuelo, c.abuelo + 1.0)) { ni.bD.hombro.rotation.set(-2.6, 0, -0.2); ni.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.3)); } if (t > c.los) ni.boca.scale.set(1.4, 0.4, 0.5); }
    else if (t < c.mes) { const q = clamp((t - c.tu) / (c.mes - c.tu)); const pts = [[1.1, 2.5], [2.55, -0.2], [1.2, -1.6], [-1.75, -2.9], [-2.75, 0.2], [-1.2, 1.3]]; const k = q * (pts.length - 1), i0 = Math.min(pts.length - 2, Math.floor(k)), f = k - i0; const x = lerp(pts[i0][0], pts[i0 + 1][0], f), z = lerp(pts[i0][1], pts[i0 + 1][1], f); ni.g.position.set(x, 0, z); ni.g.rotation.y = Math.atan2(pts[i0 + 1][0] - pts[i0][0], pts[i0 + 1][1] - pts[i0][1]); ni.andar(t * 4, 1.1); ni.bI.hombro.rotation.set(-0.9, 0, 0); ni.bI.codo.rotation.x = -0.9; }
    else { ni.g.position.set(0.9, 0, -2.6); ni.g.rotation.y = -0.4; ni.respirar(t, 2); ni.bD.hombro.rotation.set(-0.3, 0, 0.3); if (t > c.nadie - 0.1) { ni.cejas[1].rotation.z = 0.3; ni.boca.scale.set(1.5, 0.4, 0.5); ni.cabeza.rotation.z = 0.12; } }
    if (habla('n')) ni.hablar(t, 0.9);
    // un cliente pide con la tarjeta (después)
    const toca = entre(t, c.lleno - 0.05, c.dani - 0.1); this.mv.visible = toca; const tT = c.lleno + 0.5;
    if (toca) { const q = prog(t, c.lleno, tT); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t > tT + 0.1 ? 'cartaDesayuno' : 'bloqueo', t > tT + 0.1 ? { mesa: 4, titulo: 'Bar Paco', sub: 'desde 1985', items: [['Caña', '1,80 €', ['#f2c94c', '#c88a1a']], ['Bravas', '5,00 €', ['#e8c27a', '#c9361f']], ['Croquetas', '6,50 €', ['#e0a24a', '#b9481f']], ['Tinto de verano', '2,20 €', ['#c0392b', '#7a1f2b']]], sel: 2, totales: ['', '1,80', '6,80'], enviado: t > tT + 0.35 } : { hora: '14:10', dia: 'sábado' }); }
    this.on.userData.actualizar(t, toca && t > tT - 0.05 && t < tT + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    this.pantBarra.userData.pintar('barra', despues ? { nuevo: true, mesa: 2 + Math.floor(t * 2) % 5, detalle: ['3 × Caña', '1 × Bravas', '2 × Croquetas', '4 × Caña', '1 × Tinto'][Math.floor(t * 2) % 5] } : {});
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 44; cam.up.set(0, 1, 0); this.altos.forEach(o => (o.visible = !(n === 5 || n === 6)));
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); }; const frente = (m, dd, dx = 0, dy = 0, f = 44) => { const h = cara(m), fr = m.g.getWorldDirection(new THREE.Vector3()); pon(h.x + fr.x * dd + dx, h.y + dy, h.z + fr.z * dd, h.x, h.y - 0.05, h.z, f); };
    switch (n) {
      case 0: pon(1.6, 1.52, 2.0 + d * 0.2, 1.6, 1.5, 3.96, 44); break;
      case 1: frente(pa, 1.35, -0.15, 0.05, 44); break;
      case 2: pon(1.2, 1.7, 0.2, 1.4, 1.2, 3.0, 52); break;
      case 3: { const hp = cara(pa), hn = cara(ni); const dir = hp.clone().sub(hn).normalize(); pon(hn.x - dir.x * 1.0 + dir.z * 0.6, hn.y + 0.2, hn.z - dir.z * 1.0 - dir.x * 0.6, hp.x, hp.y - 0.05, hp.z, 40); break; }
      case 4: { const hp = cara(pa), hn = cara(ni); const dir = hn.clone().sub(hp).normalize(); pon(hp.x - dir.x * 0.85 - dir.z * 0.4, hp.y + 0.15, hp.z - dir.z * 0.85 + dir.x * 0.4, hn.x, hn.y, hn.z, 40); break; }
      case 5: case 6: { const pn = ni.g.position; pon(pn.x * 0.6, 5.2, pn.z * 0.6 + 3.0, pn.x * 0.8, 0.6, pn.z * 0.8 - 0.4, 50); break; }
      case 7: { const q = this.cen; pon(q.x + 0.55, q.y + 0.35, q.z + 0.55, q.x, q.y, q.z, 44); if (d > 0.9) pon(-3.0, 1.7, -3.9, -4.7, 1.6, -5.25, 40); break; }
      case 8: frente(pa, 1.5, 0.2, 0.05, 48); break;
      case 9: frente(ni, 1.2, 0.1, 0.05, 44); break;
      case 10: pon(0.2, 1.55, 2.0, 1.85, 1.3, 3.5, 54); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [pa, ni, ...this.gente]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [c.abuelo, c.mes, c.arranca]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 10); zoom = Math.max(zoom, 1 + 0.06 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, antes = t < c.mes; velos();
    if (antes) { C.save(); C.globalCompositeOperation = 'saturation'; C.fillStyle = 'rgba(128,128,128,0.45)'; C.fillRect(0, 0, W, H); C.restore(); C.save(); C.strokeStyle = 'rgba(200,220,255,0.18)'; C.lineWidth = 2; const R = azar(Math.floor(t * 30)); for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H; C.beginPath(); C.moveTo(x, y); C.lineTo(x - 18, y + 60); C.stroke(); } C.restore(); }
    const pills = (lineas, Y, k, tam = 80) => { if (k <= 0) return; C.save(); C.translate(W / 2, Y); C.scale(k, k); C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; lineas.forEach(([l, col], i) => { const y = i * (tam + 26), w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, y - tam * 0.64, w2, tam * 1.28, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, y + 3); }); C.restore(); };
    if (t < c.y) pills([['40 AÑOS.', 'rgba(255,255,255,0.95)'], ['0 CLIENTES.', '#ffd34d']], 230, entra(t, -0.45), 70);
    if (entre(t, c.mes, c.lleno + 0.1)) { C.fillStyle = `rgba(0,0,0,${0.7 * (1 - prog(t, c.lleno - 0.3, c.lleno + 0.1))})`; C.fillRect(0, 0, W, H); C.save(); C.globalAlpha = 1 - prog(t, c.lleno - 0.2, c.lleno + 0.1); C.textAlign = 'center'; C.fillStyle = '#fff'; C.font = `900 96px Inter, ${FUENTE}`; C.fillText('UN MES DESPUÉS', W / 2, H / 2); C.restore(); }
    if (t > c.arranca + 0.3) pills([['¿Tu bar de toda la vida', 'rgba(255,255,255,0.95)'], ['sigue abierto? 👇', '#ffd34d']], 300, entra(t, c.arranca + 0.3), 58);
  },
};

// ---------- «VIERNES, 14:59»: una despedida de 20 pide desde la mesa justo antes de cerrar la cocina… y la novia es la hija del cocinero ----------
V['viernes'] = { ...comunCapa, estilo: 'viernes',
  async montar() {
    ['veinte', 'leche', 'sinvergüenzas', 'desgraciada', 'papá', 'princesa'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.7;
    const sol = new THREE.DirectionalLight('#ffe8cc', 2.0); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'clasico' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false;
    const p = poblar(r.mundo, r.mesas); Object.assign(this, p); this.gente.forEach(g => (g.g.visible = false)); this.camarero.g.visible = false;
    // mesa larga de la despedida en el centro (fuera la mesa 0 y sus sillas)
    const M0 = r.mesas[0]; for (const ch of r.mundo.children) if (Math.abs(ch.position.x - M0.x) < 0.01 && Math.abs(ch.position.z - M0.z) < 0.8) ch.visible = false;
    const mesa = new THREE.Group(); mesa.add(enK(caja(3.4, 0.06, 0.95, '#fbf6ee', 0.01), 0, 0.76, 0)); [-1.5, 1.5].forEach(x => [-0.35, 0.35].forEach(z => mesa.add(enK(caja(0.06, 0.74, 0.06, '#6b3a22', 0.01), x, 0.37, z)))); mesa.position.set(0, 0, -0.35); r.mundo.add(mesa); mesa.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    const camisas = ['#ff4d8d', '#7c3aed', '#22b8cf', '#ffb020', '#3fa34d', '#e85d4a', '#3f7dfb', '#d6567a'], pelos = ['#2a1a12', '#d9a441', '#7a3d1d', '#111111'];
    this.chicas = []; let k = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const m = muneco({ camisa: camisas[k % 8], pantalon: '#24324a', pelo: pelos[k % 4], peinado: k % 3 ? 'largo' : 'mono', piel: ['#f5cfac', '#e9b48c', '#c98d63', '#f0c29a'][k % 4] }); m.sentar();
      m.g.position.set(-1.2 + i * 0.75, 0, -0.35 + s * 0.72); m.g.rotation.y = s > 0 ? Math.PI : 0; r.mundo.add(m.g);
      const dia = new THREE.Group(); if (k % 2) [-1, 1].forEach(q => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 10), matJ('#e0263a', 0.5)); c.position.set(0.1 * q, 0.25, 0); c.rotation.z = -0.3 * q; dia.add(c); });
      else { const h = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), matJ('#ff4d8d', 0.5)); h.scale.set(1.2, 1, 0.6); h.position.set(0, 0.3, 0); dia.add(h); } m.cabeza.add(dia); this.chicas.push(m); k++; }
    // la novia en la cabecera: vestido blanco, velo, banda y gafas de sol
    const nv = this.novia = muneco({ camisa: '#ffffff', pantalon: '#ffffff', pelo: '#3a2418', peinado: 'largo', piel: '#f2c49b' }); nv.sentar(); nv.g.position.set(1.95, 0, -0.35); nv.g.rotation.y = -Math.PI / 2; r.mundo.add(nv.g);
    const velo = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide })); velo.position.set(0, 0.05, -0.12); nv.cabeza.add(velo);
    const banda = caja(0.06, 0.6, 0.02, '#e0263a', 0.01); banda.position.set(0, 0.05, 0.2); banda.rotation.z = 0.6; nv.raiz.add(banda);
    const gaf = this.gafasSol = new THREE.Group(); [-1, 1].forEach(q => gaf.add(enK(caja(0.11, 0.07, 0.02, '#111111', 0.01), 0.075 * q, 0.03, 0.21))); gaf.add(enK(caja(0.06, 0.015, 0.02, '#111111', 0.005), 0, 0.045, 0.21)); nv.cabeza.add(gaf);
    // tarjeta, móvil, platos voladores
    const tj = this.tjV = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(-0.85, 0.79, -0.55); tj.rotation.y = 0.3; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.3), 0, Math.cos(0.3)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    this.platos = Array.from({ length: 10 }, (_, i) => { const b = bravas(); b.scale.setScalar(1.1); r.mundo.add(b); return b; });
    // cocinero: sartén y llamas
    const kc = this.cocinero; const sarten = this.sarten = new THREE.Group(); sarten.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.05, 24), matJ('#26262b', 0.4)), 0, 0, 0)); sarten.add(enK(caja(0.04, 0.025, 0.3, '#1a1a1e', 0.01), 0, 0.01, -0.28));
    this.trozos = Array.from({ length: 6 }, (_, i) => { const q = caja(0.05, 0.04, 0.05, i % 2 ? '#e7a64a' : '#c9861f', 0.012); sarten.add(q); return q; }); sarten.position.set(0, -0.1, 0.32); kc.bD.mano.add(sarten);
    this.llamas = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.05 + (i % 3) * 0.02, 0.3, 10), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb020' : '#ff5a1f', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false })); r.mundo.add(m); return m; });
    this.fuegoLuz = new THREE.PointLight('#ff7a1a', 0, 4, 1.5); this.fuegoLuz.position.set(2.5, 1.5, -8.0); scene.add(this.fuegoLuz);
    this.platoK = bravas(); this.platoK.scale.setScalar(1.2); kc.bD.mano.add(this.platoK); this.platoK.position.set(0, -0.08, 0.1);
    const w = palabras, c = this.c = { veinte: cue('veinte'), ya: cue('ya'), me: cue('me'), y: cue('y'), hola: cue('hola'), quereis: cue('quereis') };
    c.frenesi = c.y - 3.3; c.fin = w[w.length - 1].fin + 1.6; duracion = c.fin;
    this.cortes = [0, c.ya - 0.08, c.me - 0.08, c.frenesi, c.frenesi + 0.8, c.frenesi + 1.6, c.frenesi + 2.5, c.y - 0.08, c.hola - 0.3, c.hola + 0.85, c.quereis + 0.9, c.fin - 0.3];
    efectos = [['hit', 0.02], ['buzz', 0.05], ['pop', 0.15], ['pop', 0.3], ['pop', 0.45], ['pop', 0.6], ['whoosh', c.ya - 0.1], ['tap', c.ya + 0.2], ['ding', c.ya + 0.4], ['whoosh', c.me - 0.1], ['riser', c.frenesi - 0.4], ['hit', c.frenesi], ['fuego', c.frenesi + 0.05], ['fuego', c.frenesi + 0.9],
      ['tick', c.frenesi + 0.5], ['tick', c.frenesi + 1.0], ['tick', c.frenesi + 1.5], ['whoosh', c.frenesi + 1.6], ...[0, 1, 2, 3, 4].map(i => ['clink', c.frenesi + 2.4 + i * 0.12]), ['hit', c.y - 0.05], ['hit', c.hola + 0.05], ['ding', c.quereis + 0.1], ['pop', c.quereis + 1.0], ['pop', c.quereis + 1.1]];
    this.musica = 'viernes_cocina'; this.volMusica = 0.55;
  },
  hora(t) { const c = this.c; const s = 14 * 3600 + 59 * 60 + Math.min(59, Math.floor(t / (c.quereis + 0.5) * 60)); return t >= c.quereis + 0.5 ? '15:00:00' : `14:59:${String(s % 60).padStart(2, '0')}`; },
  actualizar(t) {
    const c = this.c, kc = this.cocinero, nv = this.novia;
    const habla = q => palabras.some(w => w.q === q && t >= w.t && t < w.fin + 0.04);
    // chicas: fiesta (brazos arriba, hablan)
    this.chicas.forEach((m, i) => { m.reset(); m.sentar(); m.respirar(t, i); if (Math.sin(t * 2 + i) > 0) m.hablar(t + i, 0.8); const fiesta = t < c.y - 0.1 || t > c.quereis + 0.6; if (fiesta && i % 2 === 0) { m.bD.hombro.rotation.set(-2.6 + Math.sin(t * 6 + i) * 0.2, 0, -0.2); }
      if (t > c.hola - 0.3 && t < c.quereis + 0.6) { m.cabeza.rotation.y = (m.g.position.z > -0.35 ? -1 : 1) * 0.9; m.boca.scale.set(0.8, 0.9, 0.5); } });
    const am = this.chicas[1]; const toca = entre(t, c.ya - 0.1, c.me); this.mv.visible = toca; const tT = c.ya + 0.2;
    if (toca) { const q = prog(t, c.ya - 0.1, tT); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t > tT + 0.1 ? 'cartaDesayuno' : 'bloqueo', t > tT + 0.1 ? { mesa: 7, titulo: 'Casa Antonio', sub: 'menú del día', items: [['Croquetas ×20', '…', ['#e0a24a', '#b9481f']], ['Bravas ×20', '…', ['#e8c27a', '#c9361f']], ['Calamares ×20', '…', ['#e8c27a', '#b9822e']], ['Cañas ×20', '…', ['#f2c94c', '#c88a1a']]], sel: 4, totales: ['', '…', '…'], enviado: t > tT + 0.3 } : { hora: '14:59', dia: 'viernes' }); am.bD.hombro.rotation.set(-1.3, 0, 0.1); am.bD.codo.rotation.x = -0.4; }
    this.on.userData.actualizar(t, toca && t > tT - 0.05 && t < tT + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    // novia
    nv.reset(); nv.sentar(); nv.respirar(t, 3); nv.g.rotation.y = t > c.y - 0.1 ? Math.PI : -Math.PI / 2; nv.cejas.forEach(ce => (ce.rotation.z = 0)); const qg = prog(t, c.hola - 0.25, c.hola + 0.05); this.gafasSol.position.y = qg * 0.15; this.gafasSol.rotation.x = -qg * 0.6;
    if (t > c.hola - 0.3 && t < c.hola + 0.1) { nv.bD.hombro.rotation.set(-2.6, 0, -0.3); nv.bD.codo.rotation.x = -1.2; } if (t > c.hola) { nv.boca.scale.set(1.3, 0.4, 0.5); nv.cejas[1].rotation.z = -0.3; } if (habla('s') && t > c.hola - 0.1) nv.hablar(t, 0.7);
    // cocinero: en el pase, gritando, cocina, y sale a la mesa
    kc.reset(); kc.cejas.forEach(ce => { ce.rotation.z = 0; ce.position.y = 0.1; }); this.sarten.visible = false; this.platoK.visible = false;
    if (t < c.frenesi) { kc.g.position.set(2.8, 0, -6.85); kc.g.rotation.y = 0; kc.respirar(t, 4); kc.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.6)); if (t < c.ya) { kc.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.5)); kc.boca.scale.set(1.4, 1.0, 0.5); } if (t > c.me - 0.1) { kc.bD.hombro.rotation.set(-1.6, 0, 0.1); kc.bD.codo.rotation.x = -0.3 + Math.sin(t * 10) * 0.15; } }
    else if (t < c.y - 0.08) { kc.g.position.set(2.35, 0, -7.75); kc.g.rotation.y = Math.PI; this.sarten.visible = true; const s = Math.sin(t * 16); kc.bD.hombro.rotation.set(-1.0 + s * 0.35, 0, 0.1); kc.bD.codo.rotation.x = -0.7; kc.bI.hombro.rotation.set(-1.4, 0, -0.3 + Math.sin(t * 21) * 0.4); kc.raiz.rotation.z = Math.sin(t * 8) * 0.06; kc.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.6));
      this.trozos.forEach((q, i) => { const f = (t * 2.2 + i / 6) % 1; q.position.set(Math.cos(i * 2.1) * 0.08, 0.04 + Math.sin(Math.PI * f) * 0.35, Math.sin(i * 2.1) * 0.08); q.rotation.set(t * 9 + i, t * 7, 0); }); }
    else { kc.g.position.set(1.95, 0, -1.45); kc.g.rotation.y = 0; kc.respirar(t, 4); this.platoK.visible = t < c.hola - 0.3; kc.bD.hombro.rotation.set(-0.8, 0, 0.2); kc.bD.codo.rotation.x = -0.6;
      if (t < c.hola) { kc.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.6)); } else { kc.bD.hombro.rotation.set(-0.3, 0, 0.2); } if (t > c.hola + 0.3) { kc.cejas.forEach((ce, q) => { ce.rotation.z = (q ? -1 : 1) * 0.35; ce.position.y = 0.13; }); kc.cabeza.rotation.z = 0.15; if (!habla('k')) kc.boca.scale.set(1.7, 0.4, 0.5); kc.bI.hombro.rotation.set(-0.9, 0, 0.6); kc.bD.hombro.rotation.set(-0.9, 0, -0.6); kc.bI.codo.rotation.x = kc.bD.codo.rotation.x = -1.4; } }
    if (habla('k')) kc.hablar(t, 1);
    // llamas y platos voladores
    const fuego = entre(t, c.frenesi, c.frenesi + 1.6); this.fuegoLuz.intensity = fuego ? 10 + Math.sin(t * 37) * 4 : 0; kc.g.updateMatrixWorld(true); const ps = this.sarten.getWorldPosition(new THREE.Vector3());
    this.llamas.forEach((m, i) => { m.visible = fuego; const f = (t * 3 + i / 7) % 1; m.position.set(ps.x + Math.cos(i * 2.3) * 0.08, ps.y + 0.12 + f * 0.35 * (1 + (i % 3) * 0.4), ps.z + Math.sin(i * 2.3) * 0.08); m.scale.setScalar(1.2 * (1 - f) + 0.2); m.material.opacity = 0.9 * (1 - f); });
    const ini = new THREE.Vector3(2.75, 1.45, -6.45);
    this.platos.forEach((b, i) => { const a = c.frenesi + 1.6 + i * 0.12, q = clamp((t - a) / 0.9); const dest = new THREE.Vector3(-1.3 + (i % 5) * 0.62, 0.8, -0.35 + (i < 5 ? -0.2 : 0.2)); b.visible = t > a; b.position.lerpVectors(ini, dest, q); b.position.y += Math.sin(Math.PI * q) * 1.4; b.rotation.y = q * 8; });
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 44; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); };
    switch (n) {
      case 0: case 11: pon(2.75, 1.65, -4.7 + d * 0.15, 2.8, 1.62, -6.85, 42); break;
      case 1: { const q = this.cen; pon(q.x + 0.75, q.y + 0.55, -0.3, q.x - 0.05, q.y + 0.1, q.z, 52); break; }
      case 2: pon(2.3, 1.05, -4.7, 2.8, 1.65, -6.85, 46); break;
      case 3: pon(3.3, 1.95, -7.2, 2.4, 1.1, -8.1, 52); break;
      case 4: pon(2.5, 1.65, -8.6, 2.35, 1.4, -7.75, 56); break;
      case 5: pon(-1.0, 2.2, -2.0, 1.8, 1.8, -4.0, 56); break;
      case 6: pon(-2.6, 1.7, 1.6, 0, 0.9, -0.35, 50); break;
      case 7: { const hk = cara(kc), hn = cara(nv); pon(hn.x + 0.35, hn.y + 0.2, hn.z + 0.7, hk.x, hk.y, hk.z, 42); break; }
      case 8: { const hn = cara(nv); pon(hn.x + 0.55, hn.y + 0.05, hn.z - 0.95, hn.x, hn.y + 0.02, hn.z, 36); break; }
      case 9: { const hk = cara(kc); pon(hk.x + 0.65, hk.y + 0.05, hk.z + 1.35 - d * 0.12, hk.x, hk.y - 0.05, hk.z, 38); break; }
      case 10: pon(3.3, 1.8, 1.0, 1.5, 1.2, -0.8, 54); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [kc, nv, ...this.chicas]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.02, c.frenesi, c.y - 0.05, c.hola]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
     return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; velos();
    // reloj
    C.save(); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `800 60px "DejaVu Sans Mono", monospace`; const rojo = t > c.frenesi && t < c.quereis + 0.5 && Math.sin(t * 6.3) > 0; C.fillStyle = 'rgba(0,0,0,0.6)'; rr(C, W / 2 - 180, 150, 360, 86, 16); C.fill(); C.fillStyle = t >= c.quereis + 0.5 ? '#3ddc84' : rojo ? '#ff3b4d' : '#fff'; C.fillText(this.hora(t), W / 2, 195); C.restore();
    // gancho: lluvia de comandas
    if (t < c.ya) { const tickets = ['MESA 7 · 20 × Croquetas', 'MESA 7 · 20 × Bravas', 'MESA 7 · 20 × Calamares', 'MESA 7 · 20 × Cañas', 'MESA 7 · 20 × Tortilla', 'MESA 7 · 20 × Ensalada'];
      tickets.forEach((tx, i) => { const a = 0.1 + i * 0.15; if (t < a) return; const k = entra(t, a); C.save(); C.translate(W / 2 + (i % 2 ? 40 : -40), 330 + i * 92); C.rotate((i % 2 ? 1 : -1) * 0.04); C.scale(k, k); C.font = `900 46px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(tx).width + 50; C.fillStyle = '#fffbe8'; rr(C, -w2 / 2, -38, w2, 76, 10); C.fill(); C.fillStyle = '#c8102e'; C.fillText(tx, 0, 3); C.restore(); });
      C.save(); C.font = `900 44px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = '#fff'; C.shadowColor = '#000'; C.shadowBlur = 14; C.fillText('LA COCINA CIERRA A LAS 15:00', W / 2, 290); C.restore(); }
    if (entre(t, c.ya + 0.5, c.me)) { const [px, py] = proyectar(this.cen); pildora('PEDIDO ENVIADO ✓ · 20 personas', px, py - 300, entra(t, c.ya + 0.5), { tono: 'verde', tam: 40 }); }
    if (entre(t, c.quereis + 0.9, c.fin - 0.3)) { const k = entra(t, c.quereis + 0.9); C.save(); C.translate(W / 2, 640); C.scale(k, k); C.font = `900 90px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = '#ff4d8d'; C.shadowColor = '#000'; C.shadowBlur = 16; C.fillText('¡¡OOOOH!!', 0, 0); C.restore();
      const k2 = entra(t, c.quereis + 1.1); C.save(); C.translate(W / 2, 800); C.scale(k2, k2); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Tú les habrías dado de comer? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
  },
};

// ---------- «¿Cómo se llama al camarero en 5 países?»: estilo concurso de TV, barras en carrera y globo entre países ----------
V['llamar'] = { ...comunCapa, estilo: 'llamar',
  async montar() {
    ['japon', 'unidos', 'italia', 'francia', 'espana', 'jefe', 'psst', 'tarjeta', 'movil', 'diez'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = this.sol = new THREE.DirectionalLight('#ffe8cc', 1.8); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    renderer.toneMappingExposure = 1.1;
    const temas = { es: 'taberna', it: 'cafeteria', jp: 'moderno', us: 'clasico', fr: 'cafeteria' }; this.bar = {}; this.OFF = { es: 0, it: 40, jp: 80, us: 120, fr: 160 };
    for (const [k, tema] of Object.entries(temas)) { const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema }); r.mundo.position.x = this.OFF[k]; r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false; this.bar[k] = r; }
    const B = this.bar; this.mesas = B.es.mesas; const M = this.M = B.es.mesas[0];
    const p = poblar(B.es.mundo, B.es.mesas); this.gente = p.gente; this.camES = p.camarero; this.cocinero = p.cocinero;
    const cliente = (k, op) => { const m = muneco(op); m.sentar(); m.g.position.set(M.x, 0, M.z + 0.72); m.g.rotation.y = Math.PI; B[k].mundo.add(m.g); return m; };
    this.cli = { jp: cliente('jp', { camisa: '#d6567a', pantalon: '#24324a', pelo: '#111', peinado: 'largo', piel: '#f2c49b' }), us: cliente('us', { camisa: '#ff8a3d', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }),
      it: cliente('it', { camisa: '#2f3a56', pantalon: '#222', pelo: '#111', peinado: 'corto', piel: '#e9b48c' }), fr: cliente('fr', { camisa: '#7a5ad6', pantalon: '#3a3a3a', pelo: '#4a2c1a', peinado: 'corto', piel: '#ab7450' }) };
    this.esC = muneco({ camisa: '#3fa34d', pantalon: '#2f3a56', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); this.esC.sentar(); this.esC.g.position.set(M.x, 0, M.z + 0.72); this.esC.g.rotation.y = Math.PI; B.es.mundo.add(this.esC.g);
    const cam_ = (k, pelo, paj) => { const m = camareroDe(pelo, { pajarita: paj }); B[k].mundo.add(m.g); return m; };
    this.cam = { jp: cam_('jp', '#111', '#bc002d'), us: cam_('us', '#7a3d1d', '#3c3b6e'), it: cam_('it', '#2a1a12', '#009246'), fr: cam_('fr', '#2a1a12', '#0055a4') };
    bigote(this.cam.it, '#2a1a12'); bigote(this.cam.fr, '#2a1a12').scale.set(1.5, 1.2, 1); const boina = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 10), matJ('#1a1a22', 0.8)); boina.scale.set(1.05, 0.35, 1.05); boina.position.set(0.04, 0.2, 0); boina.rotation.z = -0.25; this.cam.fr.cabeza.add(boina);
    // Japón: botón rojo en la mesa y farolillos
    this.boton = new THREE.Group(); this.boton.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 20), matJ('#222')), 0, 0.015, 0)); this.botonTop = enK(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), new THREE.MeshStandardMaterial({ color: '#e0263a', emissive: '#a01020', emissiveIntensity: 0.6 })), 0, 0.04, 0); this.boton.add(this.botonTop); this.boton.position.set(M.x + 0.15, 0.79, M.z + 0.25); B.jp.mundo.add(this.boton);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: '#d62839', emissive: '#a01020', emissiveIntensity: 0.8 })); f.scale.y = 1.3; f.position.set(-2 + i * 1.0, 2.5, -1.6); B.jp.mundo.add(f); }
    // Francia: telaraña en el brazo
    const tela = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }); this.telas = new THREE.Group(); B.fr.mundo.add(this.telas); for (let i = 0; i < 6; i++) this.telas.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 4), tela));
    // España: tarjeta, móvil del cliente y móvil del camarero
    const tj = this.tjE = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.35, 0.79, M.z + 0.15); tj.rotation.y = 0.6; B.es.mundo.add(tj);
    B.es.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.6), 0, Math.cos(0.6)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; B.es.mundo.add(this.mv); this.on = ondas();
    const w = palabras, c = this.c = { jp: cue('japon'), us: cue('estados'), it: cue('italia'), scusi: cue('scusi'), fr: cue('francia'), es: cue('y', 2), jefe: cue('jefe'), psst: cue('psst'), chas: cue('chasquido'), ocho: cue('ocho'), pero: cue('pero'), llamas: cue('llamas'), diez: cue('diez', 2), jp2: cue('japon', 2) };
    c.fin = w[w.length - 1].fin + 0.7; duracion = c.fin;
    this.T = { jp: 10, us: 120, it: 60, fr: 300, es: 480 };
    this.cortes = [0, c.jp - 0.15, c.us - 0.15, c.it - 0.15, c.fr - 0.15, c.es - 0.15, c.jefe - 0.05, c.psst - 0.05, c.chas - 0.05, c.pero - 0.08, c.llamas - 0.05, c.diez - 0.08, c.fin - 0.3];
    efectos = [['hit', 0.02], ['tick', 0.4], ['tick', 0.8], ['tick', 1.2], ...['jp', 'us', 'it', 'fr', 'es'].map(k => ['whoosh', c[k] - 0.2]), ['ding', c.jp + 1.0], ['tap', c.jp + 0.9], ['pop', c.us + 1.0], ['pop', c.us + 1.6], ['pop', c.us + 2.2], ['ding', c.scusi + 0.6], ['buzz', c.fr + 1.6],
      ['hit', c.jefe], ['hit', c.psst], ['tap', c.chas + 0.05], ['buzz', c.ocho + 0.1], ['whoosh', c.pero - 0.1], ['tap', c.pero + 0.6], ['ding', c.pero + 0.8], ['whoosh', c.llamas], ['hit', c.diez], ['pop', c.diez + 0.05], ['ding', c.jp2 + 0.2]];
    this.musica = 'carrera_llamar'; this.volMusica = 0.48;
  },
  pais(t) { const c = this.c; return t < c.jp - 0.15 ? 'gancho' : t < c.us - 0.15 ? 'jp' : t < c.it - 0.15 ? 'us' : t < c.fr - 0.15 ? 'it' : t < c.es - 0.15 ? 'fr' : 'es'; },
  actualizar(t) {
    const c = this.c, B = this.bar, O = this.OFF, M = this.M, P = this.pais(t);
    const vis = P === 'gancho' ? 'es' : P; for (const k in B) B[k].mundo.visible = k === vis; this.on.visible = vis === 'es'; const off = O[vis]; this.sol.position.set(off - 4, 9, 5); this.sol.target.position.set(off, 0, -2);
    this.gente.forEach((g, i) => { g.reset(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); if (P === 'gancho' && i % 2 === 0) g.bD.hombro.rotation.set(-2.8, 0, -0.25 + Math.sin(t * 8 + i) * 0.08); }); this.cocinero.reset();
    const sienta = m => { m.reset(); m.sentar(); m.respirar(t, 1); m.cejas.forEach(ce => (ce.rotation.z = 0)); };
    // Japón: pulsa el botón y el camarero aparece con reverencia
    { const q = t - (c.jp - 0.15), m = this.cli.jp, k = this.cam.jp; sienta(m); const pulsa = q > 0.8 && q < 1.1; m.bD.hombro.rotation.set(-0.9, 0, 0.3); m.bD.codo.rotation.x = pulsa ? -0.7 : -0.5; this.botonTop.position.y = pulsa ? 0.03 : 0.04;
      k.reset(); const qa = clamp((q - 1.05) / 0.4); k.g.position.set(lerp(M.x + 2.0, M.x + 0.75, qa), 0, M.z + 0.2); k.g.rotation.y = -Math.PI / 2; if (qa < 1) k.andar(t * 3.5, 1); const rev = Math.sin(Math.PI * clamp((q - 1.5) / 0.6)); k.raiz.rotation.x = rev * 0.7; }
    // EE. UU.: aparece por todas partes
    { const q = t - (c.us - 0.15), m = this.cli.us, k = this.cam.us; sienta(m); m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.3)); const fase = Math.min(3, Math.floor(Math.max(0, q - 0.8) / 0.65)); const sitios = [[M.x + 0.75, M.z + 0.6, -Math.PI / 2], [M.x - 0.75, M.z + 0.6, Math.PI / 2], [M.x + 0.2, M.z + 1.45, Math.PI], [M.x - 0.6, M.z + 1.2, Math.PI * 0.75]];
      k.reset(); const s = sitios[fase]; k.g.position.set(s[0], 0, s[1]); k.g.rotation.y = s[2]; k.boca.scale.set(1.5, 0.5, 0.5); k.bD.hombro.rotation.set(-2.6, 0, 0.2); k.g.visible = q > 0.8; m.cabeza.rotation.y = fase % 2 ? 0.5 : -0.5; }
    // Italia: ¡Scusi! con la mano en piña; el camarero contesta igual
    { const q = t - (c.it - 0.15), m = this.cli.it, k = this.cam.it; sienta(m); m.bD.hombro.rotation.set(-1.7, 0, 0.1); m.bD.codo.rotation.x = -1.2 + Math.sin(t * 9) * 0.25; k.reset(); const qa = clamp((q - 0.6) / 0.5); k.g.position.set(lerp(M.x + 2.0, M.x + 0.75, qa), 0, M.z + 0.3); k.g.rotation.y = -Math.PI / 2; if (qa < 1) k.andar(t * 3, 1); else { k.bD.hombro.rotation.set(-1.7, 0, -0.1); k.bD.codo.rotation.x = -1.2 + Math.sin(t * 9 + 1) * 0.25; k.hablar(t, 0.8); } }
    // Francia: mano arriba, telaraña, el camarero pasa de largo
    { const q = t - (c.fr - 0.15), m = this.cli.fr, k = this.cam.fr; sienta(m); m.bD.hombro.rotation.set(-2.85, 0, -0.25); m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.3)); m.raiz.rotation.x = q * 0.04;
      k.reset(); const ida = (q * 0.9) % 2 < 1, f = (q * 0.9) % 1; k.g.position.set(ida ? lerp(-2.6, 2.6, f) : lerp(2.6, -2.6, f), 0, M.z + 1.7); k.g.rotation.y = ida ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 1.6, 0.7); k.cabeza.rotation.set(-0.35, ida ? 0.4 : -0.4, 0); k.bandeja && (k.bandeja.visible = false);
      m.g.updateMatrixWorld(true); const pm = m.bD.mano.getWorldPosition(new THREE.Vector3()), pc = m.cabeza.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0)); this.telas.visible = q > 1.2; const Y = new THREE.Vector3(0, 1, 0);
      this.telas.children.forEach((h, i) => { const a = pm.clone().lerp(pc, i / 6).add(new THREE.Vector3(0, -0.05 * i, 0)); const b = pc.clone().add(new THREE.Vector3(Math.sin(i) * 0.1, -0.08 * i, Math.cos(i * 2) * 0.05)); const d = b.clone().sub(a); h.position.copy(a).addScaledVector(d, 0.5).sub(new THREE.Vector3(O.fr, 0, 0)); h.scale.set(1, d.length(), 1); h.quaternion.setFromUnitVectors(Y, d.normalize()); }); }
    // España: jefe, psst, chasquido; luego la tarjeta
    { const yo = this.esC; sienta(yo); const k = this.camES; k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
      if (t < c.pero) { const qa = clamp((t - c.ocho + 0.3) / 1.2); k.g.position.set(lerp(-2.2, 3.2, qa), 0, M.z - 1.55); k.g.rotation.y = Math.PI / 2; k.andar(t * 2.6, 1); k.cabeza.rotation.y = -0.9; if (entre(t, c.ocho - 0.1, c.ocho + 0.5)) k.hablar(t, 1);
        if (t > c.jefe - 0.1) { yo.bD.hombro.rotation.set(-2.85, 0, -0.25); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); } if (entre(t, c.jefe, c.jefe + 0.35) || entre(t, c.psst, c.psst + 0.3)) yo.hablar(t, 1); }
      else { const qa = prog(t, c.llamas, c.diez); k.g.position.set(lerp(-2.2, M.x - 0.75, qa), 0, lerp(M.z - 1.55, M.z + 0.3, qa)); k.g.rotation.y = qa < 1 ? Math.atan2(M.x - 0.75 + 2.2, M.z + 0.3 - M.z + 1.55) : Math.PI / 2; if (qa > 0 && qa < 1) k.andar(t * 4, 1.2); if (qa >= 1) { k.bD.hombro.rotation.set(-1.0, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); }
        if (t > c.diez) { yo.boca.scale.set(1.5, 0.4, 0.5); yo.bD.hombro.rotation.set(-2.6, 0, -0.4); } }
      if (P === 'gancho') { yo.bD.hombro.rotation.set(-2.9, 0, -0.2 + Math.sin(t * 9) * 0.12); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.45)); yo.boca.scale.set(1.3, 0.5, 0.5); }
      this.tjE.visible = P !== 'gancho';
      const toca = entre(t, c.pero - 0.05, c.llamas + 0.2); this.mv.visible = toca; const tT = c.pero + 0.6;
      if (toca) { const q = prog(t, c.pero - 0.05, tT); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t > tT + 0.1 ? 'avisoEnviado' : 'bloqueo', t > tT + 0.1 ? {} : { hora: '14:20', dia: 'sábado' }); yo.bD.hombro.rotation.set(-1.15, 0, 0.1); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.25; }
      this.on.userData.actualizar(t, toca && t > tT - 0.05 && t < tT + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen); }
    // cámara: planos dinámicos con empuje
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px + off, py, pz); cam.lookAt(lx + off, ly, lz); fov = f; };
    const cara = [M.x, 1.25, M.z + 0.72];
    switch (n) {
      case 0: pon(M.x + 0.55 - d * 0.15 + Math.sin(t * 31) * 0.006, 1.15 + d * 0.05, M.z - 1.9 + d * 0.45, M.x, 1.75, M.z + 0.72, 60); break;
      case 1: pon(M.x - 1.1, 1.5, M.z + 1.7 - d * 0.1, M.x + 0.55, 1.15, M.z + 0.25, 50); break;
      case 2: pon(M.x - 0.2, 1.75, M.z - 1.0 - d * 0.1, M.x, 1.1, M.z + 0.9, 54); break;
      case 3: pon(M.x + 1.6, 1.3, M.z + 1.9 - d * 0.1, M.x + 0.3, 1.25, M.z + 0.5, 48); break;
      case 4: pon(M.x + 0.3, 1.35, M.z - 1.2 - d * 0.08, M.x, 1.3, M.z + 1.4, 50); break;
      case 5: pon(M.x + 0.3, 1.45, M.z - 1.0 - d * 0.1, M.x, 1.25, M.z + 0.72, 48); break;
      case 6: case 7: case 8: pon(M.x + (n === 7 ? -0.35 : 0.35), 1.38, M.z - 0.5 + (n - 6) * 0.05, cara[0], 1.3, cara[2], 44); break;
      case 9: { const q = this.cen; pon(q.x + 0.6 - off * 0, q.y + 0.35, q.z + 0.55, q.x, q.y, q.z, 44); break; }
      case 10: pon(M.x - 2.6, 1.6, M.z + 0.9, M.x - 0.9, 1.1, M.z - 0.3, 52); break;
      case 11: pon(M.x + 0.9, 1.5, M.z - 0.9, M.x - 0.2, 1.2, M.z + 0.4, 50); break;
      case 12: pon(0.3, 2.6, 3.2, 0, 0.9, -1.5, 54); break;
    }
    if (n === 9) { const q = this.cen; cam.position.set(q.x + 0.6, q.y + 0.35, q.z + 0.55); cam.lookAt(q); }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.1 ? 10 * (1 - d / 0.1) : 0;
    vigilarCamara(t, [this.esC, this.camES]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.02, c.jefe, c.psst, c.ocho, c.diez]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.07 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, P = this.pais(t); const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    // gancho: título de concurso
    if (P === 'gancho') { const k = entra(t, -0.45); C.save(); C.translate(W / 2, 230); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 70px Inter, ${FUENTE}`;
      [['¿CÓMO SE LLAMA', '#fff'], ['AL CAMARERO', '#fff'], ['EN 5 PAÍSES?', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 92 - 44, w2, 88, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 92 + 3); }); C.restore();
      // 5 banderas que caen una a una con su cronómetro girando
      ['jp', 'us', 'it', 'fr', 'es'].forEach((p, i) => { const t0 = -0.2 + i * 0.16; if (t < t0) return; const q = clamp((t - t0) / 0.3), sc = q < 1 ? 0.4 + 0.75 * Math.sin(q * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1; const x = W / 2 + (i - 2) * 196, y = 640 + (1 - Math.min(1, q * 1.6)) * -160;
        C.save(); C.translate(x, y); C.rotate((i % 2 ? 1 : -1) * 0.06); C.scale(sc, sc); C.fillStyle = '#fff'; C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 18; rr(C, -86, -100, 172, 200, 20); C.fill(); C.shadowBlur = 0;
        pintaBandera(C, p, -70, -86, 140, 94); C.fillStyle = '#111'; rr(C, -74, 22, 148, 64, 12); C.fill(); const sp = Math.floor((t - t0) * [37, 29, 41, 23, 31][i] + i * 11); C.fillStyle = ['#3ddc84', '#ffb020', '#ff3b4d'][(sp >> 2) % 3]; C.font = `800 44px 'JetBrains Mono', monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(`${sp % 9}:${String((sp * 13) % 60).padStart(2, '0')}`, 0, 55); C.restore(); });
      if (t > 0.6) { const k2 = entra(t, 0.6); C.save(); C.translate(W / 2, 820); C.scale(k2, k2); C.font = `900 56px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿QUIÉN TARDA MÁS? ⏱'; const w2 = C.measureText(l).width + 48; C.fillStyle = '#ff3b4d'; rr(C, -w2 / 2, -42, w2, 84, 42); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore(); } }
    // cartel del país (tercio inferior) y cronómetro LED
    const nombres = { jp: 'JAPÓN', us: 'EE. UU.', it: 'ITALIA', fr: 'FRANCIA', es: 'ESPAÑA' }, colores = { jp: '#bc002d', us: '#3c3b6e', it: '#009246', fr: '#0055a4', es: '#c60b1e' };
    if (P !== 'gancho') { const a = c[P] - 0.15, k = entra(t, a + 0.05); C.save(); C.translate(lerp(-W, 0, Math.min(1, k)), 0); C.fillStyle = colores[P]; C.beginPath(); C.moveTo(0, 1100); C.lineTo(760, 1100); C.lineTo(700, 1210); C.lineTo(0, 1210); C.fill(); pintaBandera(C, P, 40, 1115, 120, 80); C.fillStyle = '#fff'; C.font = `900 76px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(nombres[P], 190, 1157); C.restore();
      // cronómetro LED
      const tot = this.T[P], dur = P === 'es' ? (c.ocho - c.es + 0.2) : P === 'jp' ? 1.1 : 1.6; let val = tot * ease(clamp((t - a) / dur)); let col = val >= tot ? (tot > 200 ? '#ff3b4d' : '#3ddc84') : '#ffb020';
      if (P === 'es' && t > c.llamas) { val = lerp(480, 10, ease(clamp((t - c.llamas) / (c.diez - c.llamas)))); col = t >= c.diez ? '#3ddc84' : '#ff3b4d'; }
      C.save(); C.translate(W / 2, 560); C.fillStyle = '#0a0a0a'; rr(C, -230, -80, 460, 160, 20); C.fill(); C.strokeStyle = '#333'; C.lineWidth = 6; rr(C, -230, -80, 460, 160, 20); C.stroke(); C.font = `800 120px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = 'rgba(255,255,255,0.06)'; C.fillText('8:88', 0, 6); C.fillStyle = col; C.shadowColor = col; C.shadowBlur = 24; C.fillText(mmss(val), 0, 6); C.restore(); }
    // gráfico de barras en carrera (arriba)
    if (P !== 'gancho') { const filas = []; const add = (k, v, a) => { if (t > a) filas.push([k, v]); }; add('jp', 10, c.jp + 1.0); add('us', 120, c.us + 1.5); add('it', 60, c.it + 1.5); add('fr', 300, c.fr + 1.5); add('es', t > c.diez ? 10 : 480, c.ocho + 0.2); filas.sort((x, y) => x[1] - y[1] || (x[0] === 'es' ? -1 : 1));
      C.save(); C.translate(60, 140); C.font = `900 30px Inter, ${FUENTE}`; C.fillStyle = 'rgba(255,255,255,0.9)'; C.textAlign = 'left'; C.fillText('TIEMPO EN VENIR', 0, -12); filas.forEach(([k, v], i) => { const y = 8 + i * 58, L = 120 + 680 * Math.log10(1 + v) / Math.log10(481); C.fillStyle = 'rgba(0,0,0,0.55)'; rr(C, 0, y, 960, 48, 10); C.fill(); C.fillStyle = k === 'es' ? (v > 100 ? '#ff3b4d' : '#3ddc84') : colores[k]; rr(C, 0, y, L, 48, 10); C.fill(); pintaBandera(C, k, 10, y + 8, 48, 32); C.fillStyle = '#fff'; C.font = `900 30px Inter, ${FUENTE}`; C.textBaseline = 'middle'; C.fillText(mmss(v), L + 14, y + 25); }); C.restore(); }
    // bocadillos
    const bocadillo = (txt, X, Y, a, b, col = '#fff') => { if (!entre(t, a, b)) return; const k = entra(t, a); C.save(); C.translate(X, Y); C.scale(k, k); C.rotate(-0.06); C.font = `900 72px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 60; C.fillStyle = col; rr(C, -w2 / 2, -60, w2, 120, 40); C.fill(); C.fillStyle = '#111'; C.fillText(txt, 0, 4); C.restore(); };
    bocadillo('Everything OK?', W / 2 + 100, 820, c.us + 0.9, c.it - 0.2); bocadillo('¡SCUSI!', W / 2 - 120, 820, c.scusi - 0.05, c.fr - 0.2); bocadillo('¡JEFE!', W / 2 + 80, 840, c.jefe - 0.05, c.psst - 0.05, '#ffd34d'); bocadillo('¡PSST!', W / 2 - 80, 840, c.psst - 0.05, c.chas - 0.05, '#ffd34d'); bocadillo('*CHASQUIDO*', W / 2, 840, c.chas - 0.05, c.ocho, '#ffd34d'); bocadillo('¡AHORA VOY!', W / 2 + 60, 840, c.ocho, c.pero - 0.1);
    if (entre(t, c.pero + 0.7, c.llamas + 0.4)) { const [px, py] = proyectar(this.cen); pildora('LLAMAR AL CAMARERO ✓', px, py - 280, entra(t, c.pero + 0.7), { tono: 'verde', tam: 44 }); }
    if (t > c.diez) { confeti(t, c.diez, 11); const k = entra(t, c.diez + 0.1); C.save(); C.translate(W / 2, 860); C.scale(k, k); C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = 'ESPAÑA 1.ª · ¡EMPATE CON JAPÓN!'; const w2 = C.measureText(l).width + 60; C.fillStyle = '#3ddc84'; rr(C, -w2 / 2, -54, w2, 108, 22); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 4); C.restore(); }
    if (t > c.jp2 + 0.3) { const k = entra(t, c.jp2 + 0.3); C.save(); C.translate(W / 2, 1000); C.scale(k, k); C.font = `900 60px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Cómo le llamas tú? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*en clave de humor', W - 50, H - 60); C.restore();
  },
};

// ---------- «¿Cómo llamarías al camarero?»: la mano (0/10), ¡¡UNA BOCINA DE BARCO!! (funciona… y lo rompe todo) y la tarjeta (funciona sin romper nada) ----------
V['bocina'] = { ...comunCapa, estilo: 'bocina',
  async montar() {
    ['mano', 'bocina', 'barco', 'tonto', 'funciona', 'tarjeta', 'nada', 'usarias'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); this.gente = p.gente; this.cam1 = p.camarero; this.cocinero = p.cocinero;
    const M = this.M = r.mesas[0], S = this.S = r.mesas[4];
    this.gente.forEach(g => { if (Math.abs(g.g.position.x - S.x) < 0.1 && Math.abs(g.g.position.z - S.z) < 1) g.g.visible = false; });
    const yo = this.yo = muneco({ camisa: '#3f7dfb', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); yo.sentar(); yo.g.position.set(M.x, 0, M.z + 0.72); yo.g.rotation.y = Math.PI; r.mundo.add(yo.g);
    const se = this.se = muneco({ camisa: '#d6567a', pantalon: '#3a2a40', pelo: '#9aa0a8', peinado: 'mono', piel: '#f2c49b' }); se.sentar(); se.g.position.set(S.x, 0, S.z + 0.72); se.g.rotation.y = Math.PI; r.mundo.add(se.g);
    const tj = this.tjS = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(S.x - 0.3, 0.79, S.z + 0.12); tj.rotation.y = -1.0; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(-1.0), 0, Math.cos(-1.0)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    // la bocina de barco
    const bo = this.boc = new THREE.Group(); const oro = new THREE.MeshStandardMaterial({ color: '#e8b830', metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide, emissive: '#4a3000', emissiveIntensity: 0.3 });
    const pab = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.36, 0.75, 40, 1, true), oro); pab.rotation.x = Math.PI / 2; pab.position.z = -0.38; bo.add(pab);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 10, 40), oro); aro.position.z = -0.755; bo.add(aro);
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 20), oro); tubo.rotation.x = Math.PI / 2; tubo.position.z = 0.12; bo.add(tubo);
    const pera = this.pera = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), matJ('#d42a2a', 0.5)); pera.scale.set(1, 1, 1.4); pera.position.z = 0.33; bo.add(pera);
    bo.scale.setScalar(0.55); bo.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.mundo.add(bo);
    this.luzBoc = new THREE.PointLight('#ffd27a', 0, 3, 1.5); r.mundo.add(this.luzBoc);
    // cañas que revientan
    this.copas = []; r.mesas.forEach((m, i) => { if (i === 4) return; [-0.15, 0.18].forEach((dx, j) => { const c = cana(); c.position.set(m.x + dx, 0.79, m.z + (j ? 0.12 : -0.1)); r.mundo.add(c); this.copas.push({ c, o: c.position.clone() }); }); });
    const vidrio = new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.2 }), espuma = matJ('#fffaf0', 0.9), cerveza = matJ('#f2a72a', 0.4);
    this.trozos = this.copas.map(() => Array.from({ length: 7 }, (_, k) => { const q = new THREE.Mesh(k < 4 ? new THREE.TetrahedronGeometry(0.035) : new THREE.SphereGeometry(0.03, 8, 6), k < 4 ? vidrio : k < 6 ? cerveza : espuma); q.visible = false; r.mundo.add(q); return q; }));
    // pelo de punta y espuma en la cara del camarero
    this.punta = new THREE.Group(); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 8), matJ('#3a2418', 0.8)); const a = (i / 9) * Math.PI * 2; c.position.set(Math.cos(a) * 0.12, 0.25, Math.sin(a) * 0.12); c.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); this.punta.add(c); } this.punta.visible = false; this.cam1.cabeza.add(this.punta);
    this.espuma = new THREE.Group(); [[0.16, -0.07, 0.13], [-0.09, 0.19, 0.12], [-0.17, -0.04, 0.12]].forEach(([x, y, z], i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 2) * 0.01, 10, 8), espuma); b.position.set(x, y, z); this.espuma.add(b); }); this.espuma.visible = false; this.cam1.cabeza.add(this.espuma);
    const w = palabras, c = this.c = { mano: cue('mano'), o: cue('o'), una: cue('una'), barco: cue('barco'), tu: cue('tu'), func: cue('funcionar'), o2: cue('o', 3), tarjeta: cue('tarjeta'), viene: cue('viene'), sin: cue('sin'), tu2: cue('tu', 2) };
    c.boom = c.barco + 0.6; c.aterriza = c.tu - 0.35; c.pip = c.tu2 + 0.55; c.fin = w[w.length - 1].fin + 0.8; duracion = c.fin;
    c.p1 = c.mano - 0.3; c.p2 = c.mano + 0.22; c.p3 = c.mano + 0.7;
    this.cortes = [0, c.p1, c.p2, c.p3, c.o - 0.08, c.una - 0.05, c.boom, c.boom + 0.6, c.boom + 1.1, c.boom + 1.45, c.tu - 0.12, c.func - 0.1, c.o2 - 0.1, c.viene - 0.6, c.tu2 - 0.1];
    efectos = [['hit', 0.02], ['whoosh', 0.3], ['whoosh', c.p1], ['tick', c.p1 + 0.05], ['whoosh', c.p2], ['tick', c.p2 + 0.05], ['whoosh', c.p3], ['tick', c.p3 + 0.05], ['buzz', c.mano + 0.6],
      ['redoble', c.o], ['riser', c.una - 0.6], ['hit', c.una], ['ding', c.una + 0.1], ['whoosh', c.una + 0.5], ['riser', c.boom - 0.7], ['bocina', c.boom], ['hit', c.boom],
      ['cristales', c.boom + 0.6], ...[0, 1, 2, 3, 4, 5, 6].map(i => ['clink', c.boom + 0.62 + i * 0.07]), ['whoosh', c.boom + 0.75], ['hit', c.boom + 1.15], ['whoosh', c.boom + 1.5], ['hit', c.aterriza],
      ['pop', c.func + 1.0], ['pop', c.func + 1.4], ['pop', c.func + 1.8], ['ding', c.func + 2.2], ['whoosh', c.o2 - 0.12], ['tap', c.tarjeta + 0.25], ['ding', c.tarjeta + 0.4], ['pop', c.viene + 0.1], ['pop', c.sin + 0.1], ['ding', c.sin + 0.5], ['pip', c.pip], ['pop', c.tu2 + 0.1]];
    this.musica = 'bocina_bar'; this.volMusica = 0.5;
  },
  actualizar(t) {
    const c = this.c, M = this.M, S = this.S, yo = this.yo, se = this.se, k = this.cam1, kc = this.cocinero;
    const habla = q => palabras.some(w => w.q === q && t >= w.t && t < w.fin + 0.04);
    // clientes: charlan; con la bocina salen volando de las sillas
    this.gente.forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (t < c.boom && Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i);
      const a = c.boom + 0.6 + (i % 5) * 0.06, q = clamp((t - a) / 0.85); if (q > 0 && q < 1) { g.raiz.position.y += Math.sin(Math.PI * q) * 0.9; g.raiz.rotation.z = (i % 2 ? 1 : -1) * q * Math.PI * 2; g.bD.hombro.rotation.set(-2.8, 0, -0.6); g.bI.hombro.rotation.set(-2.8, 0, 0.6); }
      if (t > c.boom && t < c.o2) { g.cabeza.rotation.y = (g.g.position.x > 0 ? 1 : -1) * 0.5; g.boca.scale.set(1.2, 1.3, 0.5); } });
    // cliente
    yo.reset(); yo.sentar(); yo.respirar(t, 1); yo.cejas.forEach(ce => (ce.rotation.z = 0)); yo.g.position.z = M.z + 0.72;
    const bo = this.boc; bo.visible = t > c.una - 0.05 && t < c.o2 - 0.1 || t > c.viene - 0.6; this.luzBoc.intensity = 0;
    if (t < c.o - 0.08) { yo.bD.hombro.rotation.set(-2.85 - (t > c.p3 ? 0.15 : 0), 0, -0.2 + Math.sin(t * 7) * 0.1); if (t > c.p2) { yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.45)); yo.boca.scale.set(1.3, 0.45, 0.5); } }
    else if (t < c.una - 0.05) { yo.cabeza.rotation.set(0.05, -0.35, 0); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); yo.boca.scale.set(1.5, 0.35, 0.5); yo.bD.hombro.rotation.set(0.25, 0, 0.1); }
    else { const sube = ease(prog(t, c.una - 0.05, c.una + 0.25)); bo.position.set(M.x, lerp(0.5, 1.2, sube), M.z + 0.02); bo.rotation.set(lerp(1.2, 0.3, sube), lerp(0, -0.75, sube), 0, 'YXZ');
      yo.bD.hombro.rotation.set(-1.45, 0, 0.35); yo.bI.hombro.rotation.set(-1.45, 0, -0.35); yo.bD.codo.rotation.x = yo.bI.codo.rotation.x = -0.6; yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); yo.boca.scale.set(1.5, 0.35, 0.5);
      if (t < c.boom) { this.luzBoc.position.set(M.x - 0.3, 1.6, M.z - 0.6); this.luzBoc.intensity = 6 + Math.sin(t * 30) * 2; }
      const sopla = entre(t, c.boom - 0.05, c.boom + 1.4); this.pera.scale.set(sopla ? 0.7 : 1, sopla ? 0.7 : 1, 1.4); if (sopla) { yo.g.position.z = M.z + 0.72 + Math.min(0.2, (t - c.boom) * 0.6); yo.raiz.rotation.x = -0.1; yo.boca.scale.set(0.6, 0.6, 0.5); }
      if (t > c.func - 0.1) { bo.position.set(M.x + 0.32, 1.02, M.z + 0.22); bo.rotation.set(-0.9, 0.4, 0, 'YXZ'); yo.bD.hombro.rotation.set(-0.5, 0, 0.3); yo.bI.hombro.rotation.set(-0.5, 0, -0.3); yo.raiz.rotation.x = 0; yo.cabeza.rotation.set(-0.08, 0, 0); yo.boca.scale.set(0.9, 0.22, 0.5); yo.cejas.forEach(ce => (ce.rotation.z = 0)); }
      if (t > c.viene - 0.6) { bo.position.set(M.x + 0.1, 0.95, M.z + 0.05); bo.rotation.set(0.15, -0.6, 0, 'YXZ'); yo.cabeza.rotation.y = 0.5; if (entre(t, c.pip - 0.05, c.pip + 0.3)) { this.pera.scale.set(0.75, 0.75, 1.2); yo.boca.scale.set(1.2, 0.9, 0.5); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.4)); } } }
    // cañas que revientan
    this.copas.forEach(({ c: cp, o }, i) => { const a = c.boom + 0.6 + (i % 7) * 0.05, q = t - a; cp.visible = q < 0; this.trozos[i].forEach((tr, j) => { tr.visible = q >= 0 && q < 1.3; if (!tr.visible) return; const ang = j * 0.9 + i; tr.position.set(o.x + Math.cos(ang) * q * 0.9, o.y + 0.1 + q * 1.8 - 4.9 * q * q * 0.6, o.z + Math.sin(ang) * q * 0.9); tr.rotation.set(q * 12 + j, q * 9, 0); }); });
    // camarero
    k.reset(); k.sentado = false; k.cejas.forEach(ce => { ce.rotation.z = 0; ce.position.y = 0.1; }); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0); this.punta.visible = t > c.boom + 0.12; this.espuma.visible = t > c.boom + 0.7 && t < c.o2;
    const P0 = [M.x + 0.95, M.z - 0.9], P1 = [M.x + 1.05, M.z + 0.25];
    const pasa = (t0, t1, x0, x1, z, rapido) => { const q = clamp((t - t0) / (t1 - t0)); k.g.position.set(lerp(x0, x1, q), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * (rapido ? 4 : 2.6), rapido ? 1.3 : 1); k.cabeza.rotation.y = (x1 > x0 ? 1 : -1) * 0.7; };
    if (t < c.p1) pasa(-0.1, c.p1, -3.2, 3.2, M.z + 1.85, true);
    else if (t < c.p2) pasa(c.p1, c.p2, -2.8, 2.8, M.z + 1.85, true);
    else if (t < c.p3) pasa(c.p2, c.p3, 2.6, -2.6, M.z + 1.55, true);
    else if (t < c.o - 0.08) pasa(c.p3, c.o + 0.3, -2.8, 2.8, M.z + 1.85, false);
    else if (t < c.boom) { k.g.position.set(P0[0], 0, P0[1]); k.g.rotation.y = -0.64; k.respirar(t, 2); if (t > c.una) { k.boca.scale.set(1.2, 1.2, 0.5); k.cejas.forEach(ce => (ce.position.y = 0.13)); } }
    else if (t < c.aterriza) { const q = clamp((t - c.boom - 0.1) / (c.aterriza - c.boom - 0.1)); const x = lerp(P0[0], P1[0], q) + Math.sin(Math.PI * q) * 2.2, z = lerp(P0[1], P1[1], q) - Math.sin(Math.PI * q) * 2.4;
      k.g.position.set(x, Math.sin(Math.PI * q) * 2.3, z); k.raiz.rotation.x = -q * Math.PI * 4; k.raiz.rotation.z = Math.sin(q * 9) * 0.4; k.bandeja.visible = q < 0.25; k.bandeja.rotation.set(1.65 + q * 10, 0, 0); k.bD.hombro.rotation.set(-2.8, 0, -0.9); k.bI.hombro.rotation.set(-2.8, 0, 0.9); k.boca.scale.set(1.3, 1.5, 0.5); }
    else if (t < c.o2 - 0.1) { k.g.position.set(P1[0], 0, P1[1]); k.g.rotation.y = -2.6; k.bandeja.visible = false; const rebote = Math.max(0, 1 - (t - c.aterriza) / 0.3);
      k.pI.cadera.rotation.x = k.pD.cadera.rotation.x = -Math.PI / 2; k.raiz.position.y = -0.72 + rebote * 0.12; k.bI.hombro.rotation.set(-0.3, 0, 0.6); k.bD.hombro.rotation.set(-0.3, 0, -0.6); k.raiz.rotation.x = -0.12; k.cabeza.rotation.set(0.05, 0.25, 0);
      k.cejas.forEach((ce, q) => { ce.rotation.z = (q ? 1 : -1) * 0.55; ce.position.y = 0.09; }); if (t > c.tu + 1.5) k.boca.scale.set(1.4, 0.3, 0.5); }
    else { const q = ease(prog(t, c.tarjeta + 0.45, c.viene)); k.g.position.set(lerp(S.x + 2.0, S.x + 0.75, q), 0, lerp(S.z - 1.6, S.z + 0.45, q)); k.g.rotation.y = q < 1 ? Math.atan2(-1.25, 2.05) : -Math.PI / 2 - 0.3; if (q > 0 && q < 1) k.andar(t * 3, 1); else k.respirar(t, 2); if (q >= 1) { k.boca.scale.set(1.4, 0.4, 0.5); k.raiz.rotation.x = 0.12; }
      if (t > c.pip) { k.cabeza.rotation.y = 1.3; k.boca.scale.set(1.2, 0.25, 0.5); k.cejas.forEach((ce, qq) => { ce.rotation.z = (qq ? 1 : -1) * 0.55; ce.position.y = 0.09; }); } }
    if (habla('k')) k.hablar(t, 1.2);
    // cocinero
    kc.reset(); kc.g.position.set(2.8, 0, -6.85); kc.g.rotation.y = 0; kc.respirar(t, 4); kc.g.updateMatrixWorld(true); this.kcA = this.kcA || kc.cabeza.getWorldPosition(new THREE.Vector3());
    if (t > c.boom + 0.5) { kc.boca.scale.set(1.3, 1.5, 0.5); kc.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.4)); kc.bD.hombro.rotation.set(-2.4, 0, -0.9); kc.bI.hombro.rotation.set(-2.4, 0, 0.9); kc.bD.codo.rotation.x = kc.bI.codo.rotation.x = -1.2; }
    if (t > c.boom + 1.15) { const q = clamp((t - c.boom - 1.15) / 0.28); kc.raiz.rotation.x = -1.35 * ease(q); kc.raiz.position.y = -0.35 * q; kc.bD.hombro.rotation.set(-2.9, 0, -0.5); kc.bI.hombro.rotation.set(-2.9, 0, 0.5); kc.bD.codo.rotation.x = kc.bI.codo.rotation.x = 0; }
    // señora
    se.reset(); se.sentar(); se.respirar(t, 3); se.cejas.forEach(ce => (ce.rotation.z = 0)); if (t > c.boom && t < c.o2) { se.cabeza.rotation.y = -0.9; se.boca.scale.set(1, 1.3, 0.5); }
    const toca = entre(t, c.o2 - 0.05, c.viene + 0.3); this.mv.visible = toca; const tT = c.tarjeta + 0.25;
    if (toca) { const q = prog(t, c.o2 - 0.05, tT); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t > tT + 0.1 ? 'avisoEnviado' : 'bloqueo', t > tT + 0.1 ? {} : { hora: '13:42', dia: 'sábado' }); se.bD.hombro.rotation.set(-1.15, 0, -0.1); se.bD.codo.rotation.x = -0.5; se.cabeza.rotation.x = 0.25; }
    if (t > c.viene) { se.boca.scale.set(1.4, 0.45, 0.5); se.cabeza.rotation.y = -0.5; }
    this.on.userData.actualizar(t, toca && t > tT - 0.05 && t < tT + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); };
    const hy = cara(yo), sh = Math.sin(t * 60) * 0.02;
    switch (n) {
      case 0: { const z = 1 - ease(clamp(t / 0.5)); pon(M.x + 0.45, 1.25, M.z - 1.55 - z * 0.55, hy.x, hy.y + 0.15, hy.z + 0.6, 56); break; }
      case 1: pon(M.x - 0.9, 1.45, M.z - 1.5, M.x + 0.3, 1.2, M.z + 1.2, 52); break;
      case 2: pon(M.x + 1.3, 1.3, M.z - 1.2, M.x - 0.2, 1.2, M.z + 1.3, 48); break;
      case 3: pon(M.x + 0.35 - d * 0.1, 1.2, M.z - 1.0 + d * 0.15, hy.x, hy.y + 0.1, hy.z, 50); break;
      case 4: pon(hy.x + 0.15, hy.y + 0.02, hy.z - 0.7 + d * 0.15, hy.x, hy.y + 0.02, hy.z, 40); break;
      case 5: { const a = -0.9 + d * 0.3, r = 2.0 - Math.min(0.4, d * 0.6); pon(M.x + 0.47 + Math.sin(a) * r, 1.4, M.z - 0.09 - Math.cos(a) * r, M.x + 0.3, 1.15, M.z, 56); break; }
      case 6: pon(M.x - 2.46 + sh, 1.5 + sh, M.z - 1.81, M.x + 0.62, 1.15, M.z - 0.45, 64); break;
      case 7: pon(-1.4, 2.1, M.z + 2.2, 1.0, 0.9, -3.0, 60); break;
      case 8: { const hk = this.kcA; pon(-1.4, 2.1, M.z + 2.2, hk.x, 1.3, hk.z, 20); break; }
      case 9: { const p = k.g.position; pon(p.x - 3.2, 1.7, p.z - 1.2, p.x, p.y + 1.0, p.z, 55); break; }
      case 10: { const hk = cara(k); pon(hk.x - 0.6, hk.y + 0.15, hk.z - 1.2 + d * 0.06, hk.x, hk.y - 0.1, hk.z, 44); break; }
      case 11: pon(hy.x - 0.45, hy.y + 0.2, hy.z - 1.8 + d * 0.1, hy.x, hy.y - 0.42, hy.z, 46); break;
      case 12: { const q = this.cen, nn = this.nrm; pon(q.x + nn.x * 0.8 + 0.1, q.y + 0.45, q.z + nn.z * 0.8 - 0.25, q.x, q.y + 0.05, q.z, 48); break; }
      case 13: pon(S.x - 1.6, 1.55, S.z - 1.4, S.x + 0.1, 1.05, S.z + 0.5, 50); break;
      case 14: pon(-1.2, 1.7, -3.2 + d * 0.15, 1.5, 1.0, 0.3, 64); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [k, kc, yo, se, ...this.gente]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0;
    for (const [g, f] of [[c.p1, 6], [c.p2, 6], [c.p3, 6], [c.una, 18], [c.boom, 28], [c.boom + 0.6, 14], [c.boom + 1.15, 10], [c.aterriza, 16], [c.pip, 4]]) { const d = t - g; if (d >= 0 && d < 0.4) { temblor = Math.max(temblor, (1 - d / 0.4) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.4)); } if (d >= 0 && d < 0.1 && f > 10) flash = Math.max(flash, 0.6 * (1 - d / 0.1)); }
    if (entre(t, c.una, c.boom)) { temblor = Math.max(temblor, 5); zoom = Math.max(zoom, 1 + 0.06 * prog(t, c.una, c.boom)); }
    if (entre(t, c.boom, c.boom + 0.6)) temblor = Math.max(temblor, 16);
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; velos();
    const caja2 = (txt, x, y, k, fondo, tinta, tam, rot = 0) => { C.save(); C.translate(x, y); C.rotate(rot); C.scale(k, k); C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + tam * 0.9; C.fillStyle = fondo; C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 16; rr(C, -w2 / 2, -tam * 0.8, w2, tam * 1.6, tam * 0.3); C.fill(); C.shadowBlur = 0; C.fillStyle = tinta; C.fillText(txt, 0, tam * 0.05); C.restore(); };
    // ficha de resultados: título, barra de eficacia y daños
    const ficha = (t0, emo, nombre, efi, danos, ok) => { const k = entra(t, t0); C.save(); C.translate(W / 2, 960); C.scale(k, k); C.rotate(-0.02); const h = 230 + danos.length * 70;
      C.fillStyle = '#ffffff'; C.shadowColor = 'rgba(0,0,0,0.55)'; C.shadowBlur = 26; rr(C, -400, -140, 800, h, 34); C.fill(); C.shadowBlur = 0;
      C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillStyle = '#111'; C.font = `900 70px Inter, ${FUENTE}`; C.fillText(`${emo} ${nombre}`, -360, -75);
      C.font = `800 40px Inter, ${FUENTE}`; C.fillStyle = '#555'; C.fillText('EFICACIA', -360, 10); const q = clamp((t - t0 - 0.15) / 0.45) * efi / 10; C.fillStyle = '#e8e8ec'; rr(C, -150, -12, 420, 44, 22); C.fill(); C.fillStyle = efi ? '#3ddc84' : '#ff3b4d'; if (q > 0) { rr(C, -150, -12, Math.max(44, 420 * q), 44, 22); C.fill(); }
      C.fillStyle = '#111'; C.font = `900 44px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillText(`${Math.round(q * 10)}/10`, 360, -75); C.textAlign = 'left';
      danos.forEach(([txt, a], i) => { if (t < t0 + a) return; const kk = entra(t, t0 + a); C.save(); C.translate(-360, 95 + i * 70); C.scale(kk, kk); C.font = `800 46px Inter, ${FUENTE}`; C.fillStyle = txt.startsWith('DAÑOS: 0') ? '#16a34a' : '#d62839'; C.fillText(txt, 0, 0); C.restore(); });
      C.font = `900 120px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = ok ? '#3ddc84' : '#ff3b4d'; if (t > t0 + 0.6) { const kk = entra(t, t0 + 0.6); C.save(); C.translate(320, h - 190); C.rotate(-0.25); C.scale(kk, kk); C.fillText(ok ? '✓' : '✗', 0, 0); C.restore(); } C.restore(); };
    // gancho: título
    if (t < c.p1) { const k = entra(t, -0.4); C.save(); C.translate(W / 2, 250); C.scale(k, k); C.font = `900 78px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      [['¿CÓMO LLAMARÍAS', '#fff'], ['AL CAMARERO?', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 102 - 49, w2, 96, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 102 + 3); }); C.restore(); }
    // reloj de espera durante la mano
    if (entre(t, c.p1, c.o - 0.08)) { const min = t < c.p2 ? 5 : t < c.p3 ? 12 : 20; const a = t < c.p2 ? c.p1 : t < c.p3 ? c.p2 : c.p3; caja2(`⏱ ${min} MIN`, W / 2, 300, entra(t, a), min >= 20 ? '#ff3b4d' : '#111', '#fff', 84, Math.sin(t * 20) * 0.03); }
    if (entre(t, c.mano + 0.45, c.o - 0.08)) ficha(c.mano + 0.45, '🙋', 'LA MANO', 0, [], false);
    // «¿O con…»
    if (entre(t, c.o - 0.08, c.una - 0.05)) { C.save(); C.font = `900 120px Inter, ${FUENTE}`; C.textAlign = 'center'; C.fillStyle = '#fff'; C.shadowColor = '#000'; C.shadowBlur = 20; const n = Math.min(3, Math.floor((t - c.o) / 0.18) + 1); C.fillText('.'.repeat(Math.max(1, n)), W / 2, 420); C.restore(); }
    // ¡¡UNA BOCINA DE BARCO!!
    if (entre(t, c.una - 0.02, c.boom)) { const k = entra(t, c.una - 0.02); C.save(); C.translate(W / 2 + Math.sin(t * 47) * 8, 330 + Math.cos(t * 53) * 8); C.rotate(-0.06); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineJoin = 'round';
      [['¡¡UNA BOCINA', 0, 120], ['DE BARCO!!', 150, 150]].forEach(([l, y, tam]) => { C.font = `900 ${tam}px Inter, ${FUENTE}`; C.lineWidth = 26; C.strokeStyle = '#111'; C.strokeText(l, 0, y); C.fillStyle = y ? '#ff3b4d' : '#ffd34d'; C.fillText(l, 0, y); }); C.restore();
      for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 3, r = 380 + Math.sin(t * 9 + i) * 40; C.save(); C.translate(W / 2 + Math.cos(a) * r, 720 + Math.sin(a) * r * 0.7); C.rotate(t * 4 + i); C.fillStyle = i % 2 ? '#ffd34d' : '#fff'; C.font = `900 70px ${FUENTE}`; C.textAlign = 'center'; C.fillText('✦', 0, 0); C.restore(); } }
    // onda expansiva
    if (entre(t, c.boom, c.boom + 1.0)) { const q = t - c.boom; const [bx, by] = proyectar(this.boc.localToWorld(new THREE.Vector3(0, 0, -0.76))); C.save(); for (let i = 0; i < 5; i++) { const r0 = ((q * 2.4 + i * 0.2) % 1); C.strokeStyle = `rgba(255,255,255,${0.75 * (1 - r0)})`; C.lineWidth = 30 * (1 - r0) + 4; C.beginPath(); C.arc(bx, by, 80 + r0 * 1000, 0, 7); C.stroke(); } C.restore(); }
    if (entre(t, c.aterriza, c.aterriza + 0.35)) { const k = entra(t, c.aterriza); C.save(); C.translate(W / 2, 520); C.rotate(-0.12); C.scale(k, k); C.font = `900 150px Inter, ${FUENTE}`; C.textAlign = 'center'; C.lineWidth = 22; C.strokeStyle = '#111'; C.lineJoin = 'round'; C.strokeText('¡PLOF!', 0, 0); C.fillStyle = '#fff'; C.fillText('¡PLOF!', 0, 0); C.restore(); }
    // ficha de la bocina: eficacia 10 y daños
    if (entre(t, c.func + 0.6, c.o2 - 0.1)) ficha(c.func + 0.6, '📯', 'BOCINA', 10, [['🍺 14 cañas rotas', 0.4], ['👨‍🍳 1 cocinero en el suelo', 0.8], ['🤵 1 camarero despeinado', 1.2]], true);
    // ficha de la tarjeta
    if (entre(t, c.sin - 0.05, c.tu2 - 0.1)) ficha(c.sin - 0.05, '📱', 'TARJETA', 10, [['DAÑOS: 0 ✓', 0.35]], true);
    // final
    if (t > c.tu2 - 0.1) { caja2('¿TÚ CUÁL USARÍAS? 👇', W / 2, 300, entra(t, c.tu2 - 0.1), '#ffffff', '#111', 66);
      [['🙋 0/10', '#ff3b4d'], ['📯 10/10 💥', '#ffb020'], ['📱 10/10 ✓', '#3ddc84']].forEach(([l, col], i) => { const a = c.tu2 + 0.15 + i * 0.15; if (t < a) return; caja2(l, W / 2, 470 + i * 125, entra(t, a), col, '#111', 54); });
      if (entre(t, c.pip, c.pip + 0.6)) { const [px, py] = proyectar(this.boc.localToWorld(new THREE.Vector3(0, 0, -0.76))); caja2('pip.', px, py - 90, entra(t, c.pip), '#fff', '#111', 44, 0.1); } }
  },
};

// ---------- «¿Cuánto tardan en traerte LA CUENTA en 5 países?»: tickets de caja impresos, ranking de tickets y España con giro ----------
V['cuenta'] = { ...comunCapa, estilo: 'cuenta',
  async montar() {
    ['unidos', 'japon', 'italia', 'alemania', 'espana', 'propina', 'pan', 'centimo', 'quince', 'pelea', 'tarjeta', 'movil', 'treinta'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = this.sol = new THREE.DirectionalLight('#ffe8cc', 1.8); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    renderer.toneMappingExposure = 1.1;
    const temas = { es: 'taberna', us: 'clasico', jp: 'moderno', it: 'cafeteria', de: 'clasico' }; this.bar = {}; this.OFF = { es: 0, us: 40, jp: 80, it: 120, de: 160 };
    const ropa = { us: ['#ff8a3d', '#2a1a12', 'corto', '#f0c29a'], jp: ['#d6567a', '#111', 'largo', '#f2c49b'], it: ['#2f3a56', '#111', 'corto', '#e9b48c'], de: ['#3fa34d', '#d9a441', 'corto', '#f5cfac'], es: ['#3f7dfb', '#2a1a12', 'corto', '#f0c29a'] };
    this.cli = {}; this.camK = {}; this.gente = {};
    for (const [k, tema] of Object.entries(temas)) { const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema }); r.mundo.position.x = this.OFF[k]; r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false; this.bar[k] = r;
      const p = poblar(r.mundo, r.mesas); this.gente[k] = p.gente; this.camK[k] = p.camarero; p.cocinero.g.visible = k === 'es';
      const M = r.mesas[0], [cm, pe, pz, pi] = ropa[k]; const m = muneco({ camisa: cm, pantalon: '#24324a', pelo: pe, peinado: pz, piel: pi }); m.sentar(); m.g.position.set(M.x, 0, M.z + 0.72); m.g.rotation.y = Math.PI; r.mundo.add(m.g); this.cli[k] = m; }
    const B = this.bar, M = this.M = B.es.mesas[0];
    const taburete = (mundo, x, z) => { const s = new THREE.Group(); s.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), matJ('#8a4b2b', 0.6)), 0, 0.45, 0)); s.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 10), matJ('#5e2f18')), 0, 0.22, 0)); s.position.set(x, 0, z); mundo.add(s); };
    const amigo = (k, x, z, ry, op) => { const m = muneco(op); m.sentar(); m.g.position.set(M.x + x, 0, M.z + z); m.g.rotation.y = ry; B[k].mundo.add(m.g); if (Math.abs(x) > 0.5) taburete(B[k].mundo, M.x + x * 1.02, M.z + z); return m; };
    // EE. UU.: hamburguesa y carpeta de la cuenta
    const burger = this.burger = new THREE.Group(); burger.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.03, 20), matJ('#d9a055')), 0, 0.015, 0)); burger.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 20), matJ('#5a3020')), 0, 0.045, 0)); burger.add(enK(caja(0.15, 0.008, 0.15, '#ffc400', 0.003), 0, 0.064, 0));
    const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), matJ('#e0a24a')); tapa.position.y = 0.068; burger.add(tapa); burger.position.set(M.x, 0.8, M.z + 0.3); B.us.mundo.add(burger);
    this.carpeta = caja(0.14, 0.015, 0.2, '#1d1b22', 0.004); this.carpeta.position.set(M.x + 0.2, 0.8, M.z + 0.2); B.us.mundo.add(this.carpeta);
    // Japón: moneda de propina
    this.moneda = enK(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.006, 20), new THREE.MeshStandardMaterial({ color: '#e8b830', metalness: 0.9, roughness: 0.25 })), 0, 0, 0); B.jp.mundo.add(this.moneda);
    // Italia: cesta de pan
    const cesta = new THREE.Group(); cesta.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.06, 20), matJ('#a8743a')), 0, 0.03, 0)); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.08, 6, 10), matJ('#e8b96a')); b.position.set(-0.04 + i * 0.03, 0.08, (i % 2) * 0.03 - 0.015); b.rotation.set(0.3, i, 1.2); cesta.add(b); } cesta.position.set(M.x - 0.12, 0.79, M.z + 0.2); B.it.mundo.add(cesta);
    // Alemania: cuatro amigos, jarras y calculadora
    this.alemanes = [amigo('de', -0.75, 0.0, Math.PI / 2, { camisa: '#d62839', pantalon: '#24324a', pelo: '#d9a441', peinado: 'corto', piel: '#f5cfac' }), amigo('de', 0.75, 0.0, -Math.PI / 2, { camisa: '#ffb020', pantalon: '#2f3a56', pelo: '#7a3d1d', peinado: 'largo', piel: '#f0c29a' }), amigo('de', 0, -0.72, 0, { camisa: '#7a5ad6', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#e9b48c' })];
    [[-0.25, 0.05], [0.25, 0.0], [0.0, -0.25], [0.05, 0.3]].forEach(([x, z]) => { const j = new THREE.Group(); j.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 16), new THREE.MeshStandardMaterial({ color: '#f2a72a', transparent: true, opacity: 0.85 })), 0, 0.08, 0)); j.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16), matJ('#fffaf0')), 0, 0.17, 0)); j.position.set(M.x + x, 0.79, M.z + z); B.de.mundo.add(j); });
    const calc = caja(0.08, 0.02, 0.12, '#2a2d35', 0.005); calc.position.set(0, -0.06, 0.04); this.camK.de.bD.mano.add(calc); this.camK.de.bandeja.visible = false;
    // España: dos amigos para la pelea, carteras, tarjeta y móvil
    this.esA = [amigo('es', -0.75, 0.0, Math.PI / 2, { camisa: '#ff4d8d', pantalon: '#24324a', pelo: '#111', peinado: 'largo', piel: '#e9b48c' }), amigo('es', 0.75, 0.0, -Math.PI / 2, { camisa: '#ffb020', pantalon: '#2f3a56', pelo: '#7a3d1d', peinado: 'corto', piel: '#c98d63' })];
    this.carteras = [this.cli.es, ...this.esA].map(m => { const c = caja(0.1, 0.03, 0.075, '#6b3a22', 0.008); c.position.set(0, -0.09, 0.03); m.bD.mano.add(c); return c; });
    const tj = this.tjE = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x - 0.32, 0.79, M.z + 0.08); tj.rotation.y = -1.2; B.es.mundo.add(tj);
    B.es.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(-1.2), 0, Math.cos(-1.2)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; B.es.mundo.add(this.mv); this.on = ondas();
    const w = palabras, c = this.c = { us: cue('estados'), jp: cue('japon'), it: cue('italia'), de: cue('alemania'), espana: cue('espana'), firmas: cue('firmas'), quince: cue('quince'), luego: cue('luego'), pelea: cue('pelea'), pero: cue('pero'), tarjeta: cue('tarjeta'), pides: cue('pides'), pagas: cue('pagas', 2), treinta: cue('treinta'), acabar: cue('acabar'), ni: cue('ni'), pan: cue('pan'), centimo: cue('centimo') };
    c.es = c.espana - 0.25; c.fin = w[w.length - 1].fin + 1.3; duracion = c.fin; c.tap = c.tarjeta + 0.35;
    this.T = { us: 30, jp: 60, it: 120, de: 180, es: 900 };
    this.cortes = [0, c.us - 0.12, c.acabar - 0.05, c.jp - 0.12, c.ni - 0.1, c.it - 0.12, c.pan - 0.3, c.de - 0.12, c.centimo - 0.1, c.es - 0.12, c.quince - 0.05, c.luego - 0.08, c.pero - 0.08, c.pagas - 0.15, c.treinta - 0.05];
    efectos = [['hit', 0.02], ...[0, 1, 2, 3, 4].map(i => ['pop', 0.05 + i * 0.14]), ...['us', 'jp', 'it', 'de', 'es'].map(k => ['whoosh', c[k] - 0.2]), ...['us', 'jp', 'it', 'de', 'es'].map(k => ['impresora', c[k] + 0.05]),
      ['tap', c.acabar + 0.1], ['buzz', c.acabar + 0.6], ['ding', c.ni + 0.2], ['tap', c.ni + 0.05], ['buzz', c.pan + 0.05], ...[0, 1, 2, 3].map(i => ['pop', c.centimo - 0.3 + i * 0.12]), ['ding', c.centimo + 0.3],
      ['tick', c.firmas + 0.2], ['tick', c.firmas + 0.45], ['tick', c.firmas + 0.7], ['buzz', c.quince + 0.1], ['hit', c.luego], ['hit', c.pelea], ['tap', c.pelea + 0.4], ['tap', c.pelea + 0.7], ['whoosh', c.pero - 0.1], ['tap', c.tap], ['ding', c.tap + 0.15], ['ding', c.pagas + 0.3], ['hit', c.treinta], ['pop', c.treinta + 0.05], ['ding', c.treinta + 0.5]];
    this.musica = 'carrera_cuenta'; this.volMusica = 0.45;
  },
  pais(t) { const c = this.c; return t < c.us - 0.12 ? 'gancho' : t < c.jp - 0.12 ? 'us' : t < c.it - 0.12 ? 'jp' : t < c.de - 0.12 ? 'it' : t < c.es - 0.12 ? 'de' : 'es'; },
  manoFirma(m, t) { m.bD.hombro.rotation.set(-2.25 + 0.13 * Math.sin(t * 15), 0, 0.45 + 0.14 * Math.sin(t * 7.5)); m.bD.codo.rotation.x = -0.55 + 0.1 * Math.sin(t * 15 + 1); },
  actualizar(t) {
    const c = this.c, B = this.bar, O = this.OFF, M = this.M, P = this.pais(t);
    const vis = P === 'gancho' ? 'es' : P; for (const k in B) B[k].mundo.visible = k === vis; this.on.visible = vis === 'es'; const off = O[vis]; this.sol.position.set(off - 4, 9, 5); this.sol.target.position.set(off, 0, -2);
    this.gente[vis].forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); });
    const sienta = (m, i = 1) => { m.reset(); m.sentar(); m.respirar(t, i); m.cejas.forEach(ce => (ce.rotation.z = 0)); };
    const enfado = m => { m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); m.boca.scale.set(1.3, 0.45, 0.5); };
    // EE. UU.: comiendo; el camarero deja la cuenta antes de acabar
    { const m = this.cli.us, k = this.camK.us, a = c.us - 0.12; sienta(m); const come = t < c.acabar + 0.1; m.bD.hombro.rotation.set(come ? -1.6 + Math.sin(t * 8) * 0.15 : -0.6, 0, 0.2); m.bD.codo.rotation.x = come ? -1.6 : -0.4; this.burger.position.set(M.x + (come ? 0.08 : 0), come ? 1.08 : 0.8, M.z + (come ? 0.45 : 0.3)); if (come) m.hablar(t, 0.6);
      k.reset(); const qa = clamp((t - a - 0.3) / 0.7); k.g.position.set(lerp(M.x + 2.2, M.x + 0.75, qa), 0, M.z + 0.15); k.g.rotation.y = -Math.PI / 2; if (qa < 1) k.andar(t * 3.5, 1.1); else { k.bD.hombro.rotation.set(-0.9, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); }
      this.carpeta.visible = t > c.acabar + 0.05; if (t > c.acabar + 0.1) { m.boca.scale.set(1, 1.3, 0.5); m.cabeza.rotation.set(0.2, 0.4, 0); } }
    // Japón: deja una moneda; el camarero se la devuelve con reverencia
    { const m = this.cli.jp, k = this.camK.jp; sienta(m); const q = clamp((t - c.ni) / 0.5); this.moneda.position.set(M.x + lerp(0.25, 0.05, q), 0.795, M.z + lerp(0.05, 0.42, q)); this.moneda.visible = t > c.jp + 0.4;
      if (t < c.ni) { m.bD.hombro.rotation.set(-0.9, 0, 0.3); m.bD.codo.rotation.x = -0.5; } else { m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.3)); m.boca.scale.set(1, 1.2, 0.5); }
      k.reset(); k.bandeja.visible = false; k.g.position.set(M.x + 0.95, 0, M.z + 0.1); k.g.rotation.y = -Math.PI / 2; k.raiz.rotation.x = 0.7 * Math.sin(Math.PI * clamp((t - c.ni + 0.1) / 0.9)); if (t > c.ni) { k.bD.hombro.rotation.set(-1.1, 0, 0); k.bD.codo.rotation.x = -0.3; } }
    // Italia: el pan
    { const m = this.cli.it, k = this.camK.it; sienta(m); if (t > c.pan - 0.3) { m.cabeza.rotation.set(0.35, -0.3, 0); m.boca.scale.set(1.1, 1.3, 0.5); m.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? -1 : 1) * 0.35)); m.bI.hombro.rotation.set(-1.2, 0, -0.5); m.bI.codo.rotation.x = -1.0; } k.reset(); k.g.position.set(M.x + 0.8, 0, M.z + 0.2); k.g.rotation.y = -Math.PI / 2; k.respirar(t, 2); k.bD.hombro.rotation.set(-1.0, 0, 0); }
    // Alemania: ¿juntos o separados?, calculadora
    { const m = this.cli.de, k = this.camK.de; sienta(m); this.alemanes.forEach((a, i) => { sienta(a, i + 2); a.cabeza.rotation.y = Math.sin(t * 2 + i) * 0.3; if (Math.sin(t * 3 + i) > 0.3) a.hablar(t + i, 0.6); });
      k.reset(); k.g.position.set(M.x + 0.55, 0, M.z + 0.95); k.g.rotation.y = -2.3; k.respirar(t, 2); k.bD.hombro.rotation.set(-1.3, 0, 0.1); k.bD.codo.rotation.x = -1.0; k.cabeza.rotation.x = 0.35; if (t > c.de + 0.3 && t < c.centimo) k.hablar(t, 0.8); k.cejas.forEach((ce, qq) => (ce.rotation.z = (qq ? 1 : -1) * 0.2)); }
    // España: firma en el aire, pelea por pagar, tarjeta
    { const m = this.cli.es, k = this.camK.es, [a1, a2] = this.esA; sienta(m); sienta(a1, 2); sienta(a2, 3); this.carteras.forEach(cc => (cc.visible = false)); this.tjE.visible = P !== 'gancho'; k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
      const firma = P === 'gancho' || entre(t, c.firmas - 0.1, c.luego - 0.08); if (firma) { this.manoFirma(m, t); enfado(m); }
      if (t < c.luego - 0.08) { const qa = ((t * 0.35) % 1); k.g.position.set(lerp(-2.6, 2.6, qa), 0, M.z - 1.6); k.g.rotation.y = Math.PI / 2; k.andar(t * 2.4, 1); k.cabeza.rotation.y = 0.7; }
      else if (t < c.treinta - 0.1) { k.g.position.set(M.x + 2.5, 0, M.z - 1.4); k.g.rotation.y = -1.2; k.respirar(t, 2); }
      else { const qa = ease(clamp((t - c.treinta + 0.1) / 0.5)); k.g.position.set(lerp(M.x + 2.0, M.x + 0.55, qa), 0, lerp(M.z - 1.4, M.z + 0.85, qa)); k.g.rotation.y = qa < 1 ? -0.6 : -2.4; if (qa < 1) k.andar(t * 3, 1); else k.boca.scale.set(1.4, 0.4, 0.5); }
      const pelea = entre(t, c.luego - 0.08, c.pero + 0.2) || (t > c.pagas && t < c.treinta + 0.6);
      if (pelea) [m, a1, a2].forEach((p, j) => { const f = t * 9 + j * 2.1, congelado = t > c.pagas; this.carteras[j].visible = true; p.bD.hombro.rotation.set(congelado ? -1.6 : -1.45 + 0.25 * Math.sin(f), 0, (1 - j) * 0.25 * (j === 0 ? 0 : 1)); p.bD.codo.rotation.x = -0.1; if (!congelado) { p.bI.hombro.rotation.set(-0.9, 0, 0.3 * Math.sin(f + 1)); p.raiz.rotation.z = 0.08 * Math.sin(f * 0.5); p.hablar(t + j, 1); } enfado(p); if (congelado) { p.boca.scale.set(1, 1.3, 0.5); p.cejas.forEach(ce => (ce.rotation.z = 0)); p.cabeza.rotation.y = j === 0 ? 0.6 : j === 2 ? -0.9 : 0; } });
      if (pelea && t > c.pagas) a1.bD.hombro.rotation.set(-0.3, 0, 0);
      const toca = entre(t, c.pero - 0.05, c.treinta + 1.6); this.mv.visible = toca;
      if (toca) { const q = prog(t, c.pero - 0.05, c.tap); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm));
        this.mv.userData.pantalla(t < c.tap + 0.1 ? 'bloqueo' : t < c.pagas + 0.2 ? 'cuenta' : 'okVerde', t < c.tap + 0.1 ? { hora: '15:42', dia: 'domingo' } : { titulo: 'Pagado', sub: '28,50 € · Mesa 4', k: 1 }); a1.bD.hombro.rotation.set(-1.15, 0, 0.1); a1.bD.codo.rotation.x = -0.5; a1.cabeza.rotation.x = 0.25; }
      this.on.userData.actualizar(t, toca && t > c.tap - 0.05 && t < c.tap + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen); }
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px + off, py, pz); cam.lookAt(lx + off, ly, lz); fov = f; };
    const cz = M.z + 0.72;
    switch (n) {
      case 0: pon(M.x - 0.05 - d * 0.1, 1.4, M.z - 1.75 + d * 0.25, M.x - 0.28, 1.5, cz, 56); break;
      case 1: pon(M.x + 1.4, 1.5, M.z - 1.3 - d * 0.1, M.x + 0.3, 1.1, M.z + 0.4, 50); break;
      case 2: pon(M.x + 0.25, 1.35, M.z - 0.85, M.x, 1.15, M.z + 0.45, 46); break;
      case 3: pon(M.x - 1.2, 1.5, M.z - 1.4 - d * 0.1, M.x + 0.35, 1.0, M.z + 0.3, 50); break;
      case 4: pon(M.x - 0.8, 1.5, M.z - 1.9, M.x + 0.45, 1.0, M.z + 0.3, 52); break;
      case 5: pon(M.x + 0.3, 1.45, M.z - 1.1 - d * 0.1, M.x, 1.2, cz, 48); break;
      case 6: pon(M.x - 0.5, 1.2, M.z - 0.45, M.x - 0.1, 0.9, M.z + 0.3, 44); break;
      case 7: pon(M.x - 1.6, 2.1, M.z - 1.8 - d * 0.1, M.x, 0.95, M.z, 52); break;
      case 8: pon(M.x + 1.3, 1.7, M.z - 1.6, M.x - 0.1, 1.05, M.z + 0.2, 50); break;
      case 9: pon(M.x - 0.05, 1.4, M.z - 1.5 - d * 0.1, M.x - 0.28, 1.5, cz, 54); break;
      case 10: pon(M.x - 0.45, 1.3, M.z - 0.95, M.x - 0.3, 1.5, cz, 50); break;
      case 11: pon(M.x + 0.2, 1.9, M.z - 1.7 - d * 0.15, M.x, 1.05, M.z + 0.1, 54); break;
      case 12: { const q = this.cen, nn = this.nrm; pon(q.x + nn.x * 0.75, q.y + 0.42, q.z + nn.z * 0.75 + 0.25, q.x, q.y + 0.05, q.z, 46); break; }
      case 13: { const q = this.cen, nn = this.nrm; pon(q.x + nn.x * 0.62, q.y + 0.38, q.z + nn.z * 0.62 + 0.2, q.x, q.y + 0.05, q.z, 46); break; }
      case 14: pon(M.x + 0.5, 2.1, M.z - 2.4 + d * 0.2, M.x + 0.2, 1.0, M.z + 0.3, 56); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [this.cli[vis], this.camK[vis]]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const g of [0.02, c.acabar + 0.1, c.pan, c.quince, c.luego, c.pelea, c.treinta]) { const d = t - g; if (d >= 0 && d < 0.3) { temblor = Math.max(temblor, (1 - d / 0.3) * 12); zoom = Math.max(zoom, 1 + 0.06 * (1 - d / 0.3)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.4 * (1 - d / 0.1)); }
    if (entre(t, c.luego, c.pero)) temblor = Math.max(temblor, 4);
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, P = this.pais(t); const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const nombres = { us: 'EE. UU.', jp: 'JAPÓN', it: 'ITALIA', de: 'ALEMANIA', es: 'ESPAÑA' };
    const papel = (w, h) => { C.beginPath(); C.moveTo(0, 0); C.lineTo(w, 0); C.lineTo(w, h); const n = Math.round(w / 24); for (let i = n; i >= 0; i--) C.lineTo(i * w / n, h + (i % 2 ? 12 : 0)); C.closePath(); C.fill(); };
    // firma en el aire: estela de la mano
    if (P === 'gancho' || entre(t, c.firmas - 0.1, c.luego - 0.1)) { const m = this.cli.es, pts = [], v = new THREE.Vector3(); for (let k = 0; k <= 14; k++) { this.manoFirma(m, t - k * 0.035); m.g.updateMatrixWorld(true); m.bD.mano.getWorldPosition(v); const [x, y, ok] = proyectar(v); if (ok) pts.push([x, y]); } this.manoFirma(m, t);
      C.save(); C.strokeStyle = '#ffe680'; C.lineCap = 'round'; C.lineJoin = 'round'; C.shadowColor = '#ffb020'; C.shadowBlur = 28; for (let k = 1; k < pts.length; k++) { C.globalAlpha = 1 - k / (pts.length + 2); C.lineWidth = 26 - k * 1.2; C.beginPath(); C.moveTo(...pts[k - 1]); C.lineTo(...pts[k]); C.stroke(); } C.restore(); }
    // gancho: título y 5 tickets con bandera que caen de la impresora
    if (P === 'gancho') { const k = entra(t, -0.45); C.save(); C.translate(W / 2, 220); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 68px Inter, ${FUENTE}`;
      [['¿CUÁNTO TARDAN', '#fff'], ['EN TRAERTE', '#fff'], ['LA CUENTA? 🧾', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 90 - 42, w2, 84, 14); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 90 + 3); }); C.restore();
      ['us', 'jp', 'it', 'de', 'es'].forEach((p, i) => { const t0 = -0.35 + i * 0.14; if (t < t0) return; const q = clamp((t - t0) / 0.35), x = W / 2 + (i - 2) * 200, sw = Math.sin(t * 5 + i) * 0.05 * (1 - q * 0.5); const h = 250 * ease(q);
        C.save(); C.translate(x, 470); C.rotate(sw + (i - 2) * 0.03); C.translate(-85, 0); C.fillStyle = '#fbfaf5'; C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 16; papel(170, h); C.shadowBlur = 0; C.save(); C.beginPath(); C.rect(0, 0, 170, h); C.clip();
        pintaBandera(C, p, 25, 20, 120, 80); C.fillStyle = '#111'; C.font = `800 22px 'DejaVu Sans Mono', monospace`; C.textAlign = 'center'; C.fillText('CUENTA', 85, 130); C.strokeStyle = '#bbb'; C.setLineDash([6, 6]); C.beginPath(); C.moveTo(15, 150); C.lineTo(155, 150); C.stroke(); C.setLineDash([]);
        const sp = Math.floor((t - t0) * [37, 29, 41, 23, 31][i] + i * 11); C.fillStyle = ['#16a34a', '#d97706', '#d62839'][(sp >> 2) % 3]; C.font = `800 40px 'DejaVu Sans Mono', monospace`; C.fillText(`${sp % 9}:${String((sp * 13) % 60).padStart(2, '0')}`, 85, 205); C.restore(); C.restore(); });
      if (t > 0.5) { const k2 = entra(t, 0.5); C.save(); C.translate(W / 2, 820); C.scale(k2, k2); C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿QUIÉN TARDA MÁS? ⏱'; const w2 = C.measureText(l).width + 48; C.fillStyle = '#d62839'; rr(C, -w2 / 2, -42, w2, 84, 42); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore(); } }
    // ticket del país (arriba a la izquierda), se imprime
    if (P !== 'gancho') { const a = c[P] - 0.12, q = ease(clamp((t - a) / 0.55)); const lineas = { us: [['Burger', '14,00'], ['Soda', '3,00']], jp: [['Ramen', '1.200 ¥'], ['Té', '0 ¥']], it: [['Pizza', '9,00'], ['Vino', '5,00']], de: [['Bier ×4', '18,00'], ['Wurst ×4', '31,48']], es: [['Cañas ×6', '15,00'], ['Bravas ×2', '13,50']] }[P];
      let tiempo = this.T[P] * ease(clamp((t - a - 0.3) / 1.0)), extra = { us: ['PROPINA: 20 % 😬', '#d62839'], jp: ['PROPINA: ¡NO! 🙅', '#d62839'], it: ['PANE E COPERTO: 3,00 €', '#d62839'], de: ['4 × 12,37 € · ¡AL CÉNTIMO!', '#16a34a'], es: ['FIRMA EN EL AIRE ✍️', '#d62839'] }[P];
      if (P === 'es') { tiempo = 900 * ease(clamp((t - c.firmas) / (c.quince + 0.3 - c.firmas))); if (t > c.luego - 0.1) extra = ['+ PELEA POR PAGAR 🥊', '#d62839']; if (t > c.pagas) { tiempo = lerp(900, 30, ease(clamp((t - c.pagas) / (c.treinta - c.pagas)))); extra = ['PAGADO DESDE EL MÓVIL ✓', '#16a34a']; } }
      const mostrarExtra = P === 'us' ? t > c.acabar + 0.6 : P === 'jp' ? t > c.ni : P === 'it' ? t > c.pan - 0.3 : P === 'de' ? t > c.centimo - 0.3 : t > c.firmas;
      const Wt = 470, Ht = 400; C.save(); C.translate(40, 250); C.rotate(-0.03); C.fillStyle = '#fbfaf5'; C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 22; papel(Wt, Ht * q); C.shadowBlur = 0; C.save(); C.beginPath(); C.rect(0, 0, Wt, Ht * q); C.clip();
      pintaBandera(C, P, 24, 22, 90, 60); C.fillStyle = '#111'; C.textBaseline = 'middle'; C.textAlign = 'left'; C.font = `900 44px Inter, ${FUENTE}`; C.fillText(nombres[P], 132, 54);
      C.font = `700 28px 'DejaVu Sans Mono', monospace`; lineas.forEach(([l, v], i) => { C.textAlign = 'left'; C.fillText(l, 26, 122 + i * 40); C.textAlign = 'right'; C.fillText(v, Wt - 26, 122 + i * 40); });
      C.strokeStyle = '#999'; C.setLineDash([8, 7]); C.beginPath(); C.moveTo(20, 196); C.lineTo(Wt - 20, 196); C.stroke(); C.setLineDash([]);
      const rojo = P === 'es' && tiempo > 300; C.textAlign = 'left'; C.font = `800 30px Inter, ${FUENTE}`; C.fillText('⏱ TIEMPO', 26, 248); C.textAlign = 'right'; C.font = `900 64px 'DejaVu Sans Mono', monospace`; C.fillStyle = rojo ? '#d62839' : '#16a34a'; C.fillText(mmss(tiempo), Wt - 26, 248);
      if (mostrarExtra) { const kk = entra(t, P === 'es' && t > c.pagas ? c.pagas : P === 'es' && t > c.luego - 0.1 ? c.luego - 0.1 : a + 0.6); C.save(); C.translate(Wt / 2, 330); C.scale(kk, kk); C.rotate(-0.04); C.font = `900 ${extra[0].length > 20 ? 30 : 36}px Inter, ${FUENTE}`; C.textAlign = 'center'; const w2 = C.measureText(extra[0]).width + 34; C.strokeStyle = extra[1]; C.lineWidth = 5; rr(C, -w2 / 2, -32, w2, 64, 10); C.stroke(); C.fillStyle = extra[1]; C.fillText(extra[0], 0, 2); C.restore(); }
      C.restore(); C.restore();
      if (P === 'es' && t > c.pagas + 0.1) { const kk = entra(t, c.pagas + 0.1); C.save(); C.translate(330, 700); C.rotate(-0.2); C.scale(kk * 0.9, kk * 0.9); C.strokeStyle = '#16a34a'; C.lineWidth = 8; C.font = `900 70px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; rr(C, -150, -50, 300, 100, 14); C.stroke(); C.fillStyle = '#16a34a'; C.fillText('PAGADO', 0, 4); C.restore(); } }
    // ranking de tickets (arriba a la derecha)
    if (P !== 'gancho') { const filas = []; const add = (k, v, a) => { if (t > a) filas.push([k, v]); }; add('us', 30, c.us + 1.0); add('jp', 60, c.jp + 1.0); add('it', 120, c.it + 1.0); add('de', 180, c.de + 1.0); add('es', t > c.treinta ? 30 : 900, c.quince + 0.3); filas.sort((x, y) => x[1] - y[1] || (x[0] === 'es' ? -1 : 1));
      C.save(); C.translate(W - 40, 250); C.textAlign = 'right'; C.font = `900 26px Inter, ${FUENTE}`; C.fillStyle = 'rgba(255,255,255,0.9)'; C.shadowColor = '#000'; C.shadowBlur = 8; C.fillText('RANKING', 0, -14); C.shadowBlur = 0;
      filas.forEach(([k, v], i) => { const y = i * 66; C.fillStyle = '#fbfaf5'; rr(C, -300, y, 300, 56, 8); C.fill(); C.fillStyle = '#111'; C.font = `900 28px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(`${i + 1}.`, -290, y + 29); pintaBandera(C, k, -248, y + 12, 48, 32); C.font = `800 32px 'DejaVu Sans Mono', monospace`; C.textAlign = 'right'; C.fillStyle = v > 300 ? '#d62839' : '#16a34a'; C.fillText(mmss(v), -14, y + 30); }); C.restore(); }
    // bocadillos
    const bocadillo = (txt, X, Y, a, b, col = '#fff', tam = 66) => { if (!entre(t, a, b)) return; const k = entra(t, a); C.save(); C.translate(X, Y); C.scale(k, k); C.rotate(-0.06); C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 60; C.fillStyle = col; rr(C, -w2 / 2, -tam * 0.85, w2, tam * 1.7, 40); C.fill(); C.fillStyle = '#111'; C.fillText(txt, 0, 4); C.restore(); };
    bocadillo('¿ZUSAMMEN ODER GETRENNT?', W / 2, 900, c.de + 0.3, c.centimo + 0.2, '#ffd34d', 46);
    bocadillo('¡QUE PAGO YO!', W / 2 - 150, 860, c.pelea - 0.1, c.pero - 0.1, '#ffd34d'); bocadillo('¡NI HABLAR!', W / 2 + 170, 1010, c.pelea + 0.25, c.pero - 0.1);
    if (entre(t, c.ni + 0.35, c.it - 0.15)) { const [px, py] = proyectar(this.moneda.getWorldPosition(new THREE.Vector3())); pildora('🪙 ¡PROPINA DEVUELTA!', clamp(px, 300, W - 300), py - 160, entra(t, c.ni + 0.35), { tono: 'rojo', tam: 42 }); }
    if (entre(t, c.tap + 0.15, c.pagas - 0.1)) { const [px, py] = proyectar(this.cen); pildora('PEDIR LA CUENTA ✓', px, py - 280, entra(t, c.tap + 0.15), { tono: 'verde', tam: 44 }); }
    if (t > c.treinta) { confeti(t, c.treinta, 17); const k = entra(t, c.treinta + 0.1); C.save(); C.translate(W / 2, 900); C.scale(k, k); C.font = `900 56px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '🏆 ESPAÑA 1.ª · ¡SIN PROPINA!'; const w2 = C.measureText(l).width + 60; C.fillStyle = '#3ddc84'; rr(C, -w2 / 2, -50, w2, 100, 22); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 4); C.restore(); }
    if (t > c.treinta + 0.6) { const k = entra(t, c.treinta + 0.6); C.save(); C.translate(W / 2, 1040); C.scale(k, k); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Quién paga en tu grupo? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = 'rgba(255,255,255,0.95)'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*en clave de humor', W - 50, H - 60); C.restore();
  },
};

// ---------- «Si pedir en un bar fuera un videojuego»: niveles, vidas, jefe final (la cuenta un sábado) y objeto legendario (la tarjeta) ----------
V['juego'] = { ...comunCapa, estilo: 'juego',
  async montar() {
    ['videojuego', 'facil', 'nada', 'tinto', 'verano', 'sabado', 'falla', 'cura', 'legendario', 'tarjeta', 'critico', 'completado'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'clasico' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); this.gente = p.gente; this.k = p.camarero; this.cocinero = p.cocinero;
    const M = this.M = r.mesas[0];
    const yo = this.yo = muneco({ camisa: '#3f7dfb', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); r.mundo.add(yo.g);
    this.luzRoja = new THREE.PointLight('#ff2030', 0, 9, 1.2); this.luzRoja.position.set(0, 3, 0); r.mundo.add(this.luzRoja);
    // tinto de verano (vaso rojo con hielo y limón)
    const tinto = this.tinto = new THREE.Group(); tinto.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.15, 18), new THREE.MeshStandardMaterial({ color: '#b3132b', transparent: true, opacity: 0.85, roughness: 0.15 })), 0, 0.075, 0));
    const lim = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 18), matJ('#f4e04d', 0.6)); lim.rotation.x = Math.PI / 2; lim.position.set(0.04, 0.15, 0); tinto.add(lim); tinto.position.set(M.x + 0.05, 0.79, M.z + 0.32); tinto.visible = false; r.mundo.add(tinto);
    // cofre dorado con la tarjeta dentro
    const cofre = this.cofre = new THREE.Group(); const oro = new THREE.MeshStandardMaterial({ color: '#e8b830', metalness: 0.85, roughness: 0.25, emissive: '#5a3a00', emissiveIntensity: 0.4 }), madera = matJ('#7a3f22', 0.7);
    cofre.add(enK(caja(0.34, 0.16, 0.22, '#7a3f22', 0.02), 0, 0.08, 0)); [-0.12, 0.12].forEach(x => cofre.add(enK(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.23), oro), x, 0.085, 0)));
    const tapaC = this.tapaC = new THREE.Group(); tapaC.position.set(0, 0.16, -0.11); const tc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 20, 1, false, 0, Math.PI), madera); tc.rotation.z = Math.PI / 2; tc.position.z = 0.11; tapaC.add(tc); cofre.add(tapaC);
    cofre.position.set(M.x - 0.05, 0.79, M.z + 0.05); cofre.rotation.y = Math.PI; cofre.visible = false; r.mundo.add(cofre); this.luzCofre = new THREE.PointLight('#ffd27a', 0, 3, 1.4); this.luzCofre.position.set(M.x, 1.2, M.z + 0.1); r.mundo.add(this.luzCofre);
    const tj = this.tj2 = tarjetaMenu(); tj.scale.setScalar(0.3); tj.visible = false; r.mundo.add(tj); this.tjFin = new THREE.Vector3(M.x - 0.05, 0.79, M.z + 0.05);
    this.nrm = new THREE.Vector3(0, 0, 1); this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    this.cuentaK = caja(0.14, 0.015, 0.2, '#1d1b22', 0.004); this.cuentaK.position.set(0, -0.22, 0.12); this.k.bI.codo.add(this.cuentaK); this.cuentaK.visible = false;
    const w = palabras, c = this.c = { n1: cue('nivel') - 0.1, n2: cue('nivel', 2) - 0.1, uno: cue('uno', 2), dos: cue('dos', 2), nada: cue('nada'), n3: cue('nivel', 3) - 0.1, tinto: cue('tinto'), jefe: cue('y', 2) - 0.1, mano: cue('mano'), jefe2: cue('jefe', 2), pero: cue('pero'), tarjeta: cue('tarjeta'), golpe: cue('golpe'), win: cue('nivel', 4) - 0.05 };
    c.fin = w[w.length - 1].fin + 1.4; duracion = c.fin; c.cofre = c.pero - 0.05; c.tap = c.tarjeta + 0.2; c.chas = c.jefe2 + 0.5;
    this.cortes = [0, c.n1, c.n1 + 1.1, c.n2, c.n3, c.tinto - 0.3, c.jefe, c.mano - 0.1, c.jefe2 - 0.1, c.chas - 0.05, c.cofre, c.golpe - 0.05, c.win];
    efectos = [['moneda', 0.05], ['xp', c.n1 - 0.05], ['whoosh', c.n1 + 0.3], ['xp', c.n1 + 1.55], ['moneda', c.n1 + 1.6], ['xp', c.n2 - 0.05], ['miss', c.uno + 0.1], ['miss', c.dos + 0.1], ['miss', c.nada + 0.1], ['xp', c.n3 - 0.05], ['ding', c.tinto - 0.15], ['miss', c.tinto + 0.4],
      ['alarma', c.jefe], ['hit', c.jefe + 0.05], ['miss', c.mano + 0.3], ['xp', c.jefe2 + 0.25], ['tap', c.chas], ['miss', c.chas + 0.2], ['hit', c.chas + 0.2], ['cofre', c.cofre], ['tap', c.tap], ['critico', c.golpe], ['hit', c.golpe], ['pop', c.golpe + 0.3], ['pop', c.golpe + 0.45], ['moneda', c.win + 0.1]];
    this.musica = 'juego_8bit'; this.volMusica = 0.55;
  },
  vidas(t) { const c = this.c; let v = 6; for (const a of [c.uno + 0.1, c.dos + 0.1, c.nada + 0.1, c.tinto + 0.4, c.chas + 0.2]) if (t > a) v--; return t > c.win ? 6 : v; },
  xp(t) { const c = this.c; let x = 0; for (const [a, v] of [[c.n1 + 1.55, 100], [c.tinto + 0.4, -50], [c.golpe, 9949]]) if (t > a) x += v * (a === c.golpe ? ease(clamp((t - a) / 0.8)) : 1); return Math.max(0, Math.round(x)); },
  actualizar(t) {
    const c = this.c, M = this.M, yo = this.yo, k = this.k;
    this.gente.forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); });
    const jefeOn = entre(t, c.jefe, c.golpe + 0.5); this.luzRoja.intensity = jefeOn ? 14 + Math.sin(t * 12) * 6 : 0;
    // jugador: corre a la mesa en el nivel 1; luego sentado
    yo.reset(); yo.cejas.forEach(ce => (ce.rotation.z = 0));
    if (t < c.n1 + 1.5) { const q = clamp((t - c.n1 - 0.2) / 1.3), x = lerp(2.6, M.x, q) + Math.sin(q * Math.PI * 3) * 0.6 * (1 - q), z = lerp(3.0, M.z + 0.95, q); yo.sentado = false; yo.g.position.set(x, 0, z); yo.g.rotation.y = Math.atan2(M.x - 2.6, M.z + 0.95 - 3.0) + Math.cos(q * Math.PI * 3) * 0.5 * (1 - q); if (q > 0 && q < 1) yo.andar(t * 4.5, 1.4); if (t < c.n1 + 0.2) { yo.g.rotation.y = Math.PI; yo.bD.hombro.rotation.set(-2.7, 0, -0.2); } }
    else { yo.sentar(); yo.g.position.set(M.x, 0, M.z + 0.72); yo.g.rotation.y = Math.PI; yo.respirar(t, 1); }
    if (entre(t, c.n2, c.n3)) { yo.bD.hombro.rotation.set(-2.85 - (t > c.dos ? 0.1 : 0), 0, -0.2 + Math.sin(t * 8) * 0.1); if (t > c.dos) { yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); yo.boca.scale.set(1.3, 0.45, 0.5); } }
    if (entre(t, c.n3, c.jefe)) { if (t < c.tinto) yo.hablar(t, 0.7); else { yo.boca.scale.set(1.1, 1.3, 0.5); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); yo.cabeza.rotation.x = 0.3; } }
    this.tinto.visible = entre(t, c.tinto - 0.05, c.jefe);
    if (entre(t, c.jefe, c.cofre)) { yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); yo.boca.scale.set(1.3, 0.45, 0.5);
      if (entre(t, c.mano, c.jefe2)) yo.bD.hombro.rotation.set(-2.85, 0, -0.2); if (entre(t, c.jefe2, c.chas)) { yo.bD.hombro.rotation.set(-2.2, 0, -0.3); yo.hablar(t, 1); } if (entre(t, c.chas - 0.05, c.cofre)) { yo.bD.hombro.rotation.set(-1.9, 0, -0.5); yo.bD.codo.rotation.x = -0.8; yo.raiz.rotation.x = t > c.chas + 0.2 ? -0.15 : 0; } }
    // cofre y tarjeta
    this.cofre.visible = entre(t, c.cofre - 0.05, c.golpe + 0.6); const ab = ease(clamp((t - c.cofre - 0.1) / 0.4)); this.tapaC.rotation.x = -ab * 1.9; this.luzCofre.intensity = this.cofre.visible ? 6 * ab : 0;
    const tj = this.tj2; tj.visible = t > c.cofre + 0.2; if (tj.visible) { const q = ease(clamp((t - c.cofre - 0.2) / 0.6)), baja = ease(clamp((t - c.tarjeta + 0.5) / 0.4)); tj.position.set(this.tjFin.x, lerp(lerp(0.85, 1.35, q), this.tjFin.y, baja), this.tjFin.z); tj.rotation.y = (1 - baja) * t * 5; this.cofre.position.x = M.x - 0.05 + baja * 0.5; this.cofre.scale.setScalar(1 - baja); }
    if (t > c.tarjeta - 0.05) { this.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07); }
    const toca = entre(t, c.tarjeta - 0.05, c.win); this.mv.visible = toca; if (toca) { const q = prog(t, c.tarjeta - 0.05, c.tap); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t > c.tap + 0.1 ? 'cuenta' : 'bloqueo', t > c.tap + 0.1 ? {} : { hora: '23:47', dia: 'sábado' }); yo.bD.hombro.rotation.set(-1.15, 0, 0.1); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.25; }
    this.on.userData.actualizar(t, toca && t > c.tap - 0.05 && t < c.tap + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen || new THREE.Vector3());
    // camarero
    k.reset(); k.cejas.forEach(ce => { ce.rotation.z = 0; ce.position.y = 0.1; }); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0); k.g.scale.setScalar(1); this.cuentaK.visible = false;
    const pasa = (t0, t1, x0, x1, z) => { const q = clamp((t - t0) / (t1 - t0)); k.g.position.set(lerp(x0, x1, q), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 3, 1.1); k.cabeza.rotation.y = (x1 > x0 ? 1 : -1) * 0.7; };
    if (t < c.n2) pasa(-0.5, c.n2, -3.5, 3.5, M.z - 2.2);
    else if (t < c.n3) { const ps = [[c.uno, -1, M.z + 1.7], [c.dos, 1, M.z + 1.5], [c.nada, -1, M.z + 1.7]]; let hecho = false; for (const [a0, s0, z0] of ps) if (entre(t, a0 - 0.26, a0 + 0.26)) { pasa(a0 - 0.26, a0 + 0.26, 1.4 * s0, -1.4 * s0, z0); k.andar(t * 5, 1.5); hecho = true; } if (!hecho) k.g.position.set(-6, 0, M.z + 1.7); }
    else if (t < c.jefe) { const q = ease(clamp((t - c.n3 - 0.3) / 0.8)); k.g.position.set(lerp(2.5, M.x + 0.75, q), 0, lerp(-1.5, M.z + 0.3, q)); k.g.rotation.y = q < 1 ? -1.0 : -Math.PI / 2; if (q < 1) k.andar(t * 3, 1); else { k.bD.hombro.rotation.set(-0.8, 0, 0); k.boca.scale.set(1.4, 0.4, 0.5); } k.bandeja.visible = t < c.tinto - 0.05; }
    else if (t < c.golpe + 0.15) { k.g.position.set(M.x + 0.15, 0, M.z - 1.0); k.g.rotation.y = 0; k.g.scale.setScalar(1.35); k.respirar(t, 2); k.bandeja.visible = false; k.cejas.forEach((ce, q) => { ce.rotation.z = (q ? 1 : -1) * 0.55; ce.position.y = 0.08; }); k.boca.scale.set(1.5, 0.3, 0.5); k.bI.hombro.rotation.set(-0.3, 0, 0.5); k.bI.codo.rotation.x = -1.8; k.bD.hombro.rotation.set(-0.3, 0, -0.5); k.bD.codo.rotation.x = -1.8;
      if (entre(t, c.jefe2 + 0.2, c.chas)) { k.boca.scale.set(1.5, 0.45, 0.5); k.raiz.rotation.x = -0.1; } if (t > c.chas + 0.15) { k.raiz.rotation.x = 0.15; k.cabeza.rotation.x = 0.15; } }
    else { const q = ease(clamp((t - c.golpe - 0.15) / 0.6)); k.g.position.set(M.x + lerp(0.15, 0.75, q), 0, M.z + lerp(-1.0, 0.25, q)); k.g.rotation.y = q < 1 ? 0.4 : -Math.PI / 2; k.g.scale.setScalar(lerp(1.35, 1, q)); if (q < 1) k.andar(t * 3, 1); k.bandeja.visible = false; this.cuentaK.visible = true; k.boca.scale.set(1.5, 0.4, 0.5); k.cejas.forEach(ce => (ce.position.y = 0.12)); if (q >= 1) k.bI.hombro.rotation.set(-1.0, 0, 0); }
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); };
    const sh = jefeOn ? Math.sin(t * 40) * 0.015 : 0;
    switch (n) {
      case 0: pon(4.2 - d * 0.3, 4.4, 5.6 - d * 0.3, 0.4, 0.6, -0.6, 44); break;
      case 1: { const p = yo.g.position; pon(p.x + 1.6, 2.4, p.z + 2.2, p.x, 0.9, p.z, 50); break; }
      case 2: pon(M.x + 0.4, 1.5, M.z - 1.4 + d * 0.2, M.x, 1.25, M.z + 0.72, 50); break;
      case 3: pon(M.x + 0.2, 1.5, M.z - 1.6, M.x, 1.3, M.z + 1.4, 56); break;
      case 4: pon(M.x + 0.35, 1.3, M.z - 1.05 + d * 0.1, M.x, 1.25, M.z + 0.72, 48); break;
      case 5: pon(M.x - 0.55, 1.2, M.z - 0.55, M.x + 0.05, 0.95, M.z + 0.35, 46); break;
      case 6: { const hk = cara(k); pon(M.x - 0.1 + sh, 0.95 + sh, M.z + 0.55, hk.x, hk.y + 0.05, hk.z, 52); break; }
      case 7: case 9: pon(M.x + 0.45 + sh, 1.35, M.z - 0.75, M.x, 1.3, M.z + 0.72, 50); break;
      case 8: { const hk = cara(k); pon(M.x + 0.5 + sh, 1.3 + sh, M.z + 0.9, hk.x, hk.y - 0.1, hk.z, 50); break; }
      case 10: pon(M.x + 0.15, 1.45 - d * 0.1, M.z - 0.7, M.x - 0.05, 0.95, M.z + 0.1, 50); break;
      case 11: pon(M.x - 1.7 + sh, 2.0 + sh, M.z - 2.2, M.x + 0.3, 1.0, M.z + 0.1, 56); break;
      case 12: pon(M.x + 0.2, 1.6, M.z - 1.9 + d * 0.15, M.x + 0.35, 1.1, M.z + 0.4, 52); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [k, yo]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[c.jefe, 14], [c.chas + 0.2, 12], [c.golpe, 26], [c.win, 6]]) { const d = t - g; if (d >= 0 && d < 0.4) { temblor = Math.max(temblor, (1 - d / 0.4) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.4)); } if (d >= 0 && d < 0.1) flash = Math.max(flash, 0.6 * (1 - d / 0.1)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; const PX = `'DejaVu Sans Mono', monospace`;
    const pixTexto = (txt, x, y, tam, col, borde = '#111', al = 'center') => { C.save(); C.font = `900 ${tam}px ${PX}`; C.textAlign = al; C.textBaseline = 'middle'; C.lineJoin = 'miter'; C.lineWidth = tam * 0.22; C.strokeStyle = borde; C.strokeText(txt, x, y); C.fillStyle = col; C.fillText(txt, x, y); C.restore(); };
    // tinte rojo del jefe y viñeta
    if (entre(t, c.jefe, c.golpe + 0.3)) { C.save(); C.fillStyle = `rgba(255,0,30,${0.10 + 0.06 * Math.sin(t * 12)})`; C.fillRect(0, 0, W, H); C.restore(); }
    // pantalla de título
    if (t < c.n1) { C.save(); C.fillStyle = 'rgba(10,8,30,0.45)'; C.fillRect(0, 0, W, H); C.restore(); const k = entra(t, -0.3); C.save(); C.translate(W / 2, 560); C.scale(k, k); pixTexto('🎮', 0, -170, 110, '#fff', 'rgba(0,0,0,0)'); pixTexto('PEDIR EN', 0, -30, 96, '#ffd34d'); pixTexto('UN BAR', 0, 80, 120, '#ffd34d'); C.restore();
      if (Math.sin(t * 9) > -0.3) pixTexto('PRESS START ▶', W / 2, 820, 54, '#fff'); pixTexto('PLAYER 1: TÚ', W / 2, 920, 38, '#3ddc84'); }
    // HUD: vidas y XP
    if (t > c.n1) { const v = this.vidas(t); C.save(); C.translate(48, 190); pixTexto('PLAYER 1', 0, 0, 34, '#fff', '#111', 'left'); for (let i = 0; i < 6; i++) { const parpa = v === 1 && i === 0 && t < c.win && Math.sin(t * 20) < 0; C.font = `44px ${FUENTE}`; C.textBaseline = 'middle'; C.textAlign = 'left'; C.globalAlpha = parpa ? 0.3 : 1; C.fillText(i < v ? '❤️' : '🖤', i * 54, 56); C.globalAlpha = 1; } C.restore();
      pixTexto(`XP ${String(this.xp(t)).padStart(4, '0')}`, W - 48, 190, 40, '#ffd34d', '#111', 'right'); }
    // cartel de nivel
    const cartel = (t0, nom, sub, col) => { if (!entre(t, t0, t0 + 1.2)) return; const k = entra(t, t0), sal = clamp((t - t0 - 0.95) / 0.25); C.save(); C.translate(W / 2 + sal * W, 560); C.scale(k, k); C.fillStyle = 'rgba(10,8,30,0.85)'; C.fillRect(-470, -120, 940, 240); C.strokeStyle = col; C.lineWidth = 10; C.strokeRect(-470, -120, 940, 240); pixTexto(nom, 0, -45, 84, col); pixTexto(sub, 0, 60, 42, '#fff'); C.restore(); };
    cartel(c.n1, 'NIVEL 1', 'CONSEGUIR MESA ⭐', '#3ddc84'); cartel(c.n2, 'NIVEL 2', 'QUE TE MIRE ⭐⭐⭐', '#ffd34d'); cartel(c.n3, 'NIVEL 3', 'QUE NO SE EQUIVOQUE 💀', '#ff8a3d');
    if (entre(t, c.jefe, c.jefe + 1.1)) { const k = entra(t, c.jefe); C.save(); C.translate(W / 2, 600); C.scale(k, k); pixTexto('⚠ JEFE FINAL ⚠', 0, -40, 86, '#ff3b4d'); pixTexto('LA CUENTA UN SÁBADO', 0, 60, 52, '#fff'); C.restore(); }
    // barra de vida del jefe
    if (entre(t, c.jefe + 0.3, c.golpe + 0.9)) { let hp = 1; if (t > c.jefe2 + 0.25) hp = Math.min(1.25, 1 + 0.25 * clamp((t - c.jefe2 - 0.25) / 0.4)); if (t > c.golpe) hp = Math.max(0, 1.25 * (1 - ease(clamp((t - c.golpe) / 0.6)))); const k = entra(t, c.jefe + 0.3); C.save(); C.translate(W / 2, 330); C.scale(k, k);
      pixTexto('👹 CAMARERO DEL SÁBADO · LVL 99', 0, -38, 34, '#fff'); C.fillStyle = '#111'; C.fillRect(-440, -8, 880, 50); C.fillStyle = '#3a0a10'; C.fillRect(-432, 0, 864, 34); C.fillStyle = hp > 1 ? '#3ddc84' : '#ff3b4d'; C.fillRect(-432, 0, 864 * Math.min(1, hp), 34); if (hp > 1) { C.fillStyle = '#9dffb8'; C.fillRect(-432 + 864 * (2 - hp), 0, 864 * (hp - 1), 34); } C.restore(); }
    // golpes
    const pop = (txt, x, y, t0, col, tam = 80, dur = 0.8) => { if (!entre(t, t0, t0 + dur)) return; const q = (t - t0) / dur, k = entra(t, t0); C.save(); C.globalAlpha = 1 - Math.max(0, q - 0.7) / 0.3; C.translate(x, y - q * 80); C.rotate(-0.08); C.scale(k, k); pixTexto(txt, 0, 0, tam, col); C.restore(); };
    pop('+100 XP', W / 2, 760, c.n1 + 1.55, '#3ddc84'); pop('MISS!', W / 2 + 180, 700, c.uno + 0.1, '#ff3b4d', 96); pop('MISS!', W / 2 - 180, 760, c.dos + 0.1, '#ff3b4d', 96); pop('MISS!', W / 2, 700, c.nada + 0.1, '#ff3b4d', 110);
    if (entre(t, c.n3 + 0.1, c.tinto - 0.1)) { const k = entra(t, c.n3 + 0.1); C.save(); C.translate(W / 2 - 120, 780); C.scale(k, k); C.fillStyle = '#fff'; rr(C, -170, -55, 340, 110, 30); C.fill(); pixTexto('UNA CAÑA 🍺', 0, 2, 44, '#111', '#fff'); C.restore(); }
    pop('🍷 ¿¡TINTO!?', W / 2, 700, c.tinto + 0.05, '#ff3b4d', 70, 1.1); pop('-50 HP', W / 2 + 150, 820, c.tinto + 0.4, '#ff3b4d', 72);
    pop('MISS!', W / 2 - 160, 700, c.mano + 0.3, '#ff3b4d', 96); if (entre(t, c.jefe2 - 0.05, c.chas)) { const k = entra(t, c.jefe2 - 0.05); C.save(); C.translate(W / 2 - 100, 900); C.scale(k, k); C.fillStyle = '#ffd34d'; rr(C, -150, -55, 300, 110, 30); C.fill(); pixTexto('¡JEFE!', 0, 2, 60, '#111', '#ffd34d'); C.restore(); }
    pop('+HP 💚', W / 2 + 200, 440, c.jefe2 + 0.25, '#3ddc84', 64); pop('*CHAS*', W / 2 - 200, 820, c.chas, '#fff', 64, 0.5); pop('-1 ❤️', W / 2 + 160, 760, c.chas + 0.2, '#ff3b4d', 80);
    // objeto legendario
    if (entre(t, c.cofre + 0.3, c.golpe)) { const k = entra(t, c.cofre + 0.3); C.save(); C.translate(W / 2, 560); C.scale(k, k); for (let i = 0; i < 12; i++) { C.save(); C.rotate(i * Math.PI / 6 + t * 0.8); C.fillStyle = 'rgba(255,211,77,0.18)'; C.beginPath(); C.moveTo(0, 0); C.lineTo(-60, -560); C.lineTo(60, -560); C.fill(); C.restore(); }
      pixTexto('✨ OBJETO LEGENDARIO ✨', 0, -60, 52, '#ffd34d'); pixTexto('TARJETA DE LA MESA', 0, 20, 58, '#fff'); C.restore(); }
    if (entre(t, c.golpe, c.golpe + 1.0)) { const k = entra(t, c.golpe), q = t - c.golpe; C.save(); C.translate(W / 2 + Math.sin(t * 60) * 10, 620); C.scale(k * 1.1, k * 1.1); C.rotate(-0.08); pixTexto('CRITICAL HIT', 0, -60, 88, '#ffd34d'); pixTexto('×999', 0, 60, 130, '#ff3b4d'); C.restore();
      for (let i = 0; i < 40; i++) { const a = i * 2.39, r0 = q * (600 + (i % 7) * 90); C.fillStyle = ['#ff3b4d', '#ffd34d', '#fff', '#3ddc84'][i % 4]; C.globalAlpha = 1 - q; C.fillRect(W / 2 + Math.cos(a) * r0, 330 + Math.sin(a) * r0 * 0.6, 22, 22); C.globalAlpha = 1; } }
    // nivel completado
    if (t > c.win) { const k = entra(t, c.win); C.save(); C.fillStyle = 'rgba(10,8,30,0.55)'; C.fillRect(0, 0, W, H); C.translate(W / 2, 560); C.scale(k, k); pixTexto('LEVEL COMPLETE', 0, -150, 86, '#3ddc84'); pixTexto('🏆', 0, -40, 110, '#fff', 'rgba(0,0,0,0)');
      [['TIEMPO', '0:30'], ['INTENTOS', '1'], ['XP', '9999']].forEach(([a, b], i) => { if (t < c.win + 0.3 + i * 0.2) return; pixTexto(a, -260, 80 + i * 70, 44, '#fff', '#111', 'left'); pixTexto(b, 260, 80 + i * 70, 44, '#ffd34d', '#111', 'right'); }); C.restore();
      if (t > c.win + 1.0) { const k2 = entra(t, c.win + 1.0); C.save(); C.translate(W / 2, 1060); C.scale(k2, k2); C.font = `900 56px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿En qué nivel te quedas tú? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#fff'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); } }
    // líneas de pantalla retro
    C.save(); C.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 0; y < H; y += 6) C.fillRect(0, y, W, 2); C.restore();
  },
};

// ---------- «Cronometramos 5 formas de pedir la cuenta: ¿cuál es la más rápida?»: fichas que se destapan, cronómetro gigante y ranking final ----------
V['formas'] = { ...comunCapa, estilo: 'formas',
  async montar() {
    ['cronometrado', 'rapida', 'crees', 'doce', 'cuatro', 'sitio', 'truco', 'cafe', 'tres', 'abuelo', 'bano', 'medio', 'tarjeta', 'treinta'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); this.gente = p.gente; this.k = p.camarero; this.cocinero = p.cocinero;
    const M = this.M = r.mesas[0], A = this.A = r.mesas[3];
    this.gente.forEach(g => { if (Math.abs(g.g.position.x - A.x) < 0.1 && Math.abs(g.g.position.z - A.z) < 1) g.g.visible = false; });
    const yo = this.yo = muneco({ camisa: '#3f7dfb', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); r.mundo.add(yo.g);
    this.okupas = [muneco({ camisa: '#ff4d8d', pantalon: '#24324a', pelo: '#111', peinado: 'largo', piel: '#e9b48c' }), muneco({ camisa: '#ffb020', pantalon: '#2f3a56', pelo: '#7a3d1d', peinado: 'corto', piel: '#c98d63' })];
    this.okupas.forEach((m, i) => { m.sentar(); m.g.position.set(M.x, 0, M.z + (i ? -0.72 : 0.72)); m.g.rotation.y = i ? 0 : Math.PI; r.mundo.add(m.g); });
    // el abuelo y sus amigos (mesa 3)
    const ab = this.abuelo = muneco({ camisa: '#8a7a5a', pantalon: '#3a3a3a', pelo: '#d9d9d9', peinado: 'corto', piel: '#e9b48c' }); bigote(ab, '#d9d9d9'); const boina = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 10), matJ('#2a2a30', 0.8)); boina.scale.set(1.05, 0.35, 1.05); boina.position.set(0.03, 0.2, 0); ab.cabeza.add(boina); r.mundo.add(ab.g);
    this.colegas = [muneco({ camisa: '#5a6a8a', pantalon: '#333', pelo: '#bbbbbb', peinado: 'calvo', piel: '#f0c29a' }), muneco({ camisa: '#7a4a3a', pantalon: '#333', pelo: '#cccccc', peinado: 'corto', piel: '#d9a07a' })];
    this.colegas.forEach((m, i) => { m.sentar(); m.g.position.set(A.x + (i ? 0.75 : -0.75), 0, A.z); m.g.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; r.mundo.add(m.g); }); gafas(this.colegas[1]);
    // café y cuenta
    this.taza = tazaCafe(); this.taza.position.set(M.x + 0.08, 0.79, M.z + 0.35); this.taza.visible = false; r.mundo.add(this.taza);
    this.carpeta = caja(0.14, 0.015, 0.2, '#1d1b22', 0.004); this.carpeta.position.set(M.x - 0.15, 0.8, M.z + 0.3); this.carpeta.visible = false; r.mundo.add(this.carpeta);
    this.moneda = enK(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 20), new THREE.MeshStandardMaterial({ color: '#e8b830', metalness: 0.9, roughness: 0.25 })), 0, 0, 0); this.moneda.rotation.x = Math.PI / 2; this.moneda.position.set(0, -0.1, 0.05); ab.bD.mano.add(this.moneda);
    // tarjeta (solo al final) y móvil
    const tj = this.tjM = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.35, 0.79, M.z + 0.15); tj.rotation.y = 0.6; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.6), 0, Math.cos(0.6)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    const w = palabras, c = this.c = { y: cue('y'), firmar: cue('firmar'), doce: cue('doce'), ir: cue('ir'), cuatro: cue('cuatro'), pero: cue('pero'), truco: cue('truco'), cafe: cue('cafe'), tres: cue('tres'), truco2: cue('truco', 2), voy: cue('voy'), paga: cue('paga'), dos: cue('dos'), numero: cue('numero'), tocar: cue('tocar'), tarjeta: cue('tarjeta'), treinta: cue('treinta'), cual: cue('cual') };
    c.s1 = c.firmar - 0.12; c.s2 = c.ir - 0.12; c.s3 = c.truco - 0.1; c.s4 = c.truco2 - 0.3; c.s5 = c.numero - 0.3; c.tap = c.tarjeta + 0.3; c.fin = w[w.length - 1].fin + 1.2; duracion = c.fin;
    // [icono, nombre, segundos, momento en que se marca el tiempo]
    this.F = [['✍️', 'FIRMAR EN EL AIRE', 720, c.doce], ['🚶', 'IR A LA BARRA', 240, c.cuatro], ['☕', 'CON EL ÚLTIMO CAFÉ', 180, c.tres], ['🚻', 'EL TRUCO DEL ABUELO', 150, c.dos], ['📱', 'TARJETA DE LA MESA', 30, c.treinta]];
    this.cortes = [0, c.s1, c.s1 + 0.95, c.s2, c.pero - 0.12, c.s3, c.s4, c.paga - 0.15, c.dos - 0.15, c.s5, c.tocar - 0.12, c.treinta - 0.05, c.cual - 0.1];
    efectos = [['ding', c.y + 0.05], ...this.F.map(f => ['ding', f[3] + 0.05]), ...[c.s1, c.s2, c.s3, c.s4].map(a => ['whoosh', a - 0.08]),
      ['tick', c.s1 + 0.5], ['tick', c.s1 + 0.8], ['buzz', c.doce + 0.2], ['pop', c.pero + 0.1], ['buzz', c.pero + 0.3], ['tap', c.cafe], ['pop', c.voy], ['clink', c.paga + 0.15], ['pop', c.dos - 0.1], ['redoble', c.s5 + 0.2], ['redoble', c.s5 + 1.0], ['tap', c.tap], ['ding', c.tap + 0.15], ['hit', c.treinta], ['pop', c.treinta + 0.05], ['whoosh', c.cual - 0.12], ...[0, 1, 2, 3, 4].map(i => ['pop', c.cual + i * 0.1])];
    this.musica = 'formas_concurso'; this.volMusica = 0.4;
  },
  manoFirma(m, t) { m.bD.hombro.rotation.set(-2.25 + 0.13 * Math.sin(t * 15), 0, 0.45 + 0.14 * Math.sin(t * 7.5)); m.bD.codo.rotation.x = -0.55 + 0.1 * Math.sin(t * 15 + 1); },
  actualizar(t) {
    const c = this.c, M = this.M, A = this.A, yo = this.yo, k = this.k, ab = this.abuelo;
    this.gente.forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); });
    const enfado = m => { m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); m.boca.scale.set(1.3, 0.45, 0.5); };
    // cliente
    yo.reset(); yo.cejas.forEach(ce => (ce.rotation.z = 0)); yo.sentado = true; yo.g.position.set(M.x, 0, M.z + 0.72); yo.g.rotation.y = Math.PI; yo.respirar(t, 1);
    if (t < c.s1) { yo.bD.hombro.rotation.set(-2.85, 0, -0.2 + Math.sin(t * 8) * 0.1); enfado(yo); if (t > c.y) { yo.cabeza.rotation.set(0.05, -0.3, 0); yo.boca.scale.set(1.5, 0.35, 0.5); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); } }
    else if (t < c.s2) { this.manoFirma(yo, t); enfado(yo); }
    else if (t < c.s3) { const ida = clamp((t - c.s2 - 0.15) / 0.9), vuelta = clamp((t - c.pero + 0.05) / 0.5); yo.sentado = false; if (t < c.pero - 0.12) { yo.g.position.set(M.x + ida * 1.2, 0, M.z + 0.72 - ida * 2.6); yo.g.rotation.y = Math.atan2(1.2, -2.6); if (ida > 0 && ida < 1) yo.andar(t * 3, 1); }
      else { yo.g.position.set(M.x + 0.9 - vuelta * 0.4, 0, M.z + 1.6 - vuelta * 0.3); yo.g.rotation.y = Math.PI + 0.3; if (vuelta < 1) yo.andar(t * 3, 1); else { yo.bD.hombro.rotation.set(-1.0, 0, 1.1); yo.bI.hombro.rotation.set(-1.0, 0, -1.1); yo.boca.scale.set(1.1, 1.3, 0.5); yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); } } }
    else if (t < c.s4) { if (t < c.cafe) { yo.hablar(t, 0.7); yo.bD.hombro.rotation.set(-1.6, 0, 0.2); yo.bD.codo.rotation.x = -0.8; } else { yo.boca.scale.set(1.4, 0.4, 0.5); yo.bI.hombro.rotation.set(-1.4, 0, -0.3); yo.bI.codo.rotation.x = -1.2; } }
    else if (t > c.s5) { if (t < c.tocar - 0.1) { yo.cabeza.rotation.set(0.05, -0.3, 0); yo.boca.scale.set(1.5, 0.35, 0.5); } if (t > c.treinta) { yo.bD.hombro.rotation.set(-2.6, 0, -0.4); yo.boca.scale.set(1.5, 0.4, 0.5); } }
    this.okupas.forEach((m, i) => { m.g.visible = entre(t, c.pero - 0.12, c.s3); if (m.g.visible) { m.reset(); m.sentar(); m.respirar(t, i + 5); m.hablar(t + i, 0.6); } });
    // café y cuenta juntos
    this.taza.visible = entre(t, c.cafe, c.s4); this.carpeta.visible = entre(t, c.cafe, c.s4);
    // tarjeta: solo al final
    this.tjM.visible = t > c.s5 - 0.1; const toca = entre(t, c.tocar - 0.15, c.fin); this.mv.visible = toca;
    if (toca) { const q = prog(t, c.tocar - 0.15, c.tap); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t < c.tap + 0.1 ? 'bloqueo' : 'cuenta', { hora: '22:41', dia: 'viernes' }); if (t < c.treinta) { yo.bD.hombro.rotation.set(-1.15, 0, 0.1); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.25; } }
    this.on.userData.actualizar(t, toca && t > c.tap - 0.05 && t < c.tap + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    // camarero
    k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0); k.cejas.forEach(ce => (ce.rotation.z = 0));
    const pasa = (t0, t1, x0, x1, z) => { const q = clamp((t - t0) / (t1 - t0)); k.g.position.set(lerp(x0, x1, q), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 2.6, 1); k.cabeza.rotation.y = (x1 > x0 ? 1 : -1) * 0.7; };
    if (t < c.s2) pasa(c.s1 - 0.3, c.s2 + 0.3, -3.0, 3.0, M.z - 1.4);
    else if (t < c.s3) pasa(c.s2, c.s3 + 1, 3.0, -3.0, M.z - 2.6);
    else if (t < c.s4) { const q = ease(clamp((t - c.s3 - 0.3) / 0.9)); k.g.position.set(lerp(2.2, M.x + 0.75, q), 0, lerp(-1.6, M.z + 0.3, q)); k.g.rotation.y = q < 1 ? -0.9 : -Math.PI / 2; if (q < 1) k.andar(t * 3, 1); else { k.bandeja.visible = false; k.bD.hombro.rotation.set(-0.6, 0, 0); k.boca.scale.set(1.4, 0.4, 0.5); } }
    else if (t < c.s5) { k.g.position.set(A.x + 1.4, 0, A.z - 4.4); k.g.rotation.y = 0; k.respirar(t, 2); k.bandeja.visible = false; if (entre(t, c.paga - 0.15, c.dos - 0.15)) { k.bD.hombro.rotation.set(-1.2, 0, 0); k.boca.scale.set(1.4, 0.4, 0.5); } }
    else { const q = ease(clamp((t - c.tap - 0.1) / 0.7)); k.g.position.set(lerp(2.4, M.x + 0.75, q), 0, lerp(-1.4, M.z + 0.3, q)); k.g.rotation.y = q < 1 ? -1.0 : -Math.PI / 2; if (q > 0 && q < 1) k.andar(t * 3.2, 1); k.bandeja.visible = false; if (q >= 1) { k.bD.hombro.rotation.set(-0.9, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); } }
    // el abuelo: «voy al baño», paga en la barra y vuelve
    ab.reset(); ab.cejas.forEach(ce => (ce.rotation.z = 0)); this.moneda.visible = false; this.colegas.forEach((m, i) => { m.reset(); m.sentar(); m.respirar(t, i + 7); m.cejas.forEach(ce => (ce.rotation.z = 0)); });
    if (t < c.voy + 0.2 || t > c.dos - 0.15) { ab.sentar(); ab.sentado = true; ab.g.position.set(A.x, 0, A.z + 0.72); ab.g.rotation.y = Math.PI; ab.respirar(t, 9); if (entre(t, c.voy - 0.25, c.voy + 0.2)) { ab.hablar(t, 0.8); ab.bD.hombro.rotation.set(-1.2, 0, 0.6); } if (t > c.dos - 0.15) { ab.boca.scale.set(1.5, 0.35, 0.5); ab.cabeza.rotation.set(0.05, 0.4, 0); ab.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); ab.bD.hombro.rotation.set(-0.5, 0, 0.3); }
      if (t > c.dos - 0.15) this.colegas.forEach((m, i) => { m.boca.scale.set(1.2, 1.4, 0.5); m.cabeza.rotation.y = (i ? 1 : -1) * 0.7; m.bD.hombro.rotation.set(-2.5, 0, (i ? 1 : -1) * 0.3); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); }); else this.colegas.forEach((m, i) => { if (Math.sin(t * 2 + i) > 0) m.hablar(t + i, 0.6); }); }
    else if (t < c.paga - 0.15) { ab.sentado = false; const q = clamp((t - c.voy - 0.2) / 0.8); ab.g.position.set(A.x + q * 1.4, 0, A.z + 0.72 - q * 3.9); ab.g.rotation.y = Math.atan2(1.4, -3.9); ab.andar(t * 2, 0.8); ab.cabeza.rotation.y = 0.6; }
    else { ab.sentado = false; ab.g.position.set(A.x + 1.4, 0, A.z - 3.4); ab.g.rotation.y = Math.PI; ab.respirar(t, 9); ab.bD.hombro.rotation.set(-1.3, 0, 0); ab.bD.codo.rotation.x = -0.3; this.moneda.visible = true; ab.boca.scale.set(1.4, 0.35, 0.5); }
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cz = M.z + 0.72, cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); };
    switch (n) {
      case 0: { const z = 1 - ease(clamp(t / 0.6)); pon(M.x - 0.05, 1.42, M.z - 1.5 - z * 0.7 + d * 0.08, M.x - 0.25, 1.5, cz, 54); break; }
      case 1: pon(M.x - 0.05, 1.4, M.z - 1.45 + d * 0.15, M.x - 0.28, 1.5, cz, 54); break;
      case 2: pon(M.x - 1.6, 1.7, M.z - 2.6, M.x + 0.2, 1.1, M.z + 0.2, 52); break;
      case 3: pon(M.x - 1.8, 1.8, M.z + 0.4, M.x + 0.6, 1.0, M.z - 0.9, 56); break;
      case 4: pon(M.x - 1.7, 1.6, M.z - 0.9, M.x + 0.6, 1.0, M.z + 1.0, 58); break;
      case 5: pon(M.x - 1.3, 1.55, M.z - 1.3 - d * 0.08, M.x + 0.25, 1.0, M.z + 0.35, 50); break;
      case 6: pon(A.x + 0.5, 1.6, A.z - 1.7 - d * 0.08, A.x, 1.05, A.z + 0.3, 52); break;
      case 7: { const h = cara(ab); pon(h.x + 1.5, h.y + 0.15, h.z - 0.5, h.x, h.y - 0.1, h.z - 0.5, 48); break; }
      case 8: pon(A.x + 0.4, 1.5, A.z - 1.5, A.x, 1.1, A.z + 0.5, 50); break;
      case 9: pon(M.x - 0.05, 1.38, M.z - 0.95 + d * 0.06, M.x - 0.15, 1.45, cz, 46); break;
      case 10: { const q = this.cen; pon(q.x + 0.6, q.y + 0.35, q.z + 0.55, q.x, q.y, q.z, 44); break; }
      case 11: pon(M.x + 1.6, 1.6, M.z - 1.4, M.x + 0.2, 1.1, M.z + 0.3, 52); break;
      case 12: pon(M.x + 0.4, 2.2, M.z - 2.6 + d * 0.15, M.x + 0.2, 1.0, M.z + 0.2, 56); break;
    }
    if (n === 10) { const q = this.cen; cam.position.set(q.x + 0.6, q.y + 0.35, q.z + 0.55); cam.lookAt(q); }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [yo, k, ab]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[c.y + 0.1, 8], ...this.F.map(x => [x[3], x[2] > 200 ? 12 : 8]), [c.pero, 10], [c.treinta, 18]]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.35)); } if (d >= 0 && d < 0.1 && f > 9) flash = Math.max(flash, 0.45 * (1 - d / 0.1)); }
    if (entre(t, c.s5, c.treinta)) zoom = Math.max(zoom, 1 + 0.05 * prog(t, c.s5, c.treinta));
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, F = this.F; const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const seg = t < c.s1 ? -1 : t < c.s2 ? 0 : t < c.s3 ? 1 : t < c.s4 ? 2 : t < c.s5 ? 3 : 4, ini = [c.s1, c.s2, c.s3, c.s4, c.s5];
    // estela de la firma en el aire
    if (entre(t, c.s1, c.s2 - 0.05)) { const m = this.yo, pts = [], v = new THREE.Vector3(); for (let k = 0; k <= 14; k++) { this.manoFirma(m, t - k * 0.035); m.g.updateMatrixWorld(true); m.bD.mano.getWorldPosition(v); const [x, y, ok] = proyectar(v); if (ok) pts.push([x, y]); } this.manoFirma(m, t);
      C.save(); C.strokeStyle = '#ffe680'; C.lineCap = 'round'; C.lineJoin = 'round'; C.shadowColor = '#ffb020'; C.shadowBlur = 28; for (let k = 1; k < pts.length; k++) { C.globalAlpha = 1 - k / (pts.length + 2); C.lineWidth = 26 - k * 1.2; C.beginPath(); C.moveTo(...pts[k - 1]); C.lineTo(...pts[k]); C.stroke(); } C.restore(); }
    // gancho: título y promesa
    if (t < c.s1) { const k = entra(t, -0.4); C.save(); C.translate(W / 2, 200); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 74px Inter, ${FUENTE}`;
      [['5 FORMAS DE PEDIR', '#fff'], ['LA CUENTA 🧾', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 98 - 47, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 98 + 3); }); C.restore();
      if (t > c.y - 0.05) { const k2 = entra(t, c.y - 0.05); C.save(); C.translate(W / 2, 900); C.rotate(-0.04); C.scale(k2, k2); C.font = `900 48px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '⚠️ LA MÁS RÁPIDA NO ES LA QUE CREES'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#d62839'; rr(C, -w2 / 2, -46, w2, 92, 46); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore(); } }
    // fichas arriba: se destapan cuando se marca cada tiempo
    if (t < c.cual - 0.1) F.forEach(([ico, , s, a], i) => { const t0 = -0.6 + i * 0.12; if (t < t0) return; const kk = entra(t, t0), x = W / 2 + (i - 2) * 200, y = t < c.s1 ? 470 : 250, acti = seg === i, dest = t > a, gira = clamp((t - a) / 0.25);
      C.save(); C.translate(x, y + (acti ? Math.sin(t * 8) * 4 : 0)); C.scale(kk * (acti ? 1.1 : 1) * (dest ? 1 : 1), kk * (acti ? 1.1 : 1) * Math.abs(Math.cos(gira * Math.PI)) || 0.01); C.fillStyle = dest && gira > 0.5 ? (s > 300 ? '#d62839' : s > 100 ? '#ffb020' : '#3ddc84') : acti ? '#ffd34d' : '#ffffff'; C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 16; rr(C, -88, -88, 176, 176, 26); C.fill(); C.shadowBlur = 0;
      C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `78px ${FUENTE}`; C.fillStyle = '#111'; C.fillText(ico, 0, -22); C.font = `900 44px 'DejaVu Sans Mono', monospace`; C.fillText(dest && gira > 0.5 ? mmss(s) : '?', 0, 52); C.restore(); });
    // cronómetro LED gigante durante cada forma
    if (seg >= 0 && t < c.cual - 0.1) { const [, nom, s, a] = F[seg], t0 = ini[seg]; let val = s * ease(clamp((t - t0 - 0.25) / Math.max(0.4, a - t0 - 0.25))); if (seg === 4) val = t < c.tap ? 0 : s * clamp((t - c.tap) / (c.treinta - c.tap)); const listo = t >= a, col = listo ? (s > 300 ? '#ff3b4d' : s > 100 ? '#ffb020' : '#3ddc84') : '#ffffff';
      const kk = entra(t, t0); C.save(); C.translate(W / 2, 560); C.scale(kk, kk); C.fillStyle = '#0a0a0a'; rr(C, -260, -95, 520, 190, 22); C.fill(); C.strokeStyle = col; C.lineWidth = 6; rr(C, -260, -95, 520, 190, 22); C.stroke(); C.font = `800 140px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = 'rgba(255,255,255,0.06)'; C.fillText('88:88', 0, 8); C.fillStyle = col; C.shadowColor = col; C.shadowBlur = 26; C.fillText(mmss(val).padStart(5, '0'), 0, 8); C.restore();
      C.save(); C.translate(W / 2, 700); C.font = `900 50px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = `${seg + 1}. ${nom}`; const w2 = C.measureText(l).width + 46; C.fillStyle = 'rgba(0,0,0,0.75)'; rr(C, -w2 / 2, -40, w2, 80, 40); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore(); }
    // pegatinas de cada forma
    const pegatina = (txt, x, y, a, b, fondo, tinta = '#fff', rot = -0.08) => { if (!entre(t, a, b)) return; const k = entra(t, a); C.save(); C.translate(x, y); C.rotate(rot); C.scale(k, k); C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 50; C.fillStyle = fondo; rr(C, -w2 / 2, -44, w2, 88, 18); C.fill(); C.fillStyle = tinta; C.fillText(txt, 0, 3); C.restore(); };
    pegatina('🐢 EL MÁS LENTO', W / 2, 860, c.doce + 0.5, c.s2 - 0.05, '#d62839'); pegatina('❌ SITIO PERDIDO', W / 2, 860, c.pero + 0.1, c.s3 - 0.05, '#d62839'); pegatina('💡 TRUCO', W / 2 - 220, 860, c.truco + 0.05, c.s4 - 0.05, '#ffd34d', '#111', 0.06);
    pegatina('«…y la cuenta, porfa» ☕', W / 2 + 60, 990, c.s3 + 0.4, c.cafe + 0.2, '#ffffff', '#111', -0.04); pegatina('«Voy al baño» 🚻', W / 2, 990, c.voy - 0.2, c.paga - 0.15, '#ffffff', '#111', -0.04); pegatina('💶 PAGANDO A ESCONDIDAS', W / 2, 990, c.paga - 0.1, c.dos - 0.15, '#ffd34d', '#111');
    pegatina('¡¿YA HAS PAGADO?!', W / 2, 990, c.dos - 0.1, c.s5 - 0.05, '#ff8a3d', '#111', 0.05);
    if (entre(t, c.s5, c.tocar - 0.1)) { const k = entra(t, c.s5); C.save(); C.translate(W / 2, 900); C.scale(k, k); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#ffd34d'; C.shadowColor = '#000'; C.shadowBlur = 16; C.fillText('🥁 Y LA N.º 1…', 0, 0); C.restore(); }
    if (entre(t, c.tap + 0.15, c.treinta - 0.05)) { const [px, py] = proyectar(this.cen); pildora('PEDIR LA CUENTA ✓', px, py - 280, entra(t, c.tap + 0.15), { tono: 'verde', tam: 44 }); }
    if (t > c.treinta) confeti(t, c.treinta, 23);
    // ranking final
    if (t > c.cual - 0.1) { C.save(); C.fillStyle = 'rgba(10,8,8,0.45)'; C.fillRect(0, 0, W, H); C.restore(); const k = entra(t, c.cual - 0.1); C.save(); C.translate(W / 2, 260); C.scale(k, k); C.font = `900 62px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '🏆 RANKING FINAL'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#ffd34d'; rr(C, -w2 / 2, -48, w2, 96, 18); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore();
      [...F].sort((a, b) => a[2] - b[2]).forEach(([ico, nom, s], i) => { const a = c.cual + i * 0.1; if (t < a) return; const kk = entra(t, a); C.save(); C.translate(W / 2, 410 + i * 120); C.scale(kk, kk); C.fillStyle = i === 0 ? '#3ddc84' : '#fbfaf5'; rr(C, -440, -50, 880, 100, 20); C.fill(); C.fillStyle = '#111'; C.textBaseline = 'middle'; C.textAlign = 'left'; C.font = `900 44px Inter, ${FUENTE}`; C.fillText(`${i + 1}. ${ico} ${nom}`, -410, 3); C.textAlign = 'right'; C.font = `900 48px 'DejaVu Sans Mono', monospace`; C.fillStyle = s > 300 ? '#d62839' : '#111'; C.fillText(mmss(s), 410, 4); C.restore(); });
      if (t > c.cual + 0.6) { const k2 = entra(t, c.cual + 0.6); C.save(); C.translate(W / 2, 1060); C.scale(k2, k2); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Cuál usas tú? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#fff'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); } }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*tiempos orientativos, en clave de humor', W - 50, H - 60); C.restore();
  },
};

// ---------- «¿Cuál es la forma más rápida de llamar al camarero?»: fichas-semáforo, reloj de pared, medidor de la cara del camarero y ranking ----------
V['rapida'] = { ...comunCapa, estilo: 'rapida',
  async montar() {
    ['rapida', 'nunca', 'seis', 'duerme', 'error', 'tres', 'ahora', 'truco', 'vacia', 'minuto', 'tarjeta', 'aviso', 'veinte'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'clasico' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); this.gente = p.gente; this.k = p.camarero; this.cocinero = p.cocinero;
    const M = this.M = r.mesas[0];
    const yo = this.yo = muneco({ camisa: '#ff8a3d', pantalon: '#24324a', pelo: '#3a2418', peinado: 'corto', piel: '#f0c29a' }); yo.sentar(); yo.g.position.set(M.x, 0, M.z + 0.72); yo.g.rotation.y = Math.PI; r.mundo.add(yo.g);
    this.vaso = cana(); this.vaso.position.set(0, -0.12, 0.04); this.vaso.rotation.x = Math.PI; yo.bD.mano.add(this.vaso); this.vaso.visible = false;
    this.cana2 = cana(); this.cana2.position.set(M.x + 0.1, 0.79, M.z + 0.35); this.cana2.visible = false; r.mundo.add(this.cana2);
    const tj = this.tjM = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.35, 0.79, M.z + 0.15); tj.rotation.y = 0.6; r.mundo.add(tj);
    r.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.6), 0, Math.cos(0.6)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; r.mundo.add(this.mv); this.on = ondas();
    const w = palabras, c = this.c = { una: cue('una'), levantar: cue('levantar'), seis: cue('seis'), duerme: cue('duerme'), silbar: cue('silbar'), error: cue('error'), visto: cue('visto'), perdona: cue('perdona'), tres: cue('tres'), ahora: cue('ahora'), truco: cue('truco'), levantar2: cue('levantar', 2), entiende: cue('entiende'), minuto: cue('minuto'), numero: cue('numero'), tocar: cue('tocar'), tarjeta: cue('tarjeta'), aviso: cue('aviso'), veinte: cue('veinte'), como: cue('como') };
    c.s1 = c.levantar - 0.12; c.s2 = c.silbar - 0.12; c.s3 = c.perdona - 0.12; c.s4 = c.truco - 0.3; c.s5 = c.numero - 0.3; c.tap = c.tarjeta + 0.3; c.fin = w[w.length - 1].fin + 1.2; duracion = c.fin;
    this.F = [['🙋', 'LEVANTAR LA MANO', 360, c.seis, '😐'], ['😗', 'SILBAR', Infinity, c.error, '😡'], ['🗣️', '«¡PERDONA!»', 180, c.tres, '🙂'], ['🍺', 'LA CAÑA VACÍA', 90, c.minuto, '😉'], ['📱', 'TARJETA DE LA MESA', 20, c.veinte, '😄']];
    this.cortes = [0, c.una - 0.1, c.s1, c.s1 + 1.1, c.s2, c.error, c.s3, c.ahora - 0.15, c.s4, c.entiende - 0.1, c.s5, c.tocar - 0.12, c.aviso - 0.1, c.veinte - 0.05, c.como - 0.1];
    efectos = [['ding', c.una], ...this.F.map(f => ['ding', f[3] + 0.05]), ...[c.s1, c.s3, c.s4].map(a => ['whoosh', a - 0.08]), ['whoosh', c.s1 + 0.3], ['whoosh', c.s1 + 1.3], ['pop', c.duerme + 0.1],
      ['silbido', c.s2 + 0.05], ['rayado', c.error], ['hit', c.error + 0.05], ['whoosh', c.visto + 0.3], ['pop', c.perdona + 0.05], ['pop', c.ahora], ['clink', c.levantar2 + 0.2], ['clink', c.minuto - 0.1], ['redoble', c.s5 + 0.2], ['tap', c.tap], ['buzz', c.aviso], ['ding', c.aviso + 0.2], ['hit', c.veinte], ['pop', c.veinte + 0.05], ['whoosh', c.como - 0.12], ...[0, 1, 2, 3, 4].map(i => ['pop', c.como + i * 0.1])];
    this.musica = 'rapida_concurso'; this.volMusica = 0.4;
  },
  actualizar(t) {
    const c = this.c, M = this.M, yo = this.yo, k = this.k;
    this.gente.forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); if (entre(t, c.error, c.s3) && i % 2 === 0) { g.cabeza.rotation.y = (g.g.position.x > 0 ? 1 : -1) * 0.6; g.boca.scale.set(1.1, 1.2, 0.5); } });
    const enfado = m => { m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); m.boca.scale.set(1.3, 0.45, 0.5); };
    // cliente
    yo.reset(); yo.sentar(); yo.respirar(t, 1); yo.cejas.forEach(ce => (ce.rotation.z = 0)); this.vaso.visible = false;
    if (t < c.s2) { const cansa = t > c.s1 ? clamp((t - c.duerme + 0.6) / 1.2) : 0; yo.bD.hombro.rotation.set(-2.85 + cansa * 1.0, 0, -0.2 + Math.sin(t * 8) * 0.1 * (1 - cansa)); yo.bD.codo.rotation.x = -cansa * 1.2; enfado(yo); if (cansa > 0.5) { yo.cabeza.rotation.z = 0.15; yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); yo.boca.scale.set(1.0, 0.8, 0.5); } }
    else if (t < c.s3) { yo.boca.scale.set(0.45, 0.6, 0.5); yo.cejas.forEach(ce => (ce.position.y = 0.12)); if (t > c.error) { yo.boca.scale.set(1.1, 1.3, 0.5); yo.cabeza.rotation.x = 0.15; } }
    else if (t < c.s4) { yo.bD.hombro.rotation.set(-1.9, 0, -0.2); yo.bD.codo.rotation.x = -0.4; if (entre(t, c.perdona, c.perdona + 0.6)) yo.hablar(t, 0.9); if (t > c.ahora) { yo.bD.hombro.rotation.set(-0.3, 0, 0); yo.cabeza.rotation.y = 0.5; yo.boca.scale.set(1.3, 0.4, 0.5); } }
    else if (t < c.s5) { this.vaso.visible = t < c.minuto - 0.2; yo.bD.hombro.rotation.set(-2.2 + Math.sin(t * 6) * 0.08, 0, -0.3); yo.bD.codo.rotation.x = -0.6; yo.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.25)); yo.boca.scale.set(1.4, 0.35, 0.5); this.cana2.visible = t > c.minuto - 0.2; if (t > c.minuto - 0.2) yo.bD.hombro.rotation.set(-0.5, 0, 0); }
    else { this.cana2.visible = false; if (t < c.tocar - 0.15) { yo.cabeza.rotation.set(0.05, -0.3, 0); yo.boca.scale.set(1.5, 0.35, 0.5); } if (t > c.veinte) { yo.bD.hombro.rotation.set(-2.6, 0, -0.4); yo.boca.scale.set(1.5, 0.4, 0.5); } }
    // tarjeta (solo al final)
    this.tjM.visible = t > c.s5 - 0.1; const toca = entre(t, c.tocar - 0.15, c.fin); this.mv.visible = toca;
    if (toca) { const q = prog(t, c.tocar - 0.15, c.tap); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t < c.tap + 0.1 ? 'bloqueo' : 'avisoEnviado', { hora: '13:58', dia: 'sábado' }); if (t < c.veinte) { yo.bD.hombro.rotation.set(-1.15, 0, 0.1); yo.bD.codo.rotation.x = -0.5; yo.cabeza.rotation.x = 0.25; } }
    this.on.userData.actualizar(t, toca && t > c.tap - 0.05 && t < c.tap + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    // camarero
    k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0); k.cejas.forEach(ce => { ce.rotation.z = 0; ce.position.y = 0.1; });
    const pasa = (t0, t1, x0, x1, z, v = 2.6) => { const q = clamp((t - t0) / (t1 - t0)); k.g.position.set(lerp(x0, x1, q), 0, z); k.g.rotation.y = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; k.andar(t * v, 1); k.cabeza.rotation.y = (x1 > x0 ? 1 : -1) * 0.7; };
    if (t < c.s1) pasa(-0.2, c.s1 + 0.2, -3.2, 3.2, M.z + 1.8, 3.5);
    else if (t < c.s2) { if (t < c.s1 + 1.1) pasa(c.s1, c.s1 + 1.1, 2.8, -2.8, M.z + 1.7, 3.2); else pasa(c.s1 + 1.1, c.s2 + 0.2, -2.8, 2.8, M.z + 1.8, 3.2); }
    else if (t < c.s3) { const para = clamp((t - c.s2 - 0.35) / 0.25), gira = clamp((t - c.s2 - 0.5) / 0.4), vete = clamp((t - c.visto - 0.25) / 0.9); k.g.position.set(lerp(-2.4, -0.5, Math.min(1, (t - c.s2) / 0.5)) + vete * 3.0, 0, M.z + 1.7);
      if (vete > 0) { k.g.rotation.y = Math.PI / 2; k.andar(t * 2.4, 1); k.cabeza.rotation.y = -0.4; } else { k.g.rotation.y = lerp(Math.PI / 2, Math.PI, gira); if (para < 1) k.andar(t * 2.6, 1); } if (gira > 0) { k.cejas.forEach((ce, q) => { ce.rotation.z = (q ? 1 : -1) * 0.55; ce.position.y = 0.08; }); k.boca.scale.set(1.5, 0.3, 0.5); } }
    else if (t < c.s4) { const ida = clamp((t - c.ahora - 0.3) / 0.9); k.g.position.set(1.6 + ida * 1.5, 0, M.z + 1.3); k.g.rotation.y = ida > 0 ? Math.PI / 2 : -Math.PI / 2 - 0.4; if (ida > 0) k.andar(t * 2.6, 1); else { k.cabeza.rotation.y = 0.3; if (entre(t, c.ahora - 0.1, c.ahora + 0.5)) { k.hablar(t, 1); k.bD.hombro.rotation.set(-2.2, 0, 0.3); } } }
    else if (t < c.s5) { const q = ease(clamp((t - c.entiende) / 0.9)); k.g.position.set(lerp(2.4, M.x + 0.75, q), 0, lerp(-1.8, M.z + 0.3, q)); k.g.rotation.y = q < 1 ? -0.9 : -Math.PI / 2; if (q > 0 && q < 1) k.andar(t * 3, 1); else if (q === 0) { k.cabeza.rotation.y = 0.6; } if (q >= 1) { k.bandeja.visible = false; k.bD.hombro.rotation.set(-0.8, 0, 0); k.boca.scale.set(1.4, 0.4, 0.5); } }
    else { const q = ease(clamp((t - c.aviso - 0.1) / 0.8)); k.g.position.set(lerp(2.4, M.x + 0.75, q), 0, lerp(-1.4, M.z + 0.3, q)); k.g.rotation.y = q < 1 ? -1.0 : -Math.PI / 2; if (q > 0 && q < 1) k.andar(t * 3.4, 1.1); k.bandeja.visible = false; if (q === 0) { k.bD.hombro.rotation.set(-1.4, 0, 0.2); k.bD.codo.rotation.x = -1.2; k.cabeza.rotation.x = 0.3; } if (q >= 1) { k.bD.hombro.rotation.set(-0.9, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); } }
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cz = M.z + 0.72, cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); };
    switch (n) {
      case 0: { const z = 1 - ease(clamp(t / 0.6)); pon(M.x + 0.1, 1.45, M.z - 1.7 - z * 0.8 + d * 0.06, M.x, 1.45, cz + 0.4, 56); break; }
      case 1: pon(M.x + 0.1, 1.42, M.z - 1.35 + d * 0.1, M.x, 1.45, cz, 52); break;
      case 2: pon(M.x + 0.2, 1.5, M.z - 1.6, M.x, 1.3, M.z + 1.4, 56); break;
      case 3: pon(M.x - 0.35, 1.35, M.z - 0.95 + d * 0.1, M.x - 0.1, 1.45, cz, 48); break;
      case 4: pon(M.x + 0.15, 1.35, M.z - 0.85, M.x, 1.3, cz, 44); break;
      case 5: { const h = cara(k); pon(h.x + 0.3, h.y + 0.3, h.z - 1.5 + d * 0.15, h.x, h.y + 0.42, h.z, 46); break; }
      case 6: pon(M.x + 0.2, 1.5, M.z - 1.6, M.x + 0.4, 1.2, M.z + 1.2, 56); break;
      case 7: { const h = cara(k); pon(h.x - 0.6, h.y + 0.1, h.z - 1.4, h.x - 0.2, h.y - 0.1, h.z, 48); break; }
      case 8: pon(M.x - 0.4, 1.6, M.z - 1.35 - d * 0.06, M.x - 0.05, 1.75, cz, 54); break;
      case 9: pon(M.x - 1.6, 1.7, M.z - 2.4, M.x + 0.6, 1.0, M.z - 0.2, 54); break;
      case 10: pon(M.x + 0.05, 1.38, M.z - 0.95 + d * 0.06, M.x - 0.05, 1.45, cz, 46); break;
      case 11: { const q = this.cen; pon(q.x + 0.6, q.y + 0.35, q.z + 0.55, q.x, q.y, q.z, 44); break; }
      case 12: { const h = cara(k); pon(h.x - 1.4, h.y + 0.12, h.z + 0.95, h.x, h.y + 0.16, h.z, 50); break; }
      case 13: pon(M.x + 1.6, 1.6, M.z - 1.4, M.x + 0.2, 1.1, M.z + 0.3, 52); break;
      case 14: pon(M.x + 0.4, 2.2, M.z - 2.6 + d * 0.15, M.x + 0.2, 1.0, M.z + 0.2, 56); break;
    }
    if (n === 11) { const q = this.cen; cam.position.set(q.x + 0.6, q.y + 0.35, q.z + 0.55); cam.lookAt(q); }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [yo, k]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[c.una, 8], ...this.F.map(x => [x[3], x[2] > 200 ? 12 : 8]), [c.error, 18], [c.veinte, 18]]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.35)); } if (d >= 0 && d < 0.1 && f > 9) flash = Math.max(flash, 0.45 * (1 - d / 0.1)); }
    if (entre(t, c.s5, c.veinte)) zoom = Math.max(zoom, 1 + 0.05 * prog(t, c.s5, c.veinte));
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, F = this.F; const mmss = s => s === Infinity ? '∞' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const seg = t < c.s1 ? -1 : t < c.s2 ? 0 : t < c.s3 ? 1 : t < c.s4 ? 2 : t < c.s5 ? 3 : 4, ini = [c.s1, c.s2, c.s3, c.s4, c.s5];
    const color = s => s === Infinity || s > 300 ? '#ff3b4d' : s > 100 ? '#ffb020' : '#3ddc84';
    // notas del silbido
    if (entre(t, c.s2, c.error + 0.3)) { const v = new THREE.Vector3(); this.yo.g.updateMatrixWorld(true); this.yo.cabeza.getWorldPosition(v); v.y -= 0.05; const [bx, by] = proyectar(v); for (let i = 0; i < 6; i++) { const q = ((t - c.s2) * 1.2 + i / 6) % 1; C.save(); C.globalAlpha = 1 - q; C.translate(bx + 60 + q * 260 + Math.sin(q * 9 + i) * 30, by - 40 - q * 260); C.rotate(Math.sin(t * 4 + i) * 0.3); C.font = `900 ${70 - q * 20}px ${FUENTE}`; C.fillStyle = i % 2 ? '#ffd34d' : '#ffffff'; C.textAlign = 'center'; C.fillText(i % 2 ? '♪' : '♫', 0, 0); C.restore(); } }
    // gancho: título y promesa
    if (t < c.s1) { const k = entra(t, -0.4); C.save(); C.translate(W / 2, 190); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 64px Inter, ${FUENTE}`;
      [['¿LA FORMA MÁS RÁPIDA', '#fff'], ['DE LLAMAR AL CAMARERO?', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 46; C.fillStyle = col; rr(C, -w2 / 2, i * 88 - 42, w2, 84, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 88 + 3); }); C.restore();
      if (t > c.una - 0.08) { const k2 = entra(t, c.una - 0.08); C.save(); C.translate(W / 2, 920); C.rotate(-0.04); C.scale(k2, k2); C.font = `900 50px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '⚠️ UNA HACE QUE NO VENGA NUNCA'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#d62839'; rr(C, -w2 / 2, -46, w2, 92, 46); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore(); } }
    // fichas semáforo
    if (t < c.como - 0.1) F.forEach(([ico, , s, a], i) => { const t0 = -0.6 + i * 0.12; if (t < t0) return; const kk = entra(t, t0), x = W / 2 + (i - 2) * 200, y = t < c.s1 ? 430 : 250, acti = seg === i, dest = t > a, gira = clamp((t - a) / 0.25);
      C.save(); C.translate(x, y + (acti ? Math.sin(t * 8) * 4 : 0)); C.scale(kk * (acti ? 1.1 : 1), kk * (acti ? 1.1 : 1) * Math.max(0.02, Math.abs(Math.cos(gira * Math.PI)))); C.fillStyle = '#1d1d22'; C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 16; rr(C, -86, -92, 172, 184, 30); C.fill(); C.shadowBlur = 0;
      const luz = dest && gira > 0.5 ? color(s) : acti ? '#ffd34d' : '#3a3a44'; C.fillStyle = luz; C.shadowColor = luz; C.shadowBlur = dest || acti ? 26 : 0; C.beginPath(); C.arc(0, -22, 56, 0, 7); C.fill(); C.shadowBlur = 0;
      C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `62px ${FUENTE}`; C.fillStyle = '#111'; C.fillText(ico, 0, -20); C.font = `900 40px 'DejaVu Sans Mono', monospace`; C.fillStyle = '#fff'; C.fillText(dest && gira > 0.5 ? mmss(s) : '?', 0, 62); C.restore(); });
    // reloj de pared + medidor de la cara del camarero
    if (seg >= 0 && t < c.como - 0.1) { const [, nom, s, a, cara] = F[seg], t0 = ini[seg]; let val; if (s === Infinity) val = t < a ? 600 * ease(clamp((t - t0 - 0.3) / (a - t0 - 0.3))) : Infinity; else if (seg === 4) val = t < c.tap ? 0 : s * clamp((t - c.tap) / (c.veinte - c.tap)); else val = s * ease(clamp((t - t0 - 0.25) / Math.max(0.4, a - t0 - 0.25)));
      const listo = t >= a, col = listo ? color(s) : '#ffffff', kk = entra(t, t0), loco = s === Infinity && listo;
      C.save(); C.translate(W / 2 - 90, 560); C.scale(kk, kk); C.fillStyle = '#fbf6ea'; C.strokeStyle = '#6b3a22'; C.lineWidth = 14; C.beginPath(); C.arc(0, 0, 120, 0, 7); C.fill(); C.stroke(); C.fillStyle = '#6b3a22'; for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; C.fillRect(Math.cos(an) * 96 - 4, Math.sin(an) * 96 - 4, 8, 8); }
      const mins = val === Infinity ? t * 40 : val / 60, an = mins / 60 * Math.PI * 2 - Math.PI / 2, ah = (loco ? t * 31 : val / 3600 * Math.PI * 2 * 4) - Math.PI / 2; C.strokeStyle = '#111'; C.lineCap = 'round'; C.lineWidth = 10; C.beginPath(); C.moveTo(0, 0); C.lineTo(Math.cos(ah) * 55, Math.sin(ah) * 55); C.stroke(); C.lineWidth = 6; C.strokeStyle = loco ? '#ff3b4d' : '#111'; C.beginPath(); C.moveTo(0, 0); C.lineTo(Math.cos(loco ? t * 47 : an) * 88, Math.sin(loco ? t * 47 : an) * 88); C.stroke(); C.fillStyle = '#111'; C.beginPath(); C.arc(0, 0, 10, 0, 7); C.fill(); C.restore();
      C.save(); C.translate(W / 2 + 150, 560); C.scale(kk, kk); C.fillStyle = '#0a0a0a'; rr(C, -120, -70, 240, 140, 20); C.fill(); C.font = `800 ${val === Infinity ? 120 : 76}px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = col; C.shadowColor = col; C.shadowBlur = 22; C.fillText(mmss(val), 0, 6); C.restore();
      C.save(); C.translate(W / 2, 735); C.font = `900 46px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = `${seg + 1}. ${nom}`; const w2 = C.measureText(l).width + 46; C.fillStyle = 'rgba(0,0,0,0.75)'; rr(C, -w2 / 2, -38, w2, 76, 38); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 3); C.restore();
      if (t > a - 0.05) { const k3 = entra(t, a - 0.05); C.save(); C.translate(W / 2 + 330, 430); C.scale(k3, k3); C.fillStyle = 'rgba(0,0,0,0.75)'; rr(C, -95, -95, 190, 190, 30); C.fill(); C.font = `92px ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(cara, 0, -12); C.font = `900 22px Inter, ${FUENTE}`; C.fillStyle = '#fff'; C.fillText('CAMARERO', 0, 66); C.restore(); } }
    // pegatinas
    const pegatina = (txt, x, y, a, b, fondo, tinta = '#fff', rot = -0.08) => { if (!entre(t, a, b)) return; const k = entra(t, a); C.save(); C.translate(x, y); C.rotate(rot); C.scale(k, k); C.font = `900 54px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 50; C.fillStyle = fondo; rr(C, -w2 / 2, -44, w2, 88, 18); C.fill(); C.fillStyle = tinta; C.fillText(txt, 0, 3); C.restore(); };
    pegatina('💤 BRAZO DORMIDO', W / 2, 900, c.duerme, c.s2 - 0.05, '#7a5ad6'); pegatina('🚫 NO VIENE NUNCA', W / 2, 1270, c.error + 0.1, c.s3 - 0.05, '#d62839');
    pegatina('¡Perdona! 🙋', W / 2 - 120, 1000, c.perdona - 0.05, c.ahora - 0.1, '#ffffff', '#111', -0.04); pegatina('«¡AHORA VOY!»', W / 2 + 80, 1000, c.ahora - 0.1, c.s4 - 0.05, '#ffd34d', '#111', 0.05);
    pegatina('💡 TRUCO DE BAR', W / 2, 900, c.levantar2, c.s5 - 0.05, '#ffd34d', '#111'); pegatina('🍺 OTRA, ¡MARCHANDO!', W / 2, 1010, c.minuto - 0.2, c.s5 - 0.05, '#3ddc84', '#0b2a17', 0.05);
    if (entre(t, c.s5, c.tocar - 0.1)) { const k = entra(t, c.s5); C.save(); C.translate(W / 2, 900); C.scale(k, k); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#ffd34d'; C.shadowColor = '#000'; C.shadowBlur = 16; C.fillText('🥁 Y LA N.º 1…', 0, 0); C.restore(); }
    if (entre(t, c.aviso - 0.05, c.veinte)) { const h = new THREE.Vector3(); this.k.g.updateMatrixWorld(true); this.k.cabeza.getWorldPosition(h); h.y += 0.4; const [px, py] = proyectar(h); pildora('📳 MESA 4 TE LLAMA', clamp(px, 300, W - 300), clamp(py, 840, 1200), entra(t, c.aviso - 0.05), { tono: 'verde', tam: 44 }); }
    if (t > c.veinte) confeti(t, c.veinte, 29);
    // ranking final
    if (t > c.como - 0.1) { C.save(); C.fillStyle = 'rgba(10,8,8,0.45)'; C.fillRect(0, 0, W, H); C.restore(); const k = entra(t, c.como - 0.1); C.save(); C.translate(W / 2, 260); C.scale(k, k); C.font = `900 62px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '🏆 RANKING FINAL'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#ffd34d'; rr(C, -w2 / 2, -48, w2, 96, 18); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore();
      [...F].sort((a, b) => a[2] - b[2]).forEach(([ico, nom, s], i) => { const a = c.como + i * 0.1; if (t < a) return; const kk = entra(t, a); C.save(); C.translate(W / 2, 410 + i * 120); C.scale(kk, kk); C.fillStyle = i === 0 ? '#3ddc84' : '#fbfaf5'; rr(C, -440, -50, 880, 100, 20); C.fill(); C.fillStyle = '#111'; C.textBaseline = 'middle'; C.textAlign = 'left'; C.font = `900 44px Inter, ${FUENTE}`; C.fillText(`${i + 1}. ${ico} ${nom}`, -410, 3); C.textAlign = 'right'; C.font = `900 48px 'DejaVu Sans Mono', monospace`; C.fillStyle = s === Infinity || s > 300 ? '#d62839' : '#111'; C.fillText(mmss(s), 410, 4); C.restore(); });
      if (t > c.como + 0.6) { const k2 = entra(t, c.como + 0.6); C.save(); C.translate(W / 2, 1060); C.scale(k2, k2); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Cómo le llamas tú? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#fff'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); } }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*tiempos orientativos, en clave de humor', W - 50, H - 60); C.restore();
  },
};

// ---------- «Pedimos un café en 5 países… A LA VEZ»: tablero con 5 carriles en directo, cronómetros, ranking y adelantamiento final ----------
V['carrera5'] = { ...comunCapa, estilo: 'carrera5',
  async montar() {
    ['cafe', 'vez', 'ya', 'japon', 'vuela', 'treinta', 'tres', 'minuto', 'mira', 'ultimo', 'tarjeta', 'adelanta', 'diez', 'pais'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#14110f'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#4a3a30'); hemi.intensity = 1.9;
    const sol = new THREE.DirectionalLight('#ffe8cc', 2.0); sol.position.set(-5, 10, 6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const mundo = this.mundo = new THREE.Group(); scene.add(mundo); const fondo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), matJ('#3a2618', 0.9)); fondo.rotation.x = -Math.PI / 2; fondo.position.y = -0.01; fondo.receiveShadow = true; mundo.add(fondo);
    const P = this.P = ['jp', 'us', 'it', 'fr', 'es'], Z = this.Z = { jp: -3.2, us: -1.6, it: 0, fr: 1.6, es: 3.2 };
    const suelos = { jp: ['#e9dfc7', '#d8cba8'], us: ['#f3f3f3', '#c8102e'], it: ['#e8f1e4', '#2f8a4a'], fr: ['#e6ecf6', '#2a4fa0'], es: ['#e9a06a', '#c8743f'] };
    const pieles = { jp: '#f2c49b', us: '#f0c29a', it: '#e9b48c', fr: '#f5cfac', es: '#e0aa82' }, camisas = { jp: '#d6567a', us: '#3f7dfb', it: '#2f3a56', fr: '#7a5ad6', es: '#ff8a3d' };
    this.cli = {}; this.cam_ = {}; this.taza = {}; this.tazaMano = {};
    for (const k of P) { const z = Z[k];
      // suelo del carril: baldosas en damero con los colores del país
      const tex = texK(256, 64, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? suelos[k][0] : suelos[k][1]; x.globalAlpha = (i + j) % 2 ? 1 : 0.35; x.fillRect(i * 16, j * 16, 16, 16); } x.globalAlpha = 1; });
      const sueloC = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); sueloC.rotation.x = -Math.PI / 2; sueloC.position.set(0, 0, z); sueloC.receiveShadow = true; mundo.add(sueloC);
      const raya = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.06), new THREE.MeshBasicMaterial({ color: '#ffffff' })); raya.rotation.x = -Math.PI / 2; raya.position.set(0, 0.005, z + 0.77); mundo.add(raya);
      // bandera grande al inicio del carril
      const bt = texK(192, 128, (x, w, h) => pintaBandera(x, k, 0, 0, w, h)); const ban = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ map: bt, side: THREE.DoubleSide, roughness: 0.6 })); ban.position.set(-3.0, 0.75, z - 0.2); ban.rotation.x = -0.35; mundo.add(ban); mundo.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8), matJ('#d9c7a8')), -3.47, 0.55, z - 0.2));
      // mesa, cliente y camarero
      const mesa = new THREE.Group(); mesa.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28), matJ('#fbf6ee', 0.6)), 0, 0.76, 0)); mesa.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.74, 12), matJ('#3a2a20')), 0, 0.37, 0)); mesa.position.set(-1.4, 0, z); mesa.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); mundo.add(mesa);
      const silla = enK(caja(0.42, 0.06, 0.42, '#8a4b2b', 0.02), -1.4, 0.45, z - 0.62); mundo.add(silla); mundo.add(enK(caja(0.42, 0.45, 0.05, '#8a4b2b', 0.02), -1.4, 0.7, z - 0.84));
      const m = muneco({ camisa: camisas[k], pantalon: '#24324a', pelo: k === 'jp' ? '#111' : k === 'us' ? '#d9a441' : '#2a1a12', peinado: k === 'jp' || k === 'fr' ? 'largo' : 'corto', piel: pieles[k] }); m.sentar(); m.g.position.set(-1.4, 0, z - 0.62); m.g.rotation.y = 0; mundo.add(m.g); this.cli[k] = m;
      const cm = camareroDe(k === 'jp' ? '#111' : '#2a1a12', { pajarita: { jp: '#bc002d', us: '#3c3b6e', it: '#009246', fr: '#0055a4', es: '#c60b1e' }[k] }); mundo.add(cm.g); this.cam_[k] = cm;
      if (k === 'fr') { bigote(cm, '#2a1a12').scale.set(1.5, 1.2, 1); const boina = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 10), matJ('#1a1a22', 0.8)); boina.scale.set(1.05, 0.35, 1.05); boina.position.set(0.04, 0.2, 0); boina.rotation.z = -0.25; cm.cabeza.add(boina); }
      if (k === 'it') bigote(cm, '#2a1a12');
      const tm = tazaCafe(); tm.scale.setScalar(1.3); tm.position.set(0, -0.12, 0.08); cm.bD.mano.add(tm); this.tazaMano[k] = tm;
      const tt = tazaCafe(); tt.scale.setScalar(1.3); tt.position.set(-1.25, 0.785, z + 0.12); tt.visible = false; mundo.add(tt); this.taza[k] = tt; }
    // botón de Japón y tarjeta de España
    this.boton = new THREE.Group(); this.boton.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 20), matJ('#222')), 0, 0.015, 0)); this.botonTop = enK(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), new THREE.MeshStandardMaterial({ color: '#e0263a', emissive: '#a01020', emissiveIntensity: 0.6 })), 0, 0.04, 0); this.boton.add(this.botonTop); this.boton.position.set(-1.6, 0.785, Z.jp + 0.15); mundo.add(this.boton);
    const tj = this.tj = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(-1.65, 0.785, Z.es + 0.12); tj.rotation.y = 0.5; mundo.add(tj);
    mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.5), 0, Math.cos(0.5)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; mundo.add(this.mv); this.on = ondas();
    // línea de salida (lado de los camareros)
    const meta = texK(64, 512, (x, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(j * 16, i * 16, 16, 16); } }); const linea = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 8.0), new THREE.MeshStandardMaterial({ map: meta })); linea.rotation.x = -Math.PI / 2; linea.position.set(2.9, 0.006, 0); mundo.add(linea);
    const w = palabras, c = this.c = { vez: cue('vez'), ya: cue('ya'), japon: cue('japon'), boton: cue('boton'), quince: cue('quince'), estados: cue('estados'), treinta: cue('treinta'), viene: cue('viene'), italia: cue('italia'), minuto: cue('minuto'), francia: cue('francia'), mira: cue('mira'), espana: cue('espana'), jefe: cue('jefe'), chasquido: cue('chasquido'), ultimo: cue('ultimo'), pero: cue('pero'), tarjeta: cue('tarjeta'), adelanta: cue('adelanta'), diez: cue('diez'), quien2: cue('quien', 2) };
    c.tap = c.tarjeta + 0.25; c.fin = w[w.length - 1].fin + 1.3; duracion = c.fin;
    // llegada de cada camarero y tiempo final
    this.L = { jp: [c.quince - 0.1, 15], us: [c.treinta - 0.1, 30], it: [c.minuto - 0.1, 60], fr: [Infinity, Infinity], es: [c.diez - 0.1, 10] };
    this.cortes = [0, c.ya - 0.05, c.japon - 0.05, c.estados - 0.1, c.viene - 0.05, c.italia - 0.1, c.francia - 0.1, c.espana - 0.1, c.pero - 0.05, c.tarjeta - 0.1, c.adelanta - 0.1, c.quien2 - 0.1];
    efectos = [['tick', 0.05], ['tick', c.vez * 0.5], ['tick', c.vez], ['hit', c.ya], ['whoosh', c.ya + 0.05], ['tap', c.boton + 0.1], ['ding', c.quince], ['ding', c.treinta], ['pop', c.viene + 0.1], ['pop', c.viene + 0.5], ['pop', c.viene + 0.9], ['ding', c.minuto], ['buzz', c.mira], ['hit', c.jefe], ['tap', c.chasquido], ['buzz', c.ultimo + 0.1],
      ['whoosh', c.pero - 0.1], ['tap', c.tap], ['ding', c.tap + 0.15], ['riser', c.adelanta - 0.5], ['whoosh', c.adelanta], ['hit', c.diez], ['pop', c.diez + 0.05], ['ding', c.diez + 0.3], ['whoosh', c.quien2 - 0.12], ...[0, 1, 2, 3, 4].map(i => ['pop', c.quien2 + 0.2 + i * 0.1])];
    this.musica = 'carrera5_cafe'; this.volMusica = 0.42;
  },
  estado(k, t) { const c = this.c, [lleg, fin] = this.L[k]; if (t < c.ya) return { v: 0, hecho: false }; if (t >= lleg) return { v: fin, hecho: true };
    if (k === 'fr') return { v: (t - c.ya) * 45, hecho: false, rojo: t > c.mira }; if (k === 'es') return t < c.tap ? { v: (t - c.ya) * 42, hecho: false, rojo: t > c.ultimo - 0.3 } : { v: 10 * clamp((t - c.tap) / (lleg - c.tap)), hecho: false, verde: true };
    return { v: fin * clamp((t - c.ya) / (lleg - c.ya)), hecho: false }; },
  actualizar(t) {
    const c = this.c, Z = this.Z;
    for (const k of this.P) { const m = this.cli[k], cm = this.cam_[k], z = Z[k], [lleg] = this.L[k]; m.reset(); m.sentar(); m.respirar(t, k.length + z); m.cejas.forEach(ce => (ce.rotation.z = 0));
      cm.reset(); this.taza[k].visible = t > lleg; this.tazaMano[k].visible = !(t > lleg);
      const salida = c.ya, xs = 2.6, xm = -0.85;
      const vaA = (t0, t1, a, b) => { const q = ease(clamp((t - t0) / (t1 - t0))); cm.g.position.set(lerp(a, b, q), 0, z + 0.1); cm.g.rotation.y = b < a ? -Math.PI / 2 : Math.PI / 2; if (q > 0 && q < 1) cm.andar(t * 4, 1.2); return q; };
      if (t < salida) { cm.g.position.set(xs, 0, z + 0.1); cm.g.rotation.y = -Math.PI / 2; cm.respirar(t, z); if (k !== 'fr' && k !== 'es') { m.bD.hombro.rotation.set(-0.8, 0, 0.2); } }
      if (t >= salida - 0.05 && k !== 'jp' && k !== 'us' && t < salida + 0.6) m.bD.hombro.rotation.set(-2.8, 0, -0.2);
      cm.bD.hombro.rotation.set(-1.3, 0, 0.1); cm.bD.codo.rotation.x = -0.4;
      if (k === 'jp') { const pulsa = entre(t, c.boton, c.boton + 0.3); m.bD.hombro.rotation.set(-0.9, 0, 0.3); m.bD.codo.rotation.x = pulsa ? -0.75 : -0.5; this.botonTop.position.y = pulsa ? 0.03 : 0.04; if (t >= salida) { vaA(salida, lleg, xs, xm); } if (t > lleg) { cm.raiz.rotation.x = 0.7 * Math.sin(Math.PI * clamp((t - lleg) / 0.9)); cm.bD.hombro.rotation.set(-0.2, 0, 0); } }
      if (k === 'us') { if (t >= salida) vaA(salida + 0.3, lleg, xs, xm); if (t > lleg) { const vuelta = Math.floor((t - c.viene) / 0.4); const fuera = t > c.viene && vuelta % 2 === 0 && t < c.italia; cm.g.position.x = fuera ? -0.5 : xm; cm.g.position.z = z + (fuera ? 0.45 : 0.1); cm.bD.hombro.rotation.set(-2.5, 0, 0.3); cm.boca.scale.set(1.5, 0.5, 0.5); } m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.25)); }
      if (k === 'it') { if (t >= salida) { m.bD.hombro.rotation.set(-1.7, 0, 0.1); m.bD.codo.rotation.x = -1.2 + Math.sin(t * 9) * 0.25; vaA(salida + 0.8, lleg, xs, xm); } if (t > lleg) { cm.bD.hombro.rotation.set(-1.7, 0, -0.1); cm.bD.codo.rotation.x = -1.2 + Math.sin(t * 9 + 1) * 0.25; m.bD.hombro.rotation.set(-0.5, 0, 0); } }
      if (k === 'fr') { if (t >= salida) { m.bD.hombro.rotation.set(-2.85, 0, -0.25); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.3)); const f = ((t - salida) * 0.45) % 2, ida = f < 1; cm.g.position.set(ida ? lerp(xs, -2.6, f) : lerp(-2.6, xs, f - 1), 0, z + 0.55); cm.g.rotation.y = ida ? -Math.PI / 2 : Math.PI / 2; cm.andar(t * 1.6, 0.7); cm.cabeza.rotation.set(-0.35, ida ? -0.4 : 0.4, 0); } else { cm.g.position.set(xs, 0, z + 0.1); } }
      if (k === 'es') { if (t >= salida && t < c.pero) { m.bD.hombro.rotation.set(-2.85, 0, -0.2); if (t > c.jefe - 0.1) { m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); m.boca.scale.set(1.3, 0.5, 0.5); } if (entre(t, c.jefe, c.jefe + 0.4)) m.hablar(t, 1); const f = ((t - salida) * 0.5) % 1; cm.g.position.set(lerp(xs, -2.6, f), 0, z + 0.6); cm.g.rotation.y = -Math.PI / 2; cm.andar(t * 2.4, 1); cm.cabeza.rotation.y = -0.6; }
        else if (t >= c.pero) { if (t < c.tap) cm.g.position.set(xs, 0, z + 0.1); else { const q = clamp((t - c.tap) / (lleg - c.tap)); cm.g.position.set(lerp(xs, xm, q), 0, z + 0.1); cm.g.rotation.y = -Math.PI / 2; if (q < 1) cm.andar(t * 6, 1.6); }
          if (t > lleg) { m.bD.hombro.rotation.set(-2.6, 0, -0.4); m.boca.scale.set(1.5, 0.4, 0.5); cm.boca.scale.set(1.5, 0.4, 0.5); } }
        else cm.g.position.set(xs, 0, z + 0.1); } }
    this.tj.visible = t > c.pero - 0.05; const toca = entre(t, c.pero, c.fin); this.mv.visible = toca; const es = this.cli.es;
    if (toca) { const q = prog(t, c.pero, c.tap); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t < c.tap + 0.1 ? 'bloqueo' : 'avisoEnviado', { hora: '10:30', dia: 'domingo' }); if (t < this.L.es[0]) { es.bD.hombro.rotation.set(-1.15, 0, 0.1); es.bD.codo.rotation.x = -0.5; es.cabeza.rotation.x = 0.25; } }
    this.on.userData.actualizar(t, toca && t > c.tap - 0.05 && t < c.tap + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen);
    // cámara: tablero y primeros planos
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 50; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const tablero = (dz = 0) => pon(-0.1, 11.8 - dz, 5.6 - dz * 0.5, -0.1, 0, 0.15, 57);
    const primer = (k, dx = 0) => { const z = Z[k]; pon(-2.05 + dx * 0.3, 1.4, z + 0.8 - d * 0.04, -1.1, 1.12, z - 0.35, 58); };
    switch (n) {
      case 0: tablero(-1.2 + ease(clamp(t / 3)) * 1.2); break;
      case 1: tablero(0); break;
      case 2: primer('jp'); break;
      case 3: tablero(0.5); break;
      case 4: primer('us', 0.2); break;
      case 5: primer('it'); break;
      case 6: primer('fr', 0.6); break;
      case 7: primer('es', 0.3); break;
      case 8: tablero(0); break;
      case 9: { const q = this.cen; pon(q.x + 0.55, q.y + 0.35, q.z + 0.5, q.x, q.y, q.z, 44); break; }
      case 10: tablero(-0.2 + d * 0.3); break;
      case 11: tablero(0.4 - d * 0.1); break;
    }
    if (n === 9) { const q = this.cen; cam.position.set(q.x + 0.55, q.y + 0.35, q.z + 0.5); cam.lookAt(q); }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[c.ya, 16], [c.quince, 8], [c.ultimo, 12], [c.diez, 20]]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.35)); } if (d >= 0 && d < 0.1 && f > 9) flash = Math.max(flash, 0.5 * (1 - d / 0.1)); }
    if (entre(t, c.tap, c.diez)) zoom = Math.max(zoom, 1 + 0.05 * prog(t, c.tap, c.diez));
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c; const mmss = s => s === Infinity ? '∞' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const nombres = { jp: 'JAPÓN', us: 'EE. UU.', it: 'ITALIA', fr: 'FRANCIA', es: 'ESPAÑA' };
    const enTablero = t < c.japon - 0.05 || entre(t, c.estados - 0.1, c.viene - 0.05) || entre(t, c.pero - 0.05, c.tarjeta - 0.1) || t > c.adelanta - 0.1;
    // cronómetros sobre cada carril (solo en el tablero)
    if (enTablero) for (const k of this.P) { const e = this.estado(k, t), [px, py] = proyectar(new THREE.Vector3(1.55, 1.1, this.Z[k] - 0.1)); const col = e.hecho ? '#3ddc84' : e.verde ? '#3ddc84' : e.rojo ? '#ff3b4d' : '#ffffff';
      C.save(); C.translate(px, py); C.fillStyle = 'rgba(10,10,10,0.85)'; rr(C, -110, -38, 220, 76, 14); C.fill(); C.strokeStyle = col; C.lineWidth = 4; rr(C, -110, -38, 220, 76, 14); C.stroke(); C.font = `800 46px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = col; C.fillText((e.hecho ? '✓ ' : '') + (k === 'fr' && t > c.mira ? '∞' : mmss(e.v)), 0, 3); C.restore(); }
    // gancho: título y cuenta atrás
    if (t < c.ya + 0.4) { const k = entra(t, -0.4); C.save(); C.translate(W / 2, 190); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 66px Inter, ${FUENTE}`;
      [['UN CAFÉ ☕ · 5 PAÍSES', '#fff'], ['¡A LA VEZ!', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 46; C.fillStyle = col; rr(C, -w2 / 2, i * 90 - 42, w2, 84, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 90 + 3); }); C.restore();
      const num = t < c.vez * 0.5 ? '3' : t < c.vez ? '2' : t < c.ya ? '1' : '¡YA!', a0 = t < c.vez * 0.5 ? 0 : t < c.vez ? c.vez * 0.5 : t < c.ya ? c.vez : c.ya, q = clamp((t - a0) / 0.4);
      C.save(); C.translate(W / 2, 960); C.scale(1.6 - 0.6 * ease(q), 1.6 - 0.6 * ease(q)); C.globalAlpha = 0.7 + 0.3 * q; C.font = `900 ${num.length > 1 ? 230 : 300}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineWidth = 24; C.strokeStyle = '#111'; C.lineJoin = 'round'; C.strokeText(num, 0, 0); C.fillStyle = num.length > 1 ? '#3ddc84' : '#ffd34d'; C.fillText(num, 0, 0); C.restore(); }
    // ranking en directo (arriba)
    if (t > c.ya + 0.4 && t < c.quien2 - 0.1) { const filas = this.P.map(k => [k, this.estado(k, t)]).sort((a, b) => (b[1].hecho - a[1].hecho) || (a[1].hecho ? a[1].v - b[1].v : (a[0] === 'es' && b[1].hecho === false ? 1 : -1) * 0));
      const ord = filas.filter(f => f[1].hecho).concat(filas.filter(f => !f[1].hecho)); C.save(); C.translate(W - 40, 120); C.scale(1.2, 1.2); ord.forEach(([k, e], i) => { const y = i * 58; C.fillStyle = e.hecho ? (i === 0 ? '#ffd34d' : '#fbfaf5') : 'rgba(0,0,0,0.6)'; rr(C, -290, y, 290, 50, 10); C.fill(); C.textBaseline = 'middle'; C.textAlign = 'left'; C.font = `900 26px Inter, ${FUENTE}`; C.fillStyle = e.hecho ? '#111' : '#fff'; C.fillText(e.hecho ? `${i + 1}.` : '—', -280, y + 26); pintaBandera(C, k, -240, y + 10, 45, 30); C.font = `800 28px 'DejaVu Sans Mono', monospace`; C.textAlign = 'right'; C.fillText(e.hecho ? mmss(e.v) : (k === 'fr' && t > c.mira ? '∞' : '…'), -14, y + 27); }); C.restore(); }
    // cartel del país en los primeros planos
    const cartel = (k, a, b) => { if (!entre(t, a, b)) return; const kk = entra(t, a); C.save(); C.translate(lerp(-W, 0, Math.min(1, kk)), 0); const col = { jp: '#bc002d', us: '#3c3b6e', it: '#009246', fr: '#0055a4', es: '#c60b1e' }[k]; C.fillStyle = col; C.beginPath(); C.moveTo(0, 1110); C.lineTo(720, 1110); C.lineTo(660, 1210); C.lineTo(0, 1210); C.fill(); pintaBandera(C, k, 40, 1122, 110, 74); C.fillStyle = '#fff'; C.font = `900 70px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(nombres[k], 175, 1162); C.restore();
      const e = this.estado(k, t); C.save(); C.translate(W / 2 - 130, 520); C.scale(0.85, 0.85); C.fillStyle = '#0a0a0a'; rr(C, -230, -80, 460, 160, 20); C.fill(); C.font = `800 120px "DejaVu Sans Mono", monospace`; C.textAlign = 'center'; C.textBaseline = 'middle'; const col2 = e.hecho || e.verde ? '#3ddc84' : e.rojo ? '#ff3b4d' : '#ffb020'; C.fillStyle = col2; C.shadowColor = col2; C.shadowBlur = 24; C.fillText(k === 'fr' && t > c.mira ? '∞' : mmss(e.v), 0, 6); C.restore(); };
    cartel('jp', c.japon - 0.05, c.estados - 0.1); cartel('us', c.viene - 0.05, c.italia - 0.1); cartel('it', c.italia - 0.1, c.francia - 0.1); cartel('fr', c.francia - 0.1, c.espana - 0.1); cartel('es', c.espana - 0.1, c.pero - 0.05); cartel('es', c.tarjeta - 0.1, c.adelanta - 0.1);
    // bocadillos
    const bocadillo = (txt, X, Y, a, b, col = '#fff') => { if (!entre(t, a, b)) return; const k = entra(t, a); C.save(); C.translate(X, Y); C.scale(k, k); C.rotate(-0.06); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 56; C.fillStyle = col; rr(C, -w2 / 2, -54, w2, 108, 36); C.fill(); C.fillStyle = '#111'; C.fillText(txt, 0, 4); C.restore(); };
    bocadillo('🙇 ¡Hai!', W / 2 + 120, 860, c.quince - 0.05, c.estados - 0.1); bocadillo('Everything OK? 😁', W / 2, 860, c.viene - 0.05, c.italia - 0.1); bocadillo('🤌 ¡Ecco!', W / 2 - 100, 860, c.minuto - 0.1, c.francia - 0.1); bocadillo('…🙄', W / 2 + 150, 860, c.mira - 0.3, c.espana - 0.1);
    bocadillo('¡JEFE!', W / 2 - 120, 860, c.jefe - 0.05, c.chasquido - 0.05, '#ffd34d'); bocadillo('*CHAS*', W / 2 + 120, 860, c.chasquido - 0.05, c.ultimo, '#ffd34d');
    if (entre(t, c.ultimo, c.pero - 0.05)) { const k = entra(t, c.ultimo); C.save(); C.translate(W / 2, 860); C.rotate(-0.08); C.scale(k, k); C.font = `900 90px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#ff3b4d'; C.shadowColor = '#000'; C.shadowBlur = 18; C.fillText('❌ ¡ÚLTIMO!', 0, 0); C.restore(); }
    if (entre(t, c.tap + 0.15, c.adelanta - 0.1)) { const [px, py] = proyectar(this.cen); pildora('LLAMAR AL CAMARERO ✓', px, py - 280, entra(t, c.tap + 0.15), { tono: 'verde', tam: 44 }); }
    if (entre(t, c.adelanta - 0.1, c.quien2 - 0.1)) { const k = entra(t, c.adelanta - 0.1); C.save(); C.translate(W / 2, 1180); C.rotate(-0.05); C.scale(k, k); C.font = `900 72px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = t > c.diez ? '🇪🇸 ¡ADELANTA A TODOS! 🏆' : '⚡ ¡ADELANTANDO!'; const w2 = C.measureText(l).width + 56; C.fillStyle = '#3ddc84'; rr(C, -w2 / 2, -56, w2, 112, 26); C.fill(); C.fillStyle = '#0b2a17'; C.fillText(l, 0, 4); C.restore(); }
    if (t > c.diez) confeti(t, c.diez, 31);
    // final: pregunta con banderas de LATAM y España
    if (t > c.quien2 - 0.1) { const k = entra(t, c.quien2 - 0.1); C.save(); C.fillStyle = 'rgba(10,8,8,0.45)'; C.fillRect(0, 0, W, H); C.translate(W / 2, 620); C.scale(k, k); C.font = `900 70px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle';
      [['¿QUIÉN HABRÍA GANADO', '#fff'], ['EN TU PAÍS? 👇', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 100 - 48, w2, 94, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 100 + 3); }); C.restore();
      ['🇲🇽', '🇦🇷', '🇨🇴', '🇨🇱', '🇵🇪', '🇪🇸', '🇺🇾', '🇻🇪'].forEach((f, i) => { const a = c.quien2 + 0.2 + i * 0.08; if (t < a) return; const kk = entra(t, a); C.save(); C.translate(W / 2 + (i - 3.5) * 118, 880); C.scale(kk, kk); C.font = `86px ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText(f, 0, 0); C.restore(); }); }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*en clave de humor', W - 50, H - 60); C.restore();
  },
};

// ---------- «POV: eres camarero un sábado»: primera persona desde el pase, bocadillos sobre las mesas, medidor de estrés y el móvil con los pedidos ----------
V['sabado'] = { ...comunCapa, estilo: 'sabado',
  async montar() {
    ['morir', 'levantada', 'dinero', 'silbado', 'come', 'manos', 'tarjeta', 'movil', 'ordenaditas', 'hecho', 'coño'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1; scene.add(cam);
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); this.gente = p.gente; p.camarero.g.visible = false; this.cocinero = p.cocinero; this.mesas = r.mesas;
    const pers = (idx, a) => { const m = r.mesas[idx]; return this.gente.find(g => Math.abs(g.g.position.x - m.x) < 0.01 && (a ? g.g.position.z > m.z : g.g.position.z < m.z)); };
    this.p3 = pers(1, 0); this.p5 = pers(2, 0); [pers(1, 1), pers(2, 1)].forEach(m => m && (m.g.visible = false)); this.p8 = pers(4, 1); this.p2 = pers(3, 1); this.p9 = pers(5, 1);
    const sil = this.silbon = muneco({ camisa: '#7a5ad6', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#e9b48c' }); sil.sentar(); sil.g.position.set(r.mesas[0].x, 0, r.mesas[0].z + 0.72); sil.g.rotation.y = Math.PI; r.mundo.add(sil.g);
    // manos del camarero: derecha con el móvil (pedidos), manga blanca
    this.mv = movil('#20232c'); const h = manosPOV(cam, this.mv, { manga: '#ffffff', piel: '#eab48a' }); this.D = h.D; this.I = h.I; this.colocarBrazo = h.colocarBrazo; this.I.visible = false;
    this.cruzan = [muneco({ camisa: '#22b8cf', pantalon: '#2f3a56', pelo: '#111', peinado: 'corto', piel: '#d9a07a' }), muneco({ camisa: '#ffb020', pantalon: '#24324a', pelo: '#7a3d1d', peinado: 'largo', piel: '#f0c29a' })]; this.cruzan.forEach(m => r.mundo.add(m.g));
    this.M = { m3: r.mesas[1], m5: r.mesas[2], m7: r.mesas[0], m8: r.mesas[4], m2: r.mesas[3], m9: r.mesas[5] };
    const w = palabras, c = this.c = { tarde: cue('tarde'), mesa3: cue('mesa'), voy: cue('voy'), mesa5: cue('mesa', 2), mesa7: cue('mesa', 3), silbado: cue('silbado'), come: cue('come'), ocho: cue('ocho'), dos2: cue('dos', 2), nueve: cue('nueve'), manos: cue('manos'), pero: cue('pero'), movil: cue('movil'), orden: cue('ordenaditas'), canas: cue('canas'), hecho: cue('hecho'), cuenta2: cue('cuenta', 1), hecho2: cue('hecho', 2), asi: cue('asi') };
    c.fin = w[w.length - 1].fin + 0.4; duracion = c.fin; c.caos = c.ocho - 0.1; c.calma = c.pero + 0.35;
    efectos = [['murmullo2', 0.0], ['murmullo3', 2.0], ['pop', 0.25], ['pop', 0.45], ['whoosh', c.mesa3 - 0.1], ['pop', c.mesa3 + 0.1], ['whoosh', c.mesa5 - 0.1], ['pop', c.mesa5 + 0.1], ['silbido', c.mesa7 - 0.05], ['whoosh', c.silbado - 0.1], ['hit', c.silbado + 0.1], ['latido', c.come], ['latido', c.come + 0.55],
      ['murmullo3', c.caos], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['pop', c.caos + i * 0.22]), ['latido', c.caos + 0.4], ['latido', c.caos + 0.85], ['latido', c.caos + 1.25], ['latido', c.caos + 1.6], ['latido', c.caos + 1.95], ['latido', c.caos + 2.3], ['latido', c.caos + 2.65], ['latido', c.caos + 3.0], ['riser', c.manos - 0.6],
      ['buzz', c.pero + 0.05], ['buzz', c.pero + 0.6], ['ding', c.movil + 0.2], ['tap', c.hecho], ['ding', c.hecho + 0.1], ['tap', c.hecho2], ['ding', c.hecho2 + 0.1], ['pop', c.asi - 0.25]];
    this.musica = 'sabado_pov'; this.volMusica = 0.4;
  },
  estres(t) { const c = this.c; if (t < c.mesa3) return 20; if (t < c.mesa5) return lerp(20, 35, prog(t, c.mesa3, c.mesa3 + 0.4)); if (t < c.mesa7) return lerp(35, 50, prog(t, c.mesa5, c.mesa5 + 0.4)); if (t < c.caos) return lerp(50, 72, prog(t, c.silbado, c.silbado + 0.4)); if (t < c.pero) return lerp(72, 99, prog(t, c.caos, c.manos)); return lerp(99, 12, ease(prog(t, c.movil, c.hecho2 + 0.3))); },
  actualizar(t) {
    const c = this.c, M = this.M;
    this.gente.forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); });
    const s = this.silbon; s.reset(); s.sentar(); s.respirar(t, 4);
    if (t > c.mesa3 - 0.3 && t < c.pero) { this.p3.bD.hombro.rotation.set(-2.85, 0, -0.2 + Math.sin(t * 8) * 0.1); this.p3.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); }
    if (t > c.mesa5 - 0.3 && t < c.pero) { this.p5.cabeza.rotation.set(0.05, 0, 0); this.p5.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.5)); this.p5.boca.scale.set(1.4, 0.3, 0.5); }
    if (t > c.mesa7 - 0.3 && t < c.pero) { s.boca.scale.set(0.45, 0.6, 0.5); s.bD.hombro.rotation.set(-2.4, 0, -0.3); s.bD.codo.rotation.x = -1.2; }
    if (t > c.caos && t < c.pero) [this.p8, this.p2, this.p9].forEach((m, i) => { if (m) { m.bD.hombro.rotation.set(-2.7, 0, -0.2 + Math.sin(t * 9 + i) * 0.15); m.hablar(t + i, 1); } });
    if (t > c.pero) [this.p3, this.p5, s, this.p8, this.p2, this.p9].forEach((m, i) => { if (m) { m.boca.scale.set(1.3, 0.4, 0.5); } });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // cámara POV: el camarero CAMINA por el bar; giros de cabeza bruscos hacia cada mesa, bote al andar y vueltas en el caos
    const est = this.estres(t), sh = (est / 100) * (t < c.pero ? 1 : 0.2);
    const P = [[0, [4.9, 1.74, 3.6]], [1.6, [3.3, 1.72, 1.7]], [c.mesa3 - 0.2, [2.6, 1.7, 0.9]], [c.mesa3 + 1.4, [1.3, 1.68, -0.9]], [c.mesa5 - 0.1, [1.5, 1.68, -1.3]], [c.mesa5 + 1.1, [2.6, 1.66, -0.9]], [c.mesa7 - 0.1, [2.6, 1.68, -1.0]], [c.mesa7 + 1.2, [1.5, 1.68, 0.9]],
      [c.caos, [1.4, 1.68, 0.6]], [c.caos + 1.5, [0.9, 1.68, -1.6]], [c.pero, [1.1, 1.68, -1.7]], [c.fin, [1.25, 1.7, -1.5]]];
    let pa = P[0][1], pb = P[0][1], pq = 0, ta = 0, tb = 1; for (let i = 0; i < P.length - 1; i++) if (t >= P[i][0]) { pa = P[i][1]; pb = P[i + 1][1]; ta = P[i][0]; tb = P[i + 1][0]; pq = clamp((t - ta) / (tb - ta)); }
    const sm = pq * pq * (3 - 2 * pq), pos = new THREE.Vector3(...pa).lerp(new THREE.Vector3(...pb), sm), vel = new THREE.Vector3(...pb).distanceTo(new THREE.Vector3(...pa)) / Math.max(0.3, tb - ta), anda = Math.min(1, vel * 1.2) * (t < c.pero ? 1 : 0.15);
    const paso = t * (8 + 6 * est / 100); pos.y += Math.abs(Math.sin(paso)) * 0.045 * anda; pos.x += Math.sin(paso * 0.5) * 0.025 * anda;
    const tiembla = new THREE.Vector3(Math.sin(t * 23) * 0.025 * sh, Math.sin(t * 31) * 0.02 * sh, 0);
    const mira = (m, y = 1.0) => new THREE.Vector3(m.x, y, m.z + 0.3);
    const objetivos = [[0, new THREE.Vector3(-1.0, 0.95, -2.2)], [c.mesa3 - 0.15, mira(M.m3)], [c.mesa5 - 0.15, mira(M.m5)], [c.mesa7 - 0.15, mira(M.m7)], [c.caos, mira(M.m8)], [c.caos + 0.45, mira(M.m2)], [c.caos + 0.9, mira(M.m9, 0.9)], [c.caos + 1.35, mira(M.m3)], [c.caos + 1.8, mira(M.m5)], [c.caos + 2.25, mira(M.m7)], [c.caos + 2.7, mira(M.m8)], [c.caos + 3.15, mira(M.m2)], [c.caos + 3.6, mira(M.m9, 0.9)], [c.pero, new THREE.Vector3(-0.6, 0.8, -3.2)], [c.asi, new THREE.Vector3(-1.2, 0.95, -2.6)]];
    let a = objetivos[0][1], b = a, q = 1; for (let i = 0; i < objetivos.length; i++) if (t >= objetivos[i][0]) { a = objetivos[Math.max(0, i - 1)][1]; b = objetivos[i][1]; q = ease(clamp((t - objetivos[i][0]) / (i >= 4 && i <= 12 ? 0.12 : 0.22))); }
    const objetivo = a.clone().lerp(b, q);
    cam.position.copy(pos).add(tiembla); const roll = t > c.caos && t < c.pero ? Math.sin(t * 5) * 0.08 * (est / 100) : Math.sin(paso * 0.5) * 0.012 * anda; cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(objetivo.add(tiembla));
    const punch = [c.mesa3, c.mesa5, c.mesa7, c.silbado].reduce((m, g0) => Math.max(m, t >= g0 && t < g0 + 0.35 ? 1 - (t - g0) / 0.35 : 0), 0);
    const fov = t < c.pero ? 64 - 10 * punch - (t > c.caos ? 7 * Math.sin(t * 7) * (est / 100) : 0) : 58; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // clientes que cruzan por delante
    this.cruzan.forEach((m, i) => { const per = 3.2 + i, f = ((t + i * 1.7) % per) / per; m.reset(); m.g.position.set(lerp(-3.5, 4.0, f), 0, [-5.0, 3.2][i]); m.g.rotation.y = Math.PI / 2; m.andar(t * 2.2, 1); m.g.visible = t < c.pero + 1; });
    // móvil en la mano: sube al vibrar
    const sube = ease(clamp((t - c.pero - 0.1) / 0.45)); this.D.visible = t > c.pero; this.D.position.set(0.06, lerp(-0.5, -0.11, sube) + Math.sin(t * 40) * 0.004 * (entre(t, c.pero, c.movil) ? 1 : 0), -0.42); this.D.rotation.set(0.12, -0.05, 0); this.colocarBrazo();
    const n = t < c.movil ? 1 : t < c.orden ? 2 : 3; this.mv.userData.pantalla('pedidosLista', { n });
    this.desenfoque = t > c.caos && t < c.pero ? 3 * (est / 100) : 0;
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[c.silbado + 0.1, 14], [c.come, 8], [c.manos, 16]]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.35)); } if (d >= 0 && d < 0.1 && f > 9) flash = Math.max(flash, 0.4 * (1 - d / 0.1)); }
    if (entre(t, c.caos, c.pero)) { const lat = (t - c.caos) % 0.4 < 0.08 ? 1 : 0; zoom = Math.max(zoom, 1 + 0.03 * lat + 0.04 * prog(t, c.caos, c.pero)); }
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, M = this.M, est = this.estres(t);
    // viñeta roja con el estrés
    if (t < c.pero + 0.3) { const k = Math.max(0, (est - 40) / 60); const g = C.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(255,0,40,0)'); g.addColorStop(1, `rgba(200,0,30,${0.55 * k * (0.8 + 0.2 * Math.sin(t * 14))})`); C.save(); C.fillStyle = g; C.fillRect(0, 0, W, H); C.restore(); }
    // bocadillos sobre las mesas
    const boc = (m, txt, a, b, urgente, dy = 0) => { if (!entre(t, a, b)) return; const [px, py, ok] = proyectar(new THREE.Vector3(m.x, 1.85 + dy, m.z + 0.3)); if (!ok) return; const k = entra(t, a), sal = b - t < 0.2 ? clamp((b - t) / 0.2) : 1; const bote = 1 + 0.06 * Math.sin(t * 9 + px * 0.01) * (urgente ? 1 : 0.4); C.save(); C.translate(clamp(px, 190, W - 190), clamp(py, 330, 1250) + Math.sin(t * 6 + px) * 6); C.scale(k * sal * bote, k * sal * bote); C.rotate(Math.sin(t * 3 + px) * 0.06);
      C.font = `900 44px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 44; C.fillStyle = '#fff'; C.strokeStyle = urgente ? '#ff3b4d' : '#111'; C.lineWidth = 6; rr(C, -w2 / 2, -40, w2, 80, 24); C.fill(); C.stroke(); C.beginPath(); C.moveTo(-14, 38); C.lineTo(0, 62); C.lineTo(14, 38); C.fill(); C.fillStyle = '#111'; C.fillText(txt, 0, 3); C.restore(); };
    const finB = c.pero + 0.4, ap = [c.hecho, c.hecho2];
    boc(M.m9, '🍺 OTRA RONDA', 0.0, c.pero + 0.9, false, -0.2); boc(M.m2, '¿HAY WIFI?', 0.25, c.pero + 1.3, false);
    boc(M.m3, '🙋 10 MIN CON LA MANO', c.mesa3, c.hecho + 0.1, true); boc(M.m5, '😠 ME MIRA MAL', c.mesa5, c.orden, true); boc(M.m7, '😗 ¡ME HA SILBADO!', c.mesa7, c.hecho2 + 0.1, true, 0.2);
    boc(M.m8, '🧾 LA CUENTA', c.caos, c.hecho2 + 0.1, true, 0.3); boc(M.m2, '🧅 SIN CEBOLLA', c.dos2, c.orden + 0.2, true, 0.35); boc(M.m9, '🍻 ¡OTRA!', c.nueve, c.hecho + 0.1, true, 0.35); boc(M.m7, '¡JEFE!', c.caos + 0.5, c.movil + 0.2, true, -0.25); boc(M.m3, '¿ME COBRAS?', c.caos + 0.9, c.movil + 0.4, true, 0.4); boc(M.m5, '¿Y MI CAFÉ?', c.caos + 1.3, c.orden + 0.3, true, -0.3);
    // título y hora
    if (t < c.mesa3 + 0.4) { const k = entra(t, -0.4), s2 = clamp((c.mesa3 + 0.4 - t) / 0.3); C.save(); C.translate(W / 2, 250); C.scale(k * s2, k * s2); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 76px Inter, ${FUENTE}`;
      [['POV: ERES CAMARERO', '#fff'], ['UN SÁBADO 🍻', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 100 - 48, w2, 94, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 100 + 3); }); C.restore(); }
    C.save(); C.translate(W - 60, 140); C.textAlign = 'right'; C.textBaseline = 'middle'; C.font = `800 40px "DejaVu Sans Mono", monospace`; C.fillStyle = 'rgba(0,0,0,0.6)'; rr(C, -250, -32, 250, 64, 14); C.fill(); C.fillStyle = '#fff'; const min = Math.floor(t * 2.4); C.fillText(`14:${String(min).padStart(2, '0')} SÁB`, -18, 3); C.restore();
    // medidor de estrés
    { const x0 = 60, y0 = 420, hh = 560, emo = est < 30 ? '😐' : est < 55 ? '😓' : est < 80 ? '😰' : est < 95 ? '😡' : '🤯'; C.save(); C.fillStyle = 'rgba(0,0,0,0.65)'; rr(C, x0 - 14, y0 - 70, 92, hh + 150, 20); C.fill(); C.fillStyle = '#2a2a30'; rr(C, x0, y0, 64, hh, 14); C.fill();
      const col = est > 80 ? '#ff3b4d' : est > 50 ? '#ffb020' : '#3ddc84', hv = hh * est / 100; C.fillStyle = col; C.shadowColor = col; C.shadowBlur = est > 80 ? 24 : 0; rr(C, x0, y0 + hh - hv, 64, hv, 14); C.fill(); C.shadowBlur = 0;
      C.font = `52px ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const bump = est > 80 ? 1 + 0.12 * Math.abs(Math.sin(t * 8)) : 1; C.save(); C.translate(x0 + 32, y0 - 34); C.scale(bump, bump); C.fillText(emo, 0, 0); C.restore(); C.font = `900 26px Inter, ${FUENTE}`; C.fillStyle = '#fff'; C.fillText(`${Math.round(est)}%`, x0 + 32, y0 + hh + 30); C.font = `900 18px Inter, ${FUENTE}`; C.fillText('ESTRÉS', x0 + 32, y0 + hh + 58); C.restore(); }
    if (entre(t, c.manos, c.pero)) { const k = entra(t, c.manos); C.save(); C.translate(W / 2, 720); C.rotate(-0.06); C.scale(k, k); C.font = `900 110px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineWidth = 18; C.strokeStyle = '#111'; C.lineJoin = 'round'; C.strokeText('🤯 99%', 0, 0); C.fillStyle = '#ff3b4d'; C.fillText('🤯 99%', 0, 0); C.restore(); }
    // avisos ordenados: «hecho»
    if (t > c.pero) { const v = new THREE.Vector3(); this.mv.getWorldPosition(v); const [px, py] = proyectar(v);
      if (entre(t, c.pero + 0.05, c.movil)) pildora('📳 NUEVOS PEDIDOS', W / 2, 520, entra(t, c.pero + 0.05), { tono: 'verde', tam: 50 });
      [['✓ MESA 4 · 2 CAÑAS', c.hecho], ['✓ MESA 8 · LA CUENTA', c.hecho2]].forEach(([l, a], i) => { if (t < a) return; const k = entra(t, a); C.save(); C.translate(W / 2 + 140, 430 + i * 110); C.rotate(-0.04); C.scale(k, k); C.font = `900 46px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(l).width + 46; C.fillStyle = '#3ddc84'; rr(C, -w2 / 2, -40, w2, 80, 20); C.fill(); C.fillStyle = '#0b2a17'; C.fillText(l, 0, 3); C.restore(); }); }
    if (t > c.asi - 0.3) { const k = entra(t, c.asi - 0.3); C.save(); C.translate(W / 2, 330); C.scale(k, k); C.font = `900 58px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Eres camarero? Etiqueta a uno 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#fff'; rr(C, -w2 / 2, -46, w2, 92, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
  },
};

// ---------- «¿Cómo se pide LA CUENTA en cada país?»: gesto de cada país con su tarjeta en pantalla, estelas de la mano y España con la tarjeta de la mesa ----------
V['comopide'] = { ...comunCapa, estilo: 'comopide',
  async montar() {
    ['japon', 'unidos', 'italia', 'francia', 'mexico', 'espana', 'dedos', 'acabar', 'caja', 'dormir', 'rectangulo', 'joven', 'nada', 'tarjeta', 'movil', 'momento'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1a1512'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff3e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75; this.hemi = hemi;
    const sol = this.sol = new THREE.DirectionalLight('#ffe8cc', 1.8); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol); scene.add(sol.target);
    renderer.toneMappingExposure = 1.1;
    const temas = { es: 'taberna', jp: 'moderno', us: 'clasico', it: 'cafeteria', fr: 'cafeteria', mx: 'clasico' }; this.bar = {}; this.OFF = { es: 0, jp: 40, us: 80, it: 120, fr: 160, mx: 200 };
    const ropa = { jp: ['#d6567a', '#111', 'largo', '#f2c49b'], us: ['#ff8a3d', '#d9a441', 'corto', '#f0c29a'], it: ['#2f3a56', '#111', 'corto', '#e9b48c'], fr: ['#7a5ad6', '#4a2c1a', 'corto', '#f5cfac'], mx: ['#22b8cf', '#111', 'corto', '#c98d63'], es: ['#3f7dfb', '#2a1a12', 'corto', '#f0c29a'] };
    this.cli = {}; this.camK = {}; this.gente = {};
    for (const [k, tema] of Object.entries(temas)) { const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema }); r.mundo.position.x = this.OFF[k]; r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false; this.bar[k] = r;
      const p = poblar(r.mundo, r.mesas); this.gente[k] = p.gente; this.camK[k] = p.camarero; p.cocinero.g.visible = false;
      const M = r.mesas[0], [cm, pe, pz, pi] = ropa[k]; const m = muneco({ camisa: cm, pantalon: '#24324a', pelo: pe, peinado: pz, piel: pi }); m.sentar(); m.g.position.set(M.x, 0, M.z + 0.72); m.g.rotation.y = Math.PI; r.mundo.add(m.g); this.cli[k] = m; }
    const B = this.bar, M = this.M = B.es.mesas[0];
    // camarero mexicano mayor, con bigote y canas; papel picado en el bar de México
    const kmx = this.camK.mx; bigote(kmx, '#d9d9d9'); kmx.cabeza.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '3a2418') { o.material = o.material.clone(); o.material.color.set('#cfcfcf'); } });
    for (let f = 0; f < 3; f++) for (let i = 0; i < 14; i++) { const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ color: ['#e0263a', '#22b8cf', '#ffd34d', '#3fa34d', '#ff4d8d', '#7a5ad6'][(i + f) % 6], side: THREE.DoubleSide, roughness: 0.8 })); pp.position.set(-4.5 + i * 0.7, 2.85 - Math.sin(i / 13 * Math.PI) * 0.25, -4 + f * 2.5); B.mx.mundo.add(pp); }
    // EE. UU.: hamburguesa y carpeta; Italia: cartel CASSA; carpetas de la cuenta
    const burger = this.burger = new THREE.Group(); burger.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.03, 20), matJ('#d9a055')), 0, 0.015, 0)); burger.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 20), matJ('#5a3020')), 0, 0.045, 0)); burger.add(enK(caja(0.15, 0.008, 0.15, '#ffc400', 0.003), 0, 0.064, 0)); const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), matJ('#e0a24a')); tapa.position.y = 0.068; burger.add(tapa); B.us.mundo.add(burger);
    this.carpeta = {}; for (const k of ['jp', 'us', 'mx', 'es']) { const cp = caja(0.14, 0.015, 0.2, '#1d1b22', 0.004); cp.position.set(M.x + 0.2, 0.8, M.z + 0.25); cp.visible = false; B[k].mundo.add(cp); this.carpeta[k] = cp; }
    const cassa = texK(256, 96, (x, w, h) => { x.fillStyle = '#1f6b54'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 60px Inter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CASSA →', w / 2, h / 2 + 3); }); const cs = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshBasicMaterial({ map: cassa })); cs.position.set(M.x + 1.4, 2.0, M.z - 1.6); B.it.mundo.add(cs);
    this.scontrino = caja(0.06, 0.002, 0.12, '#ffffff', 0.001); this.scontrino.position.set(0, -0.1, 0.05); this.cli.it.bD.mano.add(this.scontrino);
    // España: tarjeta y móvil
    const tj = this.tjE = tarjetaMenu(); tj.scale.setScalar(0.3); tj.position.set(M.x + 0.35, 0.79, M.z + 0.15); tj.rotation.y = 0.6; B.es.mundo.add(tj);
    B.es.mundo.updateMatrixWorld(true); this.cen = tj.userData.centro().clone(); this.nrm = new THREE.Vector3(Math.sin(0.6), 0, Math.cos(0.6)); this.ph = this.cen.clone().addScaledVector(this.nrm, 0.07);
    this.mv = movil(); this.mv.scale.setScalar(0.34); this.mv.visible = false; B.es.mundo.add(this.mv); this.on = ondas();
    const w = palabras, c = this.c = { jp: cue('japon'), us: cue('estados'), acabar: cue('acabar'), it: cue('italia'), caja: cue('caja'), fr: cue('francia'), dormir: cue('dormir'), mx: cue('mexico'), cuenta3: cue('cuenta', 2), es: cue('espana') - 0.1, firmas: cue('firmas'), nada: cue('nada'), pero: cue('pero'), tarjeta: cue('tarjeta'), pides2: cue('pides', 3), traen2: cue('traen', 2), como2: cue('como', 2) };
    c.fin = w[w.length - 1].fin + 0.3; duracion = c.fin; c.tap = c.tarjeta + 0.35;
    this.cortes = [0, c.jp - 0.12, c.jp + 1.3, c.us - 0.12, c.acabar - 0.1, c.it - 0.12, c.caja - 0.2, c.fr - 0.12, c.dormir - 0.3, c.mx - 0.12, c.cuenta3 - 0.15, c.es - 0.05, c.nada - 0.15, c.pero - 0.08, c.pides2 - 0.1, c.traen2 - 0.1];
    efectos = [['tick', 0.05], ...[0, 1, 2, 3, 4, 5].map(i => ['pop', 0.08 + i * 0.12]), ...['jp', 'us', 'it', 'fr', 'mx', 'es'].map(k => ['whoosh', c[k] - 0.15]), ['ding', c.jp + 1.2], ['tap', c.acabar + 0.05], ['pop', c.acabar + 0.4], ['ding', c.caja], ['tick', c.fr + 0.6], ['tick', c.fr + 1.1], ['tick', c.fr + 1.6], ['pop', c.dormir], ['ding', c.cuenta3 + 0.2], ['tick', c.firmas + 0.25], ['tick', c.firmas + 0.55], ['buzz', c.nada + 0.05],
      ['whoosh', c.pero - 0.1], ['tap', c.tap], ['ding', c.tap + 0.15], ['buzz', c.pides2 + 0.15], ['whoosh', c.pides2 + 0.35], ['hit', c.traen2], ['pop', c.traen2 + 0.05], ['ding', c.traen2 + 0.3], ['pop', c.como2]];
    this.musica = 'comopide_viaje'; this.volMusica = 0.42;
  },
  pais(t) { const c = this.c; return t < c.jp - 0.12 ? 'gancho' : t < c.us - 0.12 ? 'jp' : t < c.it - 0.12 ? 'us' : t < c.fr - 0.12 ? 'it' : t < c.mx - 0.12 ? 'fr' : t < c.es - 0.05 ? 'mx' : 'es'; },
  manoFirma(m, t) { m.bD.hombro.rotation.set(-2.25 + 0.13 * Math.sin(t * 15), 0, 0.45 + 0.14 * Math.sin(t * 7.5)); m.bD.codo.rotation.x = -0.55 + 0.1 * Math.sin(t * 15 + 1); },
  manoRect(m, t) { const f = (t * 1.6) % 1, lado = Math.floor(f * 4), q = (f * 4) % 1; const xs = [[0, 1], [1, 1], [1, 0], [0, 0]][lado], xe = [[1, 1], [1, 0], [0, 0], [0, 1]][lado]; const u = lerp(xs[0], xe[0], q), v = lerp(xs[1], xe[1], q); m.bD.hombro.rotation.set(-1.75 - v * 0.45, 0, 0.15 + u * 0.5); m.bD.codo.rotation.x = -0.35; },
  actualizar(t) {
    const c = this.c, B = this.bar, O = this.OFF, M = this.M, P = this.pais(t);
    const vis = P === 'gancho' ? 'es' : P; for (const k in B) B[k].mundo.visible = k === vis; this.on.visible = vis === 'es'; const off = O[vis]; this.sol.position.set(off - 4, 9, 5); this.sol.target.position.set(off, 0, -2);
    const noche = P === 'fr' ? clamp((t - c.fr - 0.3) / 1.6) : 0; this.sol.intensity = 1.8 - 1.4 * noche; this.hemi.intensity = 1.75 - 0.9 * noche; this.hemi.color.set(noche > 0 ? new THREE.Color('#fff3e6').lerp(new THREE.Color('#5a6ab0'), noche) : '#fff3e6');
    this.gente[vis].forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); });
    const sienta = m => { m.reset(); m.sentar(); m.respirar(t, 1); m.cejas.forEach(ce => (ce.rotation.z = 0)); };
    for (const k in this.carpeta) this.carpeta[k].visible = false;
    // Japón: dedos en cruz
    { const m = this.cli.jp, k = this.camK.jp; sienta(m); const cruza = t > c.jp + 0.3; if (cruza) { m.bD.hombro.rotation.set(-1.5, 0, -0.55); m.bI.hombro.rotation.set(-1.5, 0, 0.55); m.bD.codo.rotation.x = m.bI.codo.rotation.x = -0.5; }
      k.reset(); k.bandeja.visible = false; const qa = clamp((t - c.jp - 0.6) / 0.6); k.g.position.set(lerp(M.x + 2.2, M.x + 0.75, qa), 0, M.z + 0.15); k.g.rotation.y = -Math.PI / 2; if (qa < 1) k.andar(t * 3.5, 1.1); else { k.raiz.rotation.x = 0.6 * Math.sin(Math.PI * clamp((t - c.jp - 1.2) / 0.9)); } this.carpeta.jp.visible = t > c.jp + 1.3; }
    // EE. UU.: la cuenta antes de acabar
    { const m = this.cli.us, k = this.camK.us; sienta(m); const come = t < c.acabar + 0.1; m.bD.hombro.rotation.set(come ? -1.6 + Math.sin(t * 8) * 0.15 : -0.6, 0, 0.2); m.bD.codo.rotation.x = come ? -1.6 : -0.4; this.burger.position.set(M.x + (come ? 0.08 : 0), come ? 1.08 : 0.8, M.z + (come ? 0.45 : 0.3)); if (come) m.hablar(t, 0.6);
      k.reset(); k.bandeja.visible = false; const qa = clamp((t - c.us - 0.2) / 0.7); k.g.position.set(lerp(M.x + 2.2, M.x + 0.75, qa), 0, M.z + 0.15); k.g.rotation.y = -Math.PI / 2; if (qa < 1) k.andar(t * 3.5, 1.1); else { k.bD.hombro.rotation.set(-0.9, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); } this.carpeta.us.visible = t > c.acabar; if (t > c.acabar + 0.1) { m.boca.scale.set(1, 1.3, 0.5); m.cabeza.rotation.set(0.2, 0.4, 0); } }
    // Italia: primero pagas en la caja
    { const m = this.cli.it, k = this.camK.it; sienta(m); m.cabeza.rotation.y = t > c.caja - 0.3 ? -0.7 : 0; if (t > c.caja - 0.3) { m.boca.scale.set(1, 1.2, 0.5); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? -1 : 1) * 0.35)); } this.scontrino.visible = t > c.caja + 0.5; if (this.scontrino.visible) { m.bD.hombro.rotation.set(-1.3, 0, 0.2); m.bD.codo.rotation.x = -0.5; m.cabeza.rotation.y = 0; m.boca.scale.set(1.3, 0.4, 0.5); }
      k.reset(); k.bandeja.visible = false; k.g.position.set(M.x + 0.8, 0, M.z + 0.2); k.g.rotation.y = -Math.PI / 2; k.respirar(t, 2); if (t > c.it + 0.4) { k.bD.hombro.rotation.set(-1.6, -0.9, 0); k.hablar(t, 0.7); } }
    // Francia: se hace de noche
    { const m = this.cli.fr, k = this.camK.fr; sienta(m); m.bD.hombro.rotation.set(-2.6, 0, -0.25); if (t > c.dormir - 0.3) { m.bD.hombro.rotation.set(-0.3, 0, 0); m.cabeza.rotation.set(0.45, 0, 0.3); m.boca.scale.set(0.6, 0.3, 0.5); } k.reset(); k.bandeja.visible = false; const f = ((t - c.fr) * 0.4) % 1; k.g.position.set(lerp(2.6, -2.6, f), 0, M.z + 1.6); k.g.rotation.y = -Math.PI / 2; k.andar(t * 1.4, 0.6); k.cabeza.rotation.set(-0.3, -0.4, 0); }
    // México: rectángulo en el aire
    { const m = this.cli.mx, k = this.camK.mx; sienta(m); if (t > c.mx + 0.4 && t < c.cuenta3 - 0.1) this.manoRect(m, t); if (t > c.cuenta3 - 0.1) { m.bD.hombro.rotation.set(-2.4, 0, -0.2); m.hablar(t, 0.9); }
      k.reset(); k.bandeja.visible = false; const qa = clamp((t - c.cuenta3 + 0.1) / 0.7); k.g.position.set(lerp(M.x + 2.0, M.x + 0.75, qa), 0, M.z + 0.2); k.g.rotation.y = -Math.PI / 2; if (qa < 1) k.andar(t * 3, 1); else { k.boca.scale.set(1.5, 0.8, 0.5); k.cabeza.rotation.z = Math.sin(t * 14) * 0.08; k.bD.hombro.rotation.set(-0.8, 0, 0); } this.carpeta.mx.visible = qa >= 1; }
    // España: firma en el aire, el camarero pasa; tarjeta y viene al momento
    { const m = this.cli.es, k = this.camK.es; sienta(m); k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
      const firma = P === 'gancho' || entre(t, c.firmas - 0.1, c.pero - 0.05); if (firma) { this.manoFirma(m, t); m.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); m.boca.scale.set(1.3, 0.45, 0.5); }
      if (t < c.pides2 + 0.15) { const f = ((t - c.es) * 0.55) % 1; k.g.position.set(lerp(-2.6, 2.6, f), 0, M.z + 1.6); k.g.rotation.y = Math.PI / 2; k.andar(t * 2.4, 1); k.cabeza.rotation.y = 0.8; }
      else { const qa = ease(clamp((t - c.pides2 - 0.2) / 0.6)); const g0 = new THREE.Vector3(0.4, 0, M.z + 1.6); k.g.position.set(lerp(g0.x, M.x - 0.75, qa), 0, lerp(g0.z, M.z + 0.3, qa)); k.g.rotation.y = qa < 1 ? -2.6 : Math.PI / 2; if (qa > 0 && qa < 1) k.andar(t * 4, 1.3); k.bandeja.visible = false; if (qa >= 1) { k.bD.hombro.rotation.set(-0.9, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); } }
      this.carpeta.es.visible = t > c.traen2 + 0.1; this.tjE.visible = t > c.pero - 0.1;
      const toca = entre(t, c.pero - 0.05, c.fin); this.mv.visible = toca;
      if (toca) { const q = prog(t, c.pero - 0.05, c.tap); const lejos = this.ph.clone().addScaledVector(this.nrm, 0.42).add(new THREE.Vector3(0, -0.04, 0)); this.mv.position.copy(lejos).lerp(this.ph, q); this.mv.lookAt(this.mv.position.clone().add(this.nrm)); this.mv.userData.pantalla(t < c.tap + 0.1 ? 'bloqueo' : 'cuenta', { hora: '15:42', dia: 'sábado' }); if (t < c.traen2) { m.bD.hombro.rotation.set(-1.15, 0, 0.1); m.bD.codo.rotation.x = -0.5; m.cabeza.rotation.x = 0.25; } }
      if (t > c.traen2) { m.boca.scale.set(1.5, 0.4, 0.5); m.bD.hombro.rotation.set(-2.4, 0, -0.3); }
      this.on.userData.actualizar(t, toca && t > c.tap - 0.05 && t < c.tap + 0.6 ? 1 : 0, this.mv.getWorldPosition(new THREE.Vector3()), this.cen); }
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px + off, py, pz); cam.lookAt(lx + off, ly, lz); fov = f; };
    const cz = M.z + 0.72;
    const frente = (dz = 0) => pon(M.x - 0.05 - d * 0.05, 1.45, M.z - 1.45 + dz + d * 0.15, M.x - 0.15, 1.3, cz, 54);
    const lado = () => pon(M.x - 1.5, 1.55, M.z - 1.4 - d * 0.1, M.x + 0.4, 1.1, M.z + 0.4, 54);
    switch (n) {
      case 0: { const z = 1 - ease(clamp(t / 0.6)); pon(M.x - 0.05, 1.42, M.z - 1.6 - z * 0.7, M.x - 0.25, 1.5, cz, 56); break; }
      case 1: frente(); break; case 2: lado(); break; case 3: lado(); break; case 4: pon(M.x + 0.25, 1.35, M.z - 0.85, M.x, 1.15, M.z + 0.45, 46); break;
      case 5: frente(); break; case 6: pon(M.x - 0.6, 1.6, M.z - 1.4, M.x + 1.2, 1.6, M.z - 1.4, 52); break;
      case 7: pon(M.x - 1.4, 1.7, M.z - 1.6 - d * 0.1, M.x + 0.2, 1.1, M.z + 0.4, 54); break; case 8: frente(-0.3); break;
      case 9: frente(); break; case 10: lado(); break;
      case 11: frente(); break; case 12: pon(M.x - 1.5, 1.6, M.z - 1.2, M.x + 0.3, 1.2, M.z + 0.8, 56); break;
      case 13: { const q = this.cen; pon(q.x + 0.6, q.y + 0.35, q.z + 0.55, q.x, q.y, q.z, 44); break; }
      case 14: pon(M.x - 2.0, 1.7, M.z - 2.4, M.x - 0.2, 1.0, M.z - 0.4, 56); break;
      case 15: pon(M.x + 1.4, 1.6, M.z - 1.3, M.x - 0.2, 1.1, M.z + 0.3, 52); break;
    }
    if (n === 13) { const q = this.cen; cam.position.set(q.x + 0.6, q.y + 0.35, q.z + 0.55); cam.lookAt(q); }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [this.cli[vis], this.camK[vis]]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[c.acabar + 0.05, 10], [c.caja, 8], [c.dormir, 6], [c.nada + 0.05, 10], [c.traen2, 18]]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.35)); } if (d >= 0 && d < 0.1 && f > 9) flash = Math.max(flash, 0.45 * (1 - d / 0.1)); }
    if (entre(t, c.tap, c.traen2)) zoom = Math.max(zoom, 1 + 0.05 * prog(t, c.tap, c.traen2));
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c, P = this.pais(t);
    const estela = (m, fn, a, b, col = '#ffe680') => { if (!entre(t, a, b)) return; const pts = [], v = new THREE.Vector3(); for (let k = 0; k <= 16; k++) { fn.call(this, m, t - k * 0.035); m.g.updateMatrixWorld(true); m.bD.mano.getWorldPosition(v); const [x, y, ok] = proyectar(v); if (ok) pts.push([x, y]); } fn.call(this, m, t);
      C.save(); C.strokeStyle = col; C.lineCap = 'round'; C.lineJoin = 'round'; C.shadowColor = '#ffb020'; C.shadowBlur = 28; for (let k = 1; k < pts.length; k++) { C.globalAlpha = 1 - k / (pts.length + 2); C.lineWidth = 26 - k * 1.2; C.beginPath(); C.moveTo(...pts[k - 1]); C.lineTo(...pts[k]); C.stroke(); } C.restore(); };
    estela(this.cli.es, this.manoFirma, P === 'gancho' ? -1 : c.firmas - 0.1, P === 'gancho' ? c.jp - 0.12 : c.pero - 0.1);
    if (P === 'mx') estela(this.cli.mx, this.manoRect, c.mx + 0.4, c.cuenta3 - 0.1);
    // gancho: título y 6 banderas que caen
    if (P === 'gancho') { const k = entra(t, -0.4); C.save(); C.translate(W / 2, 200); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 70px Inter, ${FUENTE}`;
      [['¿CÓMO SE PIDE', '#fff'], ['LA CUENTA', '#fff'], ['EN CADA PAÍS? 🧾', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 50; C.fillStyle = col; rr(C, -w2 / 2, i * 92 - 44, w2, 88, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 92 + 3); }); C.restore();
      ['jp', 'us', 'it', 'fr', 'mx', 'es'].forEach((p, i) => { const t0 = -0.7 + i * 0.12; if (t < t0) return; const q = clamp((t - t0) / 0.3), sc = q < 1 ? 0.4 + 0.75 * Math.sin(q * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1, x = W / 2 + (i - 2.5) * 168, y = 560 + (1 - Math.min(1, q * 1.6)) * -160;
        C.save(); C.translate(x, y + Math.sin(t * 4 + i) * 5); C.rotate((i % 2 ? 1 : -1) * 0.07); C.scale(sc, sc); C.fillStyle = '#fff'; C.shadowColor = 'rgba(0,0,0,0.45)'; C.shadowBlur = 16; rr(C, -74, -58, 148, 116, 18); C.fill(); C.shadowBlur = 0; pintaBandera(C, p, -62, -46, 124, 82); C.restore(); }); }
    // cartel del país
    const nombres = { jp: 'JAPÓN', us: 'EE. UU.', it: 'ITALIA', fr: 'FRANCIA', mx: 'MÉXICO', es: 'ESPAÑA' }, colores = { jp: '#bc002d', us: '#3c3b6e', it: '#009246', fr: '#0055a4', mx: '#006847', es: '#c60b1e' };
    if (P !== 'gancho') { const a = P === 'es' ? c.es : c[P] - 0.12, k = entra(t, a + 0.05); C.save(); C.translate(lerp(-W, 0, Math.min(1, k)), 0); C.fillStyle = colores[P]; C.beginPath(); C.moveTo(0, 1100); C.lineTo(760, 1100); C.lineTo(700, 1210); C.lineTo(0, 1210); C.fill(); pintaBandera(C, P, 40, 1115, 120, 80); C.fillStyle = '#fff'; C.font = `900 76px Inter, ${FUENTE}`; C.textAlign = 'left'; C.textBaseline = 'middle'; C.fillText(nombres[P], 190, 1157); C.restore(); }
    // tarjeta del gesto (arriba)
    const gestos = { jp: ['✖️', 'DEDOS EN CRUZ', c.jp + 0.3], us: ['🙅', 'NO HACE FALTA', c.acabar - 0.2], it: ['🧾', 'PRIMERO PAGAS, LUEGO PIDES', c.caja - 0.2], fr: ['🗣️', '«L\'ADDITION, S\'IL VOUS PLAÎT»', c.fr + 0.3], mx: ['▭', 'RECTÁNGULO EN EL AIRE · «¡LA CUENTA, JOVEN!»', c.mx + 0.4], es: ['✍️', 'FIRMA EN EL AIRE', c.firmas] };
    if (P !== 'gancho' && !(P === 'es' && t > c.pero - 0.1)) { const [ico, txt, a] = gestos[P]; if (t > a) { const k = entra(t, a); C.save(); C.translate(W / 2, 260); C.rotate(-0.03); C.scale(k, k); C.font = `900 ${txt.length > 26 ? 38 : 48}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = Math.min(W - 60, C.measureText(txt).width + 60); C.fillStyle = '#fff'; C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 20; rr(C, -w2 / 2, -40, w2, 170, 26); C.fill(); C.shadowBlur = 0; C.font = `90px ${FUENTE}`; C.fillStyle = '#111'; C.fillText(ico, 0, 22); C.font = `900 ${txt.length > 26 ? 38 : 48}px Inter, ${FUENTE}`; C.fillText(txt, 0, 98); C.fillStyle = colores[P]; rr(C, -w2 / 2, -40, w2, 12, 6); C.fill(); C.restore(); } }
    // gags
    if (P === 'fr' && t > c.dormir - 0.3) { for (let i = 0; i < 3; i++) { const q = ((t - c.dormir) * 0.8 + i / 3) % 1; C.save(); C.globalAlpha = 1 - q; C.font = `900 ${60 + i * 16}px Inter, ${FUENTE}`; C.fillStyle = '#fff'; C.textAlign = 'center'; C.fillText('Z', W / 2 + 120 + q * 90 + i * 30, 760 - q * 220 - i * 40); C.restore(); } }
    if (entre(t, c.nada + 0.05, c.pero - 0.05)) { const k = entra(t, c.nada + 0.05); C.save(); C.translate(W / 2, 540); C.rotate(-0.06); C.scale(k, k); C.font = `900 64px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '🙄 NI CASO'; const w2 = C.measureText(l).width + 56; C.fillStyle = '#d62839'; rr(C, -w2 / 2, -50, w2, 100, 24); C.fill(); C.fillStyle = '#fff'; C.fillText(l, 0, 4); C.restore(); }
    if (entre(t, c.tap + 0.15, c.traen2 + 0.6)) { const [px, py] = proyectar(this.cen); pildora('PEDIR LA CUENTA ✓', px, py - 300, entra(t, c.tap + 0.15), { tono: 'verde', tam: 48 }); }
    if (entre(t, c.pides2 + 0.15, c.traen2)) { const k = entra(t, c.pides2 + 0.15); C.save(); C.translate(W / 2, 330); C.scale(k, k); C.font = `900 56px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '📳 «MESA 4 PIDE LA CUENTA»'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#3ddc84'; rr(C, -w2 / 2, -46, w2, 92, 22); C.fill(); C.fillStyle = '#0b2a17'; C.fillText(l, 0, 3); C.restore(); }
    if (t > c.traen2) confeti(t, c.traen2, 37);
    if (t > c.como2 - 0.15) { const k = entra(t, c.como2 - 0.15); C.save(); C.translate(W / 2, 330); C.scale(k, k); C.font = `900 62px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const l = '¿Cómo la pides tú? 👇'; const w2 = C.measureText(l).width + 50; C.fillStyle = '#fff'; rr(C, -w2 / 2, -48, w2, 96, 18); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, 3); C.restore(); }
    C.save(); C.font = `600 26px Inter, ${FUENTE}`; C.textAlign = 'right'; C.fillStyle = 'rgba(255,255,255,0.75)'; C.fillText('*en clave de humor', W - 50, H - 60); C.restore();
  },
};

// ---------- «El misterio del señor de la mesa 7»: 20 años sin llamar al camarero; el chaval investiga 3 teorías y descubre la tarjeta ----------
V['misterio'] = { ...comunCapa, estilo: 'misterio',
  async montar() {
    ['veinte', 'primero', 'investigarlo', 'dueño', 'no', 'monedas', 'brujo', 'tampoco', 'nada', 'minutos', 'periodico', 'tarjeta', 'momento', 'club'].forEach(w => CLAVES.add(w));
    scene.background = new THREE.Color('#1b1713'); scene.fog = null; pared.visible = suelo.visible = bokeh.visible = false;
    foco.intensity = relleno.intensity = lampara.intensity = contra.intensity = 0; hemi.color.set('#fff4e6'); hemi.groundColor.set('#5a4a40'); hemi.intensity = 1.75;
    const sol = new THREE.DirectionalLight('#ffe8cc', 1.9); sol.position.set(-4, 9, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.0005; scene.add(sol);
    renderer.toneMappingExposure = 1.1;
    const r = construirRestaurante(scene, { pantalla3D, tpv, movil, tarjetaMenu, placaCuadrada, tema: 'taberna' }); Object.assign(this, r); r.placa.visible = false; r.tj.visible = false; r.pantBarra.visible = false; r.movCam.visible = false;
    const p = poblar(r.mundo, r.mesas); this.gente = p.gente; this.k = p.camarero; this.cocinero = p.cocinero;
    const A = this.A = r.mesas[0];
    // el abuelo: boina, bigote, canas, periódico y móvil antiguo con funda de cuero
    const ab = this.ab = muneco({ camisa: '#6b5a44', pantalon: '#3a3a3a', pelo: '#d9d9d9', peinado: 'corto', piel: '#e9b48c' }); bigote(ab, '#e0e0e0'); const boina = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 10), matJ('#2a2a30', 0.8)); boina.scale.set(1.05, 0.35, 1.05); boina.position.set(0.03, 0.2, 0); ab.cabeza.add(boina);
    ab.sentar(); ab.g.position.set(A.x, 0, A.z + 0.72); ab.g.rotation.y = Math.PI; r.mundo.add(ab.g);
    const peri = this.peri = new THREE.Group(); const hoja = texK(256, 320, (x, w, h) => { x.fillStyle = '#efe9dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = '900 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('EL DIARIO', w / 2, 44); x.fillRect(16, 58, w - 32, 4); x.fillStyle = '#555'; for (let i = 0; i < 14; i++) x.fillRect(16 + (i % 2) * 120, 78 + Math.floor(i / 2) * 32, 104, 10); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshStandardMaterial({ map: hoja, side: THREE.DoubleSide, roughness: 0.9 })); peri.add(pm); peri.position.set(A.x, 0.95, A.z + 0.36); peri.rotation.set(-1.05, Math.PI, 0); r.mundo.add(peri);
    this.cafeA = tazaCafe(); this.cafeA.position.set(A.x - 0.12, 0.79, A.z + 0.28); this.cafeA.visible = false; r.mundo.add(this.cafeA);
    this.monedas = Array.from({ length: 8 }, (_, i) => { const m = enK(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.005, 16), new THREE.MeshStandardMaterial({ color: i % 2 ? '#c9822e' : '#d9a441', metalness: 0.8, roughness: 0.3 })), 0, 0, 0); m.position.set(A.x - 0.3 + (i % 4) * 0.045, 0.793, A.z - 0.05 + Math.floor(i / 4) * 0.045); m.visible = false; r.mundo.add(m); return m; });
    const tjA = this.tjA = tarjetaMenu(); tjA.scale.setScalar(0.3); tjA.position.set(A.x + 0.28, 0.79, A.z - 0.1); tjA.rotation.y = Math.PI + 0.4; r.mundo.add(tjA);
    r.mundo.updateMatrixWorld(true); this.cenA = tjA.userData.centro().clone(); this.nrmA = new THREE.Vector3(Math.sin(Math.PI + 0.4), 0, Math.cos(Math.PI + 0.4)); this.phA = this.cenA.clone().addScaledVector(this.nrmA, 0.07);
    this.mvA = movil('#5a3a22'); this.mvA.scale.setScalar(0.3); this.mvA.visible = false; r.mundo.add(this.mvA); this.onA = ondas();
    // el chaval en una mesita al lado, con su tarjeta
    const C = this.C = { x: A.x + 1.2, z: A.z + 0.05 }; const mesita = new THREE.Group(); mesita.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28), matJ('#fbf6ee', 0.6)), 0, 0.76, 0)); mesita.add(enK(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.74, 12), matJ('#3a2a20')), 0, 0.37, 0)); mesita.position.set(C.x, 0, C.z); mesita.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); r.mundo.add(mesita);
    r.mundo.add(enK(caja(0.42, 0.06, 0.42, '#8a4b2b', 0.02), C.x, 0.45, C.z + 0.62)); r.mundo.add(enK(caja(0.42, 0.45, 0.05, '#8a4b2b', 0.02), C.x, 0.7, C.z + 0.84));
    const ch = this.ch = muneco({ camisa: '#ff8a3d', pantalon: '#24324a', pelo: '#2a1a12', peinado: 'corto', piel: '#f0c29a' }); ch.sentar(); ch.g.position.set(C.x, 0, C.z + 0.6); ch.g.rotation.y = Math.PI; r.mundo.add(ch.g);
    const gorra = this.gorra = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 10), matJ('#3a3a44', 0.8)); gorra.scale.set(1.05, 0.35, 1.05); gorra.position.set(0.03, 0.2, 0); gorra.visible = false; ch.cabeza.add(gorra);
    const peri2 = this.peri2 = pm.clone(); peri2.position.set(C.x, 0.95, C.z + 0.3); peri2.rotation.set(-1.05, Math.PI, 0); peri2.visible = false; r.mundo.add(peri2);
    const tjC = this.tjC = tarjetaMenu(); tjC.scale.setScalar(0.3); tjC.position.set(C.x - 0.2, 0.79, C.z + 0.1); tjC.rotation.y = -0.4; r.mundo.add(tjC);
    r.mundo.updateMatrixWorld(true); this.cenC = tjC.userData.centro().clone(); this.nrmC = new THREE.Vector3(Math.sin(-0.4), 0, Math.cos(-0.4)); this.phC = this.cenC.clone().addScaledVector(this.nrmC, 0.07);
    this.mvC = movil(); this.mvC.scale.setScalar(0.32); this.mvC.visible = false; r.mundo.add(this.mvC); this.onC = ondas();
    this.canaC = cana(); this.canaC.position.set(C.x + 0.1, 0.79, C.z + 0.15); this.canaC.visible = false; r.mundo.add(this.canaC);
    // el dueño en la barra
    const du = this.du = muneco({ camisa: '#ffffff', pantalon: '#1d1b22', delantal: '#7a1f2b', pelo: '#111', peinado: 'calvo', piel: '#d9a07a' }); bigote(du, '#111'); du.g.position.set(-2.2, 0, -4.3); du.g.rotation.y = 0; r.mundo.add(du.g);
    const trapo = caja(0.12, 0.02, 0.2, '#ffffff', 0.005); trapo.position.set(0, -0.1, 0.05); du.bD.mano.add(trapo);
    const w = palabras, c = this.c = { senor: cue('señor'), primero: cue('primero'), un: cue('un'), dueno: cue('dueño'), no: cue('no'), deja: cue('deja'), monedas: cue('monedas'), es2: cue('es', 2), brujo: cue('brujo'), tampoco: cue('tampoco'), lo: cue('lo'), nada: cue('nada'), veinte2: cue('veinte', 2), hasta: cue('hasta'), periodico: cue('periodico'), toca: cue('toca'), tarjeta: cue('tarjeta'), lo3: cue('lo', 3), sirven2: cue('sirven', 2), bienvenido: cue('bienvenido'), chaval2: cue('chaval', 2) };
    c.fin = w[w.length - 1].fin + 0.3; duracion = c.fin; c.inv = c.un - 0.1; c.rev = c.hasta - 0.08; c.tapA = c.toca + 0.15; c.tapC = c.lo3 + 0.45; c.cafe = 1.15;
    this.cortes = [0, 1.9, c.inv, c.dueno - 0.1, c.no + 0.35, c.monedas + 0.3, c.brujo - 0.35, c.lo - 0.1, c.veinte2 - 0.1, c.rev, c.toca - 0.2, c.tarjeta + 0.55, c.lo3 - 0.1, c.sirven2 - 0.05, c.bienvenido - 0.15];
    efectos = [['murmullo2', 0.0], ['hit', 0.02], ['pop', 0.3], ['pop', 0.55], ['ding', c.cafe], ['whoosh', 1.85], ['hit', c.primero], ['whoosh', c.inv - 0.05], ['tick', c.inv + 0.3], ['whoosh', c.dueno - 0.15], ['buzz', c.no], ['clink', c.monedas - 0.2], ['clink', c.monedas], ['clink', c.monedas + 0.2], ['buzz', c.monedas + 0.3], ['pop', c.brujo + 0.15], ['buzz', c.tampoco + 0.1],
      ['whoosh', c.lo - 0.1], ['tick', c.nada], ['tick', c.nada + 0.4], ['tick', c.nada + 0.8], ['whoosh', c.rev], ['tap', c.tapA], ['ding', c.tapA + 0.15], ['hit', c.tarjeta + 0.55], ['tap', c.tapC], ['whoosh', c.tapC + 0.2], ['hit', c.sirven2], ['ding', c.sirven2 + 0.1], ['pop', c.bienvenido + 0.4]];
    this.musica = 'misterio_noir'; this.volMusica = 0.42;
  },
  detective(t) { const c = this.c; return entre(t, c.inv, c.rev); },
  actualizar(t) {
    const c = this.c, A = this.A, C = this.C, ab = this.ab, ch = this.ch, k = this.k;
    const caos = t < c.inv || t > c.lo - 0.1 && t < c.rev;
    this.gente.forEach((g, i) => { g.reset(); g.sentar(); g.respirar(t, i); if (caos && i % 2 === 0) { g.bD.hombro.rotation.set(-2.8, 0, -0.2 + Math.sin(t * 8 + i) * 0.12); g.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.4)); } if (Math.sin(t * 1.3 + i * 2) > 0.2) g.hablar(t + i); });
    this.cocinero.reset(); this.cocinero.respirar(t, 4);
    // abuelo: lee el periódico tan tranquilo
    ab.reset(); ab.sentar(); ab.respirar(t, 9); ab.cejas.forEach(ce => (ce.rotation.z = 0)); ab.bD.hombro.rotation.set(-1.2, 0, 0.25); ab.bI.hombro.rotation.set(-1.2, 0, -0.25); ab.bD.codo.rotation.x = ab.bI.codo.rotation.x = -0.7; ab.cabeza.rotation.x = 0.25; this.peri.visible = true;
    this.cafeA.visible = t > c.cafe; this.tjA.visible = t > c.rev - 0.05; this.tjC.visible = t > c.lo3 - 0.3;
    const paga = entre(t, c.deja, c.brujo - 0.35); this.monedas.forEach((m, i) => (m.visible = paga && t > c.deja + 0.2 + i * 0.12)); if (paga) { this.peri.visible = false; ab.bD.hombro.rotation.set(-0.9, 0, 0.1); ab.bD.codo.rotation.x = -0.5 + Math.sin(t * 12) * 0.1; ab.cabeza.rotation.x = 0.45; }
    if (entre(t, c.brujo + 0.1, c.brujo + 0.45)) { ab.cabeza.rotation.x = -0.35 + (t - c.brujo) * 2; ab.boca.scale.set(1.3, 1.2, 0.5); }
    // el truco: bajo el periódico toca su tarjeta
    const tocaA = entre(t, c.toca - 0.3, c.lo3); this.mvA.visible = tocaA;
    if (tocaA) { const q = prog(t, c.toca - 0.3, c.tapA); const lejos = this.phA.clone().addScaledVector(this.nrmA, 0.35).add(new THREE.Vector3(0, -0.04, 0)); this.mvA.position.copy(lejos).lerp(this.phA, q); this.mvA.lookAt(this.mvA.position.clone().add(this.nrmA)); this.mvA.userData.pantalla(t < c.tapA + 0.1 ? 'bloqueo' : 'okVerde', t < c.tapA + 0.1 ? { hora: '10:30', dia: 'domingo' } : { titulo: 'Pedido enviado', sub: 'Mesa 7 · otro café', k: 1 }); ab.bD.hombro.rotation.set(-0.85, 0, 0.35); ab.bD.codo.rotation.x = -0.3; }
    this.onA.userData.actualizar(t, tocaA && t > c.tapA - 0.05 && t < c.tapA + 0.6 ? 1 : 0, this.mvA.getWorldPosition(new THREE.Vector3()), this.cenA);
    if (t > c.bienvenido - 0.2) { ab.cabeza.rotation.set(0.05, -0.75, 0); ab.cejas[0].rotation.z = 0.3; ab.bI.hombro.rotation.set(-1.6, 0, -0.2); this.peri.visible = false; if (palabras.some(w => w.q === 'a' && t >= w.t && t < w.fin + 0.04)) ab.hablar(t, 0.8); else ab.boca.scale.set(1.4, 0.35, 0.5); }
    // el chaval
    ch.reset(); ch.sentar(); ch.respirar(t, 2); ch.cejas.forEach(ce => (ce.rotation.z = 0)); this.gorra.visible = entre(t, c.lo - 0.1, c.rev); this.peri2.visible = this.gorra.visible;
    if (t < c.inv) { ch.cabeza.rotation.y = -0.6; ch.boca.scale.set(1.1, 1.2, 0.5); ch.bD.hombro.rotation.set(-2.6, 0, -0.2); }
    else if (t < c.lo - 0.1) { ch.cabeza.rotation.set(0.05, -0.7, 0); ch.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.35)); ch.bD.hombro.rotation.set(-1.4, 0, 0.6); ch.bD.codo.rotation.x = -1.6; if (entre(t, c.brujo + 0.15, c.brujo + 0.7)) { ch.raiz.rotation.z = 0.5; ch.g.position.y = -0.1; } else ch.g.position.y = 0; }
    else if (t < c.rev) { ch.g.position.y = 0; ch.bD.hombro.rotation.set(-1.2, 0, 0.25); ch.bI.hombro.rotation.set(-1.2, 0, -0.25); ch.bD.codo.rotation.x = ch.bI.codo.rotation.x = -0.7; ch.cejas.forEach((ce, q) => (ce.rotation.z = (q ? 1 : -1) * 0.3)); ch.boca.scale.set(1.3, 0.3, 0.5); }
    else { ch.g.position.y = 0; ch.cabeza.rotation.set(0.15, -0.75, 0); ch.boca.scale.set(1.2, 1.4, 0.5); ch.cejas.forEach(ce => (ce.position.y = 0.13)); }
    const tocaC = entre(t, c.lo3 - 0.1, c.fin); this.mvC.visible = tocaC;
    if (tocaC) { const q = prog(t, c.lo3 - 0.1, c.tapC); const lejos = this.phC.clone().addScaledVector(this.nrmC, 0.4).add(new THREE.Vector3(0, -0.04, 0)); this.mvC.position.copy(lejos).lerp(this.phC, q); this.mvC.lookAt(this.mvC.position.clone().add(this.nrmC)); this.mvC.userData.pantalla(t < c.tapC + 0.1 ? 'bloqueo' : 'okVerde', t < c.tapC + 0.1 ? { hora: '10:31', dia: 'domingo' } : { titulo: 'Pedido enviado', sub: 'Mesa 8 · una caña', k: 1 }); if (t < c.sirven2) { ch.bD.hombro.rotation.set(-1.1, 0, 0.1); ch.bD.codo.rotation.x = -0.5; ch.cabeza.rotation.set(0.25, 0, 0); } }
    this.onC.userData.actualizar(t, tocaC && t > c.tapC - 0.05 && t < c.tapC + 0.6 ? 1 : 0, this.mvC.getWorldPosition(new THREE.Vector3()), this.cenC);
    this.canaC.visible = t > c.sirven2 + 0.1; if (t > c.sirven2 + 0.1) { ch.bD.hombro.rotation.set(-2.5, 0, -0.3); ch.boca.scale.set(1.5, 0.4, 0.5); ch.cabeza.rotation.set(0, -0.4, 0); ch.cejas.forEach(ce => (ce.position.y = 0.1)); }
    // camarero
    k.reset(); k.bandeja.visible = true; k.bI.codo.rotation.x = -1.5; k.bI.hombro.rotation.x = -0.15; k.bandeja.rotation.set(1.65, 0, 0);
    if (t < c.cafe + 0.2) { const q = ease(clamp(t / c.cafe)); k.g.position.set(lerp(2.6, A.x - 0.75, q), 0, lerp(-1.6, A.z + 0.3, q)); k.g.rotation.y = q < 1 ? -2.2 : Math.PI / 2; if (q < 1) k.andar(t * 3.5, 1.1); else k.bD.hombro.rotation.set(-0.9, 0, 0); }
    else if (t < c.lo3) { const per = 1.6, f = ((t - c.cafe) % per) / per, ida = Math.floor((t - c.cafe) / per) % 2 === 0; k.g.position.set(ida ? lerp(-3.0, 3.5, f) : lerp(3.5, -3.0, f), 0, A.z - 1.35); k.g.rotation.y = ida ? Math.PI / 2 : -Math.PI / 2; k.andar(t * 2.8, 1); k.cabeza.rotation.y = ida ? -0.5 : 0.5; }
    else { const q = ease(clamp((t - c.tapC - 0.05) / 0.45)); k.g.position.set(lerp(3.4, C.x + 0.7, q), 0, lerp(-1.2, C.z + 0.3, q)); k.g.rotation.y = q < 1 ? -0.9 : -Math.PI / 2; if (q > 0 && q < 1) k.andar(t * 5, 1.4); if (q >= 1) { k.bD.hombro.rotation.set(-0.9, 0, 0); k.boca.scale.set(1.5, 0.4, 0.5); } }
    // el dueño saluda
    const du = this.du; du.reset(); du.respirar(t, 6); if (entre(t, c.dueno - 0.1, c.no + 0.35)) { du.bD.hombro.rotation.set(-2.7, 0, -0.2 + Math.sin(t * 10) * 0.3); du.boca.scale.set(1.5, 0.45, 0.5); }
    // cámara
    let n = 0; this.cortes.forEach((a, i) => { if (t >= a) n = i; }); const d = t - this.cortes[n]; let fov = 46; cam.up.set(0, 1, 0);
    const pon = (px, py, pz, lx, ly, lz, f) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); fov = f; };
    const cara = m => { m.g.updateMatrixWorld(true); return m.cabeza.getWorldPosition(new THREE.Vector3()); };
    const ha = cara(ab), hc = cara(ch);
    switch (n) {
      case 0: { const q = ease(clamp(t / 1.9)); pon(lerp(3.2, A.x + 0.35, q), lerp(2.6, 1.35, q), lerp(-3.4, A.z - 0.85, q), lerp(0.5, ha.x, q), lerp(1.0, ha.y, q), ha.z, lerp(60, 40, q)); break; }
      case 1: pon(ha.x + 0.25, ha.y + 0.05, ha.z - 1.6 + d * 0.12, ha.x, ha.y - 0.25, ha.z, 44); break;
      case 2: pon(hc.x - 0.25, hc.y + 0.1, hc.z - 1.75 + d * 0.1, hc.x - 0.05, hc.y - 0.12, hc.z, 44); break;
      case 3: { const h = cara(this.du); pon(h.x + 0.3, h.y + 0.1, h.z + 1.8 - d * 0.2, h.x, h.y - 0.15, h.z, 44); break; }
      case 4: pon((A.x + C.x) / 2, 1.55, A.z - 2.6, (A.x + C.x) / 2, 1.1, A.z + 0.6, 54); break;
      case 5: pon(A.x - 0.55, 1.35, A.z - 0.75, A.x - 0.2, 0.85, A.z + 0.1, 46); break;
      case 6: pon((A.x + C.x) / 2, 1.5, A.z - 2.4, (A.x + C.x) / 2, 1.1, A.z + 0.6, 54); break;
      case 7: pon(hc.x + 0.1, hc.y + 0.15, hc.z - 1.5 + d * 0.08, hc.x, hc.y - 0.15, hc.z, 48); break;
      case 8: pon(C.x - 1.2, 1.6, C.z - 2.2, C.x - 0.2, 1.0, C.z, 54); break;
      case 9: { const q = this.cenA; pon(q.x + 0.75, 0.95, q.z - 0.7 + d * 0.05, q.x, q.y + 0.02, q.z, 40); break; }
      case 10: { const q = this.cenA; pon(q.x + this.nrmA.x * 0.75 + 0.15, q.y + 0.4, q.z + this.nrmA.z * 0.75, q.x, q.y + 0.02, q.z, 42); break; }
      case 11: pon(hc.x - 0.15, hc.y + 0.05, hc.z - 1.55, hc.x, hc.y - 0.08, hc.z, 40); break;
      case 12: { const q = this.cenC; pon(q.x + this.nrmC.x * 0.65 - 0.1, q.y + 0.35, q.z + this.nrmC.z * 0.65 - 0.2, q.x, q.y, q.z, 44); break; }
      case 13: pon(C.x + 0.2, 1.5, C.z - 1.7, C.x + 0.1, 1.1, C.z + 0.4, 50); break;
      case 14: pon((A.x + C.x) / 2, 1.55, A.z - 2.7 + d * 0.15, (A.x + C.x) / 2, 1.1, A.z + 0.6, 54); break;
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.desenfoque = n > 0 && d < 0.08 ? 10 * (1 - d / 0.08) : 0;
    vigilarCamara(t, [ab, ch, k]);
  },
  fx(t) { const c = this.c; let temblor = 0, zoom = 1, flash = 0; for (const [g, f] of [[0.02, 8], [c.primero, 12], [c.no, 8], [c.monedas + 0.3, 8], [c.tampoco + 0.1, 8], [c.tarjeta + 0.55, 16], [c.sirven2, 12]]) { const d = t - g; if (d >= 0 && d < 0.35) { temblor = Math.max(temblor, (1 - d / 0.35) * f); zoom = Math.max(zoom, 1 + 0.005 * f * (1 - d / 0.35)); } if (d >= 0 && d < 0.1 && f > 9) flash = Math.max(flash, 0.45 * (1 - d / 0.1)); }
    if (entre(t, c.rev, c.tarjeta + 0.5)) zoom = Math.max(zoom, 1 + 0.06 * prog(t, c.rev, c.tarjeta + 0.5));
    return { desenfoque: this.desenfoque, temblor, zoom, flash }; },
  capa(t) {
    const c = this.c;
    // modo detective: tinte sepia y viñeta
    if (this.detective(t) || entre(t, c.rev, c.tarjeta + 0.55)) { const k = Math.min(clamp((t - c.inv) / 0.3), t > c.rev ? 1 - 0.5 * clamp((t - c.rev) / 0.4) : 1); C.save(); C.fillStyle = `rgba(70,45,10,${0.22 * k})`; C.fillRect(0, 0, W, H); const g = C.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.6 * k})`); C.fillStyle = g; C.fillRect(0, 0, W, H); C.restore(); }
    // gancho
    if (t < c.inv) { const k = entra(t, -0.4); C.save(); C.translate(W / 2, 230); C.scale(k, k); C.textAlign = 'center'; C.textBaseline = 'middle'; C.font = `900 64px Inter, ${FUENTE}`;
      [['20 AÑOS SIN', '#fff'], ['LEVANTAR LA MANO…', '#fff'], ['Y LE SIRVEN EL PRIMERO 🤨', '#ffd34d']].forEach(([l, col], i) => { const w2 = C.measureText(l).width + 46; C.fillStyle = col; rr(C, -w2 / 2, i * 90 - 43, w2, 84, 16); C.fill(); C.fillStyle = '#111'; C.fillText(l, 0, i * 90 + 3); }); C.restore();
      ['¡JEFE!', '¡PERDONA!', '*CHAS*', '¡OIGA!'].forEach((txt, i) => { const a0 = 0.15 + i * 0.25; if (t < a0) return; const kk = entra(t, a0); C.save(); C.translate([180, W - 200, 230, W - 230][i], [760, 840, 1000, 1080][i]); C.rotate((i % 2 ? 1 : -1) * 0.08); C.scale(kk, kk); C.font = `900 46px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 40; C.fillStyle = '#fff'; C.strokeStyle = '#d62839'; C.lineWidth = 5; rr(C, -w2 / 2, -36, w2, 72, 20); C.fill(); C.stroke(); C.fillStyle = '#111'; C.fillText(txt, 0, 3); C.restore(); });
      if (t > c.cafe) { const [px, py] = proyectar(this.cafeA.getWorldPosition(new THREE.Vector3())); pildora('☕ SIN PEDIRLO', clamp(px, 260, W - 260), py - 140, entra(t, c.cafe), { tono: 'verde', tam: 40 }); } }
    // caso abierto y tablón de teorías
    if (this.detective(t)) { const k = entra(t, c.inv); C.save(); C.translate(W / 2, 200); C.rotate(-0.06); C.scale(k, k); C.strokeStyle = '#d62839'; C.lineWidth = 8; C.font = `900 70px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; rr(C, -300, -55, 600, 110, 14); C.stroke(); C.fillStyle = '#d62839'; C.fillText('🕵️ CASO ABIERTO', 0, 4); C.restore();
      // lupa sobre el abuelo
      if (t < c.dueno - 0.1) { const [px, py] = proyectar(this.ab.cabeza.getWorldPosition(new THREE.Vector3())); const q = clamp((t - c.inv) / 0.6); C.save(); C.translate(lerp(W, px, ease(q)), lerp(H, py, ease(q))); C.strokeStyle = '#6b3a22'; C.lineWidth = 26; C.beginPath(); C.moveTo(110, 110); C.lineTo(230, 230); C.stroke(); C.strokeStyle = '#d9a441'; C.lineWidth = 16; C.beginPath(); C.arc(0, 0, 150, 0, 7); C.stroke(); C.fillStyle = 'rgba(200,230,255,0.15)'; C.fill(); C.restore(); } }
    const teorias = [['¿ES EL DUEÑO?', c.dueno - 0.1, c.no], ['¿DEJA 50 € DE PROPINA?', c.deja - 0.05, c.monedas + 0.3], ['¿ES BRUJO? 🔮', c.es2 - 0.05, c.tampoco + 0.1]];
    if (entre(t, c.dueno - 0.1, c.rev) || entre(t, c.rev, c.lo3)) { const fin = t > c.tarjeta + 0.55; C.save(); C.translate(W / 2, 470); C.fillStyle = '#a8743a'; C.shadowColor = 'rgba(0,0,0,0.5)'; C.shadowBlur = 18; rr(C, -470, -110, 940, 220, 16); C.fill(); C.shadowBlur = 0; C.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) C.fillRect(-460 + (i * 97) % 920, -100 + (i * 53) % 200, 6, 6);
      teorias.forEach(([txt, a, x], i) => { if (t < a) return; const kk = entra(t, a), cx = -310 + i * 310; C.save(); C.translate(cx, 0); C.rotate((i - 1) * 0.06); C.scale(kk, kk); C.fillStyle = '#fffbe8'; rr(C, -140, -85, 280, 170, 8); C.fill(); C.fillStyle = '#d62839'; C.beginPath(); C.arc(0, -70, 12, 0, 7); C.fill(); C.fillStyle = '#111'; C.font = `900 ${txt.length > 16 ? 30 : 36}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const pal = txt.split(' '), mitad = Math.ceil(pal.length / 2); C.fillText(pal.slice(0, mitad).join(' '), 0, -10); C.fillText(pal.slice(mitad).join(' '), 0, 34);
        if (t > x) { const ks = entra(t, x); C.save(); C.scale(ks * 1.2, ks * 1.2); C.font = `900 150px Inter, ${FUENTE}`; C.fillStyle = 'rgba(214,40,57,0.9)'; C.fillText('✗', 0, 10); C.restore(); } C.restore(); });
      if (fin) { const ks = entra(t, c.tarjeta + 0.55); C.save(); C.rotate(-0.08); C.scale(ks, ks); C.fillStyle = '#3ddc84'; rr(C, -330, -60, 660, 120, 18); C.fill(); C.fillStyle = '#0b2a17'; C.font = `900 70px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('✓ CASO RESUELTO', 0, 4); C.restore(); } C.restore(); }
    // gags
    const pegatina = (txt, x, y, a, b, fondo, tinta = '#111', rot = -0.06, tam = 54) => { if (!entre(t, a, b)) return; const k = entra(t, a); C.save(); C.translate(x, y); C.rotate(rot); C.scale(k, k); C.font = `900 ${tam}px Inter, ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; const w2 = C.measureText(txt).width + 50; C.fillStyle = fondo; rr(C, -w2 / 2, -tam * 0.82, w2, tam * 1.64, 22); C.fill(); C.fillStyle = tinta; C.fillText(txt, 0, 3); C.restore(); };
    pegatina('👋 «¡Que no, que el dueño soy yo!»', W / 2, 860, c.dueno + 0.1, c.no + 0.35, '#fff', '#111', -0.04, 44); pegatina('🪙 5 céntimos… 10… 15…', W / 2, 860, c.monedas - 0.4, c.brujo - 0.35, '#ffd34d'); pegatina('¡ACHÍS! 🤧', W / 2 - 120, 860, c.brujo + 0.1, c.tampoco + 0.3, '#fff');
    pegatina('⏱ 20 MIN · 0 CASO', W / 2, 860, c.veinte2 - 0.1, c.rev - 0.05, '#d62839', '#fff');
    if (entre(t, c.tapA + 0.15, c.tarjeta + 0.55)) { const [px, py] = proyectar(this.cenA); pildora('PEDIDO ENVIADO ✓', px, py - 260, entra(t, c.tapA + 0.15), { tono: 'verde', tam: 44 }); }
    if (entre(t, c.tarjeta + 0.55, c.lo3 - 0.1)) { const k = entra(t, c.tarjeta + 0.55); C.save(); C.translate(W / 2, 860); C.scale(k * 1.3, k * 1.3); C.font = `160px ${FUENTE}`; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('😳', 0, 0); C.restore(); }
    if (entre(t, c.sirven2 - 0.05, c.bienvenido)) pegatina('⚡ ¡AL MOMENTO!', W / 2, 860, c.sirven2 - 0.05, c.bienvenido, '#3ddc84', '#0b2a17');
    if (t > c.bienvenido + 0.3) pegatina('¿Tú lo sabías? 👇', W / 2, 300, c.bienvenido + 0.3, c.fin + 1, '#fff', '#111', 0, 60);
    if (t > c.sirven2) confeti(t, c.sirven2, 41);
  },
};

window.init = async (id, pal, dur) => {
  palabras = pal || []; duracion = dur || 0; efectos = [];
  cue = (p, n = 1) => { const q = norm(p); let k = 0; for (const w of palabras) if (norm(w.p) === q && ++k === n) return w.t; console.warn('cue no encontrado', p, n); return 9999; };
  prepararSubtitulos(palabras); actual = V[id]; await actual.montar();
  const saltar = new Set(); const mete = o => { if (o && o.isObject3D) saltar.add(o); };
  for (const v of Object.values(actual)) { if (Array.isArray(v)) v.forEach(mete); else mete(v); }
  for (const m of Object.values(actual.mesas || {})) mete(m.tj);
  ESTILO = aplicarEstilo(Q.get('estilo') || actual.estilo || 'bar', { scene, mundo, saltar, renderer });
  return { duracion, efectos, silencioMusica: actual.silencioMusica || null, musica: actual.musica || null, ambiente: actual.ambiente || null, volMusica: actual.volMusica, volAmbiente: actual.volAmbiente };
};
function componer(t) {
  const fx = actual.fx ? actual.fx(t) : {};
  C.clearRect(0, 0, W, H); C.fillStyle = '#000'; C.fillRect(0, 0, W, H);
  const z = fx.zoom || 1, dx = fx.temblor ? Math.sin(t * 97) * fx.temblor : 0, dy = fx.temblor ? Math.cos(t * 83) * fx.temblor : 0;
  C.save(); C.translate(W / 2 + dx, H / 2 + dy); C.scale(z, z); dibujar3D(C, renderer.domElement, W, H, ESTILO, fx.desenfoque > 0.5 ? `blur(${fx.desenfoque.toFixed(1)}px)` : ''); C.restore(); C.filter = 'none';
  vineta();
  if (fx.flash) { C.fillStyle = `rgba(255,255,255,${fx.flash})`; C.fillRect(0, 0, W, H); }
  if (Q.get('limpio')) return; // solo la imagen 3D, sin rótulos ni subtítulos (muestras de estilo)
  actual.capa(t);
  if (actual.arriba) { if (t < (actual.c?.comenta ?? 1e9)) (actual.subtitulos || subtitulosArriba)(t); } else subtitulos(t);
  // marcaAgua(); (quitada: se veía demasiado comercial)
}
window.frame = (t) => {
  actual.actualizar(t); if (actual.renderizar) actual.renderizar(); else renderer.render(scene, cam); componer(t);
  return salida.toDataURL('image/jpeg', 0.92);
};
window.listo = true;
