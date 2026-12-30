"""«Fin de año en cada país»: el mochilero da la vuelta al mundo en Nochevieja… y la misma abuela le sale en los cinco países.
  python paises_fin.py <toma> prueba t[,t…] | fijas | munecos | capas | entera   (s01 y s05 se hacen enteras: la cámara se mueve de verdad)"""
import os, sys
os.environ['HISTORIA'] = 'fin_de_ano_paises'; os.environ['CARPETA'] = os.environ.get('FIN', '/tmp/claude-0/s/395794575478/scratchpad/fin/')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *; from uva12 import *; from uva22 import *; from noche3 import Clon, llamas, tizna, base, boca_fija, gesto; import comun as C, muneco, random; C.FPS_M = int(os.environ.get('FPS_M', 30))
V3 = Vector; TIPOS = ('MESH', 'CURVE'); TAR = T + 'tarjeta.png'
GENTE.update(mochi=dict(tono='media', pelo='corto', cpelo=(.11, .04, .014), ropa=(.86, .25, .015), punto=True, pantalon=(.13, .17, .045), bigote=(.09, .032, .011), cejas=(.07, .026, .01), nariz=1.15, cej=1.35, zapato=(.12, .055, .02), iris=(.11, .055, .02)))
def tapa(act): A = set(act); return [o for o in bpy.data.objects if o.type in TIPOS and o not in A and not o.name.startswith(('botella', 'etiqueta', 'tapon', 'Sphere', 'bombilla', 'boca', 'labio', 'cristal'))]
def vis_(L, si): [setattr(o, 'hide_render', not si) for o in L]
osc = lambda v, a, f, d: a * math.exp(-v * d) * math.sin(v * f) if v > 0 else 0
# ---------------------------------------------------------------- el mochilero
def sombrero(m):
    G = vacio('sombrero', (0, .012, .178), m.cara); G.rotation_euler = (-.1, .07, 0); pa = mat('paja', (.8, .6, .3), .75, bump=.7, esc=150, var=.18)
    torno([(0, .228), (.14, .232), (.21, .222), (.245, .19), (.287, .025), (.3, .006), (.41, .012), (.42, .004), (.41, -.006), (.3, -.012), (.27, -.012)], pa, padre=G, seg=64, n='sombrero'); torno([(.285, .012), (.297, .02), (.284, .088), (.27, .088)], mat('cinta', (.2, .07, .02), .6), padre=G, seg=64, n='cinta'); return G
def mochila(m):
    G = vacio('mochila', (0, .325, .3), m.cuerpo); ve, vo, ro, cu = tela('moch', (.03, .2, .07)), tela('moch2', (.02, .13, .045)), tela('esteri', (.7, .05, .03)), mat('cuero', (.22, .09, .03), .55)
    caja((0, 0, 0), (.42, .25, .48), ve, .07, 'mochila', padre=G); caja((0, .13, -.09), (.3, .1, .23), vo, .04, 'bolsillo', padre=G); [caja((x * .235, .01, -.1), (.08, .15, .22), vo, .035, 'bolsillo', padre=G) for x in (1, -1)]; caja((0, .02, .2), (.44, .28, .12), vo, .05, 'solapa_m', padre=G); [caja((x * .1, .165, .1), (.035, .02, .3), cu, .006, 'correa_m', padre=G) for x in (1, -1)]
    pon(fundir(capsula((-.22, .02, .345), (.22, .02, .345), .085, n=9), .014, 3, 'esterilla'), ro, G); [torno([(.0875, -.02), (.092, -.02), (.092, .02), (.0875, .02)], cu, (x * .12, .02, .345), 24, 'correa_e', G) for x in (1, -1)]
    for o in G.children:
        if o.name.startswith('correa_e'): o.rotation_euler = (0, math.pi / 2, 0)
    L = []
    for x in (1, -1):
        pts = [V3((x * .13, .2, .4)), V3((x * .135, .1, .505)), V3((x * .135, 0, .53))] + [m._st(x * k, z, .012) or V3((x * k, -.13, z)) for k, z in ((.13, .44), (.125, .34), (.135, .24))] + [V3((x * .215, -.02, .17)), V3((x * .19, .18, .14))]; L.append((pts, .022, [1] * len(pts)))
    tubos('tirantes', L, cu, m.cuerpo, 3); return G
def peina(m, *TR):
    """Aplasta el pelo dentro del sombrero para que no atraviese ni la copa ni el ala. TR: posturas (sitio, giro) del sombrero que hay que respetar."""
    from mathutils import Matrix, Euler; bpy.context.view_layer.update(); o = next(x for x in m.cara.children_recursive if x.name.startswith('mochi_mechones')); dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, depsgraph=dg) if o.type == 'CURVE' else o.data; A = np.array(m.cara.matrix_world.inverted() @ o.matrix_world); P = np.array([v.co for v in me.vertices]) @ A[:3, :3].T + A[:3, 3]
    for q, g, *es in TR or (((0, .012, .178), (-.1, .07, 0)),):
        es = np.array(es[0] if es else (1, 1, 1)); M_ = np.array(Matrix.Translation(q) @ Euler(g).to_matrix().to_4x4()); Q = (P - M_[:3, 3]) @ M_[:3, :3] / es; z = Q[:, 2]; r = np.hypot(Q[:, 0], Q[:, 1]) + 1e-9; tope = np.interp(z, [-.06, -.035, .02, .15, .19, .215], [.6, .262, .262, .235, .215, .15])   # radio libre por dentro de la copa a cada altura
        k = np.minimum(1, tope / r); Q[:, :2] *= k[:, None]; Q[:, 2] = np.minimum(z, .205); P = (Q * es) @ M_[:3, :3].T + M_[:3, 3]
    I = np.linalg.inv(A); P = P @ I[:3, :3].T + I[:3, 3]; me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.update()
    if o.type == 'CURVE': n = bpy.data.objects.new(o.name + '_m', me); bpy.context.scene.collection.objects.link(n); n.parent = o.parent; n.matrix_parent_inverse = o.matrix_parent_inverse.copy(); n.matrix_basis = o.matrix_basis.copy(); [n.data.materials.append(x) for x in o.data.materials if x and x.name not in n.data.materials]; bpy.data.objects.remove(o)
def mochilero(loc=(0, 0, 0), a=0, moch=True, som=()): m = crea('mochi', loc, a); m.som = sombrero(m); som is None or (peina(m, *som), vis_([o for o in m.cara.children_recursive if 'ceja' in o.name and o.type != 'EMPTY'], False)); m.moch = mochila(m) if moch else None; return m
def mofletes(m):
    """Carrillos que se hinchan: empuja la malla de la cabeza hacia fuera (y con ella bigote y barba). Devuelve la función k → 0…1."""
    P = np.array([v.co for v in m.head.data.vertices]); D = np.zeros_like(P)
    def emp(Q):
        d = np.zeros_like(Q)
        for x in (1, -1): c = np.array([x * .175, -.175, -.1]); w_ = np.exp(-(((Q - c) / np.array([.082, .1, .085])) ** 2).sum(1)); d += w_[:, None] * np.array([x * .115, -.062, -.012])
        return d
    D = emp(P); Bg = [(p, np.array(p.co)) for o in m.cara.children if o.type == 'CURVE' and o.name.startswith((m.n + '_bigote', m.n + '_barba')) for s_ in o.data.splines for p in s_.bezier_points]; DB = emp(np.array([b for _, b in Bg])) if Bg else []
    def pone(k):
        m.head.data.vertices.foreach_set('co', (P + D * k).ravel()); m.head.data.update()
        for (p, b), d in zip(Bg, DB): p.co = b + d * k * 1.05
    return pone
def barba_larga(m, col=(.1, .036, .013)):
    G = vacio('barbon', (0, -.18, -.2), m.cara); rg = random.Random(4); L = []; M_ = mat('barbon', col, .7, var=.16, sheen=.3)
    for i in range(110): x = rg.uniform(-1, 1); y = rg.uniform(-1, 1); z = -1 + .16 * x * x + rg.uniform(-.05, .05); w_ = .15 * x; L.append(([(w_, -.045 + .03 * y + .09 * x * x, .0 + .115 * x * x), (w_ * 1.12 + .012 * math.sin(i), -.085 + .035 * y + .04 * x * x, -.3), (w_ * .8 + .02 * math.sin(i * 2.1), -.085 + .04 * y, -.65), (w_ * .3 + .03 * math.sin(i * 1.3), -.07 + .03 * y, z)], .019, [1, 1.15, 1, .25]))
    tubos('barbon', L, M_, G, 2); return G
# ---------------------------------------------------------------- maletas y demás
def maleta(col, correa=None, n='maleta', pega_=()):
    """Maleta con el asa en el origen: el cuerpo cuelga y va de canto (el lado ancho mira a los lados)."""
    P = vacio(n); m = pl('mal%.2f%.2f%.2f' % col, col, .32, coat=.7); os_ = mat('goma_n', (.02, .02, .022), .6); z = -.27; caja((0, 0, z), (.17, .52, .38), m, .045, n, padre=P); [caja((0, y, z), (.182, .028, .392), pl('mal_n%.2f%.2f' % col[:2], tuple(c * .62 for c in col), .35), .012, n + '_n', padre=P) for y in (-.17, -.06, .06, .17)]
    tubos(n + '_asa', [([(0, -.09, z + .185), (0, -.08, -.02), (0, 0, 0), (0, .08, -.02), (0, .09, z + .185)], .016, [1] * 5)], os_, P); [pon(esfera((x * .05, y * .19, z - .205), .03, 14), os_, P) for x in (1, -1) for y in (1, -1)]
    if correa: [caja((0, y, z), (.196, .05, .404), pl('correa_a', correa, .5, coat=.2), .012, n + '_c', padre=P) for y in (-.115, .115)]
    return P
ROJA = ((.72, .02, .03), (.95, .62, .03))
def banderines(P0, P1, cols, n=11, cae=.3, w_=.2, tex=None):   # guirnalda de banderitas entre dos puntos
    P0, P1 = V3(P0), V3(P1); f = lambda u: P0.lerp(P1, u) + V3((0, 0, -cae * math.sin(math.pi * u))); tubos('cuerda', [([f(i / 12) for i in range(13)], .006, [1] * 13)], mat('cuerda', (.8, .78, .7), .8)); R_ = []
    for i in range(n):
        p = f((i + .5) / n); d = (f((i + .7) / n) - f((i + .3) / n)).normalized(); a = -math.atan2(d.z, math.hypot(d.x, d.y)); g = math.atan2(d.y, d.x)
        if tex: o = plano(p + V3((0, 0, -w_ * .4)), w_, w_ * .74, mat('ban_' + tex, img=T + tex + '.png', r=.7), n='banderin'); o.rotation_euler = (math.pi / 2, a, g)
        else:
            me = bpy.data.meshes.new('ban'); me.from_pydata([(-w_ / 2, 0, 0), (w_ / 2, 0, 0), (0, 0, -w_ * 1.15)], [], [(0, 1, 2)]); o = nuevo('banderin', me); o.location = p; pon(o, pl('ban%d' % (i % len(cols)) + '%.2f%.2f' % cols[0][:2], cols[i % len(cols)], .6, coat=0), None, False); o.rotation_euler = (0, a, g)
        o.modifiers.new('g', 'SOLIDIFY').thickness = .004; R_.append(o)
    return R_
def reloj(c, r=.42):   # reloj de pared grande, justo en las doce
    P = vacio('reloj', c); torno([(0, -.03), (r, -.03), (r + .05, 0), (r + .05, .05), (r, .06), (r - .01, .02), (0, .02)], pl('marco_r', (.6, .32, .06), .25, metal=.6), padre=P, seg=72, n='reloj'); o = plano((0, 0, .024), 2 * r * .99, 2 * r * .99, mat('esfera_r', img=T + 'reloj.png', r=.4, emi=.35), (0, 0, 0), 'esfera_r', P); P.rotation_euler = (math.pi / 2, 0, 0)
    me = bpy.data.meshes.new('disco'); N = 64; vs = [(math.cos(i * math.tau / N) * r * .99, math.sin(i * math.tau / N) * r * .99, 0) for i in range(N)]; me.from_pydata(vs, [], [tuple(range(N))]); uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', (.5 + math.cos(i * math.tau / N) / 2, .5 + math.sin(i * math.tau / N) / 2)) for i in range(N)]; o.data = me; pon(o, mat('esfera_r'), P, False); return P
