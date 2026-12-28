"""«¡Nos hemos dejado al abuelo!» Tomas en Cycles por capas (coche, calle de Navidad y bar en Nochevieja).
  python abuelo.py <toma> prueba t[,t…] | fijas | munecos | capas"""
import os, sys
os.environ.setdefault('HISTORIA', 'abuelo'); os.environ.setdefault('CARPETA', os.environ.get('ABUELO', '/tmp/claude-0/s/395794575478/scratchpad/abu/'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun as C; from comun import *; C.FPS_M = 15
BL = (.88, .86, .83)
GENTE.update(
 abu=dict(tono='vieja', viejo=1, pelo='calvo', cpelo=(.9, .88, .85), ropa=(.75, .4, .04), punto=True, camisa=((.88, .88, .9), .13), pantalon=(.1, .1, .13), barriga=.03, gafas=(.015, .015, .018), cejas=BL, nariz=1.4, cej=1.45, iris=(.12, .26, .3), labios=(.5, .2, .16), esc=.96),
 madre=dict(tono='clara', pelo='melena', cpelo=(.13, .045, .015), ropa=(.0, .3, .2), pantalon=(.02, .1, .07), pend=(.95, .75, .3), nariz=.8, iris=(.08, .22, .1), cej=.9),
 padre=dict(tono='media', pelo='corto', cpelo=(.02, .014, .01), ropa=(.12, .13, .42), punto=True, camisa=((.9, .9, .92), .13), pantalon=(.05, .05, .07), barba=(.025, .016, .01), nariz=1.1),
 nina=dict(tono='clara', pelo='coletas', cpelo=(.55, .24, .05), ropa=(.75, .06, .1), pantalon=(.5, .05, .08), esc=.74, iris=(.1, .2, .4), nariz=.72, cej=.8, zapato=(.05, .05, .06)),
 camar=dict(tono='media', pelo='rizos', cpelo=(.04, .02, .01), ropa=(.88, .88, .9), pantalon=(.03, .03, .035), delantal=(.42, .03, .05), nariz=1.0),
 yaya=dict(tono='clara', viejo=1, pelo='mono', cpelo=(.78, .76, .8), ropa=(.5, .08, .4), punto=True, pantalon=(.12, .05, .12), barriga=.03, pend=(.9, .7, .3), cejas=(.6, .58, .58), nariz=.9, cej=.7),
 g1=dict(tono='oscura', pelo='corto', cpelo=(.012, .01, .01), ropa=(.8, .5, .05), pantalon=(.05, .05, .07), barba=(.012, .01, .01)),
 g2=dict(tono='clara', pelo='melena', cpelo=(.5, .12, .03), ropa=(.55, .03, .06), pantalon=(.05, .05, .07), pend=(.8, .8, .85), nariz=.8),
 g3=dict(tono='media', pelo='calvo', cpelo=(.06, .04, .03), ropa=(.05, .35, .4), pantalon=(.05, .07, .13), barriga=.05, bigote=(.05, .03, .02), nariz=1.2),
 g4=dict(tono='clara', pelo='corto', cpelo=(.62, .4, .14), ropa=(.35, .12, .55), pantalon=(.08, .08, .09), iris=(.1, .2, .4)),
 g5=dict(tono='media', pelo='rizos', cpelo=(.05, .025, .012), ropa=(.1, .45, .2), pantalon=(.06, .06, .1)))
def pl(n, col, r=.3, **k): return mat(n, col, r, coat=k.pop('coat', .6), var=k.pop('var', .03), **k)

# ---------------------------------------------------------------- complementos
def gorro(m, c1, c2, giro=.18):
    """Cucurucho de fiesta con rayas y pompón, bien asentado en la cabeza."""
    G = vacio('gorro', (-.03, .03, .255), m.cara); G.rotation_euler = (-.05, -giro, 0); a, b = pl('gor%.2f%.2f' % c1[:2], c1), pl('gor%.2f%.2f' % c2[:2], c2); n = 5
    for i in range(n): r0, r1 = .15 * (1 - i / n), .15 * (1 - (i + 1) / n); torno([(r0, .4 * i / n), (max(r1, .004), .4 * (i + 1) / n)], a if i % 2 == 0 else b, padre=G, seg=36, n='gorro')
    pon(fundir([esfera((.02 * math.cos(q), .02 * math.sin(q), .4 + .015 * math.sin(q * 2)), .026, 12) for q in (0, 1.2, 2.4, 3.6, 4.8)], .006, 2, 'pompon'), mat('pompon', (.95, .9, .8), .8), G); return G
def gafas_sol(m):
    G = vacio('sol', (0, 0, 0), m.cara); ne, oro = mat('lente', (.008, .008, .012), .05, coat=1, var=0), mat('oro', (.9, .62, .2), .2, metal=1); L = []
    for x in (1, -1):
        o = pon(esfera((0, 0, 0), (.104, .03, .082), 40), ne, G); o.location = (x * .106, -.283, .055); o.rotation_euler = (0, 0, -x * .22); L += [([(x * .2, -.262, .075), (x * .27, -.12, .07), (x * .287, .02, .055)], .009, [1] * 3)]
    L.append(([(-.03, -.305, .085), (0, -.312, .09), (.03, -.305, .085)], .011, [1] * 3)); tubos('sol_patas', L, oro, G); return G
def sin_gafas(m): [setattr(o, 'hide_render', True) for o in m.todos() if o.name.startswith(m.n + '_gafas')]
def pajarita(m, col=(.7, .03, .05)):
    p = m._st(0, .455, .01) or Vector((0, -.12, .455)); G = vacio('pajarita', (p.x, p.y - .012, .47), m.cuerpo); t = pl('paj', col, .5); [pon(fundir([esfera((x * .025, 0, 0), (.02, .014, .014), 14), esfera((x * .06, 0, 0), (.026, .016, .034), 14)], .006, 2, 'lazo'), t, G) for x in (1, -1)]; pon(esfera((0, -.006, 0), .016, 14), t, G)
def llanto(m, n=9, fuerza=1.0):
    """Chorros de lágrimas de dibujos animados: devuelve (objetos, función que los coloca)."""
    ml = mat('lagrima', (.16, .5, 1), .06, coat=1, var=0, emi=.35); L = [(x, k, pon(esfera((0, 0, 0), (.022, .022, .028), 14), ml)) for x in (1, -1) for k in range(n)]
    def pone(t, f=1.0):
        bpy.context.view_layer.update(); M = m.cara.matrix_world; q = m.esc
        for x, k, o in L:
            u = (t * 1.7 + k / n + (.05 if x > 0 else 0)) % 1; w = fuerza * f; p = M @ Vector((x * .165, -.235, .035)); d = M.to_3x3() @ Vector((x * .34 * u * w, -.16 * u * w, (.34 * u - .95 * u * u) * w)); o.location = p + d; e = max(.01, min(1, u * 9) * (1 - .35 * u) * min(1, f * 3)); o.scale = (e, e, e)
    return [o for _, _, o in L], pone
def gamba(padre=None, esc=1.0):
    G = vacio('gamba', (0, 0, 0), padre); G.scale = (esc,) * 3; m = mat('gamba', (.93, .3, .13), .28, coat=.7, bump=.4, esc=70, var=.12); m2 = mat('gamba2', (.85, .16, .06), .35, coat=.5)
    A = [(math.cos(a) * .055, 0, math.sin(a) * .055) for a in [2.7 - 3.9 * i / 8 for i in range(9)]]; tubos('gam', [(A, .021, [.75, 1.05, 1.15, 1.1, 1, .9, .75, .6, .4])], m, G, 4)
    tubos('gam_r', [([(A[i][0] * 1.36, 0, A[i][2] * 1.36), (A[i][0], .0225, A[i][2]), (A[i][0] * .64, 0, A[i][2] * .64), (A[i][0], -.0225, A[i][2]), (A[i][0] * 1.36, 0, A[i][2] * 1.36)], .0035, [1] * 5) for i in (2, 3, 4, 5)], m2, G, 2)
    [pon(esfera((A[-1][0] + .012 * k, .0, A[-1][2] - .018), (.012, .006, .024), 12), m2, G) for k in (-1, 0, 1)]; [pon(esfera((A[0][0] - .012, y, A[0][2] + .014), .0065, 10), mat('ojito', (.01, .01, .01), .1, var=0), G) for y in (.015, -.015)]
    tubos('gam_b', [([A[0], (A[0][0] - .03, y, A[0][2] + .05), (A[0][0] + .03, y * 2.4, A[0][2] + .1)], .0022, [1, 1, .3]) for y in (.012, -.012)], m2, G, 1); return G
def plato_gambas(padre=None):
    P = vacio('plato', (0, 0, 0), padre); lo = mat('loza', (.9, .87, .82), .12, coat=.8, var=.02); torno([(0, .008), (.13, .008), (.2, .03), (.207, .035), (.2, .036), (.13, .018), (0, .018)], lo, padre=P, seg=56)
    for i in range(9): g = gamba(P, 1.15); a = i * math.tau / 9; r = .115 if i < 9 else 0; g.location = (math.cos(a) * r, math.sin(a) * r, .05); g.rotation_euler = (1.25, 0, a + 1.3)
    for i in range(4): g = gamba(P, 1.1); a = i * math.tau / 4 + .4; g.location = (math.cos(a) * .05, math.sin(a) * .05, .09); g.rotation_euler = (1.1, .2, a)
    li = pon(fundir([esfera((0, 0, 0), (.035, .035, .03), 18)], .006, 1, 'limon'), mat('limon', (.95, .75, .05), .4, coat=.4, bump=.5), P); li.location = (.0, .0, .13); return P
def copa(padre=None):
    P = vacio('copa', (0, 0, 0), padre); v = mat('vidrio', (.95, .98, 1), .03, trans=.9, coat=.8, var=0, ior=1.2); torno([(0, 0), (.036, .002), (.036, .005), (.006, .012), (.005, .075), (.02, .1), (.03, .15), (.028, .21), (.0265, .21), (.0275, .15), (.018, .104), (0, .098)], v, padre=P, seg=32); torno([(0, .1), (.0212, .101), (.0312, .15), (.0302, .188), (0, .188)], mat('cava', (.95, .68, .2), .12, coat=.8, emi=.25, var=0), padre=P, seg=28); return P

# ---------------------------------------------------------------- coche y calle
def coche():
    P = vacio('coche'); ro = pl('pintura', (.62, .018, .025), .16, coat=1, var=.01); cr = pl('crema_c', (.86, .78, .6), .22, coat=.9, var=.01); ta = tela('tapiz', (.5, .27, .12), r=.7); ng = pl('salpi', (.05, .055, .06), .5, coat=.2); ac = mat('acero', (.8, .8, .8), .18, metal=1); go = mat('goma', (.02, .02, .022), .7, bump=.3)
    q = lambda c, d, m, b=.05, n='c', rot=(0, 0, 0): caja(c, d, m, b, n, rot, P)
    q((0, -1.22, .64), (1.86, 1.2, .7), ro, .17, 'capo'); q((0, -1.2, .97), (.36, 1.02, .06), cr, .028, 'raya'); q((0, 2.0, .64), (1.86, .62, .7), ro, .15, 'maletero'); q((0, .6, .3), (1.8, 2.8, .1), ng, .02, 'suelo_c')
    for x in (1, -1):
        q((x * .92, .58, .63), (.09, 2.6, .7), ro, .04, 'puerta_c'); q((x * .975, .3, .8), (.02, .16, .03), ac, .008, 'tirador'); q((x * .37, .34, .96), (.6, .17, .86), ta, .075, 'resp'); q((x * .37, .02, .5), (.6, .6, .18), ta, .07, 'asi')
        tubos('pilar', [([(x * .9, -.68, .97), (x * .87, -.42, 1.6), (x * .82, -.2, 2.08)], .036, [1] * 3), ([(x * .92, .72, .97), (x * .86, .72, 2.08)], .034, [1, 1]), ([(x * .9, 1.86, .97), (x * .82, 1.5, 2.08)], .05, [1, 1])], cr, P, 4)
        torno([(0, 0), (.1, 0), (.13, .03), (.145, .1), (.12, .1), (0, .06)], ac, padre=P, n='aro_f').matrix_basis = Matrix.LocRotScale(Vector((x * .66, -1.76, .7)), Euler((math.pi / 2, 0, 0)), Vector((1, 1, 1))); f = pon(esfera((0, 0, 0), (.115, .06, .115), 28), mat('faro', (1, .85, .55), .1, emi=6, var=0), P); f.location = (x * .66, -1.83, .7); f = pon(esfera((0, 0, 0), (.05, .03, .035), 16), mat('inter', (1, .35, .02), .2, emi=1.5, var=0), P); f.location = (x * .66, -1.82, .5)
        for y in (-1.2, 1.62):
            w = vacio('rueda', (x * .86, y, .31), P); w.rotation_euler = (0, x * math.pi / 2, 0); torno([(.0, .05), (.17, .05), (.19, .1), (.27, .1), (.305, .07), (.31, 0), (.305, -.07), (.25, -.1)], go, padre=w, seg=44, n='goma'); torno([(0, .1), (.06, .1), (.09, .075), (.16, .085), (.185, .105), (.19, .06)], ac, padre=w, seg=36, n='tapacubos')
        l = pon(esfera((0, 0, 0), (.07, .03, .05), 16), mat('piloto', (.8, .01, .01), .15, emi=2.5, var=0), P); l.location = (x * .7, 2.3, .72)
    q((0, .66, 2.12), (1.8, 1.86, .11), cr, .05, 'techo'); q((0, -.56, .93), (1.74, .36, .22), ng, .06, 'salpicadero'); q((0, 1.62, 1.0), (1.64, .17, .8), ta, .07, 'resp_t'); q((0, 1.2, .62), (1.64, .7, .2), ta, .07, 'asi_t'); q((0, -.24, 1.9), (.34, .035, .1), ng, .02, 'espejo')
    tubos('parach', [([(-.9, -1.7, .42), (-.7, -1.9, .42), (0, -1.94, .42), (.7, -1.9, .42), (.9, -1.7, .42)], .045, [1] * 5), ([(-.9, 2.25, .42), (0, 2.38, .42), (.9, 2.25, .42)], .045, [1] * 3)], ac, P, 5); q((0, -1.965, .5), (.5, .02, .13), mat('blanco_m', (.9, .9, .9), .4), .008, 'mat'); plano((0, -1.978, .5), .47, .115, mat('matri', img=T + 'matricula.png', r=.4), padre=P); q((0, -1.8, .72), (.7, .05, .17), ac, .03, 'parrilla'); [q((0, -1.83, .67 + .035 * i), (.62, .02, .014), ng, 0, 'reja') for i in range(4)]
    # adorno del retrovisor, volante y regalos en la baca
    G = vacio('adorno', (0, -.26, 1.86), P); tubos('hilo_e', [([(0, 0, 0), (0, 0, -.1)], .003, [1, 1])], ac, G); pon(esfera((0, 0, -.13), .035, 20), mat('bola_o', (.9, .62, .2), .15, metal=1), G)
    V = vacio('volante', (.37, -.4, 1.05), P); V.rotation_euler = (1.05, 0, 0); tubos('vol', [([(math.cos(t) * .17, math.sin(t) * .17, 0) for t in [i * math.tau / 12 for i in range(13)]], .017, [1] * 13), ([(-.16, 0, 0), (0, -.02, -.02), (.16, 0, 0)], .014, [1, 1.4, 1]), ([(0, 0, -.02), (0, -.02, -.18)], .02, [1, 1])], ng, V, 5)
    for (x, y, w_, d, h, c1, c2) in ((-.42, .5, .5, .5, .32, (.05, .3, .5), (.95, .8, .3)), (.25, .4, .6, .45, .4, (.02, .4, .2), (.9, .08, .1)), (-.1, 1.1, .7, .45, .26, (.75, .45, .05), (.9, .9, .92)), (.2, .45, .3, .3, .2, (.7, .1, .35), (.95, .85, .5))):
        z = 2.18 + (.4 if h == .2 else 0) + h / 2; q((x, y, z), (w_, d, h), pl('rg%.2f' % c1[0], c1), .015, 'regalo'); m2 = pl('cn%.2f%.2f' % (c2[0], c2[1]), c2, .4); q((x, y, z), (.06, d + .012, h + .012), m2, .004, 'cinta'); q((x, y, z), (w_ + .012, .06, h + .012), m2, .004, 'cinta'); tubos('lazo', [([(x, y, z + h / 2), (x + s_ * .09, y, z + h / 2 + .09), (x + s_ * .13, y, z + h / 2 + .02), (x, y, z + h / 2)], .016, [1] * 4) for s_ in (1, -1)], m2, P)
    tubos('baca', [([(x, .0, 2.17), (x, 1.4, 2.17)], .018, [1, 1]) for x in (-.75, .75)], ac, P); return dict(P=P, V=V, G=G)
def sienta(cc, m, x, y=0, z=.14): m.root.parent = cc['P']; m.root.location = (x, y, z)
def luz_coche(esc=1.0):
    luces('alegre', (0, -.3, 1.4), 1.15 * esc); l = bpy.data.lights.new('cab', 'POINT'); l.energy = 9; l.color = (1, .78, .55); l.shadow_soft_size = .12; o = nuevo('cab', l); o.location = (0, -.05, 1.98)
    l = bpy.data.lights.new('neon', 'AREA'); l.energy = 60; l.color = (.35, .45, 1); l.size = 1.2; o = nuevo('neon', l); o.location = (-2.2, .4, 1.7); o.rotation_euler = (Vector((0, 0, 1.4)) - o.location).to_track_quat('-Z', 'Y').to_euler()
def calle():
    asf = mat('asfalto', (.05, .05, .065), .28, bump=.35, esc=30, coat=.25); caja((0, 8, -.05), (9, 50, .1), asf, 0, 'asfalto'); [caja((0, y, .003), (.16, 1.4, .006), mat('raya_b', (.8, .78, .7), .6), 0, 'linea') for y in range(-8, 24, 3)]
    rg = random.Random(7); W = [mat('ven%d' % i, c, .4, emi=e, var=0) for i, (c, e) in enumerate((((1, .42, .1), 1.0), ((1, .55, .2), .85), ((.12, .16, .3), .3), ((.1, .12, .22), .2)))]; cols = [(.55, .28, .18), (.6, .45, .25), (.28, .33, .45), (.5, .2, .22), (.35, .42, .36), (.62, .52, .42)]
    for s_ in (1, -1):
        caja((s_ * 3.9, 8, .06), (1.6, 50, .14), mat('acera2', (.3, .29, .3), .6, bump=.4), .02, 'acera'); y = -5
        while y < 26:
            w_ = rg.uniform(2.6, 3.6); h = rg.uniform(5.5, 8.5); c = rg.choice(cols); caja((s_ * 5.9, y + w_ / 2, h / 2), (2.4, w_ - .06, h), mat('fach%.2f%.2f' % c[:2], c, .8, bump=.3, esc=25), .03, 'fachada'); caja((s_ * 4.68, y + w_ / 2, 1.15), (.06, w_ * .72, 1.7), rg.choice(W[:2]), .02, 'escaparate'); caja((s_ * 4.5, y + w_ / 2, 2.2), (.5, w_ * .82, .1), pl('toldo%d' % (rg.random() * 3), rg.choice([(.6, .05, .06), (.05, .25, .15), (.1, .15, .4)])), .02, 'toldo')
            for z in range(2):
                for k in (-.27, .27): caja((s_ * 4.68, y + w_ / 2 + k * w_, 3.3 + z * 1.7), (.05, .62, .95), rg.choice(W), .015, 'ventana'); caja((s_ * 4.64, y + w_ / 2 + k * w_, 2.8 + z * 1.7), (.16, .8, .07), mat('alfeizar', (.7, .66, .6), .6), .01, 'alfeizar')
            y += w_
        for y in (0, 6, 12, 18): tubos('farola', [([(s_ * 3.3, y, 0), (s_ * 3.3, y, 2.9), (s_ * 3.05, y, 3.15), (s_ * 2.85, y, 3.05)], .045, [1.3, 1, .8, .7])], mat('hierro', (.02, .02, .022), .42), None, 4); pon(esfera((s_ * 2.85, y, 2.93), .12, 20), mat('farol', (1, .72, .38), emi=22, var=0))
    caja((0, 29, 2.2), (14, 1, 4.4), mat('fondo_c', (.12, .1, .2), .9), 0, 'fondo_c'); BC = [mat('bom%d' % i, c, .3, emi=13, var=0) for i, c in enumerate(((1, .25, .12), (1, .72, .2), (.2, 1, .45), (.25, .5, 1)))]
    for j, y in enumerate((2, 6, 10, 14, 18, 22)):
        pts = [(-4.6 + 9.2 * i / 12, y, 4.6 - .9 * math.sin(math.pi * i / 12)) for i in range(13)]; tubos('cable', [(pts, .012, [1] * 13)], mat('hierro', (0, 0, 0)))
        for i in range(1, 24): u = i / 24; pon(esfera((-4.6 + 9.2 * u, y, 4.52 - .9 * math.sin(math.pi * u)), .062, 12), BC[(i + j) % 4])
        tubos('estrella', [([(math.cos(a) * r, y - .05, 3.35 + math.sin(a) * r) for a, r in [(math.pi / 2 + k * math.pi / 5, .42 if k % 2 == 0 else .18) for k in range(10)] + [(math.pi / 2, .42)]], .022, [1] * 11)], BC[1], None, 3)
    w = bpy.data.worlds.new('noche_c'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.035, .05, .13, 1); b.inputs[1].default_value = 1.1
    ml = mat('astro', (1, .92, .75), .5, emi=5, var=0); pon(esfera((2.6, 34, 14.5), .95, 32), ml); rg = random.Random(2); [pon(esfera((rg.uniform(-9, 9), 35, rg.uniform(7, 24)), rg.uniform(.03, .075), 8), ml) for _ in range(70)]
    foco('cara_c', (0, -8, 2.6), (0, 2, 1.2), 520, (1, .82, .66), 1.6)
    for y, e in ((-6, 420), (3, 300), (12, 350)): l = bpy.data.lights.new('cl', 'AREA'); l.energy = e; l.color = (1, .78, .55) if y != 3 else (.55, .65, 1); l.size = 3; o = nuevo('cl', l); o.location = (-1.5, y, 5.5); o.rotation_euler = (.25, 0, 0)

# ---------------------------------------------------------------- bar en Nochevieja
def local():
    if 'pared' not in MU.MATS:
        mat('pared', (.1, .3, .34), .8, bump=.5, esc=22, var=.05); M = azulejo(); bk = [n for n in M.node_tree.nodes if n.type == 'TEX_BRICK'][0]; bk.inputs['Color1'].default_value = (.4, .05, .07, 1); bk.inputs['Color2'].default_value = (.55, .1, .1, 1)
    r = bar(tex=T); letrero('feliz', (-1.1, 3.2, 2.76), 1.75, .49); return r
def despeja(r, x0, x1, y0, y1):
    for i, (a, b, o) in enumerate(r['mesas']):
        if x0 < a < x1 and y0 < b < y1:
            for q in hijos(o) + hijos(r['sillas'][2 * i]) + hijos(r['sillas'][2 * i + 1]): q.hide_render = True
def quita(r, x, y, d=.95): despeja(r, x - d, x + d, y - d, y + d)
def foco(n, pos, a, e, col, s=.8): l = bpy.data.lights.new(n, 'AREA'); l.energy = e; l.color = col; l.size = s; o = nuevo(n, l); o.location = pos; o.rotation_euler = (Vector(a) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
def fiesta(f=(0, -.2, 1.1), esc=1.0, x=(-1.8, 1.8), y=(-3, 1.2), mesa_=None):
    r = local(); despeja(r, x[0], x[1], y[0], y[1]); luces('alegre', f, esc); foco('mag', (f[0] - 2.4, f[1] + 1.4, 2.3), f, 95 * esc ** 2, (1, .15, .55)); foco('cian', (f[0] + 2.4, f[1] + 1.2, 2.2), f, 80 * esc ** 2, (.1, .65, 1)); BC = [mat('bom%d' % i, c, .3, emi=16, var=0) for i, c in enumerate(((1, .22, .12), (1, .7, .2), (.2, 1, .45), (.25, .5, 1)))]
    for j, (yy, h) in enumerate(((2.75, 2.55), (1.6, 2.75), (.5, 2.85))):
        for s_ in range(3):
            a = -3.4 + 2.27 * s_; tubos('cable', [([(a + 2.27 * i / 8, yy, h - .28 * math.sin(math.pi * i / 8)) for i in range(9)], .007, [1] * 9)], mat('hierro', (.02, .02, .022), .42)); [pon(esfera((a + 2.27 * i / 9, yy, h - .03 - .28 * math.sin(math.pi * i / 9)), .032, 12), BC[(i + s_ + j) % 4]) for i in range(9)]
    rg = random.Random(3); GL = [mat('globo%d' % i, c, .16, coat=1, metal=mt, var=0) for i, (c, mt) in enumerate((((.95, .66, .2), .8), ((.85, .85, .9), .8), ((.7, .03, .08), 0)))]
    for cx, cy, cz in ((-2.9, 2.5, 2.2), (1.05, 2.95, 2.5), (2.95, 2.4, 2.3), (-2.9, .2, 2.4), (2.95, -.2, 2.45)):
        for i in range(6): o = pon(esfera((0, 0, 0), (.15, .15, .18), 24), GL[(i + int(cx)) % 3]); o.location = (cx + rg.uniform(-.24, .24), cy + rg.uniform(-.15, .15), cz + rg.uniform(-.25, .25))
    r['near'] = hijos(mesa(*mesa_)) if mesa_ else []; return r
def fantasma(l=(0, 0, 1.0)):
    """El bar tal y como lo imagina la madre: vacío, frío y a oscuras."""
    r = local(); w = luces('foco', l, 1.0); [setattr(x.data, 'energy', 1.2) for x in r['lamp']]; [setattr(o, 'visible_glossy', False) for o in bpy.data.objects if o.type == 'LIGHT']; return r
SACA = [((.9, .1, .15), (.98, .85, .3)), ((.1, .35, .8), (.95, .95, .98)), ((.1, .6, .3), (.98, .85, .3)), ((.75, .1, .6), (.3, .85, .95)), ((.98, .6, .1), (.6, .05, .2)), ((.2, .2, .7), (.98, .7, .2))]
def invitado(n, k, loc, a=0): m = crea(n, loc, a); gorro(m, *SACA[k % 6], giro=(-1) ** k * .16); return m
def abuelo(loc, a=0, sol=True, gorr=True):
    m = crea('abu', loc, a); pajarita(m)
    if gorr: gorro(m, (.9, .1, .15), (.98, .85, .3), .2)
    if sol: sin_gafas(m); m.sol = gafas_sol(m)
    else: [setattr(o, 'location', (0, -.034, .012)) for o in m.todos() if o.name.startswith(m.n + '_gafas')]   # la nariz grande se comía la montura
    return m
def baila(m, t, i=0, amp=1.0, **k):
    """Baile de verbena: bota, menea la cadera y alterna los brazos."""
    f = (t * 2.15 + i * .37) * math.pi; s_ = math.sin(f); b = abs(math.sin(f)); d = dict(sube=.09 * b * amp, squash=.05 * (1 - b), incl=(-.04, .13 * s_ * amp, .16 * s_), cab=(-.05, -.12 * s_, .1 * math.cos(f * .5 + i)), ceja=.7, parp=parpadeo(t, .1, 2.3, i * .7), boca=(.45 + .35 * b, .085, .9), ma=(.36, -.18, 1.02 + .16 * s_), mb=(-.36, -.18, 1.02 - .16 * s_), gira=(-1.1, 0), girb=(-1.1, 0), paso=f * .5)
    d.update(k); m.pose(**d)
def mundo(m, p): return Vector(p) / m.esc   # punto en metros → coordenadas del muñeco colocado en el origen

# ================================================================ TOMAS
def fr(v, *ks): return K(v, *ks)
def tc(cam, act, an, cc, **k):   # toma dentro del coche: el fondo (luces que pasan) lo pone el montaje
    return dict(r=dict(near=hijos(cc['P'])), act=act, an=an, cam=cam, hueco=True, **k)
def s01(t0, t1):   # frenazo
    cc = coche(); luz_coche(); M = crea('madre'); D = crea('padre'); N = crea('nina'); sienta(cc, M, .37); sienta(cc, D, -.37); sienta(cc, N, .0, .98, .52); fly = vacio('vuela'); FG = crea('g4', (0, 60, 0)); g = gorro(FG, (.98, .6, .1), (.6, .05, .2)); g.parent = None; tr = gamba(None, .01); L, pone = llanto(M, 5, .7)
    def an(t):
        v = t - t0; e = K(v, (0, .3), (.2, .5), (.55, -.1), (.8, .04), (1.0, 0)); j = .03 * math.sin(v * 50) * math.exp(-v * 4); su = K(v, (0, .03), (.2, .1), (.5, -.02), (.7, 0))
        M.pose(sent=1, sube=su, incl=(e * .35, 0, .04 * math.sin(v * 8)), cab=(K(v, (0, -.35), (.5, .1), (.8, -.12)), .05 * math.sin(v * 17), K(v, (0, 0), (.9, 0), (1.2, .3), (1.9, .2))), ceja=1.3, triste=.5, parp=-.1, mirada=(K(v, (.9, 0), (1.2, -.3)), 0), boca=labios('m', max(t, .16), -.1, .09, 1.35), ma=K(v, (0, (.15, -.4, 1.0)), (.75, (.15, -.4, 1.0)), (1.0, (.34, -.2, 1.16)), (2, (.34, -.2, 1.18))), mb=K(v, (0, (-.15, -.4, 1.0)), (.75, (-.15, -.4, 1.0)), (1.0, (-.33, -.22, 1.16)), (2, (-.33, -.22, 1.18))), tipoa='puno' if v < .8 else 'relax', tipob='puno' if v < .8 else 'relax', gira=(0, 0) if v < .8 else (-1.2, 0), girb=(0, 0) if v < .8 else (-1.2, 0))
        D.pose(sent=1, sube=su, incl=(e * .8, 0, -.04), cab=(K(v, (0, -.5), (.5, .15), (.8, 0)), 0, K(v, (.4, 0), (.8, .5))), ceja=1.1, parp=K(v, (0, -.1), (1, .02)), mirada=(K(v, (.4, 0), (.7, .3)), 0), boca=(K(v, (0, .9), (.6, .4), (1.2, .55)), .07, -.4), ma=(.26, -.44, 1.06 + j), mb=(-.26, -.44, 1.08 - j), gira=(-1.2, 0), girb=(-1.2, 0))
        N.pose(sent=1, sube=su * 1.3, incl=(e * .9, 0, 0), cab=(K(v, (0, -.4), (.6, .1), (1, 0)), 0, 0), ceja=K(v, (0, .8), (1.0, -.1)), parp=K(v, (0, 0), (1.0, .45)), boca=(K(v, (0, .6), (.8, 0)), .065, K(v, (0, 0), (1, -.2))), ma=(.3, -.3, 1.0), mb=(-.3, -.3, 1.0), gira=(-1.2, 0), girb=(-1.2, 0))
        u = min(1, v / .32); g.location = (.02 + .1 * u, K(v, (0, .1), (.3, -1.35), (.8, -1.5)), K(v, (0, 1.95), (.16, 1.98), (.34, 1.62), (.7, 1.12), (.85, 1.02))); g.rotation_euler = (v * 14 if v < .75 else 10.5, v * 9 if v < .75 else 6.75, 0); pone(t, K(v, (.6, 0), (1, 1)))
    return tc(((0, -4.3, 1.62), (0, 0, 1.5), 60, (0, -.3, 1.45), 2.2), M.todos() + D.todos() + N.todos() + hijos(g) + L, an, cc, fps=24)
def solo(q, x, gesto, extra=None, cam=None, **kk):
    def f(t0, t1):
        cc = coche(); luz_coche(); G = {n: crea(n) for n in ('madre', 'padre', 'nina')}; sienta(cc, G['madre'], .37); sienta(cc, G['padre'], -.37); sienta(cc, G['nina'], .0, .98, .52); ex = extra(G) if extra else None
        def an(t): gesto(G, t, t - t0, ex)
        return tc(cam or ((x * .55, -3.0, 1.55), (x * 1.0, 0, 1.44), 66, (x, -.3, 1.45), 1.8), G['madre'].todos() + G['padre'].todos() + G['nina'].todos() + (ex[0] if ex else []), an, cc, **kk)
    return f
NQ = lambda N, t: N.pose(sent=1, cab=(.03, 0, .05 * math.sin(t)), ceja=-.2, parp=parpadeo(t, .45), boca=(0, .06, -.3), ma=(.12, -.3, .72), mb=(-.12, -.3, .72))
def g02(G, t, v, e):
    G['madre'].pose(sent=1, incl=(.06, .05 * math.sin(v * 9), .12), cab=(-.05, .08 * math.sin(v * 11), .55), ceja=.9, cejag=.5, parp=-.05, mirada=(.25, 0), boca=labios('m', t, -.15, .088, 1.25), mb=K(v, (0, (-.25, -.2, .8)), (.2, (-.36, -.32, 1.0)), (1.2, (-.36, -.32, 1.02))), tipob='indice', girb=(-.2, -.4), ma=(.15, -.4, 1.0), tipoa='puno'); G['padre'].pose(sent=1, incl=(-.08, 0, .1), cab=(0, 0, -.5), ceja=1, parp=0, mirada=(-.2, 0), boca=(.2, .06, -.4), ma=(.25, -.3, .95), mb=(-.25, -.3, .95), gira=(-1.2, 0), girb=(-1.2, 0)); NQ(G['nina'], t)
def g03(G, t, v, e):
    G['padre'].pose(sent=1, incl=(.05, .05 * math.sin(v * 10), -.12), cab=(-.05, .08 * math.sin(v * 12), -.5), ceja=1.1, cejag=.2, triste=.3, parp=-.08, mirada=(-.2, 0), boca=labios('p', t, -.15, .088, 1.25), ma=K(v, (0, (.25, -.2, .8)), (.2, (.36, -.32, 1.0)), (1.2, (.36, -.32, 1.04))), tipoa='indice', gira=(-.2, .4), mb=(-.3, -.25, .96), girb=(-1.2, 0)); G['madre'].pose(sent=1, incl=(-.06, 0, -.1), cab=(0, 0, .5), ceja=.4, cejag=.8, parp=.05, mirada=(.2, 0), boca=(.1, .06, -.5), ma=(.15, -.4, 1.0), mb=(-.15, -.4, 1.0), tipoa='puno', tipob='puno'); NQ(G['nina'], t)
s02 = solo('madre', .3, g02); s03 = solo('padre', -.3, g03)
def s04(t0, t1):   # la niña y el asiento vacío del abuelo, con el cinturón puesto a su garrota y su boina
    cc = coche(); luz_coche(); [setattr(o, 'hide_render', True) for o in hijos(cc['P']) if o.name.startswith(('resp', 'asi', 'espejo', 'vol', 'bola_o', 'hilo_e', 'capo', 'raya', 'salpicadero')) and not o.name.startswith(('resp_t', 'asi_t'))]; [setattr(o, 'hide_render', True) for o in hijos(cc['G'])]; N = crea('nina'); sienta(cc, N, .24, .98, .5); P = cc['P']
    bo = pon(fundir([esfera((0, 0, .03), (.2, .2, .045)), esfera((0, 0, 0), (.15, .15, .04)), esfera((0, 0, .08), (.014, .014, .025))], .01, 5, 'boina'), tela('boina_a', (.09, .09, .12), True), P); bo.location = (-.4, 1.13, 1.5); bo.rotation_euler = (.25, -.1, 0); tubos('garrota', [([(-.4, .95, .72), (-.4, 1.25, 1.36), (-.4, 1.27, 1.45), (-.33, 1.24, 1.5), (-.27, 1.2, 1.44)], .02, [.8, 1, 1.05, 1.05, 1])], madera('garr', (.3, .13, .05), (.12, .045, .02), .3, 2), P, 5)
    tubos('cinturon', [([(-.72, 1.5, 1.4), (-.45, 1.17, 1.1), (-.12, .95, .78)], .022, [1] * 3), ([(-.7, .95, .78), (-.4, .82, .8), (-.12, .95, .78)], .022, [1] * 3)], pl('cint', (.05, .05, .06), .5), P); caja((-.12, .93, .78), (.07, .04, .09), mat('hebilla', (.8, .05, .05), .3), .01, 'heb', padre=P)
    def an(t): v = t - t0; q = K(v, (0, 0), (.35, 1)); N.pose(sent=1, incl=(-.03, 0, 0), cab=(.02, 0, K(v, (0, .1), (1.2, -.1), (1.6, .25))), ceja=K(v, (0, -.3), (1.1, -.3), (1.35, .5), (2, .1)), parp=parpadeo(t, .48, 1.9), mirada=(0, K(v, (.0, 0), (1.9, .1))), boca=labios('n', t, -.35, .07, .95), ma=K(v, (0, (.14, -.3, .74)), (.9, (.14, -.3, .74)), (1.15, (.3, -.34, 1.02)), (2.1, (.3, -.34, 1.02))), tipoa='indice', gira=(-1.3, 0), mb=(-.12, -.3, .74))
    return tc(((-.02, -2.45, 1.5), (-.03, 1.0, 1.3), 56, (.1, .7, 1.4), 1.8), N.todos(), an, cc)
def ext(P, M, D, N, t, llora=0):
    M.pose(sent=1, incl=(.1, 0, 0), cab=(0, 0, .1 * math.sin(t * 9)), ceja=1.1, triste=.6, parp=0, boca=(.7, .085, -.3), ma=(.15, -.4, 1.0), mb=(-.15, -.4, 1.0), tipoa='puno', tipob='puno'); D.pose(sent=1, cab=(0, .1 * math.sin(t * 13), 0), ceja=1.2, parp=-.1, boca=(.6, .07, -.4), ma=(.3, -.2, 1.15), mb=(-.3, -.2, 1.15), gira=(-1.2, 0), girb=(-1.2, 0)); N.pose(sent=1, sube=.05 * abs(math.sin(t * 9)), parp=.4, ceja=-.2, boca=(0, .06, -.2))
def s05(t0, t1):   # trompo en mitad de la calle
    calle(); cc = coche(); P = cc['P']; M, D, N = crea('madre'), crea('padre'), crea('nina'); sienta(cc, M, .37); sienta(cc, D, -.37); sienta(cc, N, 0, .98, .52); ru = [o for o in P.children if o.name.startswith('rueda')]
    def an(t):
        v = t - t0; a = K(v, (0, .15), (.12, .1), (.72, math.pi + .25), (.95, math.pi)); P.rotation_euler = (0, .07 * math.sin(a), a); P.location = (K(v, (0, .3), (.35, -.55), (.75, .2), (1.2, 0)), K(v, (0, 3.6), (.42, -.2), (.72, .3), (1.25, 6.5)), .03 * abs(math.sin(v * 25))); ext(P, M, D, N, t)
    return dict(r=dict(near=[]), act=hijos(P) + M.todos() + D.todos() + N.todos(), an=an, sinhuella=True, fps=24, nitido=True, puntos=lambda: [o.matrix_world.translation * 1.0 - Vector((0, 0, .25)) for o in ru], cam=((1.1, -9.2, 1.9), (0, .5, 1.75), 40, (0, .5, 1), 4))
def g06(G, t, v, e):
    M = G['madre']; M.pose(sent=1, sube=.012 * math.sin(v * 24), incl=(.03, 0, .05 * math.sin(v * 6)), cab=(-.06, .05 * math.sin(v * 8), .12 + .06 * math.sin(v * 5)), ceja=.9, triste=1, parp=K(v, (0, .15), (1, .4)), pinf=.6, mirada=(0, .15), boca=labios('m', t, -.7, .085, 1.15), ma=(.15, -.36, .98 + .02 * math.sin(v * 12)), mb=(-.15, -.36, .98 - .02 * math.sin(v * 12)), tipoa='puno', tipob='puno'); G['padre'].pose(sent=1, cab=(.1, 0, -.35), triste=.9, ceja=.6, parp=.2, boca=(.1, .06, -.6), ma=(.2, -.3, .95), mb=(-.2, -.3, .95)); NQ(G['nina'], t); e[1](t)
s06 = solo('madre', .3, g06, lambda G: llanto(G['madre'], 9, .9))
def s07(t0, t1):   # lo que imaginan: solo en un rincón
    r = fantasma(); [quita(r, x, y, .3) for x, y in ((-.95, .1), (.95, .1), (1.05, -2.1), (-1.05, -2.1))]; r['near'] = hijos(mesa(0, -.55)) + hijos(silla(.0, .06, 0)); r['near'] += hijos(torno([(0, .682), (.03, .682), (.036, .79), (.033, .79), (.028, .69), (0, .69)], mat('vaso', (.75, .85, .95), .05, trans=.7, coat=1, var=0), (.18, -.6, 0), 28)); A = abuelo((0, .02, 0), sol=False, gorr=False); l = bpy.data.lights.new('sp', 'SPOT'); l.energy = 900; l.color = (.7, .85, 1); l.spot_size = .62; l.spot_blend = .4; l.shadow_soft_size = .08; o = nuevo('sp', l); o.location = (-.3, -.9, 3.2); o.rotation_euler = (Vector((0, -.2, .6)) - o.location).to_track_quat('-Z', 'Y').to_euler(); L, pone = llanto(A, 6, .6)
    def an(t): v = t - t0; A.pose(sent=1, incl=(.14, 0, 0), cab=(.16, 0, .06 * math.sin(v * 2)), triste=1, ceja=.8, parp=.45, pinf=.4, boca=(0, .06, -.7), ma=(.16, -.36, .76), mb=(-.14, -.36, .76)); pone(t, .8)
    return dict(r=r, act=A.todos() + L, an=an, nitido=True, cam=((.5, -6.2, 2.9), (0, -.3, .95), 60, (0, -.3, .9), 4))
def s08(t0, t1):   # llorando a chorros, plato vacío
    r = fantasma((0, -.3, 1.25)); r['near'] = hijos(mesa(0, -.6)); A = abuelo((0, .02, 0), sol=False, gorr=False); P = vacio('pv', (0, -.52, .684)); torno([(0, .008), (.13, .008), (.2, .03), (.207, .035), (.2, .036), (.13, .018), (0, .018)], mat('loza', (.9, .87, .82), .12, coat=.8, var=.02), padre=P, seg=56); r['near'] += hijos(P); foco('cara', (-.9, -2.2, 2.0), (0, -.2, 1.2), 55, (.75, .87, 1), .7); L, pone = llanto(A, 11, 1.25)
    def an(t): v = t - t0; s_ = math.sin(v * 15); b = v > 1.15; A.pose(sent=1, sube=.02 * abs(s_), incl=(K(v, (0, -.08), (1.1, -.08), (1.35, .1)), 0, .03 * s_), cab=(K(v, (0, -.3), (1.05, -.25), (1.35, .3)), .05 * s_, 0), triste=1, ceja=1, parp=K(v, (0, .95), (1.1, .95), (1.3, .25)), pinf=.8, boca=(K(v, (0, .85), (1.05, .8), (1.25, .12)) + .12 * s_ * (not b), .085, -.8), mirada=(0, -.35), ma=(.22, -.36, .75 + .03 * abs(s_)), mb=(-.22, -.36, .75 + .03 * abs(s_)), tipoa='puno', tipob='puno'); pone(t)
    return dict(r=r, act=A.todos() + L, an=an, cam=((.05, -3.1, 1.42), (0, 0, 1.12), 60, (0, -.3, 1.2), 1.6))
def s09(t0, t1):   # la realidad: ¡OTRA DE GAMBAS!
    r = fiesta(mesa_=(0, -.62)); r['near'] += hijos(tarjeta(-.26, -.72, .68, .2, tex=T + 'tarjeta.png')); pq = plato_gambas(); pq.location = (.12, -.64, .682); r['near'] += hijos(pq); A = abuelo((0, .02, 0)); g = gamba(None, 1.5); c = copa(); X = [invitado('g2', 1, (-.78, .95, 0)), invitado('g1', 3, (.8, 1.05, 0)), invitado('yaya', 4, (.02, 1.7, 0))]
    def an(t):
        v = t - t0; s_ = math.sin(v * 13); b = abs(math.sin(v * 6.5)); z = K(v, (0, .1), (.15, .2), (.35, .06)) + .07 * b; h = K(v, (0, 1.05), (.18, 1.36), (.4, 1.3)); A.pose(sube=z, squash=rebote(v, .1, .1, 16, 8), incl=(-.1, .07 * s_, 0), cab=(-.16, .08 * s_, .1 * math.sin(v * 5)), ceja=1.2, parp=0, boca=labios('a', t, .75, .092, 1.35), ma=mundo(A, (.34, -.24, h + z * .6)), mb=mundo(A, (-.36, -.26, 1.12 + .08 * b)), tipoa='puno', tipob='puno', gira=(-1.0, 0), girb=(-.7, 0)); bpy.context.view_layer.update()
        g.location = (.335, -.3, h + z * .6 + .12); g.rotation_euler = (0, .3 * s_, .3); c.location = (-.36, -.34, 1.06 + .08 * b); c.rotation_euler = (.1 * s_, .12 * s_, 0); [baila(m, t, i) for i, m in enumerate(X)]
    return dict(r=r, act=A.todos() + hijos(g) + hijos(c) + sum([m.todos() for m in X], []), an=an, cam=((.1, -3.35, 1.12), (0, 0, 1.2), 57, (0, -.25, 1.25), 1.8))
def s10(t0, t1):   # todo el bar corea «¡abuelo!»
    r = fiesta(esc=1.5, x=(-2, 2), y=(-3, 2.2)); A = abuelo((0, -.5, 0)); N_ = [('g2', -.75, .1), ('g1', .78, .15), ('yaya', -.42, .95), ('g3', .45, 1.0), ('g4', -1.1, 1.2), ('g5', 1.12, 1.25), ('camar', 0.02, 1.75)]; X = [invitado(n, i + 1, (x, y, 0)) for i, (n, x, y) in enumerate(N_)]
    def an(t):
        v = t - t0; f = v * 2.15 * math.pi; A.root.rotation_euler = (0, 0, K(v, (0, 0), (.7, 0), (1.35, math.tau)) + .25 * math.sin(f * .5)); baila(A, t, 0, 1.3, ma=(.4, -.12, 1.2 + .1 * math.sin(f)), mb=(-.4, -.12, 1.2 - .1 * math.sin(f)), boca=(.7, .09, .95))
        for i, m in enumerate(X): b = abs(math.sin(f)); baila(m, t, i * .12, 1.2, boca=(.25 + .6 * abs(math.sin(v * 7.6 + .3)), .08, .5), ma=(.32, -.2, 1.16 + .14 * b), mb=(-.32, -.2, 1.16 + .14 * b), tipoa='puno', tipob='puno')
    return dict(r=r, act=A.todos() + sum([m.todos() for m in X], []), an=an, andan=True, cam=((.3, -5.0, 1.75), (0, 0, .98), 50, (0, -.4, 1.1), 2.8))
def s11(t0, t1):   # ¿esperar al camarero?
    r = fiesta(mesa_=(0, -.6)); r['near'] += hijos(tarjeta(-.27, -.68, .68, .2, tex=T + 'tarjeta.png')); A = abuelo((-.2, .02, 0)); W = crea('camar', (0, 1.0, 0)); Q, cs = bandeja()
    def an(t):
        v = t - t0; s_ = math.sin(v * 8); A.pose(sent=1, incl=(-.06, .04 * s_, 0), cab=(-.03, .05 * s_, K(v, (0, -.3), (.5, .15), (1.3, .2))), ceja=.8, cejag=.1, parp=0, boca=labios('a', t, .45, .085, 1.15), ma=K(v, (0, (.25, -.33, .8)), (.25, (.46, -.12, 1.0)), (1.3, (.48, -.08, 1.03))), tipoa='indice', gira=(-1.3, 0), mb=(-.22, -.34, .76))
        x = K(v, (0, -1.0), (1.35, .62)); f = v * 15; andar(W, t, x, 1.0, .9, 15, incl=(.1, .09 * math.sin(f), 0), ceja=1.2, triste=.9, parp=-.05, boca=(.7, .08, -.5), ma=(.38, -.32, 1.0), mb=(-.36, -.2, 1.1 + .1 * math.sin(f)), cab=(0, 0, .3 * math.sin(v * 9))); bpy.context.view_layer.update(); Q.location = W.root.matrix_world @ Vector((.4, -.4, 1.06 + .02 * math.sin(f))); Q.rotation_euler = (.1 * math.sin(f * .7), .14 * math.sin(f * .5), 0)
        for i, c in enumerate(cs[3:]): c.location.x = (.0, .02, .01)[i] + .03 * (i + 1) * math.sin(f * .5 + .6 * i); c.rotation_euler = (0, .07 * (i + 1) * math.sin(f * .5 + .6 * i), 0)
    return dict(r=r, act=A.todos() + W.todos() + hijos(Q), an=an, cam=((-.1, -3.3, 1.35), (.02, 0, 1.12), 59, (0, -.2, 1.2), 2.2))
def s12(t0, t1):   # a mi edad no se espera a nadie
    r = fiesta(mesa_=(0, -.6)); publico(r, [('g2', -1.25, 1.1, .1), ('g1', 1.25, 1.2, -.1)]); A = abuelo((0, .02, 0))
    def an(t): v = t - t0; q = K(v, (.1, 0), (.4, 1)); s_ = math.sin(v * 12); A.sol.location = (0, -.012 * q, -.062 * q); A.sol.rotation_euler = (.12 * q, 0, 0); A.pose(sent=1, incl=(.05, .03 * s_, 0), cab=(K(v, (0, 0), (.4, .16), (1.8, .12)), .05 * math.sin(v * 7), .06 * math.sin(v * 4)), ceja=1.25, parp=.02, mirada=(0, .12), boca=labios('a', t, .35, .088, 1.2), ma=mundo(A, (.3 + .07 * s_, -.34, 1.2)), tipoa='indice', gira=(-1.25, 0), mb=(-.24, -.34, .76))
    return dict(r=r, act=A.todos(), an=an, cam=((.08, -2.55, 1.42), (.03, 0, 1.24), 64, (0, -.28, 1.28), 1.6))
def publico(r, s_):
    for i, (n, x, y, a) in enumerate(s_): m = invitado(n, i + 1, (x, y, 0), a); baila(m, .2 + i * .33)
def s13(t0, t1):   # toco aquí…
    r = fiesta((0, -.7, .9), .75, mesa_=(0, -.6)); pq = copa(); pq.location = (-.36, -.5, .682); ta = tarjeta(-.05, -.62, .68, .08, tex=T + 'tarjeta.png'); r['near'] += hijos(ta) + hijos(pq); m = movil(T + 'carta0.png'); D = crea('abu', (.9, .1, 0)); [setattr(o, 'hide_render', True) for o in D.todos()]; H = nuevo('mano_sola', D.manos[0]['relax'].data.copy()); pon(H, D.sk); H.scale = (-1, 1, 1); BR = tubos('brazo_solo', [([(0, 0, 0), (.22, .03, -.04), (.62, .12, -.1)], .058, [.86, 1, 1.05])], D.mm, None, 5)
    def an(t):
        v = t - t0; q = K(v, (0, 0), (.62, 1), (.95, .84), (1.25, .95)); x = .5 - .42 * q; y = -.83 + .02 * q; z = 1.13 - .23 * q; m.location = (x, y, z); m.rotation_euler = (1.25, .0, .22); H.rotation_euler = MANO_D; H.location = (x + .085, y + .05, z - .05); BR.location = (x + .1, y + .05, z - .05)
    return dict(r=r, act=hijos(m) + [H, BR], an=an, punto=lambda: (-.05, -.66, .92), cam=((.05, -1.95, 1.02), (.02, -.62, .85), 62, (-.03, -.66, .85), 2.2))
def s14(t0, t1):   # …pido…
    r = fiesta((0, -.7, .95), .75, mesa_=(0, -.6)); r['near'] += hijos(tarjeta(-.3, -.36, .68, .2, tex=T + 'tarjeta.png')); m = movil(T + 'carta0.png'); m.location = (.02, -.8, .98); m.rotation_euler = (1.18, 0, -.06); r['near'] += hijos(m); D = crea('abu', (3, 9, 0)); H = nuevo('mano_sosten', D.manos[0]['relax'].data.copy()); pon(H, D.sk); H.scale = (1.1, 1.1, 1.1); H.location = (-.07, -.745, .93); H.rotation_euler = MANO_I; B2 = tubos('br2', [([(-.09, -.745, .925), (-.26, -.78, .87), (-.6, -.86, .8)], .06, [.85, 1, 1.05])], D.mm, None, 5); r['near'] += [H, B2]
    I = nuevo('mano_toca', D.manos[1]['indice'].data.copy()); pon(I, D.sk); BR = tubos('br3', [([(0, 0, 0), (.13, -.12, -.13), (.4, -.3, -.42)], .055, [.86, 1, 1.05])], D.mm, None, 5)
    def an(t):
        v = t - t0; bpy.context.view_layer.update(); p = K(v, (0, (.1, -.02)), (.24, (.05, .072)), (.42, (.05, .072)), (.66, (.0, -.118)), (.95, (.0, -.118)), (1.3, (.15, -.2))); d = .02 + .03 * (1 - max(math.exp(-((v - .32) / .07) ** 2), math.exp(-((v - .8) / .08) ** 2))); P = m.matrix_world @ Vector((p[0], p[1], d)); I.rotation_euler = APUNTA; off = APUNTA.to_matrix() @ Vector((-.0425, -.166, .002)); I.location = P - off; BR.location = I.location
    return dict(r=r, act=[I, BR], an=an, pantalla=m, cam=((0, -1.72, 1.24), (.02, -.75, .93), 62, (.02, -.8, .98), 2.8))
def s15(t0, t1):   # …y me lo traen
    r = fiesta((-.05, -.3, 1.0), mesa_=(0, -.62)); publico(r, [('g2', -1.35, 1.2, .1), ('g3', .1, 1.9, 0)]); r['near'] += hijos(tarjeta(-.3, -.72, .68, .25, tex=T + 'tarjeta.png')); A = abuelo((-.2, .0, 0)); W = crea('camar', (.62, -.02, 0)); P = plato_gambas()
    def an(t):
        v = t - t0; q = K(v, (0, 0), (.42, 1)); x = K(v, (0, 1.05), (.4, .66), (1.0, .66), (1.5, .8)); z = 1.12 - .434 * q; y = -.42 - .2 * q; s_ = K(v, (.45, 1), (.7, 0)); px = x - .56 * (1 if v < .5 else 0) ; pp = Vector((K(v, (0, .62), (.42, .1)), y, max(.683, z) + abs(rebote(v, .42, .025, 18, 9)))); P.location = pp; h = max(.72, pp.z) if v < .55 else K(v, (.55, .72), (.9, .78)); andar(W, t, x, -.02, -.45, 11, paso=t * 11 if v < .4 else 0, incl=(.08 * q, 0, 0), ceja=.8, parp=.1, boca=(.4, .085, .9), cab=(.1 * q, 0, -.2)); bpy.context.view_layer.update(); iw = W.root.matrix_world.inverted()
        W.pose(paso=t * 11 if v < .4 else 0, incl=(.08 * q, 0, 0), ceja=.8, parp=.1, boca=(.4, .085, .9), cab=(.1 * q, 0, -.2), ma=iw @ Vector((pp.x + .2, pp.y + .02, pp.z)) if v < .5 else iw @ Vector((x + .3, -.3, h)), mb=iw @ Vector((pp.x - .02 + .1, pp.y + .2, pp.z + .02)) if v < .5 else iw @ Vector((x - .2, -.36, h)), gira=(.1, 0) if v < .5 else (-1.1, 0), girb=(.1, 0) if v < .5 else (-1.1, 0))
        b = abs(math.sin(v * 9)); A.pose(sent=1, sube=.04 * b * (v > .4), incl=(-.04, .05 * math.sin(v * 9), 0), cab=(K(v, (0, -.05), (.45, .12), (1.4, .05)), 0, K(v, (0, .35), (.45, .1))), ceja=1, parp=0, boca=labios('a', t, .8, .09, 1.2) if dice('a', t) else (.3, .09, .95), ma=mundo(A, (.16 + .12 * b, -.38, .93)), mb=mundo(A, (-.16 - .12 * b, -.38, .93)), gira=(-.8, .9), girb=(-.8, .9))
    return dict(r=r, act=A.todos() + W.todos() + hijos(P), an=an, cam=((.12, -3.5, 1.42), (.08, 0, 1.08), 57, (0, -.3, 1.15), 1.9))
def s16(t0, t1):   # el coche vuela de vuelta al bar
    calle(); cc = coche(); P = cc['P']; M, D, N = crea('madre'), crea('padre'), crea('nina'); sienta(cc, M, .37); sienta(cc, D, -.37); sienta(cc, N, 0, .98, .52); ru = [o for o in P.children if o.name.startswith('rueda')]; caja((-.2, 1.6, .03), (3.2, .5, .12), mat('badén', (.85, .6, .05), .5), .05, 'baden'); L, pone = llanto(M, 7, 1.2)
    def an(t):
        v = t - t0; y = K(v, (-.6, 22), (.55, 1.8), (1.25, -5.0)) if False else 15 - 15.5 * v; salto = max(0, 1 - ((v - 1.02) / .22) ** 2) * .55; P.location = (.35 * math.sin(v * 5.5), y, salto + .025 * abs(math.sin(v * 27))); P.rotation_euler = (K(v, (.8, 0), (.92, -.17), (1.12, .1), (1.25, 0)), .05 * math.sin(v * 11), .1 * math.cos(v * 5.5)); ext(P, M, D, N, t); M.pose(sent=1, incl=(.14, 0, 0), cab=(-.08, 0, .06 * math.sin(v * 9)), triste=1, ceja=1, parp=.05, boca=labios('m', t, -.3, .09, 1.35), ma=(.15, -.4, 1.0), mb=(-.15, -.4, 1.0), tipoa='puno', tipob='puno'); pone(t)
    return dict(r=dict(near=[]), act=hijos(P) + M.todos() + D.todos() + N.todos() + L, an=an, sinhuella=True, fps=24, nitido=True, puntos=lambda: [o.matrix_world.translation * 1.0 - Vector((0, 0, .25)) for o in ru], cam=((.75, -8.6, 1.15), (0, 2, 1.55), 40, (0, -1, 1.2), 5))
def s17(t0, t1):   # la conga
    r = fiesta((.2, -.6, 1.1), 1.4, x=(-2, 2), y=(-3, 2.2)); A = abuelo((0, 0, 0)); X = [invitado(n, i + 1, (0, 0, 0)) for i, n in enumerate(('yaya', 'g3', 'g2', 'g1', 'g5', 'camar'))]; F = [A] + X
    def ruta(s_): return Vector((-.38 + .43 * s_, -1.55 + .72 * s_, 0))
    def an(t):
        v = t - t0; f = v * 2.15 * math.pi
        for i, m in enumerate(F):
            s_ = i * .66 + .95 - v * .72; p, q = ruta(s_), ruta(s_ - .15); d = q - p; a = math.atan2(d.x, -d.y); k = math.sin(f + (i % 2) * .0); andar(m, t, p.x, p.y, a, 13, paso=f * 1.0, sube=.07 * abs(math.sin(f)), incl=(.03, .16 * k, 0), cab=(-.04, -.12 * k, .1 * math.sin(v * 4 + i)), ceja=.8, parp=0 if i == 0 else .1, boca=(.4 + .45 * abs(math.sin(v * 7.6)), .088, .9), ma=(.4, -.14, 1.18 + .1 * k) if i == 0 else (.15, -.4, .92), mb=(-.4, -.14, 1.18 - .1 * k) if i == 0 else (-.15, -.4, .92), gira=(-1.1, 0) if i == 0 else (0, 0), girb=(-1.1, 0) if i == 0 else (0, 0)); m.root.location.z = 0
    return dict(r=r, act=sum([m.todos() for m in F], []), an=an, andan=True, cam=((.55, -4.9, 1.7), (.1, 0, .98), 47, (0, -1.1, 1.1), 2.8))
def s18(t0, t1):   # irrumpen llorando
    r = fiesta((1.95, 2.4, 1.2), 1.0, x=(.3, 3), y=(-3, 3)); P = r['puerta']; foco('calle', (2.6, 1.0, 2.1), (1.95, 3.4, 1.0), 110, (1, .85, .7)); M, D, N = crea('madre'), crea('padre'), crea('nina'); L, pone = llanto(M, 9, 1.1)
    def an(t):
        v = t - t0; P.rotation_euler = (0, 0, -K(v, (.0, 1.95), (.1, 2.3)) - rebote(v, .1, .1)); y = K(v, (0, 2.6), (.4, 2.35), (1.3, 2.2), (2.2, 2.05)); mv = v < .45; s_ = math.sin(v * 9)
        andar(M, t, 1.95, y, 0, 13, paso=t * 13 if mv else 0, incl=(.08, .04 * s_, 0), cab=(-.12, .06 * s_, 0), triste=1, ceja=1, parp=K(v, (0, .0), (.9, .3)), pinf=.5, boca=labios('m', t, -.5, .09, 1.35), ma=K(v, (.1, (.42, -.25, 1.05)), (.85, (.42, -.25, 1.05)), (1.1, (.09, -.33, .95))), mb=K(v, (.1, (-.42, -.25, 1.05)), (.85, (-.42, -.25, 1.05)), (1.1, (-.07, -.33, .93))), gira=(-1.2, 0) if v < .95 else (-1.0, 1.2), girb=(-1.2, 0) if v < .95 else (-1.0, 1.2)); pone(t)
        andar(D, t, 1.43, y + .5, .1, 12, paso=t * 12 if mv else 0, triste=.9, ceja=.9, parp=.05, cab=(0, .05 * s_, .1), boca=(.5, .075, -.6), ma=(.3, -.25, 1.12), mb=(-.3, -.25, 1.12), gira=(-1.2, 0), girb=(-1.2, 0)); andar(N, t, 2.42, y + .28, -.12, 12, paso=t * 12 if mv else 0, ceja=-.1, parp=.42, cab=(-.05, 0, .1), boca=(0, .06, -.15), ma=(.26, -.08, .5), mb=(-.26, -.08, .5))
    return dict(r=r, act=M.todos() + D.todos() + N.todos() + hijos(P) + L, an=an, andan=True, cam=((2.02, -1.35, 1.42), (1.95, 2.6, 1.02), 54, (1.95, 2.1, 1.2), 2.0))
def s19(t0, t1):   # música cortada: ¿ya estáis aquí?
    r = fiesta(); A = abuelo((0, 0, 0), sol=False); g = gamba(None, 1.5); X = [invitado('yaya', 1, (-.72, .85, 0)), invitado('g3', 2, (.72, .9, 0)), invitado('g2', 3, (.02, 1.6, 0))]; c = copa()
    def an(t):
        v = t - t0; for_ = K(v, (0, 1), (.3, 1), (.42, 0)); q = K(v, (.25, 0), (.45, 1)); A.pose(incl=(0, K(v, (0, .1), (.15, 0)), 0), cab=(.0, K(v, (0, .12), (.2, 0)), .03), ceja=K(v, (0, .9), (.2, .3), (.5, -.15), (1.3, .5)), parp=parpadeo(t, K(v, (.2, -.05), (.5, .34)), 1.1, .2), mirada=(0, K(v, (0, -.05), (.5, 0))), boca=labios('a', t, -.25, .075, 1.0) if v > .42 else (.18, .06, 0), ma=mundo(A, K(v, (0, (.1, -.34, 1.1)), (.25, (.1, -.34, 1.1)), (.5, (.3, -.33, 1.0)))), tipoa='puno', gira=(-.9, 0), mb=mundo(A, (-.33, -.27, .98)), tipob='puno', girb=(-.7, 0)); bpy.context.view_layer.update(); p = K(v, (0, (.02, -.37, 1.19)), (.25, (.02, -.37, 1.19)), (.5, (.3, -.37, 1.12))); g.location = p; g.rotation_euler = (0, K(v, (.25, -1.2), (.5, 0)), .3); c.location = (-.335, -.34, .92)
        for i, m in enumerate(X): m.pose(incl=(0, (.1, -.12, .08)[i], 0), cab=(0, 0, (.25, -.25, 0)[i]), ceja=1, parp=parpadeo(t, -.02, 1.3, i * .4), mirada=((.1, -.1, 0)[i], 0), boca=(.25, .06, -.1), ma=((.36, -.2, 1.15), (.2, -.3, .8), (.3, -.2, 1.2))[i], mb=((-.2, -.3, .8), (-.36, -.2, 1.1), (-.3, -.2, 1.2))[i], gira=(-1, 0), girb=(-1, 0))
    return dict(r=r, act=A.todos() + hijos(g) + hijos(c) + sum([m.todos() for m in X], []), an=an, cam=((0, -3.1, 1.3), (0, 0, 1.1), 60, (0, -.25, 1.2), 1.7))
def s20(t0, t1):   # ¿no nos has echado de menos?
    r = fiesta((0, -.2, 1.2)); M = crea('madre'); N = crea('nina', (.62, .35, 0), -.2); L, pone = llanto(M, 7, .55)
    def an(t): v = t - t0; s_ = math.sin(v * 5); M.pose(incl=(.04, .03 * s_, 0), cab=(-.06, .09 + .03 * s_, 0), triste=1, ceja=1, parp=parpadeo(t, .12, 1.4), pinf=.55, mirada=(0, .08), boca=labios('m', t, .1, .08, 1.1), ma=(.075, -.34, .92), mb=(-.06, -.34, .9), gira=(-1.0, 1.2), girb=(-1.0, 1.2)); pone(t, .75); N.pose(cab=(-.12, 0, .35), ceja=.1, parp=.42, mirada=(.25, .1), boca=(0, .06, -.2))
    return dict(r=r, act=M.todos() + N.todos() + L, an=an, cam=((-.05, -2.75, 1.36), (.04, 0, 1.16), 62, (0, -.25, 1.2), 1.6))
def s21(t0, t1):   # ¿a quién?
    r = fiesta(); publico(r, [('yaya', -.95, 1.1, .1), ('g3', .95, 1.2, -.1)]); A = abuelo((0, 0, 0), sol=False); g = gamba(None, 1.5)
    def an(t): v = t - t0; m_ = v < .15 or v > .85; A.pose(incl=(0, 0, 0), cab=(.02, K(v, (0, 0), (.35, .16)), -.05), ceja=K(v, (0, 0), (.3, 1.1)), parp=parpadeo(t, .16, 1.3, .3), mirada=(K(v, (0, 0), (.8, 0), (.95, .25)), 0), boca=labios('a', t, -.1, .075, 1.0) if not m_ else (0, .06 + .012 * math.sin(v * 30), .1), sube=K(v, (.1, 0), (.3, .02)), ma=mundo(A, K(v, (.05, (.28, -.3, .9)), (.3, (.38, -.26, 1.08)))), mb=mundo(A, K(v, (.05, (-.28, -.3, .9)), (.3, (-.38, -.26, 1.08)))), gira=(-.6, .9), girb=(-.6, .9), tipoa='relax'); g.location = (0, 40, 0)
    return dict(r=r, act=A.todos() + hijos(g), an=an, cam=((.05, -2.6, 1.32), (0, 0, 1.2), 62, (0, -.28, 1.25), 1.6))
class Papel:
    """La cuenta: papel que cuelga de la mano, llega al suelo y se desenrolla hacia la cámara."""
    def __init__(s, w=.5, n=90):
        s.w, s.n, s.H = w, n, w * 2800 / 640; me = bpy.data.meshes.new('cuenta'); me.from_pydata([(0, 0, 0)] * (2 * (n + 1)), [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]); uv = me.uv_layers.new(name='UVMap')
        for i in range(n):
            for j, (a, b) in enumerate(((0, i), (0, i + 1), (1, i + 1), (1, i))): uv.data[i * 4 + j].uv = (a, 1 - b / n)
        s.o = nuevo('cuenta', me); pon(s.o, mat('cuenta', img=T + 'cuenta.png', r=.75)); s.rollo = pon(torno([(0, -w / 2), (.05, -w / 2), (.05, w / 2), (0, w / 2)], mat('papel', (.93, .9, .82), .8), seg=28), None)
    def pone(s, x, y, z, L, t=0, caida=.035):
        """(x,y,z)=borde de arriba; L=metros desenrollados."""
        me = s.o.data; za = z - .06; P = []; R_ = .12; L = min(L, s.H); rec = max(.0, z - R_)
        for i in range(s.n + 1):
            u = min(i / s.n * s.H, L)
            if u < rec: p = (y - caida * math.sin(min(1, u / max(.01, rec)) * 3.1) - .01 * math.sin(u * 9 - t * 7) * min(1, u * 3), z - u)
            elif u < rec + R_ * math.pi / 2: a = (u - rec) / R_; p = (y - R_ + R_ * math.cos(a), R_ - R_ * math.sin(a) + .004)
            else: q = u - rec - R_ * math.pi / 2; p = (y - R_ - q, .004 + .01 * abs(math.sin(q * 5)))
            P.append(p)
        co = []
        for (yy, zz) in P: co += [x - s.w / 2, yy, zz, x + s.w / 2, yy, zz]
        me.vertices.foreach_set('co', co); me.update(); r = .05 * math.sqrt(max(.02, 1 - L / s.H)) / 1; e = r / .05; s.rollo.scale = (e, e, 1); s.rollo.rotation_euler = (0, math.pi / 2, 0); s.rollo.location = (x, P[-1][0] - r * (0 if L < rec else .2), P[-1][1] + r); s.rollo.hide_render = L >= s.H - .01; s.rollo.rotation_euler = (0, math.pi / 2, 0)
def s22(t0, t1):   # pues ya que habéis venido…
    r = fiesta(); publico(r, [('yaya', -1.0, 1.1, .1), ('g3', 1.0, 1.2, -.1)]); A = abuelo((0, 0, 0), sol=False); B_ = Papel(.44)
    def an(t):
        v = t - t0; q = K(v, (.35, 0), (.75, 1)); h = .5 + .36 * q; L = K(v, (.3, .2), (1.1, .5), (1.65, .72)); A.pose(sent=0, incl=(.02, .03 * math.sin(v * 5), 0), cab=(-.02, .07 * math.sin(v * 4), .08 * math.sin(v * 3)), ceja=K(v, (0, .3), (.8, 1.0)), parp=parpadeo(t, .2, 1.6), boca=labios('a', t, .55, .085, 1.1), ma=mundo(A, (.17, -.4, h)), mb=mundo(A, (-.17, -.4, h)), tipoa='puno', tipob='puno', gira=(-.5, 0), girb=(-.5, 0)); B_.pone(0, -.47, h + .02, L, t)
    return dict(r=r, act=A.todos() + [B_.o, B_.rollo], an=an, cam=((0, -3.1, 1.25), (0, 0, 1.0), 57, (0, -.35, 1.1), 1.8))
def s23(t0, t1):   # …pagad. Que somos catorce
    r = fiesta((0, -.4, 1.2), 1.6, x=(-2, 2), y=(-3.5, 2.2)); A = abuelo((0, .1, 0), sol=False); B_ = Papel(.58); N_ = [('yaya', -.72, .75), ('padre', .72, .8), ('g2', -1.2, 1.35), ('g1', 1.2, 1.4), ('g3', -.45, 1.6), ('g4', .42, 1.65), ('g5', 0, 2.2), ('camar', -1.05, 2.3), ('g4', 1.05, 2.35), ('g5', -1.62, 1.95), ('g1', 1.64, 1.95), ('g2', -.52, 2.5), ('g3', .52, 2.55)]; X = [invitado(n, i + 1, (x, y, 0)) for i, (n, x, y) in enumerate(N_)]; cs = [copa() for _ in X[:6]]; [setattr(o, 'visible_glossy', False) for o in bpy.data.objects if o.type == 'LIGHT']
    def an(t):
        v = t - t0; q = K(v, (0, 0), (.16, 1)); L = K(v, (0, 1.1), (.12, 1.15), (.95, B_.H)); A.pose(sube=0, incl=(-.03, .03 * math.sin(v * 6), 0), cab=(-.05, .06 * math.sin(v * 5), 0), ceja=1, parp=parpadeo(t, .12, 1.7), boca=labios('a', t, .75, .09, 1.2) if dice('a', t) else (.2, .09, .95), ma=mundo(A, (.24, -.42, .84)), mb=mundo(A, (-.24, -.42, .84)), tipoa='puno', tipob='puno', gira=(-.5, 0), girb=(-.5, 0)); B_.pone(0, -.41, .87, L, t)
        for i, m in enumerate(X):
            u = v - .95 - i * .05; k = ease(u / .18); b = abs(math.sin(v * 7 + i)); h = .85 + .5 * k + .05 * b * k; m.pose(sube=.09 * b * k + rebote(u, 0, .08, 14, 6), cab=(0, 0, .1 * math.sin(v * 4 + i)), ceja=.8, parp=parpadeo(t, .08, 2, i * .5), boca=(.55 * k * (.5 + .5 * b), .085, .85), ma=(.32, -.2, h), mb=(-.26, -.2, .7), tipoa='puno', gira=(-1, 0)); bpy.context.view_layer.update()
            if i < 6: cs[i].location = m.root.matrix_world @ Vector((.32, -.28, h - .06))
    return dict(r=r, act=A.todos() + [B_.o, B_.rollo] + sum([m.todos() for m in X], []) + sum([hijos(c) for c in cs], []), an=an, andan=True, cam=((0, -6.5, 3.25), (0, -.75, .72), 54, (0, -.5, .9), 3.4))
def s24(t0, t1):   # ¡feliz año!
    r = fiesta((0, -.3, 1.2), 1.4, x=(-2, 2), y=(-3, 2.2)); A = abuelo((-.02, -.45, 0), sol=True); M = invitado('madre', 2, (.82, -.1, 0), -.2); N = invitado('nina', 4, (-.72, -.45, 0), .15); X = [invitado(n, i, (x, y, 0)) for i, (n, x, y) in enumerate((('padre', -.95, .55), ('yaya', .02, .7), ('g1', 1.05, .9), ('g3', -.45, 1.35), ('g2', .55, 1.4)))]; cs = [copa() for _ in range(3)]
    def an(t):
        v = t - t0; f = v * 2.4 * math.pi; b = abs(math.sin(f)); ar = K(v, (0, 1.0), (.2, 1.4))
        for i, m in enumerate([A, M, N] + X): baila(m, v + .1, .02 * i, 1.7 if i < 3 else 1.3, ma=(.4, -.06, ar + .06 * b), mb=(-.4, -.06, ar + .06 * b), tipoa='puno' if i < 2 or i == 4 else 'relax', boca=labios('t', t, .8, .09, 1.3) if dice('t', t) else (.4, .09, .95), cab=(-.12, .1 * math.sin(f), .08 * math.sin(v * 5 + i)))
        bpy.context.view_layer.update()
        for c, m in zip(cs, (A, M, X[1])): c.location = m.root.matrix_world @ (m.manos[0]['puno'].matrix_basis.translation + Vector((0, -.07, -.04))); c.rotation_euler = (.15 * math.sin(f), .2 * math.sin(f + 1), 0)
    return dict(r=r, act=sum([m.todos() for m in [A, M, N] + X], []) + sum([hijos(c) for c in cs], []), an=an, andan=True, cam=((0, -4.7, 1.5), (.04, 0, 1.08), 44, (0, -.35, 1.2), 2.4))
def vuelta(cam):
    def f(t0, t1):
        cc = coche(); luz_coche(); M = crea('madre'); A = abuelo((0, 0, 0), sol=False, gorr=False); G_ = gorro(A, (.9, .1, .15), (.98, .85, .3), .3); G_.scale = (.62,) * 3; N = crea('nina'); G_ = gorro(N, *SACA[3]); G_.scale = (.8,) * 3; [setattr(o, 'scale', (1, 1, .62)) or setattr(o, 'location', (o.location.x, o.location.y, .82)) for o in hijos(cc['P']) if o.name.startswith('resp') and not o.name.startswith('resp_t') and o.location.x < 0]; sienta(cc, M, .37); sienta(cc, A, -.38, .98, .29); sienta(cc, N, .02, 1.02, .5); g = gamba(None, 1.4)
        def an(t):
            v = t - 38.9; w = t - 41.35; s_ = math.sin(v * 3.5); M.pose(sent=1, sube=.01 * math.sin(v * 14), incl=(K(w, (.55, 0), (.8, .02), (.95, .13)), .04 * s_, 0), cab=(K(w, (0, -.03), (.5, 0)), .07 * s_ * (w < 0), K(w, (0, 0), (.28, .75), (.55, .75), (.72, 0))), ceja=K(w, (-.3, .5), (.0, .8), (.4, .3), (.6, 1.4)), triste=K(w, (.3, 0), (.6, .5)), parp=K(w, (-1, .3), (0, .1), (.35, .15), (.6, -.15)) if w > -1 else parpadeo(t, .3), mirada=(K(w, (0, 0), (.22, .35), (.55, .35), (.72, 0)), 0), boca=(K(w, (-.05, .15), (.2, .0), (.55, .05), (.75, .75)), .085, K(w, (0, .9), (.35, .6), (.6, -.3))), ma=(.15, -.4, 1.0), mb=(-.15, -.4, 1.0), tipoa='puno', tipob='puno')
            q = K(v, (1.05, 0), (1.35, 1)); A.pose(sent=1, incl=(.02 + .1 * q, .03 * s_, 0), cab=(-.02, K(v, (0, -.08), (1, .05), (1.4, .1)), K(v, (0, .1), (1.1, 0), (1.4, -.35))), ceja=K(v, (0, .3), (.5, .8), (1.4, 1.0)), parp=parpadeo(t, .15, 1.9), mirada=(-.2 * q, 0), boca=labios('a', t, .3, .08, 1.1) if dice('a', t) else (0, .08, .6), ma=mundo(A, (.3, -.33, 1.0)), tipoa='puno', gira=(-.8, 0), mb=K(v, (1.0, (-.2, -.3, .75)), (1.3, (-.28, -.42, 1.0))), tipob='indice', girb=(-.3, 0)); bpy.context.view_layer.update(); g.location = A.root.matrix_world @ Vector((.315, -.4, 1.12)); g.rotation_euler = (0, .1 * s_, .3); N.pose(sent=1, incl=(0, .1, 0), cab=(.15, .22, 0), parp=.95, boca=(0, .06, .5), ma=(.1, -.3, .74), mb=(-.1, -.3, .74))
        return tc(cam, M.todos() + A.todos() + N.todos() + hijos(g), an, cc)
    return f
s25 = vuelta(((0, -4.3, 1.62), (0, 0, 1.52), 57, (0, .2, 1.5), 3.2)); s26 = vuelta(((.17, -3.0, 1.55), (.3, 0, 1.44), 66, (.33, -.3, 1.45), 1.8))
TOMAS = dict(s01=(0, 2.05, s01), s02=(2.05, 3.23, s02), s03=(3.23, 4.4, s03), s04=(4.4, 6.6, s04), s05=(6.6, 7.8, s05), s06=(7.8, 9.05, s06), s07=(9.05, 10.3, s07), s08=(10.3, 12.65, s08), s09=(12.65, 14.35, s09), s10=(14.35, 16.35, s10), s11=(16.35, 17.77, s11), s12=(17.77, 19.7, s12), s13=(19.7, 20.95, s13), s14=(20.95, 22.3, s14), s15=(22.3, 23.85, s15), s16=(23.85, 25.1, s16), s17=(25.1, 26.45, s17), s18=(26.45, 28.65, s18), s19=(28.65, 30.27, s19), s20=(30.27, 32.05, s20), s21=(32.05, 33.2, s21), s22=(33.2, 34.95, s22), s23=(34.95, 37.25, s23), s24=(37.25, 38.9, s24), s25=(38.9, 41.35, s25), s26=(41.35, 42.4, s26))
if __name__ == '__main__': principal(TOMAS)
