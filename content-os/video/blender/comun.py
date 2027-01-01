"""Piezas comunes de las historias hechas con Cycles: labios con la voz, claves de movimiento y render por capas.
Antes de importarlo, la historia fija HISTORIA (nombre de la voz) y CARPETA (carpeta de trabajo) en el entorno."""
import sys, os, math, json, wave, time
sys.path.insert(0, os.path.dirname(__file__)); import numpy as np, bpy
from mathutils import Vector, Euler, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
import muneco as MU, bar3d as B3
from muneco import *; from bar3d import *
CAL = float(os.environ.get('CAL', 1)); S = os.environ['CARPETA']; T = S + 'tex/'; FPS_M = 12
VOZ = json.load(open(os.path.join(os.path.dirname(__file__), f"../voces/{os.environ['HISTORIA']}.json")))
w = wave.open(S + 'voz.wav'); _x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; SR = w.getframerate()
def env(t): i = int(t * SR); y = _x[max(0, i - 900):i + 900]; return float(np.sqrt((y ** 2).mean())) if len(y) else 0
VOC = {'a': (.95, .072), 'á': (1, .074), 'e': (.55, .085), 'é': (.6, .085), 'i': (.3, .088), 'í': (.32, .088), 'o': (.75, .052), 'ó': (.8, .052), 'u': (.4, .04), 'ú': (.42, .04), 'y': (.3, .08)}
def labios(q, t, son=.25, an=.07, k=1.0):
    """Boca según la vocal que suena y el volumen de la voz."""
    for p in VOZ:
        if p['q'] == q and p['t'] - .02 <= t <= p['fin'] + .03:
            v = [c for c in p['p'].lower() if c in VOC] or ['e']; u = min(.999, max(0, (t - p['t']) / max(.05, p['fin'] - p['t']))); a, w_ = VOC[v[int(u * len(v))]]; e = min(1, env(t) / .16)
            return (max(.05, a * (.35 + .75 * e) * k), w_, son)
    return (0, an, son)
def dice(q, t): return any(p['q'] == q and p['t'] - .05 <= t <= p['fin'] + .1 for p in VOZ)
def ease(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)
def K(t, *ks):
    """Claves (t, valor) con aceleración y frenado suaves; el valor puede ser número o tupla."""
    if t <= ks[0][0]: return ks[0][1]
    for (a, va), (b, vb) in zip(ks, ks[1:]):
        if t <= b:
            u = ease((t - a) / max(1e-4, b - a)); return va + (vb - va) * u if not hasattr(va, '__len__') else tuple(x + (y - x) * u for x, y in zip(va, vb))
    return ks[-1][1]
def rebote(t, t0, amp=.12, f=9, d=6): return amp * math.exp(-d * (t - t0)) * math.sin(f * (t - t0) + 1.2) if t > t0 else 0
def parpadeo(t, base, cada=2.7, fase=.9): u = (t + fase) % cada; return max(base, 1.0) if u < .12 else base
def orienta(f, z):
    f = Vector(f).normalized(); y = -f; z = Vector(z); z = (z - y * z.dot(y)).normalized(); x = y.cross(z); return Matrix((x, y, z)).transposed().to_euler()
MANO_D = orienta((-1, 0, .25), (0, 1, 0)); MANO_I = orienta((1, 0, .2), (0, 1, 0)); APUNTA = orienta((-.5, .72, .42), (0, -.4, 1))
GENTE = {}
def crea(n, loc=(0, 0, 0), a=0): m = Muneco(n, **GENTE[n]); m.root.location = loc; m.root.rotation_euler = (0, 0, a); MUNS.append(m); return m
MUNS = []
def hijos(o): r = [o]; [r.extend(hijos(c)) for c in o.children]; return r
def marco(tex, w_=.3, h_=.36):
    P = vacio('marco'); m = madera('marco', (.42, .22, .07), (.2, .09, .03), .3, 0); [caja(c, d, m, .009, padre=P) for c, d in (((0, 0, h_ / 2), (w_ + .05, .025, .04)), ((0, 0, -h_ / 2), (w_ + .05, .025, .04)), ((w_ / 2, 0, 0), (.04, .025, h_)), ((-w_ / 2, 0, 0), (.04, .025, h_)))]; plano((0, .002, 0), w_, h_, mat('foto', img=T + tex + '.png', r=.2, coat=.6), padre=P); return P