CONF = [pl_ for pl_ in ((.95, .75, .15), (.9, .05, .12), (.1, .45, .95), (.1, .75, .3), (.95, .95, .95), (.9, .2, .75))]
def papelillos(n=70, caja_=((-1.9, 1.9), (-2.6, 1.4), (.5, 3.0)), sem=5):
    """Confeti de verdad, colgado en el aire: pone(u) lo hace girar y caer despacio."""
    rg = random.Random(sem); L = []
    for i in range(n):
        o = plano((0, 0, 0), .05 * rg.uniform(.7, 1.3), .028, mat('conf%d' % (i % 6), CONF[i % 6], .35, metal=.3 if i % 6 == 0 else 0, emi=.12), n='confeti'); L.append((o, V3([rg.uniform(*r_) for r_ in caja_]), [rg.uniform(0, 6) for _ in range(3)], [rg.uniform(-1, 1) for _ in range(3)]))
    def pone(u):
        for o, p, a, w_ in L: o.location = p + V3((.05 * math.sin(u * 2 + a[0]), 0, -.35 * u)); o.rotation_euler = [x + 5 * k * u for x, k in zip(a, w_)]
    return [o for o, *_ in L], pone
def en_mano(o, m, i, d=(0, -.05, 0), rot=None): o.location = en(m, i, d); (rot is not None) and setattr(o, 'rotation_euler', rot)
# ---------------------------------------------------------------- Dinamarca: todos a las sillas… ¡y saltan!
def danes(f=(0, -.6, 1.3), esc=1.3, cal=False):
    r = fiesta(f, esc, x=(-9, 9), y=(-9, 9)); [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.name.startswith(('lampara', 'bombilla', 'cable')) and o.location.y < 1.0 and o.type != 'EMPTY']; techo(); reloj((-1.75, 3.2, 2.62), .42)
    [banderines((-3.3, y, z), (3.3, y, z), None, 13, .34, .3, 'dk') for y, z in ((2.2, 3.0), (1.2, 3.12))]; return r
#        quién, x, y, altura del salto, orden al subir
SALTO = [('mochi', 0, -.95, .56, 5), ('yaya', .86, -.62, .46, 0), ('nina', -.8, -.72, .62, 1), ('padre', -1.12, .28, .4, 2), ('madre', .3, .42, .5, 3), ('g1', 1.2, .5, .42, 4), ('g3', -.42, .95, .34, 2), ('g4', .95, 1.35, .44, 1), ('g2', -1.5, 1.35, .4, 4)]
ASI = .447   # altura del asiento
def saltadores(moch=True, som=()):
    L = []
    for k, (n, x, y, h, o) in enumerate(SALTO):
        silla(x, y, 0); m = mochilero((x, y, 0), som=som) if n == 'mochi' else crea(n, (x, y, 0))
        if n in ('yaya', 'nina', 'g4'): gorro(m, *SACA[k % 6], giro=(-1) ** k * .16)
        L.append(m)
    return L
def aire(m, k, u, t, h):
    """Pose de vuelo: piernas recogidas, brazos arriba y boca abierta (u = tiempo lento)."""
    s_ = math.sin(u * 3 + k * 1.9); a = [dict(ma=(.52, -.1, 1.16), mb=(-.5, -.12, 1.22), gira=(-1, .3), girb=(-1, .3)), dict(ma=(.3, -.12, 1.42), mb=(-.32, -.1, 1.4), gira=(-1.2, 0), girb=(-1.2, 0)), dict(ma=(.36, -.1, 1.36), tipoa='puno', mb=(-.46, -.16, .92), gira=(-1, 0), girb=(-.6, 0))][0 if k == 0 else 1 + k % 2]
    d = dict(incl=(-.1 + .04 * s_, .07 * math.sin(k * 2.3), 0), cab=(-.1, .06 * math.sin(k * 1.7 + u), .1 * math.sin(k * 2.9)), ceja=1.1, parp=.02, boca=(.85, .092, 1.0), paso=0); d.update(a)
    if k == 0: d.update(triste=.55, ceja=1.5, parp=-.12, boca=(1, .085, -.35), incl=(-.06, .1, 0), mirada=(0, -.12))
    m.pose(**d); q = m.esc
    for i, x in enumerate((1, -1)):   # rodillas dobladas
        ab = (.16, .13, .2)[k % 3] + .02 * s_; fl = (.62, .35, .5)[(k + i) % 3]; bz = m.pi[i].data.splines[0].bezier_points; P_ = ((x * .1, 0, .43), (x * (.1 + ab * .8), -.2 * fl, .27), (x * (.1 + ab), .16 * fl, .12 + .1 * fl))
        for bp, p in zip(bz, P_): bp.co = p
        m.za[i].location = (P_[2][0], P_[2][1] + .01, P_[2][2] - .075); m.za[i].rotation_euler = (.55 * fl, 0, 0)
def pies_quietos(m): [setattr(z, 'rotation_euler', (0, 0, 0)) for z in m.za]
def s01(t0, t1):   # el bar entero en el aire, a cámara lenta y girando alrededor
    r = danes(); L = saltadores(som=[((.03, 0, .238 + .06 * u), (-.24, .2 + .1 * u, 0)) for u in (0, .3, .6, .88)]); CO, cae = papelillos(80); cp = copa(); go = [pon(esfera((0, 0, 0), rr, 14), mat('cava', (.95, .68, .2), .12, coat=.8, emi=.25, var=0)) for rr in (.03, .022, .026, .016, .02, .013)]
    def an(t):
        v = t - t0; u = .22 * v + .1 * v * v; cae(u)
        for k, (m, (n, x, y, h, _)) in enumerate(zip(L, SALTO)): m.root.location = (x + .02 * math.sin(k), y - .3, ASI + h + .1 * u - .16 * u * u); m.root.rotation_euler = (0, (.1 if k == 0 else .07 * math.sin(k * 2.1)) * (1 + u), .16 * math.sin(k * 1.3)); aire(m, k, u, t, h)
        S_ = L[0].som; S_.location = (.03, .0, .178 + .06 + .06 * u); S_.rotation_euler = (-.24, .2 + .1 * u, 0); en_mano(cp, L[3], 0, (0, -.07, -.02), (.9, .5, 0)); p = cp.matrix_world.translation
        q = cp.location + V3((.1, -.16, .1))
        for i, g in enumerate(go): g.location = q + V3((.07 * i + .05 * u, -.05 * i, .1 * math.sin(1.2 + i * .5) - .02 * i))
    def cam(t): u = (t - t0) / (t1 - t0); e = ease(u) * .6 + u * .4; a = K(e, (0, -.52), (1, .34)); d = K(e, (0, 3.12), (1, 2.35)); z = K(e, (0, .72), (1, 1.2)); return (math.sin(a) * d, -.95 - math.cos(a) * d, z), (K(e, (0, .02), (1, .0)), -1.05, K(e, (0, 1.72), (1, 1.95))), K(e, (0, 27), (1, 27))
    return dict(r=r, act=[], an=an, camara=cam, cabeza=L, cam=(*cam(t0)[:2], 27, (0, -1.2, 1.7), 11))

def techo(c1=(.2, .1, .05), z=3.3):   # techo de madera con vigas
    o = caja((0, 0, z + .05), (7.2, 10, .1), madera('techo', c1, tuple(x * .45 for x in c1), .5, 1, .8, .1, .22), 0, 'techo'); [caja((0, y, z - .06), (7.2, .16, .16), madera('viga', tuple(x * .8 for x in c1), tuple(x * .3 for x in c1), .5, 0), .015, 'viga') for y in (-3.6, -2.2, -.8, .6, 2.0)]
ORO = lambda: mat('oro', (.9, .62, .2), .2, metal=1)
def sombra_de(L, z0=0): return lambda: [((m.root.matrix_world.translation.x, m.root.matrix_world.translation.y, z0), .27 * m.esc, max(0, m.root.matrix_world.translation.z - z0)) for m in L]
def s02(t0, t1):   # «Dinamarca: se suben a una silla…»: pop, pop, pop… y el último, él
    r = danes(); L = saltadores()
    def an(t):
        v = t - t0
        for k, (m, (n, x, y, h, o)) in enumerate(zip(L, SALTO)):
            a = .0 + .22 * o if k else 1.2; D_ = .3; u = min(1, max(0, (v - a) / D_)); ag = K(v, (a - .14, 0), (a - .02, 1), (a + .05, 0)); caido = v - a - D_; sq = .12 * ag + max(0, osc(caido, .16, 24, 9)); s_ = math.sin(v * 8 + k)
            m.root.location = (x, y - .56 * (1 - ease(u)), ASI * ease(u) + .42 * 4 * u * (1 - u) * (.8 if k else 1)); pies_quietos(m)
            if k: m.pose(squash=sq, incl=(.12 * ag, .03 * s_, 0), cab=(-.04, .05 * s_, .12 * math.sin(k * 2.3)), ceja=.7, parp=parpadeo(t, .08, 2.3, k * .5), mirada=(0, 0), boca=(.3 + .3 * (0 < u < 1), .085, 1.2), ma=(.34, -.14, 1.0 + .22 * u) if 0 < u < 1 else (.27, -.12, .62 if k != 1 else .7), mb=(-.34, -.14, 1.0 + .22 * u) if 0 < u < 1 else (-.27, -.12, .62), gira=(-.9 if 0 < u < 1 else 0, 0), girb=(-.9 if 0 < u < 1 else 0, 0))
            else:
                w_ = math.exp(-max(0, caido) * 1.1) if caido > 0 else 0; q = math.sin(v * 19); mira = K(v, (.2, 0), (.35, -.55), (.75, -.55), (.95, .5), (1.15, .1)); m.root.rotation_euler = (0, .13 * w_ * math.sin(caido * 13), 0)
                m.pose(squash=sq, incl=(.1 * ag - .02, .2 * w_ * math.sin(caido * 13 + 1), 0), cab=(.0, -.12 * w_ * math.sin(caido * 13), mira), ceja=1.0, triste=.5, parp=.0 if caido < 0 else -.08, mirada=(mira * .3, -.1), boca=(.12, .055, -.3) if caido < 0 else (.55, .07, -.5), ma=(.3, -.14, .66) if v < a else (.5, -.1, .98 + .2 * w_ * q), mb=(-.3, -.14, .66) if v < a else (-.5, -.1, .98 - .2 * w_ * q), gira=(0, 0) if v < a else (-.5, 0), girb=(0, 0) if v < a else (-.5, 0))
    act = sum([m.todos() for m in L], []); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=tapa(act), cabeza=L, sombras=sombra_de(L), cam=((.12, -5.0, 1.12), (0, -.3, 1.2), 34, (0, -.8, 1.2), 9))