def letrero(tex, c, w_, h_, rot=(0, 0, 0), gr=.012, padre=None):
    P = vacio('letrero', c, padre); P.rotation_euler = rot; caja((0, gr / 2 + .001, 0), (w_, gr, h_), mat('canto_' + tex, (.45, .3, .15), .7), .003, padre=P); plano((0, 0, 0), w_ * .995, h_ * .995, mat('let_' + tex, img=T + tex + '.png', r=.7), padre=P); return P
def bandeja(torre=True):
    P = vacio('bandeja'); ac = mat('acero', (.8, .8, .8), .18, metal=1); torno([(0, 0), (.2, 0), (.215, .018), (.205, .018), (.195, .008), (0, .008)], ac, padre=P, seg=56); cs = []
    if torre:
        for i, (x, y, z) in enumerate(((-.09, .02, 0), (.08, -.03, 0), (0, .09, 0), (-.01, .0, .1), (.02, .02, .2), (-.01, .01, .3))): cs.append(taza(x, y, z + .008, P))
    return P, cs
def andar(m, t, x, y, a=0, vel=10, **k): m.root.location = (x, y, .025 * abs(math.sin(t * vel))); m.root.rotation_euler = (0, .05 * math.sin(t * vel), a); d = dict(paso=t * vel, ma=(.27, -.12 + .12 * math.sin(t * vel), .5), mb=(-.27, -.12 - .12 * math.sin(t * vel), .5), parp=parpadeo(t, .1, fase=hash(m.n) % 3), boca=(.3, .075, .6)); d.update(k); m.pose(**d)
def recorte(G, px, W, H, mg=16):
    """Rectángulo (x0, x1, y0, y1 de 0 a 1, y hacia abajo) que ocupa en pantalla todo lo que cuelga de G."""
    P = [px(o.matrix_world @ Vector(b)) for o in G.children_recursive if o.type in ('MESH', 'CURVE') for b in o.bound_box]; x, y = [p[0] for p in P], [p[1] for p in P]
    return max(0, (min(x) - mg) / W), min(1, (max(x) + mg) / W), max(0, (min(y) - mg) / H), min(1, (max(y) + mg) / H)