def s03(t0, t1):   # «¡y saltan!»: todos aterrizan de pie… y él atraviesa el suelo
    r = danes(); L = saltadores(som=[((0, .012, .178), (-.1, .07, 0))] + [((0, .012, .15), (-.02, a, 0), (1.2, 1.2, 1.24)) for a in (.05, .11)]); TA = []; ma_ = madera('astilla', (.42, .2, .09), (.2, .085, .04), .5, 1); rg = random.Random(9)
    for i in range(11): a = math.tau * i / 11 + .1; o = caja((0, 0, 0), (.13 + .05 * rg.random(), .34 + .14 * rg.random(), .035), ma_, .004, 'astilla'); TA.append((o, a, rg.uniform(.75, 1.15)))
    T1, T2 = .6, .76   # aterrizan todos / aterriza él (segundos desde el corte)
    def an(t):
        v = t - t0
        for k, (m, (n, x, y, h, o)) in enumerate(zip(L, SALTO)):
            tf = T1 + .012 * (o % 3) if k else T2; u = min(1, max(0, (v - .1) / (tf - .1))); yy = y - .5 * u if k else y - .4 * u; z = ASI * (1 - u) + 4 * h * (.9 if k else 1.12) * u * (1 - u); m.root.rotation_euler = (0, 0, 0)
            if u < 1:
                ag = K(v, (0, .6), (.06, 1), (.14, 0)); m.root.location = (x, yy, max(0, z))
                if v < .14: pies_quietos(m); m.pose(squash=.14 * ag, incl=(.14 * ag, 0, 0), ceja=1, parp=.05, boca=(.4, .085, 1.0) if k else (.6, .08, -.6), ma=(.34, .1, .75), mb=(-.34, .1, .75), triste=0 if k else .6)
                else: aire(m, k, v, t, h)
            elif k:
                pies_quietos(m); c = v - tf; b = abs(math.sin(c * 9)); mira = V3((0, -1.35, 0)) - V3((x, yy, 0)); g = math.atan2(mira.x, -mira.y); q = K(v, (T2 + .02, 0), (T2 + .14, 1)); g = max(-.9, min(.9, g)); m.root.location = (x, yy, .05 * b * (1 - q)); m.pose(squash=max(0, osc(c, .24, 20, 9)), incl=(.12 * q, 0, 0), cab=(.18 * q, 0, g * q), ceja=.8 + .5 * q, parp=.03, mirada=(g * .3 * q, -.4 * q), boca=(.6 * (1 - q) + (.5 if n in ('yaya', 'nina') else .45) * q, .088 if n in ('yaya', 'nina') or q < .5 else .055, 1.1 if n in ('yaya', 'nina') or q < .5 else -.2), ma=(.36, -.14, 1.25 - .5 * q) if n != 'nina' else K(q, (0, (.36, -.14, 1.25)), (1, (.16, -.5, .86))), mb=(-.36, -.14, 1.25 - .5 * q), gira=(-1 + .6 * q, 0), girb=(-1 + .6 * q, 0), tipoa='indice' if n == 'nina' and q > .5 else 'relax')
            else:
                c = v - tf; pies_quietos(m); hun = K(c, (0, 0), (.07, 1)); m.root.location = (x, yy, -.63 * hun + max(-.03, osc(c - .07, .05, 26, 8))); par = 1 if .3 < c < .36 else 0; m.som.location = (0, .012, K(c, (0, .34), (.09, .36), (.2, .15))); m.som.scale = (1.2, 1.2, 1.24); vis_([q_ for q_ in m.cara.children_recursive if 'ceja' in q_.name and q_.type != 'EMPTY'], c < .1); m.som.rotation_euler = (-.02, .05 + .06 * (c > .2), 0)
                m.pose(cab=(-.06 + osc(c, .3, 22, 7), .04, K(v, (T2 + .3, 0), (T2 + .42, 0))), ceja=.2, triste=.7, parp=max(par, .35), pinf=.2, mirada=(0, -.1), boca=(0, .05, -1.0), ma=K(c, (0, (.46, -.1, 1.2)), (.1, (.47, -.2, .69))), mb=K(c, (0, (-.46, -.1, 1.2)), (.1, (-.47, -.2, .69))))
        z = K(v, (T2, 0), (T2 + .06, 1)); X0, Y0 = SALTO[0][1], SALTO[0][2] - .4
        for o, a, k in TA: o.hide_render = z <= 0; R0 = .36; o.location = (X0 + math.cos(a) * R0, Y0 + .04 + math.sin(a) * R0 * .92, .07 * z); o.rotation_euler = (.95 * k * z, 0, a - math.pi / 2)
    act = sum([m.todos() for m in L], []) + [o for o, *_ in TA]; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=tapa(act), cabeza=L, sombras=sombra_de(L[1:]), puntos=lambda: [(SALTO[0][1], SALTO[0][2] - .4, .05)], cam=((.3, -4.75, 1.75), (.02, -.75, .98), 34, (0, -1.3, .9), 9))
# ---------------------------------------------------------------- Colombia: a correr con la maleta
TRI = ((.95, .66, .02), (.015, .09, .5), (.72, .015, .04))
def barrio():
    calle(); [banderines((-4.4, y, 4.05), (4.4, y, 4.05), TRI, 17, .7, .4) for y in (0, 4, 8, 12, 16)]; foco('relleno', (-2.6, -5, 2.6), (0, 0, 1.1), 260, (1, .8, .6), 1.4).data.energy = 90; return dict(near=[])
def corre(m, t, k=0, vel=19, **kw):
    f = t * vel + k * 1.7; s_ = math.sin(f); d = dict(sube=.05 * abs(s_), incl=(.24, .06 * s_, .1 * s_), cab=(-.2, -.05 * s_, 0), ceja=.9, parp=parpadeo(t, .05, 2.2, k * .6), boca=(.55 + .3 * abs(math.sin(f * .5)), .09, 1.25), paso=f, ma=(.33, -.05 - .22 * s_, .56), mb=(-.3, -.22 + .2 * s_, .82), tipoa='puno', tipob='puno'); d.update(kw); m.pose(**d)
def lleva(o, m, i, bal=0):   # la maleta cuelga de la mano, paralela a la marcha
    p = mano(m, i).translation; q = m.root.matrix_world.to_quaternion(); o.location = p + q @ V3((0, 0, -.045)); o.scale = (m.esc,) * 3 if m.esc < .95 else (1,) * 3; o.location.z = max(o.location.z, .53 * o.scale.x); o.rotation_euler = (bal, 0, m.root.matrix_world.to_euler().z)
MALAS = [((.03, .16, .5), None), ((.85, .5, .03), None), ((.03, .35, .2), None), ((.45, .08, .4), None), ((.05, .4, .5), None), ((.75, .25, .08), None), ((.16, .16, .19), None)]
def s04(t0, t1):   # «corren con la maleta…»: el barrio entero se le viene encima
    r = barrio(); M0 = mochilero((0, -1.3, 0)); Y_ = crea('yaya', (.62, 6, 0)); RO = maleta(*ROJA); Q = [('padre', -1.42, 3.0, 0), ('nina', -.86, 1.7, 1), ('g1', 1.5, 3.2, 2), ('madre', -.78, 4.5, 3), ('g3', -1.8, 5.3, 4), ('g5', 1.3, 5.6, 5), ('g2', -.7, 7.0, 6), ('g4', .15, 7.6, 7)]; P = [crea(n, (x, y, 0)) for n, x, y, _ in Q]; ML = [maleta(*MALAS[i % 7], n='mal%d' % i) for i in range(len(Q))]; TC = 1.12
    def an(t):
        v = t - t0; av = 4.3
        for (n, x, y, k), m, o in zip(Q, P, ML): m.root.location = (x, y - av * (v - .0) * (1 + .04 * (k % 3)), 0); corre(m, t, k); lleva(o, m, 0, .25 * math.sin(t * 19 + k * 1.7))
        yy = -1.36 + 3.9 * (TC - v) if v < TC else -1.36 - 4.6 * (v - TC); Y_.root.location = (.66, yy, 0); corre(Y_, t, 3, mb=(-.33, -.12, .58), ma=(.3, -.2 + .2 * math.sin(t * 19), .8)); lleva(RO, Y_, 1, .2 * math.sin(t * 19))
        q = K(v, (TC, 0), (TC + .1, 1)); mira = K(v, (.38, 0), (.55, .62), (.9, .62), (1.02, .1)); su = max(0, osc(v - .5, .1, 14, 6)); s_ = math.sin(v * 16)
        if v < TC:
            M0.root.location = (0, -1.3, 0); M0.root.rotation_euler = (0, 0, 0); M0.pose(sube=su, incl=(-.03, 0, .3 * mira), cab=(-.05, .04 * math.sin(v * 5), mira), ceja=.6 + .9 * (v > .5), triste=.5 * (v > .5), parp=.12 if v < .5 else -.1, mirada=(.62 * mira, 0), boca=(.35, .085, 1.1) if v < .42 else (.95, .08, -.5), ma=(.3, -.14, .62) if v < .5 else (.42, -.12, 1.0), mb=(-.38 + .05 * s_, -.16, 1.22) if v < .5 else (-.42, -.12, 1.0), girb=(-1.1, 0), gira=(0, 0) if v < .5 else (-.8, 0))
        else:   # se la endosa y sale volando detrás
            w_ = v - TC; M0.largo = .95; M0.root.location = (.08 + .2 * q, -1.3 - 4.35 * max(0, w_ - .05), .1 * q); M0.root.rotation_euler = (-.55 * q, 0, 0); M0.pose(cab=(.25 * q, 0, 0), ceja=1.5, triste=.6, parp=-.14, boca=(1, .085, -.4), ma=tuple(de(M0, RO.location + V3((-.06, .16, .03)))), tipoa='puno', mb=(-.5, -.05, 1.15 + .1 * math.sin(v * 40)), girb=(-1, 0), paso=v * 30)
    act = sum([m.todos() for m in [M0, Y_] + P], []) + hijos(RO) + sum([hijos(o) for o in ML], []); L = [M0, Y_] + P; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de(L), cabeza=L, cam=((0, -5.0, 1.25), (.02, 0, 1.12), 36, (0, -1.3, 1.1), 5))
def s05(t0, t1):   # «…para viajar todo el año»: la abuela tira y él ondea como una cometa (cámara que corre con ellos)
    barrio(); C_ = vacio('carro'); fp = int(os.environ.get('FPS', 30)); V_ = 5.4
    for i in (0, 100): C_.location = (0, 12.6 - V_ * i / fp, 0); C_.keyframe_insert('location', frame=i)
    for fc in (C_.animation_data.action.fcurves if hasattr(C_.animation_data.action, 'fcurves') else C_.animation_data.action.layers[0].strips[0].channelbags[0].fcurves):
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    Y_ = crea('yaya'); M0 = mochilero(som=None); RO = maleta(*ROJA); Q = [('padre', 1.0, .5, 0), ('g2', 1.5, -.75, 1), ('g1', 1.35, 1.75, 2), ('nina', .75, -1.2, 3), ('g5', 2.1, .2, 4), ('madre', 1.9, 2.6, 5)]; P = [crea(n) for n, *_ in Q]; ML = [maleta(*MALAS[i % 7], n='mal%d' % i) for i in range(len(Q))]
    for m in [Y_, M0] + P: m.root.parent = C_
    for o in [RO] + ML: o.parent = C_
    M0.largo = 1.0; B0 = Matrix(((0, 1, 0), (0, 0, -1), (-1, 0, 0)))   # cabeza por delante, cara hacia la cámara
    inv = lambda p: C_.matrix_world.inverted() @ V3(p)
    def an(t):
        v = t - t0; bpy.context.scene.frame_set(int(round(v * fp - .5)))
        for (n, x, y, k), m, o in zip(Q, P, ML): m.root.location = (x, y + .12 * math.sin(v * 2 + k), 0); corre(m, t, k); lleva(o, m, 0, .25 * math.sin(t * 19 + k * 1.7)); o.location = inv(o.location)
        s_ = math.sin(t * 19); Y_.root.location = (.0, -.62, 0); corre(Y_, t, 0, incl=(.3, .05 * s_, 0), mb=(-.24, .5, .86 + .03 * s_), ma=(.3, -.2 + .25 * s_, .82), cab=(-.26, 0, -.12)); h = inv(mano(Y_, 1).translation); an_ = .52 + .1 * math.sin(v * 9); dv = V3((0, math.cos(an_), math.sin(an_)))
        RO.location = h + dv * .02; RO.rotation_euler = (math.pi / 2 + an_ - .15, 0, 0); f = v * 13
        g = an_ + .16 * math.sin(f); cu = h + dv * .56 + V3((-.02, 0, .05 * math.sin(f + 1))); R_ = (Matrix.Rotation(-g, 3, 'X') @ Matrix.Rotation(.25 + .22 * math.sin(f * .8), 3, 'Y') @ B0); M0.root.rotation_euler = R_.to_euler(); M0.root.location = cu - R_ @ V3((0, -.1, 1.5))
        M0.pose(incl=(.05 * math.sin(f), .1 * math.sin(f + .6), 0), cab=(-.12, .1 * math.sin(f + 1), .15), ceja=1.5, triste=.6, parp=-.14, mirada=(-.2, .2), boca=(1, .088, -.4), ma=(.14, -.12, 1.5), mb=(-.14, -.12, 1.5), tipoa='puno', tipob='puno')
        for i, x in enumerate((1, -1)):
            bz = M0.pi[i].data.splines[0].bezier_points; w_ = .16 * math.sin(f + 1.6 + i * .7); P_ = ((x * .1, 0, .44), (x * .11 + w_ * .6, .02, .24), (x * .12 + w_ * 1.5, .06, .06))
            for bp, p in zip(bz, P_): bp.co = p
            M0.za[i].location = (P_[2][0], P_[2][1], P_[2][2] - .07); M0.za[i].rotation_euler = (.5, 0, 0)
        M0.som.location = (.0, .09 + .015 * math.sin(f * 1.7), .09); M0.som.rotation_euler = (-1.2 + .07 * math.sin(f * 1.7), .07, 0)
    cam = lambda t: ((-4.15, .42, 1.1), (0, .42, 1.24), 30); return dict(r=dict(near=[]), act=[], an=an, camara=cam, carro=C_, cabeza=[M0, Y_], foco_en=lambda: tuple(C_.matrix_world @ V3((0, .5, 1.2))), cam=((-4.15, .42, 1.1), (0, .42, 1.24), 30, (0, .5, 1.2), 6))