def principal(TOMAS):
    n, modo = sys.argv[1], sys.argv[2]
    t0, t1, f = TOMAS[n]; e = f(t0, t1); r = e['r']; sc = bpy.context.scene; pos, mira, focal, foco, fs = e['cam']; anc = e.get('ancho', 1); cx = camara(pos, mira, focal, foco, fs, (int(1242 * anc) // 2 * 2, 2208)); an = e['an']; boq = lambda o: o.name.startswith(('boca', 'labio')); act = [o for o in e['act'] if not boq(o)]; A = set(act); near = [o for o in r['near'] if not boq(o) and o not in A]; N_ = set(near)
    from bpy_extras.object_utils import world_to_camera_view as w2c
    W, H = sc.render.resolution_x, sc.render.resolution_y; px = lambda p: (lambda q: [q.x * W, (1 - q.y) * H])(w2c(sc, cx, Vector(p)))
    if modo == 'prueba':
        sc.render.film_transparent = bool(e.get('hueco'))
        sc.render.resolution_percentage = int(os.environ.get('RP', 26)); sc.cycles.samples = 12; sc.render.image_settings.file_format = 'JPEG'
        for t in sys.argv[3].split(','): an(t0 + float(t)); sc.render.filepath = S + f'pr/{n}_{t}.jpg'; bpy.ops.render.render(write_still=True)
        return
    RES = int(os.environ.get('RES', 80)); d = S + os.environ.get('CAP', 'cap') + f'/{n}/'; os.makedirs(d, exist_ok=True); im = sc.render.image_settings; im.file_format = 'PNG'; im.compression = 15; c = sc.cycles; vis = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and not boq(o)]; tm = (t0 + t1) / 2; rapido = RES < 50
    info = dict(t0=t0, t1=t1, W=W, H=H, fps=e.get('fps', FPS_M), cuadros=[]); q0 = time.time(); c.max_bounces = 4
    for m in bpy.data.materials:
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: m.node_tree.nodes['Principled BSDF'].subsurface_method = 'BURLEY'
    if modo in ('capas', 'fijas'):  # fondo desenfocado a menos resolución (no se nota); los planos con fondo nítido, enteros
        for o in vis: o.visible_camera = not (o in A or o in N_)
        an(e.get('tm', tm)); oc = [(o, o.hide_render) for o in (A if e.get('andan') or e.get('sinhuella') else [o for P in e.get('sueltos', ()) for o in hijos(P) if not boq(o)])]   # los que andan llevan la sombra aparte (pos.json «pies»)
        OC = lambda: [setattr(o, 'hide_render', True) for o, _ in oc]; OC()   # también después de cada «an», que puede volver a enseñar cosas
        c.samples = 6 if rapido else int(12 * CAL); c.max_bounces = 3; c.use_light_tree = False; sc.render.resolution_percentage = int(RES * (1.25 if e.get('nitido') else .7)); im.color_mode = 'RGBA' if e.get('hueco') else 'RGB'; sc.render.film_transparent = bool(e.get('hueco')); BQ = lambda: [setattr(o, 'visible_camera', False) for o in bpy.data.objects if boq(o)]
        for k, (de_, t_) in enumerate(e.get('fondos', [(0, e.get('tm', tm))])):
            if os.environ.get('SOLO', str(k)) != str(k): continue   # SOLO=k: rehacer solo ese fondo
            an(t_); BQ(); OC(); sc.render.filepath = d + f"lejos{k or ''}.png"; bpy.ops.render.render(write_still=True)
        q1 = time.time()
        if near:
            for o in vis: o.visible_camera = o in N_
            an(e.get('tm', tm)); BQ(); OC(); c.samples = 4 if rapido else int(10 * CAL); sc.render.resolution_percentage = RES; sc.render.film_transparent = True; im.color_mode = 'RGBA'; sc.render.filepath = d + 'cerca.png'; bpy.ops.render.render(write_still=True)
        for o, h_ in oc: o.hide_render = h_
        print(n, 'fijas', round(q1 - q0, 1), round(time.time() - q1, 1), flush=True)
    if modo == 'fijas': return
    TAPA = set(e.get('tapa_obj', ()))
    for o in vis:
        o.visible_camera = o in A or o in N_; o.is_holdout = o in N_
        if o.name.split('.')[0] in e.get('tapan', ()) or (o in TAPA and o not in A): o.visible_camera = o.is_holdout = True   # tapa a los muñecos pero se queda en el fondo
        if o.name.startswith(('botella', 'etiqueta', 'tapon')): o.hide_render = True
    for m in bpy.data.materials: m.cycles.emission_sampling = 'NONE'
    DH = [int(x) for x in os.environ.get('CUADROS', '0-9999').split('-')]   # «a-b»: solo esos cuadros
    TR = [int(x) for x in os.environ.get('TROZO', '0/1').split('/')]   # «k/n»: esta copia solo hace uno de cada n cuadros
    c.samples = 2 if rapido else int(4 * CAL); c.use_adaptive_sampling = False; c.use_light_tree = False; c.max_bounces = 3; c.diffuse_bounces = c.glossy_bounces = c.transmission_bounces = 1; c.denoising_quality = 'FAST'
    sc.render.resolution_percentage = RES; sc.render.film_transparent = True; im.color_mode = 'RGBA'; sc.render.use_border = sc.render.use_crop_to_border = True; nf = int(math.ceil((t1 - t0) * info['fps'] - 1e-6)); q1 = time.time(); ar = 0; w_, h_ = W * RES // 100, H * RES // 100
    for i in range(nf):
        t = t0 + (i + .5) / info['fps']; an(t); bpy.context.view_layer.update(); xs, ys = [], []
        for o in act:
            if o.hide_render: continue
            for b in o.bound_box: p = px(o.matrix_world @ Vector(b)); xs.append(p[0]); ys.append(p[1])
        if not xs: xs, ys = [-99], [-99]   # nada a la vista en este cuadro
        x0, x1, y0, y1 = max(0, min(xs) - 26), min(W, max(xs) + 26), max(0, min(ys) - 26), min(H, max(ys) + 26); q = dict(t=round(t, 4), f=None)
        if x1 - x0 > 8 and y1 - y0 > 8:
            X0, X1, Y0, Y1 = int(x0 / W * w_), min(w_, int(x1 / W * w_) + 1), int((1 - y1 / H) * h_), min(h_, int((1 - y0 / H) * h_) + 1); r_ = sc.render; r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = (X0 + .01) / w_, (X1 + .01) / w_, (Y0 + .01) / h_, (Y1 + .01) / h_
            if os.environ.get('PARCHE'):   # solo el recorte del sombrero del primero de «cabeza», a un PNG aparte
                if i % TR[1] != TR[0] or not DH[0] <= i < DH[1]: continue
                b = recorte(e['cabeza'][0].som if os.environ['PARCHE'] == '1' else e['cabeza'][0].cara, px, W, H); X = [max(X0, int(b[0] * w_)), min(X1, int(b[1] * w_)), max(h_ - Y1, int(b[2] * h_)), min(h_ - Y0, int(b[3] * h_))]
                if X[1] - X[0] < 8 or X[3] - X[2] < 8: continue
                r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = (X[0] + .01) / w_, (X[1] + .01) / w_, 1 - (X[3] - .01) / h_, 1 - (X[2] - .01) / h_; r_.filepath = d + f'p{i:03d}_{X[0]}_{X[2]}.png'; bpy.ops.render.render(write_still=True); continue
            r_.filepath = d + f'm{i:03d}.png'; i % TR[1] == TR[0] and DH[0] <= i < DH[1] and bpy.ops.render.render(write_still=True); q.update(f=f'm{i:03d}.png', x=X0 / w_, y=(h_ - Y1) / h_, w=w_, h=h_); ar += (X1 - X0) * (Y1 - Y0) / 1e6
        if 'cabeza' in e: q['cab'] = [px(m.cara.matrix_world @ Vector((0, 0, .34))) for m in e['cabeza']]
        if e.get('andan'): q['pies'] = [px((o.matrix_world.translation.x, o.matrix_world.translation.y, 0)) + [px((o.matrix_world.translation.x + .2, o.matrix_world.translation.y, 0))[0]] for o in [m.root for m in MUNS if any(z in A for z in m.todos())]]
        if 'sombras' in e: q['som'] = [px(p) + px((p[0] + r_, p[1], p[2]))[:1] + px((p[0], p[1] - r_, p[2]))[1:] + [alt] for p, r_, alt in e['sombras']()]   # sombra de lo que se desliza (la pinta el montaje)
        if 'pan_an' in e: o, a, b, z = e['pan_an']; q['pan'] = [px(o.matrix_world @ Vector((x * a, y * b, z))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        if 'punto' in e: q['pto'] = px(e['punto']())
        if 'puntos' in e: q['ptos'] = [px(p) for p in e['puntos']()]
        info['cuadros'].append(q)
    if 'fondos' in e: info['fondos'] = [round(a, 3) for a, _ in e['fondos']]
    if 'pantallas' in e: info['pantallas'] = {k: [px(o.matrix_world @ Vector((x * a, y * b, z))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for k, (o, a, b, z) in e['pantallas'].items()}
    if 'pantalla' in e: M = e['pantalla'].matrix_world; info['pantalla'] = [px(M @ Vector((x * .069, y * .1462, .0082))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    os.environ.get('PARCHE') or json.dump(info, open(d + 'pos.json', 'w')); print(n, 'muñecos', nf, 'cuadros', round(time.time() - q1, 1), 's', round(ar / max(1, nf), 2), 'Mpx de media', flush=True)