# ---------------------------------------------------------------- Ecuador: arde el año viejo (y algo más)
def monigote():
    """El «año viejo»: muñeco de trapo relleno de paja, con botones por ojos y la boca cosida."""
    P = vacio('monigote'); ar, pa, hi, ne = tela('arpillera', (.62, .42, .2)), mat('paja2', (.88, .66, .22), .8, var=.25), mat('hilo', (.12, .04, .02), .7), mat('boton', (.02, .02, .025), .25, coat=.8); ca, pn, re = tela('camisa_v', (.08, .2, .42), True), tela('pan_v', (.2, .12, .07)), tela('remiendo', (.75, .12, .08))
    pon(fundir([esfera((0, 0, 1.03), (.25, .22, .24)), esfera((0, -.02, .93), (.2, .18, .14))], .013, 4, 'cabeza_v'), ar, P); pon(fundir([esfera((0, 0, .58), (.25, .18, .2)), esfera((0, 0, .4), (.23, .18, .16)), esfera((0, 0, .72), (.2, .13, .1))], .014, 4, 'tronco_v'), ca, P)
    for x in (1, -1):
        pon(fundir(capsula((x * .2, 0, .7), (x * .5, -.03, .58), .075, .07), .012, 3, 'brazo_v'), ca, P); pon(fundir(capsula((x * .11, -.03, .36), (x * .15, -.34, .3), .095, .085) + capsula((x * .15, -.34, .3), (x * .17, -.42, .02), .085, .075), .012, 3, 'pierna_v'), pn, P)
        for k, (c, d) in enumerate((((x * .53, -.03, .57), (x * .16, -.02, -.05)), ((x * .17, -.42, -.03), (0, -.05, -.13)))): rg = random.Random(k); tubos('paja_v', [([V3(c), V3(c) + V3(d) * .5 + V3([rg.uniform(-.03, .03) for _ in range(3)]), V3(c) + V3(d) + V3([rg.uniform(-.07, .07) for _ in range(3)])], .009, [1, .9, .4]) for _ in range(26)], pa, P, 2)
        o = pon(esfera((0, 0, 0), (.052, .018, .052), 24), ne, P); o.location = (x * .095, -.212, 1.07); o.rotation_euler = (-.1, 0, x * .4); q = V3((x * .095, -.236, 1.07)); tubos('cruz_v', [([q + V3((a * .022, 0, b * .022)), q - V3((a * .022, 0, b * .022))], .006, [1, 1]) for a, b in ((1, 1), (1, -1))], mat('hilo2', (.85, .8, .7), .7), P)
    tubos('boca_v', [([(-.11, -.196, .955), (-.05, -.222, .925), (0, -.226, .918), (.05, -.222, .925), (.11, -.196, .955)], .008, [1] * 5)] + [([(x, -.225 + abs(x) * .22, .95 + abs(x) * .22 - .008), (x, -.235 + abs(x) * .22, .905 + abs(x) * .3)], .0065, [1, 1]) for x in (-.09, -.045, 0, .045, .09)], hi, P)
    rg = random.Random(3); tubos('pelo_v', [([V3((math.cos(a) * .2, math.sin(a) * .18, 1.13)), V3((math.cos(a) * .3, math.sin(a) * .27, 1.1 + rg.uniform(-.03, .05))), V3((math.cos(a) * .36, math.sin(a) * .33, .98 + rg.uniform(-.06, .05)))], .011, [1, 1, .4]) for a in [rg.uniform(-.35, math.pi + .35) for _ in range(70)]], pa, P, 2)
    torno([(0, .2), (.13, .2), (.17, .17), (.19, .02), (.34, -.01), (.345, .005), (.2, .035)], mat('fieltro', (.05, .035, .03), .85, bump=.5, esc=70), (0, 0, 1.17), 48, 'sombrero_v', P); torno([(.196, .03), (.202, .035), (.193, .085), (.187, .085)], re, (0, 0, 1.17), 48, 'cinta_v', P)
    o = letrero('viejo', (0, -.235, .55), .42, .26, (-.12, .06, 0), .012, P); [pon(caja((x, -.19, z), (.09, .02, .09), re, .006, 'remiendo'), None, P) for x, z in ((.0, .33),)]; return P
def lena(x, y):   # leña apilada
    m = madera('tronco', (.3, .15, .07), (.12, .05, .025), .7, 2); L = []
    for i in range(9): a = i * math.tau / 9; b = V3((x + .62 * math.cos(a), y + .55 * math.sin(a), .06)); L.append(([tuple(b), tuple(b.lerp(V3((x, y, .5)), .5)), (x + .12 * math.cos(a), y + .12 * math.sin(a), .42)], .062, [1, 1, .9]))
    tubos('lena', L, m, None, 3); tubos('lena2', [([(x - .5, y - .35, .07), (x + .5, y - .42, .07)], .07, [1, 1]), ([(x - .45, y + .3, .07), (x + .5, y + .35, .07)], .07, [1, 1])], m, None, 3)
def mat_llama(n, cols, e=1.6):   # degradado de emisión: de amarillo abajo a rojo en la punta
    if n in muneco.MATS: return muneco.MATS[n]
    m = mat(n, cols[0], .5, emi=1, var=0); N, L_ = m.node_tree.nodes, m.node_tree.links; tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); ra = N.new('ShaderNodeValToRGB'); em = N.new('ShaderNodeEmission'); el = ra.color_ramp.elements; el[0].color = (*cols[0], 1); el[1].color = (*cols[2], 1); el[1].position = .85; q = el.new(.38); q.color = (*cols[1], 1)
    L_.new(tc.outputs['Generated'], sx.inputs[0]); L_.new(sx.outputs[2], ra.inputs[0]); L_.new(ra.outputs[0], em.inputs[0]); em.inputs[1].default_value = e; L_.new(em.outputs[0], [x for x in N if x.type == 'OUTPUT_MATERIAL'][0].inputs[0]); return m
def fuego(c, n=26, r=.42, sem=1):
    """Hoguera de lenguas de fuego en gota que se mecen, con chispas: (objetos, función que las coloca con fuerza f)."""
    rg = random.Random(sem); M3 = [mat_llama('ll0', ((1, .5, .05), (1, .13, .004), (.75, .02, .0)), 1.25), mat_llama('ll1', ((1, .72, .16), (1, .3, .01), (1, .1, .002)), 1.5), mat_llama('ll2', ((1, .92, .5), (1, .62, .07), (1, .28, .01)), 1.9)]; L = []; pf = [(0, 0), (.6, .05), (.92, .18), (1, .32), (.86, .52), (.55, .74), (.24, .91), (0, 1.0)]; Z = []
    for i in range(n):
        k = i % 3; a = rg.uniform(0, math.tau); q = r * (1.05 - .3 * k) * math.sqrt(rg.random()); o = torno([(x * .12, z) for x, z in pf], M3[k], seg=18, n='llama'); me = o.data; co = np.array([v.co for v in me.vertices]); co[:, 0] += .055 * np.sin(co[:, 2] * 5.2 + rg.random()) * co[:, 2]; me.vertices.foreach_set('co', co.ravel()); L.append((o, q * math.cos(a), q * math.sin(a) * .8 - .1 * k, (1.05, .85, .6)[k] * rg.uniform(.75, 1.2) * (1.15 - q / r * .5), rg.uniform(0, 9), rg.uniform(.9, 1.25) * (1.05, .95, .8)[k]))
    for i in range(n // 2): Z.append((pon(esfera((0, 0, 0), rg.uniform(.009, .02), 8), M3[2]), rg.uniform(-r, r), rg.random(), rg.uniform(.8, 1.4)))
    def pone(t, f, dx=0):
        for o, x, y, h, a, w_ in L: q = .8 + .2 * math.sin(t * 11 + a) + .12 * math.sin(t * 23 + a * 2); o.location = (c[0] + x, c[1] + y, c[2]); o.scale = (max(.001, w_ * min(1, f * 1.5)),) * 2 + (max(.001, h * f * q),); o.rotation_euler = (0, .16 * math.sin(t * 7 + a) - x * .5, a + t * .8)
        for o, x, a, k in Z: u = (t * k * .8 + a) % 1; o.location = (c[0] + x * (1 + u) + .1 * math.sin(t * 6 + a * 9), c[1] - .1, c[2] + 2.3 * u * f); o.scale = (max(.001, (1 - u) * min(1, f)),) * 3
    return [o for o, *_ in L] + [o for o, *_ in Z], pone
def plaza(e=1.0):
    """Ecuador: plaza empedrada entre casas blancas, con el volcán nevado y las luces de los cerros detrás."""
    caja((0, 12, -.05), (40, 50, .1), mat('empedrado', (.13, .1, .09), .62, bump=1.0, esc=14, var=.3), 0, 'suelo_e'); rg = random.Random(12); lz = [mat('luz_e%d' % i, q, .4, emi=x, var=0) for i, (q, x) in enumerate((((1, .55, .2), 3.2), ((1, .75, .4), 2.4)))]; tj = mat('teja', (.42, .13, .06), .75, bump=.8, esc=45, var=.25); md = madera('mad_e', (.16, .3, .42), (.08, .17, .26), .6, 2)
    for s_ in (1, -1):
        for i, (y, w_, h) in enumerate(((1.2, 3.0, 2.9), (4.5, 3.2, 3.5), (8.0, 3.4, 3.1))):
            c = ((.86, .82, .74), (.8, .62, .3), (.55, .68, .74))[(i + (s_ > 0)) % 3]; x = s_ * (3.45 + .25 * i); caja((x + s_ * 1.2, y + w_ / 2, h / 2), (2.4, w_ - .05, h), mat('cal%d' % ((i + (s_ > 0)) % 3), c, .85, bump=.5, esc=30), .03, 'casa'); o = caja((x + s_ * .9, y + w_ / 2, h + .22), (2.6, w_ + .2, .14), tj, .03, 'tejado'); o.rotation_euler = (0, s_ * -.24, 0)
            for q in (-.26, .26): caja((x - s_ * .02, y + w_ * (.5 + q), h * .66), (.06, .7, .8), lz[rg.random() < .5], .02, 'ventana_e'); [caja((x - s_ * .05, y + w_ * (.5 + q) + d * .52, h * .66), (.05, .3, .86), md, .01, 'contra') for d in (1, -1)]
            caja((x - s_ * .02, y + w_ * .5, .85), (.08, .85, 1.7), md, .03, 'puerta_e')
    def cerro(n, y, alto, col, sem, am):   # perfil de montaña
        r_ = np.random.default_rng(sem); X = np.linspace(-34, 34, 70); Z = alto + am * np.interp(X, np.linspace(-34, 34, 16), r_.uniform(-1, 1, 16)) + am * .25 * np.interp(X, np.linspace(-34, 34, 40), r_.uniform(-1, 1, 40)); me = bpy.data.meshes.new(n); vs = [(x, y, -1) for x in X] + [(x, y, z) for x, z in zip(X, Z)]; me.from_pydata(vs, [], [(i, i + 1, 71 + i, 70 + i) for i in range(69)]); pon(nuevo(n, me), mat(n, col, .95, emi=.35, var=0), None, False); return X, Z
    torno([(0, 13.2), (.8, 13.0), (2.4, 10.6), (3.0, 9.6), (7, 4.6), (12, 1), (13, -1)], mat('volcan', (.06, .075, .2), .9, emi=.3, var=.1), (1.6, 40, 0), 60, 'volcan'); pon(nuevo('nieve_v', (lambda me: (me.from_pydata([(0, 0, 13.35)] + [(math.cos(a) * r_, math.sin(a) * r_, z) for i in range(48) for a in [math.tau * i / 48] for r_, z in [((2.9, 9.95) if i % 2 else (2.0, 11.35))]], [], [(0, i + 1, (i + 1) % 48 + 1) for i in range(48)]), me)[1])(bpy.data.meshes.new('nieve_v'))), mat('nieve_c', (.75, .82, 1), .8, emi=.55, var=0), None, False).location = (1.6, 39.9, .0)
    X, Z = cerro('cerro1', 33, 4.6, (.045, .055, .15), 3, 1.3); X2, Z2 = cerro('cerro2', 26, 3.0, (.03, .04, .1), 5, .9)
    for x_, z_, y_, m_ in ((X, Z, 32.9, 70), (X2, Z2, 25.9, 110)):
        for _ in range(m_): i = rg.randrange(12, 58); caja((x_[i] + rg.uniform(-.5, .5), y_, rg.uniform(.6, max(.8, z_[i] - .6))), (.09, .02, .09), lz[rg.random() < .5], 0, 'lucecita')
    w = bpy.data.worlds.new('noche_e'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.045, .035, .14, 1); b.inputs[1].default_value = 1.1; ml = mat('astro', (1, .92, .75), .5, emi=5, var=0); pon(esfera((-6.2, 44, 15.5), 1.0, 32), ml); [pon(esfera((rg.uniform(-14, 14), 46, rg.uniform(9, 30)), rg.uniform(.04, .1), 8), ml) for _ in range(80)]
    for yy, hh in ((.9, 3.05), (3.4, 3.3)): tubos('cable', [([(-3.6 + 7.2 * i / 12, yy, hh - .5 * math.sin(math.pi * i / 12)) for i in range(13)], .009, [1] * 13)], mat('hierro', (0, 0, 0))); [pon(esfera((-3.6 + 7.2 * i / 15, yy, hh - .04 - .5 * math.sin(math.pi * i / 15)), .05, 12), mat('bom_e', (1, .62, .22), .3, emi=12, var=0)) for i in range(1, 15)]
    foco('cara_e', (-1.2, -7, 2.8), (0, 0, 1.1), 250 * e, (1, .8, .66), 1.6); foco('luna', (3.5, 2, 6), (0, 0, 1), 260, (.45, .55, 1), 3); foco('contra_e', (-2.8, 3.2, 3.2), (-.3, -.8, 1.2), 170, (1, .6, .3), 1); return dict(near=[])
def lumbre(p, e): l = bpy.data.lights.new('lumbre', 'POINT'); l.energy = e; l.color = (1, .42, .1); l.shadow_soft_size = .4; o = nuevo('lumbre', l); o.location = p; return l
CORRO = [('yaya', 1.12, .95, .5), ('g1', -1.15, 1.05, -.45), ('nina', 1.5, .1, .85), ('madre', -.5, 1.75, -.15), ('g3', .55, 1.8, .15), ('g5', -1.75, .3, -.9)]
def palmas(m, t, k, **kw): s_ = math.sin(t * 13 + k * .5); d = dict(sube=.03 * abs(s_), incl=(-.03, .04 * s_, 0), cab=(-.05, .06 * s_, 0), ceja=.7, parp=parpadeo(t, .1, 2.4, k * .7), boca=(.45, .09, 1.2), ma=(.1 + .05 * s_, -.36, .98), mb=(-.1 - .05 * s_, -.36, .98), gira=(-.5, 1.2), girb=(-.5, 1.2)); d.update(kw); m.pose(**d)
def s06(t0, t1):   # «queman un muñeco…»
    r = plaza(); HO = (.18, .45); lena(*HO); V_ = monigote(); V_.location = (HO[0], HO[1] - .02, .42); V_.scale = (1.12,) * 3; P = [crea(n, (x, y, 0), -a) for n, x, y, a in CORRO]; M0 = mochilero((-.82, -1.0, 0), .5); tizna(M0); RO = maleta(*ROJA); RO.location = (-.28, -1.12, .5); RO.rotation_euler = (0, 0, .9); FL, pone = fuego((HO[0], HO[1] - .3, .1), 30, .46, 1); L2, pon2 = fuego((HO[0] - .42, HO[1] - .02, .08), 12, .2, 2); L3, pon3 = fuego((HO[0] + .44, HO[1] - .02, .08), 12, .2, 3); lu = lumbre((HO[0], HO[1] - .9, 1.1), 0); TF = .42
    def an(t):
        v = t - t0; f = K(v, (TF, 0), (TF + .14, 1.4), (TF + .4, .95), (1.63, 1.15)); pone(t, f * 1.0); pon2(t + .3, f * .85); pon3(t + .7, f * .8); vis_(FL + L2 + L3, f > .01); lu.energy = 170 * f * (.85 + .15 * math.sin(t * 31)); V_.rotation_euler = (0, .03 * math.sin(t * 5) * f, 0)
        for k, m in enumerate(P): palmas(m, t, k, **(dict(ma=(.34, -.14, 1.3 + .06 * math.sin(t * 13 + k)), mb=(-.34, -.14, 1.3 - .06 * math.sin(t * 13 + k)), boca=(.85, .09, 1.2)) if v > TF else {}))
        su = max(0, osc(v - TF, .3, 13, 5)); M0.pose(sube=su, incl=(-.05 * (v > TF), .02 * math.sin(v * 4), 0), cab=(-.08, .03 * math.sin(v * 5), K(v, (0, -.2), (.5, .35), (TF + .1, .35), (TF + .5, .1))), ceja=.5 + .6 * (v > TF), parp=parpadeo(t, .08, 1.9), mirada=(.2, .05), boca=(.12, .08, .9) if v < TF else (.75, .092, 1.1), ma=(.3, -.32, .95 + .05 * math.sin(v * 9)) if v > TF else (.26, -.14, .6), mb=(-.32, -.2, 1.0 + .3 * (v > TF)) if v > TF else (-.27, -.12, .6), gira=(-1, 0) if v > TF else (0, 0), girb=(-1, 0) if v > TF else (0, 0))
    act = sum([m.todos() for m in P + [M0]], []) + hijos(V_) + hijos(RO) + FL + L2 + L3; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=[o for o in bpy.data.objects if o.name.startswith('lena')], cabeza=[M0] + P, sombras=sombra_de([M0] + P), fondos=[(0, t0 + .1), (t0 + TF, t0 + 1.2)], puntos=lambda: [(HO[0], HO[1] - .3, .9)], cam=((.05, -5.0, 1.42), (.05, 0, 1.08), 37, (-.2, -.3, 1.1), 7))
def s07(t0, t1):   # «y con él, todo lo malo»: detrás, la abuela echa SU maleta al fuego
    r = plaza(); HO = (.72, 1.0); lena(*HO); V_ = monigote(); V_.location = (HO[0], HO[1] - .02, .42); V_.scale = (1.12,) * 3; M0 = mochilero((-.36, -1.25, 0), .06); tizna(M0); Y_ = crea('yaya', (2.2, .1, 0)); RO = maleta(*ROJA); P = [crea(n, (x, y, 0), a) for n, x, y, a in (('g1', -.75, 2.0, .5), ('g3', .1, 2.7, .2), ('madre', 1.9, 2.3, -.3))]; FL, pone = fuego((HO[0], HO[1] - .3, .1), 30, .46, 1); L2, pon2 = fuego((HO[0] - .42, HO[1] - .02, .08), 12, .2, 2); L3, pon3 = fuego((HO[0] + .44, HO[1] - .02, .08), 12, .2, 3); lu = lumbre((HO[0] - .5, HO[1] - 1.1, 1.3), 170); TL, TV = .62, 1.02   # la lanza / cae al fuego
    def an(t):
        v = t - t0; b = K(v, (TV, 0), (TV + .1, 1), (TV + .5, .25)); f = 1 + .4 * b; pone(t, f); pon2(t + .3, .85 * f); pon3(t + .7, .8 * f); lu.energy = 170 * f * (.85 + .15 * math.sin(t * 31)); V_.rotation_euler = (.05 * math.sin(t * 7), .05 * math.sin(t * 5), 0); [palmas(m, t, k, boca=(.6, .09, 1.2)) for k, m in enumerate(P)]
        x = K(v, (.05, 2.1), (.45, 1.42)); an_ = v < .5; s_ = math.sin(v * 20); Y_.root.location = (x, -.02, .03 * abs(s_) * an_); Y_.root.rotation_euler = (0, 0, K(v, (0, -1.35), (.4, -1.0), (TL, -2.6), (1.3, -2.3), (1.6, -.6))); q = K(v, (.4, 0), (TL - .08, 1), (TL + .06, -1)); lan = v > TL
        Y_.pose(incl=(-.16 * max(0, q) + .2 * max(0, -q), 0, 0), cab=(-.1, 0, 0), ceja=.8, parp=.1, boca=(.45, .09, 1.3), ma=(.13, -.34 - .14 * max(0, -q), 1.12 + .3 * max(0, q)) if v < TL + .3 else (.1 + .05 * math.sin(v * 24), -.36, .95), mb=(-.13, -.34 - .14 * max(0, -q), 1.12 + .3 * max(0, q)) if v < TL + .3 else (-.1 - .05 * math.sin(v * 24), -.36, .95), gira=(-.9, .3), girb=(-.9, .3), paso=v * 20 if an_ else 0)
        bpy.context.view_layer.update(); p0 = (mano(Y_, 0).translation + mano(Y_, 1).translation) / 2 + V3((0, 0, .36)); fin = V3((HO[0] + .04, HO[1] - .56, .5))
        if not lan: RO.location = p0; RO.rotation_euler = (0, 0, .6); an.p = p0.copy()
        else: u = min(1, (v - TL) / (TV - TL)); pp = getattr(an, 'p', p0); RO.location = pp.lerp(fin, u) + V3((0, 0, .5 * 4 * u * (1 - u))); RO.rotation_euler = (3.3 * u, .35 * u, .6 + .75 * u)
        gi = K(v, (1.08, 0), (1.2, 1), (1.36, 1), (1.46, 0)); gr = K(v, (1.4, 0), (1.5, 1)); s2 = math.sin(v * 46); no = .1 * math.sin(v * 7) * (v < .95); hu = 1 if .92 < v < 1.08 else 0
        M0.pose(sube=max(0, osc(v - 1.36, .1, 15, 7)), incl=(-.06 * gr, .02 * s2 * gr, .3 * gi), cab=(no - .1 * gr, .05 * s2 * gr, .72 * gi), ceja=.4 + 1.2 * max(gi, gr), triste=.75 * gr, parp=(.92 if v < .9 else .3 if hu else -.14), mirada=(.6 * gi, 0), boca=(0, .085, 1.2) if v < .9 else (0, .05, -.2) if hu else (.5, .06, -.4) if gr < .5 else (max(.75, labios('m', t, -.5, .09, 1.2)[0]), .09, -.6), ma=K(gr, (0, (.13, -.33, .82)), (1, (.275, -.25, 1.06))), mb=K(gr, (0, (-.13, -.33, .82)), (1, (-.275, -.25, 1.06))), gira=(-.2 - .9 * gr, .9 * (1 - gr) + .5 * gr), girb=(-.2 - .9 * gr, .9 * (1 - gr) + .5 * gr))
    act = sum([m.todos() for m in P + [M0, Y_]], []) + hijos(V_) + hijos(RO) + FL + L2 + L3; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=[o for o in bpy.data.objects if o.name.startswith('lena')], cabeza=[M0, Y_], sombras=sombra_de([M0, Y_] + P), puntos=lambda: [(HO[0], HO[1] - .6, 1.0), tuple(RO.location)], cam=((.16, -4.6, 1.32), (.14, 0, 1.14), 42, (-.36, -1.4, 1.2), 5))
# ---------------------------------------------------------------- Japón: ciento ocho campanadas… con calma
NIEVE = lambda: mat('nieve', (.8, .86, .96), .75, bump=.5, esc=18, sss=.25, var=.04)
BELL = (.42, 1.0)
def templo():
    """Patio nevado de un templo: torii rojo, pinos, farolillos y la campana gigante colgada de su viga."""
    ni, ro, ng, md = NIEVE(), pl('torii', (.72, .05, .015), .38), pl('negro_t', (.025, .02, .025), .4), madera('pino_j', (.26, .11, .045), (.12, .045, .02), .55, 2); caja((0, 14, -.05), (40, 50, .1), ni, 0, 'suelo_n'); X, Y = BELL
    ti = (-1.0, 6.2); [torno([(0, 0), (.24, 0), (.24, .3), (.17, .32), (.15, 3.7), (0, 3.7)], ro, (ti[0] + x * 1.55, ti[1], 0), 32, 'torii') for x in (1, -1)]; [torno([(0, 0), (.27, 0), (.27, .34), (0, .34)], ng, (ti[0] + x * 1.55, ti[1], 0), 32, 'torii_n') for x in (1, -1)]
    caja((ti[0], ti[1], 2.95), (3.9, .2, .24), ro, .02, 'torii'); caja((ti[0], ti[1], 3.4), (.34, .1, .7), ro, .02, 'torii'); tubos('torii_a', [([(ti[0] - 2.4, ti[1], 4.02), (ti[0] - 1.2, ti[1], 3.84), (ti[0], ti[1], 3.78), (ti[0] + 1.2, ti[1], 3.84), (ti[0] + 2.4, ti[1], 4.02)], .17, [1] * 5)], ro, None, 4); tubos('torii_b', [([(ti[0] - 2.5, ti[1], 4.24), (ti[0] - 1.2, ti[1], 4.04), (ti[0], ti[1], 3.98), (ti[0] + 1.2, ti[1], 4.04), (ti[0] + 2.5, ti[1], 4.24)], .13, [1] * 5)], ng, None, 4); tubos('torii_c', [([(ti[0] - 2.4, ti[1], 4.36), (ti[0] - 1.2, ti[1], 4.17), (ti[0], ti[1], 4.11), (ti[0] + 1.2, ti[1], 4.17), (ti[0] + 2.4, ti[1], 4.36)], .1, [.8, 1, 1, 1, .8])], ni, None, 4)
    pv = mat('aguja', (.02, .1, .065), .8, bump=1, esc=26, var=.3); rg = random.Random(4)
    for x, y, h in ((-3.4, 5, 3.4), (-4.9, 8, 5), (3.0, 6.2, 4.2), (4.8, 9, 5.6), (1.9, 11, 5), (-2.6, 12, 5.2), (.6, 14, 6), (-6, 13, 6)):
        torno([(0, 0), (.13, 0), (.1, h * .3), (0, h * .3)], md, (x, y, 0), 16, 'tronco_p')
        for k in range(4): r_ = h * (.3 - .062 * k); z = h * (.2 + .2 * k); torno([(0, h * .3), (r_ * .5, h * .12), (r_, 0), (r_ * .8, -.03), (0, .05)], pv, (x, y, z), 26, 'pino'); torno([(0, h * .31), (r_ * .3, h * .2), (r_ * .62, h * .085), (r_ * .55, h * .08), (0, h * .2)], ni, (x, y, z), 26, 'pino_n')
    [torno([(0, h), (r_ * .6, h * .8), (r_, 0), (0, 0)], ni, (x, y, 0), 30, 'monton') for x, y, r_, h in ((-2.3, 3.3, .9, .3), (2.9, 3.6, 1.1, .4), (-3.6, 1.6, .8, .3), (3.2, .9, .7, .25), (.6, 4.6, 1.2, .28))]
    pi = mat('piedra_j', (.3, .3, .32), .85, bump=.8, esc=30, var=.2); lu = mat('luz_j', (1, .62, .2), .4, emi=6, var=0)
    for x, y in ((-1.95, 2.6), (2.25, 2.9)): torno([(0, 0), (.24, 0), (.24, .1), (.09, .16), (.09, .72), (.22, .8), (.22, .87), (0, .87)], pi, (x, y, 0), 6, 'linterna'); caja((x, y, 1.0), (.24, .24, .26), lu, .02, 'linterna_l'); [caja((x + a * .13, y + b * .13, 1.0), (.05, .05, .28), pi, .005, 'linterna_c') for a in (1, -1) for b in (1, -1)]; torno([(0, 1.45), (.05, 1.42), (.08, 1.3), (.36, 1.16), (.34, 1.12), (0, 1.14)], pi, (x, y, 0), 6, 'linterna'); torno([(0, 1.5), (.08, 1.38), (.34, 1.2), (.3, 1.17), (0, 1.25)], ni, (x, y, 0), 6, 'linterna_n')
    [caja((x, y, 1.42), (.17, .17, 2.9), md, .015, 'poste') for x, y in ((X - 1.62, Y + .85), (X + 1.95, Y + .85))]; caja((X + .15, Y + .85, 2.78), (4.1, .18, .24), md, .015, 'viga_j'); caja((X, Y, 2.9), (.2, 2.4, .22), md, .015, 'viga_j'); caja((X + .15, Y - .9, 2.78), (4.1, .18, .24), md, .015, 'viga_j'); caja((X + .15, Y - .95, 2.93), (4.3, .34, .08), ni, .03, 'viga_n')
    pa = mat('farol_j', (.95, .1, .03), .6, emi=1.7, var=0)
    for x in (X - 1.5, X - .82, X + 1.0, X + 1.7): torno([(0, .19), (.07, .19), (.13, .13), (.155, 0), (.13, -.13), (.07, -.19), (0, -.19)], pa, (x, Y - .95, 2.36), 28, 'farolillo'); [torno([(.07, z), (.08, z), (.08, z + .03 * d), (.07, z + .03 * d)], ng, (x, Y - .95, 2.36), 24, 'farolillo_n') for z, d in ((.18, 1), (-.18, -1))]; tubos('hilo_f', [([(x, Y - .95, 2.56), (x, Y - .95, 2.7)], .006, [1, 1])], ng)
    w = bpy.data.worlds.new('noche_j'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.008, .02, .06, 1); b.inputs[1].default_value = 1.1; ml = mat('astro', (1, .92, .75), .5, emi=5, var=0); pon(esfera((-3.9, 40, 16.5), 2.0, 40), ml); rg = random.Random(8); [pon(esfera((rg.uniform(-14, 14), 42, rg.uniform(6, 34)), rg.uniform(.03, .085), 8), ml) for _ in range(120)]
    foco('cara_j', (-1.6, -7, 3), (0, 0, 1.1), 240, (1, .86, .74), 1.6); foco('luna_j', (4, 5, 6.5), (0, 1, 1), 420, (.5, .65, 1), 2.6); foco('calor_j', (-.6, .2, 2.6), (0, .6, .9), 40, (1, .45, .2), .8); return dict(near=[])
def campana():
    X, Y = BELL; P = vacio('campana_g', (X, Y, 2.72)); br = mat('bronce', (.16, .2, .13), .38, metal=.75, bump=.5, esc=30, var=.3); do = mat('bronce_c', (.5, .34, .12), .3, metal=.9, bump=.3, esc=40)
    torno([(0, -.42), (.12, -.42), (.3, -.47), (.4, -.6), (.44, -.9), (.47, -1.4), (.52, -1.78), (.545, -1.9), (.5, -1.92), (.44, -1.75), (.4, -1.2), (.34, -.7), (0, -.6)], br, padre=P, seg=72, n='campana_g'); [torno([(r_, z + .03), (r_ + .02, z + .02), (r_ + .02, z - .02), (r_, z - .03)], do, padre=P, seg=72, n='banda') for r_, z in ((.418, -.72), (.462, -1.32), (.512, -1.72))]
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4; tubos('banda_v', [([(math.cos(a) * r_, math.sin(a) * r_, z) for r_, z in ((.425, -.72), (.452, -1.0), (.474, -1.32), (.52, -1.72))], .014, [1] * 4)], do, P)
    for i in range(24): a = i * math.tau / 24; [pon(esfera((math.cos(a) * r_, math.sin(a) * r_, z), .024, 10), do, P) for r_, z in ((.436, -.84), (.445, -.96), (.455, -1.08))]
    [torno([(0, .012), (.11, .012), (.125, 0), (0, 0)], do, (0, 0, 0), 24, 'golpe', P) for _ in (0,)]; o = P.children[-1]; o.location = (.485, 0, -1.52); o.rotation_euler = (0, math.pi / 2, 0); tubos('asa_g', [([(-.12, 0, -.44), (-.1, 0, -.22), (0, 0, -.12), (.1, 0, -.22), (.12, 0, -.44)], .045, [1] * 5)], br, P); return P
def ariete():   # el tronco que golpea, colgado de dos cuerdas (origen en su punta izquierda)
    P = vacio('ariete'); md = madera('ariete', (.42, .22, .1), (.24, .11, .05), .5, 0); o = torno([(0, 0), (.1, 0), (.12, .02), (.12, 1.03), (.1, 1.05), (0, 1.05)], md, seg=36, n='ariete', padre=P); o.rotation_euler = (0, math.pi / 2, 0); so = mat('soga', (.75, .62, .4), .85, bump=.8, esc=90)
    for x in (.22, .68): q = torno([(.12, -.03), (.143, -.02), (.143, .02), (.12, .03)], so, (x, 0, 0), 24, 'soga', P); q.rotation_euler = (0, math.pi / 2, 0)
    return P, [tubos('cuerda_a', [([(0, 0, .1), (0, 0, .7), (0, 0, 1.55)], .016, [1] * 3)], so) for _ in range(2)]
def golpe(AR, CU, d):   # d = distancia de la punta a la campana
    X, Y = BELL; z = 1.2 + .1 * d * d; AR.location = (X + .5 + d, Y, z)
    for c, x in zip(CU, (.22, .68)): p = V3((X + .5 + d + x, Y, z + .1)); q = V3((X + .6 + x, Y, 2.75)); v = q - p; c.location = p - v.normalized() * .1; c.rotation_euler = v.to_track_quat('Z', 'X').to_euler()
def nevado(m):   # montoncitos de nieve que crecen encima de él
    A = torno([(0, .15), (.09, .14), (.17, .09), (.215, .0), (.19, -.03), (0, -.02)], NIEVE(), (0, 0, .245), 40, 'nieve_s', m.som); G = nuevo('ala_n', torno([(.3, .03), (.33, .055), (.38, .05), (.405, .02), (.38, .012), (.3, .012)], NIEVE(), seg=48, n='ala_t').data.copy()); bpy.data.objects.remove(bpy.data.objects['ala_t']); G.parent = m.som
    H = [pon(esfera((0, 0, 0), (.095, .085, .05), 18), NIEVE(), m.cuerpo) for _ in (0, 1)]; [setattr(o, 'location', (x * .2, .0, .575)) for o, x in zip(H, (1, -1))]
    def pone(k): A.scale = (max(.001, min(1, k * 2)), max(.001, min(1, k * 2)), max(.001, k)); G.scale = (1, 1, max(.001, k)); [setattr(o, 'scale', (max(.001, k),) * 3) for o in H]
    return pone
def pajaro():
    P = vacio('pajaro'); az, bl, na = tela('pluma', (.04, .22, .55)), tela('pluma_b', (.88, .86, .8)), pl('pico', (.95, .5, .04)); pon(esfera((0, 0, .055), (.05, .066, .05), 20), az, P); pon(esfera((0, -.02, .045), (.043, .052, .042), 20), bl, P); pon(esfera((0, -.045, .115), .041, 20), az, P); o = torno([(0, .035), (.012, 0), (0, 0)], na, (0, -.083, .112), 12, 'pico', P); o.rotation_euler = (math.pi / 2, 0, 0); [pon(esfera((x * .022, -.078, .125), .0075, 10), mat('ojo_p', (.01, .01, .012), .1, coat=1), P) for x in (1, -1)]; o = caja((0, .085, .06), (.035, .08, .012), az, .004, 'cola', padre=P); o.rotation_euler = (.4, 0, 0); return P
def s08(t0, t1):   # «Japón: ciento ocho campanadas…»: GOOONG con la oreja pegada
    r = templo(); G = campana(); AR, CU = ariete(); M0 = mochilero((-.6, .5, 0), .35); tizna(M0); Y_ = crea('yaya', (1.8, .5, 0), -.45); ci = torno([(.238, -.022), (.262, -.02), (.262, .02), (.238, .022)], pl('cinta_y', (.9, .9, .88), .6, coat=0), (0, .012, .165), 48, 'cinta_y', Y_.cara); ci.rotation_euler = (-.15, 0, 0); GO = [.52, 1.2, 1.52, 1.74, 1.9, 2.04, 2.16]   # golpes: 12.94, 13.62 y a partir de ahí, cada vez más deprisa
    CL = [(0, .3), (.22, .52), (.52, 0)] + [c for a, b in zip(GO, GO[1:]) for c in ((a + (b - a) * .55, min(.5, .8 * (b - a))), (b, 0))]
    def d_(v): return K(v, *CL)
    def an(t):
        v = t - t0; g = max([math.exp(-(v - q) * 1.5) if v >= q else 0 for q in GO]) * (1 + .5 * (v > 1.6)); w_ = g * math.sin(v * 150); golpe(AR, CU, d_(v)); G.rotation_euler = (0, -.07 * sum(math.exp(-(v - q) * 2) * math.sin((v - q) * 7) for q in GO if v > q) + .012 * w_, 0); M0.root.location = (-.6 + .05 * w_, .5, .0); a = v > GO[0]
        M0.som.location = (0, .012, .178 + (.13 * g if a else 0)); M0.som.rotation_euler = (-.1, .07 + .2 * g * math.sin(v * 40), 0)
        M0.pose(incl=(0, (.13 if not a else .05) + .05 * w_, 0), cab=(-.04, .16 * (not a) + .07 * w_, .25 if not a else -.12), ceja=.5 if not a else 1.6, triste=.5 * a, parp=.1 if not a else -.14, mirada=(.3, .1) if not a else (.12 * math.sin(v * 70), .1 * math.cos(v * 60)), boca=(.06, .085, 1.2) if not a else (.22 + .1 * abs(w_), .098, -.9), ma=(.42, -.18, .98) if not a else (.44, .02 + .04 * w_, .62), mb=(-.27, -.12, .6) if not a else (-.44, .02 - .04 * w_, .62), gira=(-1, 0) if not a else (0, 0))
        bpy.context.view_layer.update(); p = AR.location + V3((.9, -.14, .02)); Y_.pose(incl=(.05, -.12 * (d_(v) - .25), 0), cab=(-.05, 0, -.25), ceja=.8 + .5 * (v > 1.4), parp=.08 - .15 * (v > 1.4), boca=(.35 + .45 * (v > 1.4), .088, 1.2), ma=(.32, -.1, .62), mb=tuple(de(Y_, p)), tipob='puno')
    act = M0.todos() + Y_.todos() + hijos(G) + hijos(AR) + CU; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=[o for o in bpy.data.objects if o.name.startswith(('viga_j', 'farolillo', 'viga_n'))], cabeza=[M0, Y_], sombras=sombra_de([M0, Y_]), puntos=lambda: [(BELL[0], BELL[1] - .4, 1.3)], cam=((.2, -5.0, 1.0), (.47, 0, 1.3), 34, (0, .5, 1.2), 6))
def s09(t0, t1):   # «…con calma»: la barba le llega al suelo
    r = templo(); G = campana(); AR, CU = ariete(); M0 = mochilero((-.12, -.75, 0), 0); tizna(M0); B = barba_larga(M0); ni = nevado(M0); PJ = pajaro(); PJ.parent = M0.som; PJ.location = (-.02, -.02, .37); Y_ = crea('yaya', (1.8, .5, 0), -.45); ci = torno([(.238, -.022), (.262, -.02), (.262, .02), (.238, .022)], pl('cinta_y', (.9, .9, .88), .6, coat=0), (0, .012, .165), 48, 'cinta_y', Y_.cara); ci.rotation_euler = (-.15, 0, 0)
    def an(t):
        v = t - t0; q = K(v, (.02, .12), (.2, .48), (.3, .46), (.46, .97), (.54, .94)); B.scale = (.75 + .25 * q, 1, q); B.rotation_euler = (.0, .05 * math.sin(v * 9) * (v < .7), 0); ni(K(v, (0, .15), (.5, 1))); d = .25 + .25 * math.cos(v * 7); golpe(AR, CU, max(0, d)); PJ.scale = (K(v, (.28, .001), (.36, 1.9), (.44, 1.6)),) * 3; PJ.rotation_euler = (0, 0, K(v, (.5, .5), (.56, -.5), (.72, -.5), (.78, .3)))
        ci_ = K(v, (0, .35), (.5, .35), (.56, .95), (.68, .95), (.76, .42)); M0.pose(incl=(0, .015 * math.sin(v * 5), 0), cab=(.02, .03 * math.sin(v * 4), 0), ceja=.15, triste=.25, parp=ci_, mirada=(0, 0), boca=(0, .05, -.35), ma=(.3, -.02, .5), mb=(-.3, -.02, .5)); bpy.context.view_layer.update(); p = AR.location + V3((.9, -.14, .02)); Y_.pose(cab=(-.05, 0, -.25), ceja=.8, parp=.08, boca=(.35, .088, 1.2), ma=(.32, -.1, .62), mb=tuple(de(Y_, p)), tipob='puno')
    act = M0.todos() + Y_.todos() + hijos(G) + hijos(AR) + CU; return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=[o for o in bpy.data.objects if o.name.startswith(('viga_j', 'farolillo', 'viga_n'))], cabeza=[M0], sombras=sombra_de([M0, Y_]), cam=((.05, -4.55, 1.12), (.0, 0, 1.08), 42, (0, -1.0, 1.2), 4))
# ---------------------------------------------------------------- España: tocas la tarjeta… ¡y uvas!
def tasca(f=(0, -.4, 1.1), esc=1.0, x=(-2.2, 2.2), y=(-3, 1.4), jam=True):
    """Bar español: paredes color albero, azulejo azul y blanco, jamones colgados y Feliz 2027."""
    if 'pared' not in muneco.MATS: mat('pared', (.78, .5, .2), .8, bump=.5, esc=22, var=.05); M = azulejo(); bk = [n for n in M.node_tree.nodes if n.type == 'TEX_BRICK'][0]; bk.inputs['Color1'].default_value = (.03, .1, .42, 1); bk.inputs['Color2'].default_value = (.8, .78, .7, 1); bk.inputs['Mortar'].default_value = (.85, .82, .74, 1)
    r = fiesta(f, esc, x=x, y=y); techo((.3, .17, .08)); ja, gr, pz = mat('jamon', (.3, .055, .02), .42, bump=.7, esc=16, coat=.35, var=.3), mat('grasa', (.86, .68, .38), .5, var=.1), pl('pezuna', (.03, .02, .02), .35)
    if jam:
        tubos('barra_j', [([(-2.6, 1.85, 2.98), (2.6, 1.85, 2.98)], .022, [1, 1])], mat('laton', (.75, .5, .2), .25, metal=1))
        for i in range(9): X = -2.3 + .57 * i; o = pon(fundir([esfera((0, 0, -.52), (.15, .1, .19)), esfera((.02, 0, -.36), (.11, .085, .17))] + capsula((.02, 0, -.3), (.0, 0, -.06), .05, .036, 7), .014, 3, 'jamon'), ja); o.location = (X, 1.85, 2.97); o.rotation_euler = (0, .1 * math.sin(i * 2.1), .4 * math.sin(i * 1.3)); q = pon(esfera((0, 0, -.055), (.04, .04, .05), 14), pz, o); g = pon(esfera((-.035, -.055, -.5), (.1, .062, .14), 20), gr, o)
    return r
TARX = (-.33, -.72)
def mesa_es(r, y=-.62): r['near'] += hijos(mesa(0, y, r=.6)); T_ = tarjeta(TARX[0], TARX[1] + (y + .62), ZM - .002, .16, tex=TAR); return T_
UV = lambda: mat('uva', (.36, .52, .09), .2, coat=.7, sss=.35, var=.12)
def doce(loc, esc=1.25):   # plato con las doce uvas sueltas
    P = plato_uvas(loc, esc, False); L = []
    for i, (x, y, z) in enumerate([(math.cos(a) * .1, math.sin(a) * .1, .045) for a in [k * math.tau / 8 + .2 for k in range(8)]] + [(math.cos(a) * .045, math.sin(a) * .045, .05) for a in (.3, 2.4, 4.5)] + [(0, 0, .098)]): o = pon(esfera((0, 0, 0), (.032, .032, .037), 20), UV(), P); o.location = (x, y, z); o.rotation_euler = (i * 1.1, i * .7, 0); L.append((o, V3((x, y, z))))
    return P, L
def hinchable(m, tz=()):   # carrillos + tiznes que los acompañan
    f = mofletes(m); L = [(o, V3(o.location)) for o in tz]
    def pone(k):
        f(k)
        for o, p in L:
            for x in (1, -1): d = p - V3((x * .175, -.175, -.1)); w_ = math.exp(-((d.x / .082) ** 2 + (d.y / .1) ** 2 + (d.z / .085) ** 2)) * k; o.location = p + V3((x * .115, -.062, -.012)) * w_ if x == 1 or w_ > .02 else o.location
    return pone
PUB = [('padre', -1.15, 1.25, .2), ('g1', 1.35, 1.35, -.25), ('madre', -.5, 1.15, .1), ('g3', .6, 1.2, -.1), ('nina', -1.75, .75, .4)]
def llega(m):   # él, ya con barba, hollín y algo de nieve
    tz = tizna(m); B = barba_larga(m); B.scale = (1, 1, .94); return tz, B
def s10(t0, t1):   # «¿Y España?»
    r = tasca(); T_ = mesa_es(r); r['near'] += hijos(T_); M0 = mochilero((0, .34, 0)); tz, B = llega(M0); ni = nevado(M0); ni(.8); P = [crea(n, (x, y, 0), a) for n, x, y, a in PUB]
    def an(t):
        v = t - t0; x = K(v, (0, -1.5), (.24, .05), (.32, -.02), (.4, 0)); dv = K(v, (0, 1), (.22, .8), (.3, -.5), (.42, .15), (.52, 0)); M0.root.location = (x, .34, .05 * abs(math.sin(v * 22)) * (v < .26)); B.rotation_euler = (0, .5 * dv, 0); [gesto(m, k * 3 + 1, t + k * .4, 0) for k, m in enumerate(P)]
        M0.pose(incl=(0, .16 * dv, 0), cab=(-.02, -.14 * dv, 0), ceja=K(v, (.3, .3), (.42, 1.4)), cejag=0, parp=K(v, (.3, .3), (.4, -.05)), mirada=(0, 0), boca=(.05, .06, .2) if v < .35 else (.3, .07, .3), ma=(.36, -.14, .86 + .12 * K(v, (.3, 0), (.42, 1))), mb=(-.36, -.14, .86 + .12 * K(v, (.3, 0), (.42, 1))), gira=(-.3, -1.2), girb=(-.3, -1.2), paso=v * 22 if v < .26 else 0)
    act = sum([m.todos() for m in [M0] + P], []); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0]), cabeza=[M0], cam=((.0, -3.75, 1.34), (0, 0, 1.12), 40, (0, -.1, 1.2), 5))
def s11(t0, t1):   # «Tocas la tarjeta…»: manga naranja, móvil y tarjeta
    r = tasca((0, -.7, .9), .75); r['near'] += hijos(mesa(0, -.6, r=.6)); ta = tarjeta(-.06, -.62, ZM - .002, .08, tex=TAR); r['near'] += hijos(ta); D = crea('mochi', (3, 9, 0)); MA, MB = movil(T + 'bloqueo.png', 'movil_a'), movil(T + 'uvas0.png', 'movil_b'); H = nuevo('mano_sola', D.manos[0]['relax'].data.copy()); pon(H, D.sk); H.scale = (-1, 1, 1); BR = tubos('brazo_solo', [([(0, 0, 0), (.22, .03, -.04), (.62, .12, -.1)], .058, [.86, 1, 1.05])], D.mm, None, 5); TQ = .36
    def an(t):
        v = t - t0; q = K(v, (0, .1), (.26, .96), (TQ, 1.06), (.5, .93), (.75, .97)); x = .5 - .42 * q; y = -.83 + .03 * q; z = 1.13 - .23 * q
        for m, si in ((MA, v < TQ + .02), (MB, v >= TQ + .02)): m.location = (x, y, z); m.rotation_euler = (1.25, .0, .22 - .1 * K(v, (TQ, 0), (.5, 1))); [setattr(o, 'hide_render', not si) for o in hijos(m)]
        H.rotation_euler = MANO_D; H.location = (x + .085, y + .05, z - .05); BR.location = (x + .1, y + .05, z - .05)
    return dict(r=r, act=hijos(MA) + hijos(MB) + [H, BR], an=an, punto=lambda: (-.06, -.66, .92), cam=((.05, -1.95, 1.02), (.02, -.62, .85), 60, (-.03, -.66, .85), 2.2))
def camarera(m): return gorro(m, *SACA[1], giro=.16)
def s12(t0, t1):   # «¡y uvas!»: la abuela planta el plato
    r = tasca(); T_ = mesa_es(r); M0 = mochilero((-.12, .36, 0)); tz, B = llega(M0); Y_ = crea('yaya', (.86, .12, 0), -.75); camarera(Y_); ni = nevado(M0); P = [crea(n, (x, y, 0), a) for n, x, y, a in PUB]; PL, U = doce((0, 0, 0)); TP = .2; OB = V3((.08, -.44, ZM))
    def an(t):
        v = t - t0; q = K(v, (0, 0), (TP, 1)); q = q * q; PL.location = V3((.42, -.3, 1.42)).lerp(OB, q); PL.rotation_euler = (0, -.35 * (1 - q), 0); c = v - TP
        for i, (o, p) in enumerate(U): o.location = p + V3((0, 0, max(0, .16 + .05 * math.sin(i * 2.3)) * 4 * (c / .3) * (1 - c / .3))) if 0 < c < .3 else p
        ni(.5 * K(v, (TP, 1), (TP + .12, 0))); T_.location.z = ZM - .002 + (max(0, .07 * 4 * (c / .2) * (1 - c / .2)) if 0 < c < .2 else 0); [gesto(m, k * 3 + 1, t + k * .4, 0) for k, m in enumerate(P)]
        su = .13 * 4 * (c / .26) * (1 - c / .26) if 0 < c < .26 else 0; M0.root.location = (-.12, .36, su); B.rotation_euler = (0, .06 * math.sin(v * 14), 0); M0.pose(cab=(.12 if v > TP else 0, 0, .3 * K(v, (0, 1), (.3, .1))), ceja=1.3, parp=-.1, mirada=(.25 * (v < TP), -.35 * (v > TP)), boca=(.55, .06, -.2) if v < .45 else (.6, .09, 1.2), ma=(.4, -.12, 1.0 + .2 * (su > 0)), mb=(-.4, -.12, 1.0 + .2 * (su > 0)), gira=(-.9, 0), girb=(-.9, 0)); bpy.context.view_layer.update()
        h = PL.location + V3((.2, -.02, .06)) if v < .34 else V3((.62, -.34, 1.12)); h0 = PL.location + V3((.2, -.02, .06)); h = h0.lerp(V3((.42, -.44, .93)), K(v, (.34, 0), (.5, 1))); Y_.pose(incl=(.16 * q, 0, 0), cab=(-.05, 0, .1), ceja=1.0, parp=.06, boca=(.6, .09, 1.2), ma=(.33, -.1, .66), mb=tuple(de(Y_, h)))
    act = sum([m.todos() for m in [M0, Y_] + P], []) + hijos(PL) + hijos(T_); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0, Y_]), cabeza=[M0, Y_], puntos=lambda: [tuple(OB)], cam=((.1, -3.6, 1.5), (.08, 0, 1.06), 41, (0, -.1, 1.1), 5))
CAMP = [.02 + .132 * i for i in range(12)]   # las doce, a toda velocidad
def s13(t0, t1):   # «Doce… ¡y no te caben!»
    r = tasca(); T_ = mesa_es(r); r['near'] += hijos(T_); M0 = mochilero((0, .36, 0)); tz, B = llega(M0); MF = hinchable(M0, tz); Y_ = crea('yaya', (.82, .5, 0), -.3); camarera(Y_); MY = mofletes(Y_); N_ = crea('nina', (-.84, .55, 0), .35); MN = mofletes(N_); P = [crea(n, (x, y, 0), a) for n, x, y, a in PUB[:4]]; FP = [mofletes(m) for m in P]; PL, U = doce((0, -.42, ZM)); BO = lambda: M0.cara.matrix_world @ V3((0, -.3, -.12)); VU = .14
    def an(t):
        v = t - t0; n = sum(v > c + VU for c in CAMP); k = n / 12; lat = math.sin(v * math.tau / .264); golpe_ = max([math.exp(-(v - c - VU) * 16) if v > c + VU else 0 for c in CAMP]); fin = v > CAMP[-1] + VU + .06; MF(k * (1 + .06 * golpe_)); B.rotation_euler = (0, .1 * lat * (not fin), 0)
        M0.pose(sube=.025 * golpe_, incl=(-.03, .035 * lat * (not fin), 0), cab=(-.05 * golpe_, .05 * lat * (not fin), 0), ceja=.8 + .7 * k, triste=.7 * k, parp=-.02 - .14 * k, mirada=(0, -.3) if not fin else (0, 0), boca=((.55, .06, -.2) if golpe_ < .35 else (.15, .05, -.4)) if not fin else (.06, .045, -.8), ma=K(max(0, lat), (0, (.24, -.52, .8)), (1, (.17, -.46, 1.02))), mb=K(max(0, -lat), (0, (-.24, -.52, .8)), (1, (-.17, -.46, 1.02))), gira=(-.6, .8), girb=(-.6, .8)) if not fin else M0.pose(sube=.0, incl=(-.03, .02 * math.sin(v * 30), 0), cab=(0, .02 * math.sin(v * 34), 0), ceja=1.6, triste=.8, parp=-.15, mirada=(0, 0), boca=(.06, .045, -.8), ma=(.44, -.2, .92), mb=(-.44, -.2, .92), gira=(-.9, 0), girb=(-.9, 0)); bpy.context.view_layer.update(); b = BO()
        for i, (o, p) in enumerate(reversed(U)):
            u = (v - CAMP[i]) / VU; o.hide_render = u >= 1; w0 = V3((0, -.42, ZM)) + p * 1.25; w_ = w0 if u <= 0 else w0.lerp(b, min(1, u)) + V3((.1 * (-1) ** i * math.sin(math.pi * min(1, u)), -.12 * math.sin(math.pi * min(1, u)), .12 * math.sin(math.pi * min(1, u)))); o.location = PL.matrix_world.inverted() @ w_
        for j, (m, f) in enumerate([(Y_, MY), (N_, MN)] + list(zip(P, FP))): q = min(1, max(0, (v * 1.05 + .13 * (j % 3)) / 1.6)); s_ = math.sin(v * 22 + j * 1.4); f(q * (.95 + .05 * s_)); m.pose(sube=.012 * abs(s_), cab=(0, .04 * s_, 0), ceja=1.0 + .4 * q, triste=.4 * q, parp=-.06, boca=(.12 + .2 * abs(s_) * (1 - q), .05, -.3), ma=(.13, -.4, .98 + .05 * s_), mb=(-.27, -.12, .62), gira=(-.5, 1.0))
    act = sum([m.todos() for m in [M0, Y_, N_] + P], []) + hijos(PL); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, sombras=sombra_de([M0, Y_, N_]), cabeza=[M0], puntos=lambda: [tuple(BO())], cam=((.0, -3.3, 1.42), (0, 0, 1.1), 44, (0, -.05, 1.15), 5))
def final(t0, t1, salta):   # «¿Y em ef fuyo?»… y a la silla otra vez: ¡salta! (empalma con el primer fotograma)
    r = tasca((0, -.6, 1.3), 1.3, x=(-9, 9), y=(-9, 9), jam=True); [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.name.startswith(('lampara', 'bombilla', 'cable')) and o.location.y < 1.0 and o.type != 'EMPTY']; L = saltadores(); M0 = L[0]; tz, B = llega(M0); F_ = [hinchable(M0, tz)] + [mofletes(m) for m in L[1:]]; [f(1) for f in F_]; TS = 0 if salta else 9
    def an(t):
        v = t - t0; ha = labios('m', t, -.4, .05, .3); hb = ha[0]; ag = K(t, (t1 - .14, 0), (t1, 1)) * (not salta); u = min(1, max(0, v / (t1 - t0))) if salta else 0
        [f(1 - K(v, (0, 0), (.1, 1)) * salta) for f in F_]
        for k, (m, (n, x, y, h, _)) in enumerate(zip(L, SALTO)):
            s_ = math.sin(v * 9 + k * 1.3); z = ASI + (h * (1 - (1 - u) ** 2)); m.root.location = (x, y - .3 * u, z); m.root.rotation_euler = (0, (.1 if k == 0 else .07 * math.sin(k * 2.1)) * u, .16 * math.sin(k * 1.3) * u - (.42 if k == 0 else .25) * (0 if salta else 1))
            if u > .1: aire(m, k, 0, t, h); m.pose_ = 1
            else: pies_quietos(m); m.pose(squash=.2 * ag + .2 * (salta and u <= .1), sube=0, incl=(.14 * ag, .02 * s_, 0), cab=(0, .05 * s_, 0) if k else (-.03, .05 * math.sin(v * 11) * hb * 2, 0), ceja=1.1 if k else 1.0 + .5 * hb, triste=.2 if k else .35, parp=parpadeo(t, -.02, 2.1, k * .6), boca=(.06 + .06 * abs(s_), .05, -.3) if k else (min(.4, hb * .5), .05, -.2), ma=(.27, -.12, .62) if k else (.34, -.24, .92 + .1 * hb), mb=(-.27, -.12, .62) if k else (-.34, -.24, .92 + .1 * hb), gira=(0, 0) if k else (-.3, -1.2), girb=(0, 0) if k else (-.3, -1.2))
        B.rotation_euler = (.25 * u, .06 * math.sin(v * 7), 0)
    a, d = (-.52, 3.12) if salta else (-.26, 3.0); act = sum([m.todos() for m in L], []); return dict(r=r, act=act, an=an, nitido=1, sinhuella=1, tapa_obj=tapa(act), sombras=sombra_de(L), cabeza=L, cam=((math.sin(a) * d, -.95 - math.cos(a) * d, .72), (.02, -1.05, 1.72), 27, (0, -1.2, 1.7), 9) if salta else ((math.sin(a) * d, -.95 - math.cos(a) * d, 1.42), (0, -.95, 1.44), 41, (0, -1.2, 1.6), 6))
s14 = lambda a, b: final(a, b, False); s15 = lambda a, b: final(a, b, True)
# ---------------------------------------------------------------- render de cuadros completos con la cámara viva
def entera(n, modo):
    import json, time
    from bpy_extras.object_utils import world_to_camera_view as w2c
    t0, t1, f = TOMAS[n]; e = f(t0, t1); sc = bpy.context.scene; pos, mira, focal, foco_, fs = e['cam']; cx = camara(pos, mira, focal, foco_, fs); c = sc.cycles; im = sc.render.image_settings; im.file_format = 'JPEG'; im.quality = 95
    c.max_bounces = 3; c.diffuse_bounces = 1; c.glossy_bounces = 2; c.transmission_bounces = 3; c.use_light_tree = os.environ.get('ARBOL') == '1'; c.samples = int(os.environ.get('SPP', 6)); c.adaptive_threshold = .06; c.denoising_quality = 'FAST'; c.max_subdivisions = 2; sc.render.use_persistent_data = True; fps = int(os.environ.get('FPS', 30))
    for m in bpy.data.materials:
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: m.node_tree.nodes['Principled BSDF'].subsurface_method = 'BURLEY'
        m.cycles.emission_sampling = 'NONE'
    W, H = 1242, 2208; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.resolution_percentage = 26 if modo == 'prueba' else int(os.environ.get('RES', 74)); N = int(round((t1 - t0) * fps)); k_, n_ = [int(x) for x in os.environ.get('TROZO', '0/1').split('/')]; d = S + os.environ.get('CAP', 'cap') + f'/{n}/'; os.makedirs(d, exist_ok=True); Q = []
    if 'carro' in e: cx.parent = e['carro']; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .55; sc.render.motion_blur_position = 'CENTER'
    def pone(t):
        e['an'](t); p, m, fo = e['camara'](t); cx.location = p; cx.rotation_euler = (V3(m) - V3(p)).to_track_quat('-Z', 'Y').to_euler(); cx.data.lens = fo; cx.data.dof.focus_distance = (V3(e['cabeza'][0].cara.matrix_world.translation) - V3(p)).length if 'carro' not in e else e['cam'][3][0] - p[0]; bpy.context.view_layer.update()
    if modo == 'prueba':
        for x in sys.argv[3].split(','): pone(t0 + float(x)); sc.render.filepath = S + f'pr/{n}_{x}.jpg'; q0 = time.time(); bpy.ops.render.render(write_still=True); print(n, 'prueba', x, round(time.time() - q0, 1), flush=True)
        return
    q0 = time.time(); PA = os.environ.get('PARCHE')
    for i in range(N):
        t = t0 + (i + .5) / fps; mio = i % n_ == k_ and not os.path.exists(d + f'm{i:03d}.jpg')
        if k_ and not mio and not PA: continue
        pone(t); q = dict(t=round(t, 4), f=f'm{i:03d}.jpg'); q['cab'] = [[p.x * W, (1 - p.y) * H] for p in (w2c(sc, cx, m.cara.matrix_world @ V3((0, 0, .33))) for m in e['cabeza'])]
        if 'puntos' in e: q['ptos'] = [[p.x * W, (1 - p.y) * H] for p in (w2c(sc, cx, V3(z)) for z in e['puntos']())]
        Q.append(q)
        if PA:   # PARCHE=1: solo el recorte del sombrero, a un PNG aparte (lo pega apoyo/pega_parches.py)
            if i % n_ != k_: continue
            r_ = sc.render; b = C.recorte(e['cabeza'][0].som, lambda p: ((lambda z: (z.x * W, (1 - z.y) * H))(w2c(sc, cx, p))), W, H); w_, h_ = int(W * r_.resolution_percentage / 100), int(H * r_.resolution_percentage / 100); X = [int(b[0] * w_), int(b[1] * w_), int(b[2] * h_), int(b[3] * h_)]; r_.use_border = r_.use_crop_to_border = True
            r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = (X[0] + .01) / w_, (X[1] + .01) / w_, 1 - (X[3] - .01) / h_, 1 - (X[2] - .01) / h_; r_.filepath = d + f'p{i:03d}_{X[0]}_{X[2]}.png'; im.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print(n, 'entera', i, X, round(time.time() - q0, 1), flush=True); continue
        if mio: sc.render.filepath = d + f'm{i:03d}.jpg'; bpy.ops.render.render(write_still=True); print(n, 'entera', i, round(time.time() - q0, 1), flush=True)
    k_ == 0 and not PA and json.dump(dict(t0=t0, t1=t1, W=W, H=H, fps=fps, cuadros=Q), open(d + 'pos.json', 'w'))
TOMAS = dict(s01=(0, 2.05, s01), s02=(2.05, 3.88, s02), s03=(3.88, 5.1, s03), s04=(5.1, 6.76, s04), s05=(6.76, 8.62, s05), s06=(8.62, 10.25, s06), s07=(10.25, 12.42, s07), s08=(12.42, 14.62, s08), s09=(14.62, 15.47, s09), s10=(15.47, 16.2, s10), s11=(16.2, 17.13, s11), s12=(17.13, 18.03, s12), s13=(18.03, 19.8, s13), s14=(19.8, 20.92, s14), s15=(20.92, 21.2, s15))
if __name__ == '__main__': entera(sys.argv[1], sys.argv[2]) if sys.argv[1] in ('s01', 's05') else principal(TOMAS)
