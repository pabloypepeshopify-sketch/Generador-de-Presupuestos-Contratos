"""Piezas de «Si yo tuviera un bar»: la maqueta sobre la mesa de trabajo, las manos gigantes, la comida y la cebolla."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from noche3 import *; import comun as C
from noche3 import P_
V3 = Vector
GENTE.update(
 sonador=P_('clara', 'rizos', (.13, .055, .02), (.86, .46, .04), punto=True, gafas=(.02, .02, .025), nariz=1.0, iris=(.1, .22, .12), cej=1.1),
 clienta=P_('media', 'melena', (.42, .1, .03), (.05, .38, .4), punto=True, nariz=.78, cej=.85, iris=(.1, .22, .08), pend=(.95, .75, .3), labios=(.65, .14, .14)),
 chef=P_('media', 'calvo', NG, (.9, .9, .92), delantal=(.85, .83, .8), bigote=NG, nariz=1.25, barriga=.04, cej=1.2),
 barra=P_('oscura', 'corto', NG, (.9, .9, .9), delantal=(.04, .2, .3), barba=NG, nariz=1.05),
 mozo=P_('media', 'corto', (.02, .015, .02), (.92, .92, .93), delantal=(.62, .03, .08), nariz=.95, cej=.95),
 chaval=P_('clara', 'corto', (.5, .27, .08), (.85, .2, .12), nariz=.9, iris=(.1, .22, .4), cej=.9),
 listo=P_('media', 'rizos', NG, (.95, .62, .05), nariz=1.0, cej=1.1), lista=P_('clara', 'coletas', RU, (.75, .12, .35), nariz=.75, cej=.85),
 abuela=dict(tono='clara', viejo=1, pelo='mono', cpelo=(.72, .7, .72), ropa=(.42, .16, .42), punto=True, camisa=((.85, .8, .75), .1), pantalon=(.1, .08, .12), barriga=.03, gafas=(.5, .06, .08), pend=(.9, .7, .3), cejas=(.6, .58, .58), nariz=.9, cej=.7),
 pijama=P_('clara', 'calvo', CA, (.45, .6, .85), nariz=1.1, cej=1.1, pantalon=(.45, .6, .85)))

# ---------------------------------------------------------------- materiales
def damero(n='damero', c1=(.86, .78, .64), c2=(.5, .13, .07), esc=3.0):
    if n in MATS_(): return MATS_()[n]
    M = mat(n, c1, .22, coat=.5, var=0); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.pi / 4); mp.inputs['Location'].default_value = (.013, .017, .5); ck = N.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = esc; ck.inputs['Color1'].default_value = (*c1, 1); ck.inputs['Color2'].default_value = (*c2, 1)
    z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 9; z.inputs['Detail'].default_value = 6; mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .82; mr.inputs[4].default_value = 1.12; hs = N.new('ShaderNodeHueSaturation'); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], ck.inputs['Vector']); L.new(tc.outputs['Object'], z.inputs['Vector']); L.new(z.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs['Value']); L.new(ck.outputs[0], hs.inputs['Color']); L.new(hs.outputs[0], b.inputs['Base Color']); return M
def MATS_(): return MU.MATS
def baldosa(n, c1, c2, junta=(.62, .58, .5), w_=.2, h_=.1, vert=True):
    if n in MATS_(): return MATS_()[n]
    M = mat(n, c1, .14, coat=.6, var=0); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); L.new(tc.outputs['Object'], mp.inputs[0]); bk = N.new('ShaderNodeTexBrick')
    for k, v in (('Scale', 1), ('Brick Width', w_), ('Row Height', h_), ('Mortar Size', .005), ('Mortar Smooth', .4), ('Color1', (*c1, 1)), ('Color2', (*c2, 1)), ('Mortar', (*junta, 1))): bk.inputs[k].default_value = v
    L.new(mp.outputs[0], bk.inputs['Vector']); L.new(bk.outputs[0], b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.invert = True; bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .005; L.new(bk.outputs[1], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return M
def tapete():   # la alfombrilla verde de corte, con cuadrícula: dice «maqueta» de un vistazo
    M = mat('tapete', (.03, .2, .15), .6, var=0); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); ant = None
    for paso, gr in ((.5, .012), (2.5, .035)):
        bk = N.new('ShaderNodeTexBrick'); bk.offset = 0
        for k, v in (('Scale', 1), ('Brick Width', paso), ('Row Height', paso), ('Mortar Size', gr), ('Mortar Smooth', .1), ('Color1', (.025, .17, .13, 1)), ('Color2', (.025, .17, .13, 1)), ('Mortar', (.32, .55, .42, 1))): bk.inputs[k].default_value = v
        L.new(tc.outputs['Object'], bk.inputs['Vector'])
        if ant is None: ant = bk
        else: mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(bk.outputs[1], mx.inputs[0]); L.new(ant.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.45, .68, .52, 1); L.new(mx.outputs[2], b.inputs['Base Color'])
    return M

# ---------------------------------------------------------------- la maqueta
MX, MY0, MY1, MZ = 2.5, -2.0, 1.75, 1.62   # medio ancho, frente, fondo y alto de las paredes
MESAS = [(-1.55, .02), (.08, -.1), (1.62, .02), (-1.5, -1.32), (.1, -1.42), (1.6, -1.3)]
def maqueta(mesas=(0, 1, 2, 3, 4, 5), sillas=True, noche=0, taller=True, cartel=True, fuera=lambda x, y: False):
    """El bar en miniatura (a escala de los muñecos) encima de la mesa del taller."""
    r = {}; cy = (MY0 + MY1) / 2; dy = MY1 - MY0; bl = mat('canto_m', (.9, .85, .74), .6, bump=.2); pa = mat('pared_m', (.93, .66, .34), .8, bump=.45, esc=26, var=.05); az = baldosa('azul_m', (.012, .13, .19), (.03, .23, .3))
    caja((0, cy, -.14), (2 * MX + .26, dy + .26, .26), madera('base_m', (.6, .36, .16), (.38, .2, .08), .4, 0, .7), .025, 'base'); caja((0, cy, -.01), (2 * MX, dy, .02), damero(), 0, 'suelo_m')
    caja((0, MY1 + .05, MZ / 2), (2 * MX + .2, .1, MZ), pa, 0, 'pared_mf'); caja((-MX - .05, cy, MZ / 2), (.1, dy, MZ), pa, 0, 'pared_mi'); caja((MX + .05, cy + .9, MZ / 2), (.1, dy - 1.8, MZ), pa, 0, 'pared_md')
    caja((0, MY1 + .05, MZ + .02), (2 * MX + .24, .14, .05), bl, .01, 'canto_m1'); caja((-MX - .05, cy, MZ + .02), (.14, dy + .02, .05), bl, .01, 'canto_m2'); caja((MX + .05, cy + .9, MZ + .02), (.14, dy - 1.8, .05), bl, .01, 'canto_m3')
    caja((0, MY1 - .012, .42), (2 * MX, .024, .84), az, 0, 'zoc1'); caja((0, MY1 - .02, .86), (2 * MX, .05, .045), NOGAL(0), .008, 'moldura'); q = caja((-MX + .012, cy, .42), (dy, .024, .84), az, 0, 'zoc2', (0, 0, math.pi / 2)); caja((-MX + .02, cy, .86), (.05, dy, .045), NOGAL(1), .008, 'moldura2'); caja((MX - .012, cy + .9, .42), (dy - 1.8, .024, .84), az, 0, 'zoc3', (0, 0, math.pi / 2))
    # barra
    BX = r['barra'] = -.75; caja((BX, 1.0, .43), (3.0, .36, .86), baldosa('blanca_m', (.88, .85, .78), (.8, .76, .68), (.45, .4, .33), .16, .08), 0, 'frente_m'); caja((BX, .97, .885), (3.12, .5, .05), madera('barra', (.3, .13, .055), (.12, .045, .02), .24, 0, 1, .7), .014, 'tapa_m'); tubos('repo_m', [([(BX - 1.45, .74, .16), (BX, .74, .16), (BX + 1.45, .74, .16)], .015, [1] * 3)], mat('laton', (.75, .5, .2), .25, metal=1))
    cols = [(.05, .22, .08), (.45, .16, .03), (.55, .4, .1), (.4, .02, .03), (.08, .2, .35), (.7, .68, .6), (.1, .3, .2)]; rg = random.Random(8); luz = mat('tira', (1, .55, .2), emi=9, var=0)
    for z in (.98, 1.33):
        caja((BX, MY1 - .11, z), (2.8, .2, .03), NOGAL(0), .005, 'estante_m'); caja((BX, MY1 - .02, z + .025), (2.7, .01, .01), luz, 0, 'tira'); x = BX - 1.3
        while x < BX + 1.3: botella(x, MY1 - .11, z + .016, rg.choice(cols), rg.uniform(.62, .85)); x += rg.uniform(.1, .15)
    la = mat('laton', (.75, .5, .2), .25, metal=1); torno([(0, 0), (.055, 0), (.045, .02), (.026, .05), (.026, .27), (.04, .3), (.04, .34), (0, .36)], la, (BX + .35, 1.0, .91), n='grifo_t'); tubos('grifo_c', [([(BX + .35, .97, 1.2), (BX + .35, .87, 1.21), (BX + .35, .85, 1.14)], .011, [1] * 3)], la)
    # puerta
    ma = madera('puerta', (.1, .2, .14), (.05, .11, .075), .35, 2); PX = 1.75; [caja(c, d, ma, .01, 'puerta_m') for c, d in (((PX, MY1 - .03, .28), (.8, .05, .5)), ((PX - .37, MY1 - .03, .68), (.08, .06, 1.36)), ((PX + .37, MY1 - .03, .68), (.08, .06, 1.36)), ((PX, MY1 - .03, 1.33), (.8, .06, .09)))]; plano((PX, MY1 - .035, .92), .66, .74, mat('cristal_m', (.05, .09, .2), .08, coat=1, emi=.25, var=0), n='cristal_m')
    # guirnalda de bombillas
    bo = mat('bombilla_m', (1, .62, .28), emi=20 if not noche else 12, var=0); pts = [(-MX + 5 * i / 24, MY1 - .06, MZ - .06 - .09 * math.sin(i / 24 * math.pi * 4) ** 2) for i in range(25)]; tubos('cable_m', [(pts, .008, [1] * 25)], mat('hierro', (.02, .02, .022), .42)); [pon(esfera((x, y - .01, z - .04), .032, 14), bo) for x, y, z in pts[1::2]]
    # mesas y sillas
    r['mesas'] = {}; r['sillas'] = {}
    for i in mesas: x, y = MESAS[i]; r['mesas'][i] = mesa(x, y, r=.36); r['sillas'][i] = [silla(x + s_ * .52, y + .06, -s_ * (math.pi / 2 + .2)) for s_ in (-1, 1) if sillas and not fuera(x + s_ * .52, y)]
    if cartel: P = vacio('cartel_m', (-1.42, MY0 - .3, -.25)); P.rotation_euler = (-.16, 0, .06); letrero('mibar', (0, 0, .24), 1.6, .47, gr=.05, padre=P)
    # mesa de trabajo
    if taller:
        caja((0, 0, -.42), (26, 17, .2), madera('tablero', (.42, .22, .1), (.24, .11, .045), .42, 0, .22, .25, 1.6), 0, 'tablero_t'); caja((0, -.6, -.3), (8.6, 7.4, .05), tapete(), .02, 'tapete')
        am, ro, rs = mat('lapiz', (.95, .6, .04), .35, coat=.5), mat('lapiz2', (.75, .06, .05), .35, coat=.5), mat('punta', (.85, .62, .4), .7)
        def lapiz(x, y, a, m, l=3.2): P = vacio('lapiz', (x, y, -.15)); P.rotation_euler = (0, math.pi / 2, a); torno([(0, 0), (.12, 0), (.12, l), (.035, l + .33), (0, l + .33)], m, padre=P, seg=6, n='lapiz'); torno([(.121, l), (.036, l + .33), (0, l + .34)], rs, padre=P, seg=16, n='punta'); torno([(.04, l + .3), (0, l + .42)], mat('mina', (.03, .03, .03), .5), padre=P, seg=12, n='mina'); torno([(0, -.2), (.115, -.2), (.121, 0), (0, 0)], mat('goma_l', (.85, .35, .35), .7), padre=P, seg=16, n='goma')
        lapiz(-3.9, -3.3, .5, am); lapiz(-3.5, -3.75, .32, ro, 2.6); caja((3.5, -3.3, -.25), (.5, 2.6, .05), mat('regla', (.9, .75, .35), .4, coat=.4), .01, 'regla', (0, 0, -.5)); [caja((3.5 + math.sin(-.5) * -d + .17 * math.cos(-.5), -3.3 + math.cos(.5) * d + .17 * math.sin(-.5), -.222), (.12, .015, .004), mat('raya_r', (.05, .05, .05), .6), 0, 'raya_r', (0, 0, -.5)) for d in [-1.2 + .15 * i for i in range(17)]]
        torno([(0, 0), (.42, 0), (.44, .03), (.44, .75), (.4, .75), (.4, .5), (0, .5)], mat('bote', (.85, .83, .8), .25, metal=.6), (3.35, .5, -.3), n='bote'); torno([(0, .52), (.4, .52)], mat('pintura_b', (.02, .3, .38), .12, coat=1), (3.35, .5, -.3), n='pint')
        caja((0, 9, 4), (30, .2, 14), mat('pared_t', (.05, .085, .13), .9, var=.12), 0, 'pared_t'); caja((-3.5, 8.6, 5.2), (7, 1.0, .16), NOGAL(0), .02, 'balda'); caja((4.6, 8.6, 3.6), (6, 1.0, .16), NOGAL(0), .02, 'balda'); rg = random.Random(3)
        for x0, x1, z in ((-6.8, -.4, 5.28), (1.8, 7.4, 3.68)):
            x = x0
            while x < x1: w_ = rg.uniform(.25, .7); h_ = rg.uniform(.6, 1.7); caja((x + w_ / 2, 8.5, z + h_ / 2), (w_ * .92, .6, h_), mat('trasto%d' % rg.randrange(7), [(.7, .12, .08), (.9, .55, .1), (.06, .32, .36), (.85, .8, .68), (.25, .12, .3), (.12, .3, .14), (.5, .28, .12)][rg.randrange(7)], .6), .03, 'trasto'); x += w_
        [pon(esfera((rg.uniform(-7, 7), 8.0, rg.uniform(1.0, 9)), rg.uniform(.06, .12), 12), mat('bok_t', (1, .6, .25), emi=14, var=0)) for _ in range(16)]
        k = .18 if noche else 1
        foco('flexo', (-4.6, -3.2, 7.6), (0, 0, .4), 1150 * k + 60, (1, .8, .58), 1.3); foco('rell_t', (5.5, -5, 4), (0, .5, 1.4), 330 * k, (.6, .75, 1), 3.0); foco('contra_t', (3.0, 6.8, 6.4), (0, 1.8, 2.2), 700 * k, (1, .62, .32), 1.6)
        if noche: foco('luna', (4, -4, 5), (0, 0, .5), 170, (.35, .5, 1), 2.5)
    w = bpy.data.worlds.new('m'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*((.05, .07, .16) if noche else (.2, .17, .15)), 1); b.inputs[1].default_value = .5 if noche else .7
    r['near'] = []; return r
def luz_dentro(f, esc=1.0, e=1.0, calida=True):   # luces de retrato dentro de la maqueta
    f = V3(f)
    for n, off, sz, en, c in (('Lp', (-1.5, -2.0, 1.6), 1.1, 95, (1, .86, .7)), ('Lr', (1.9, -1.8, .5), 2.0, 34, (1, .82, .7) if calida else (.5, .65, 1)), ('Lc', (1.1, 1.3, 1.5), .7, 85, (1, .72, .42) if calida else (.4, .55, 1))): foco(n, tuple(f + V3(off) * esc), tuple(f), en * e * esc ** 2, c, sz * esc)
GIG = 4.2
def gigante(x=0, y=3.05, z=-1.62):
    G = crea('sonador', (x, y, z)); G.root.scale = (GIG,) * 3; G.esc = GIG; G.largo = 1.15; return G
def dg(G, p): return tuple(G.root.matrix_world.inverted() @ V3(p)) if bpy.context.view_layer.update() is None else None   # punto del mundo → coordenadas del gigante

# ---------------------------------------------------------------- mano gigante de cerca
def dedo(base, largos, angs, r0, r1, giro=0):
    """Falanges encadenadas: angs = cuánto dobla cada una hacia la palma."""
    P = []; p = V3(base); a = 0; n = len(largos)
    for i, (l, q) in enumerate(zip(largos, angs)):
        a += q; d = V3((math.sin(giro) * math.cos(a), -math.cos(a) * math.cos(giro), -math.sin(a))); f = p + d * l; ra = r0 + (r1 - r0) * i / n; rb = r0 + (r1 - r0) * (i + 1) / n; P += capsula(p, f, ra, rb, 8); P.append(esfera(tuple(f), rb * 1.04, 16)); p = f
    return P, p, d, a
MANOS = {'sujeta': ([(.2, .35, .25), (.22, .35, .25), (.22, .35, .25), (.25, .35, .25)], (-.088, -.105, -.062)),   # doblez de índice, corazón, anular y meñique; punta del pulgar
 'pinza': ([(.35, .55, .45), (.75, 1.1, .7), (.95, 1.2, .8), (1.05, 1.2, .8)], (-.052, -.148, -.092)), 'suelta': ([(.05, .2, .15), (.35, .5, .3), (.45, .6, .4), (.5, .6, .4)], (-.098, -.1, -.05)),
 'toba': ([(.5, 1.45, 1.2), (.2, .3, .2), (.3, .4, .3), (.45, .5, .3)], (-.05, -.1, -.082)), 'tobazo': ([(-.12, .05, .05), (.2, .3, .2), (.3, .4, .3), (.45, .5, .3)], (-.075, -.115, -.06)), 'indice': ([(0, .1, .08), (1.2, 1.5, .9), (1.25, 1.5, .9), (1.3, 1.5, .9)], (-.02, -.09, -.055)),
 'agarra': ([(.55, .8, .5), (.6, .8, .5), (.65, .8, .5), (.7, .8, .5)], (-.052, -.12, -.1))}
class Manaza:
    """Mano de cerca, con uñas, puño de lana y manga; una malla por postura."""
    def __init__(s, posturas, sk=None, ropa=(.86, .46, .04), x=1, esc=5.0, manga=1.6, n='gig'):
        s.root = vacio('manaza_' + n); s.esc = esc; s.root.scale = (esc * -x, esc, esc) if x < 0 else (esc,) * 3; s.m = {}; sk = sk or piel('piel_mano_' + n, PIELES['clara'] if n == 'gig' else PIELES['media']); un = mat('una_' + n, (.9, .6, .5) if n == 'gig' else (.82, .5, .4), .22, coat=.6, sss=.1, var=0)
        for k in posturas:
            G = s.m[k] = vacio('postura_' + k, (0, 0, 0), s.root); D, pul = MANOS[k]; P = [esfera((0, -.05, 0), (.05, .055, .027)), esfera((.018, -.03, -.004), (.036, .045, .03)), esfera((-.03, -.03, -.006), (.03, .04, .028)), esfera((0, .0, 0), (.036, .035, .029))] + capsula((0, .0, 0), (0, .075, .002), .031, .031, 5); U = []
            for i, q in enumerate(D):
                bx = -.0375 + .025 * i; lg = [(.036, .026, .02), (.041, .029, .021), (.038, .027, .02), (.029, .021, .017)][i]; Q, tip, d, a = dedo((bx, -.09 + (.006 if i in (0, 2) else .014 if i == 3 else 0), .003), lg, q, .0148 - .001 * (i == 3), .0118 - .001 * (i == 3), (-.07, -.01, .05, .12)[i]); P += Q; U.append((tip, d, a))
            t0, t1 = V3((-.043, -.03, -.012)), V3(pul); md = t0.lerp(t1, .55) + V3((-.014, .004, .004)); P += capsula(t0, md, .0185, .0155, 7) + capsula(md, t1, .0155, .0125, 7)
            pon(fundir(P, .0032, 7, 'mano_' + k), sk, G)
            for tip, d, a in U:
                arr = V3((0, math.sin(a) * -1, math.cos(a))) if True else 0; o = pon(esfera((0, 0, 0), (.0088, .0105, .0032), 18), un, G); o.location = tip + arr * .0098 + d * .0035; o.rotation_euler = (a, 0, 0)
            d = (t1 - md).normalized(); o = pon(esfera((0, 0, 0), (.0095, .0115, .0034), 18), un, G); o.location = t1 + V3((-.0085, 0, .0068)); o.rotation_euler = d.to_track_quat('-Y', 'Z').to_euler()
        te = tela('manga_' + n, ropa, True); tubos('puno_g', [([(math.cos(q) * .043, .068, math.sin(q) * .04) for q in [i * math.tau / 12 for i in range(13)]], .0135, [1] * 13)], tela('puno_' + n, tuple(min(1, c * 1.15) for c in ropa), True), s.root, 6); tubos('manga_g', [([(0, .07, 0), (0, .2, .012), (0, .07 + manga / 3, .05), (0, .07 + manga, .22)], .058, [.86, 1.02, 1.15, 1.3])], te, s.root, 10); s.pon(posturas[0])
    def pon(s, k): [setattr(o, 'hide_render', q != k) for q, G in s.m.items() for o in G.children]; return s
    def va(s, p, rot=(0, 0, 0)): s.root.location = p; s.root.rotation_euler = rot; return s
    def todos(s): return [o for o in hijos(s.root) if o.type != 'EMPTY']
    def punta(s, l=(-.045, -.15, -.085)): bpy.context.view_layer.update(); return s.root.matrix_world @ V3(l)

# ---------------------------------------------------------------- comida
def loza(P, r=.2): torno([(0, .008), (r * .64, .008), (r * .96, .03), (r, .036), (r * .96, .037), (r * .64, .018), (0, .018)], mat('loza', (.9, .87, .82), .12, coat=.8, var=.02), padre=P, seg=56, n='plato')
def hoja_l(n, col, r, ondas, amp, z=0, gr=.006, padre=None, rg=None):   # lechuga: disco con el borde rizado
    vs = [(0, 0, z)]; fs = []; N_ = 72
    for j, q in enumerate((.45, .8, 1.0, 1.1)): vs += [(math.cos(a) * r * q * (1 + .05 * math.sin(a * 5)), math.sin(a) * r * q * (1 + .05 * math.sin(a * 5)), z + amp * (q ** 3) * math.sin(a * ondas + j * .5) - .01 * (q > 1)) for a in [i * math.tau / N_ for i in range(N_)]]
    fs += [(0, 1 + i, 1 + (i + 1) % N_) for i in range(N_)] + [(1 + j * N_ + i, 1 + (j + 1) * N_ + i, 1 + (j + 1) * N_ + (i + 1) % N_, 1 + j * N_ + (i + 1) % N_) for j in range(3) for i in range(N_)]; me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs); o = nuevo(n, me); so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = gr; o.modifiers.new('s', 'SUBSURF').render_levels = 1; return pon(o, mat(n, col, .4, coat=.3, var=.18, bump=.3, esc=40), padre)
def hamburguesa(esc=1.0, plato=True):
    P = vacio('hamburguesa'); P.scale = (esc,) * 3; plato and loza(P, .25); G = {}; z0 = .02 if plato else 0
    pan = mat('pan', (.78, .4, .12), .38, coat=.35, bump=.25, esc=30, var=.12); mi = mat('miga', (.93, .78, .5), .8, bump=.6, esc=60); q = lambda n, z: G.setdefault(n, vacio('capa_' + n, (0, 0, z0 + z), P))
    torno([(0, 0), (.13, 0), (.152, .012), (.155, .035), (.147, .05), (0, .05)], pan, padre=q('abajo', 0), seg=52, n='pan'); torno([(0, .0505), (.147, .0505)], mi, padre=G['abajo'], n='miga')
    hoja_l('lechuga', (.22, .55, .06), .168, 9, .016, .008, padre=q('lechuga', .05)); [setattr(pon(torno([(0, 0), (.066, 0), (.07, .006), (.066, .014), (0, .014)], mat('tomate', (.8, .06, .02), .2, coat=.8, var=.1), seg=30, n='tomate'), None, q('tomate', .068)), 'location', (x, y, 0)) for x, y in ((.07, -.05), (-.07, -.045), (0, .075))]
    pon(fundir([esfera((0, 0, .026), (.15, .15, .026), 28)] + [esfera((math.cos(a) * .135, math.sin(a) * .135, .026), (.028, .028, .022), 10) for a in [i * math.tau / 13 for i in range(13)]], .007, 2, 'carne'), mat('carne', (.16, .055, .02), .6, coat=.35, bump=1.6, esc=45, var=.3), q('carne', .082))
    me = bpy.data.meshes.new('queso'); n = 12; vs = [(x, y, .004 - (max(0, math.hypot(x, y) - .148) * 1.05)) for y in [-.155 + .31 * j / n for j in range(n + 1)] for x in [-.155 + .31 * i / n for i in range(n + 1)]]; me.from_pydata(vs, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); o = nuevo('queso', me); so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = .009; o.modifiers.new('s', 'SUBSURF').render_levels = 1; pon(o, mat('queso', (.98, .6, .05), .3, coat=.4, sss=.1, var=.04), q('queso', .138)); o.rotation_euler = (0, 0, .5)
    ar = mat('aro_ceb', (.9, .78, .86), .25, coat=.6, var=.05); ab = mat('aro_ceb2', (.45, .05, .28), .25, coat=.6); [(tubos('aro', [([(x + math.cos(a) * rr, y + math.sin(a) * rr, .008) for a in [i * math.tau / 14 for i in range(15)]], .0085, [1] * 15)], ar if k else ab, q('cebolla', .15), 4)) for x, y, rr, k in ((.03, -.02, .1, 0), (.03, -.02, .082, 1), (-.045, .04, .075, 0), (-.045, .04, .058, 1))]
    t = q('arriba', .162); torno([(0, 0), (.146, 0), (.158, .012), (.155, .045), (.13, .085), (.085, .112), (.04, .122), (0, .124)], pan, padre=t, seg=56, n='pan'); torno([(0, -.0005), (.146, -.0005)], mi, padre=t, n='miga'); rg = random.Random(2)
    for i in range(46): a, u = rg.uniform(0, 6.28), rg.uniform(.05, .85); r_ = .15 * u; z = .124 * math.sqrt(max(0, 1 - (r_ / .162) ** 2.3)); o = pon(esfera((0, 0, 0), (.0055, .0032, .0024), 8), mat('sesamo', (.95, .82, .55), .5), t); o.location = (math.cos(a) * r_, math.sin(a) * r_, z + .001); o.rotation_euler = (.5 * u * math.sin(a) * -1, .8 * u * math.cos(a), rg.uniform(0, 3))
    P['ok'] = 1; return P, G
def tortilla():
    P = vacio('tortilla'); loza(P, .25);  m = mat('tortilla', (.93, .62, .13), .42, coat=.4, bump=.5, esc=22, var=.2); d = mat('tortilla_d', (.72, .36, .06), .45, coat=.35, bump=.5, esc=20, var=.35); G = vacio('g', (0, 0, .02), P); G.rotation_euler = (0, 0, -1.75); vs, fs = [], []; n = 44; A = [.55 + (math.tau - .75) * i / n for i in range(n + 1)]; pf = [(0, 0), (.165, 0), (.188, .02), (.192, .045), (.186, .07), (.165, .09), (0, .094)]
    for a in A: vs += [(r_ * math.cos(a), r_ * math.sin(a), z) for r_, z in pf]
    k = len(pf); fs = [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)] + [tuple(range(k)), tuple(n * k + j for j in reversed(range(k)))]; me = bpy.data.meshes.new('tor'); me.from_pydata(vs, [], fs); me.materials.append(m); me.materials.append(d); o = nuevo('tortilla', me); o.parent = G
    for p in me.polygons: c = p.center; p.material_index = 1 if c.z > .08 and p.index < n * (k - 1) else 0; p.use_smooth = p.index < n * (k - 1)
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .9; rg = random.Random(4); pa = mat('patata_t', (.96, .84, .45), .5, coat=.2)
    for a in (A[0], A[-1]): [setattr(pon(esfera((0, 0, 0), (rg.uniform(.012, .022), .004, rg.uniform(.007, .012)), 10), pa, G), 'matrix_basis', Matrix.Translation((math.cos(a) * r_, math.sin(a) * r_, z)) @ Matrix.Rotation(a, 4, 'Z')) for r_, z in [(rg.uniform(.03, .165), rg.uniform(.018, .075)) for _ in range(15)]]
    w = vacio('cuna', (.055, -.02, 0), G); vs = [(r_ * math.cos(a), r_ * math.sin(a), z) for a in (-.12, .08, .26, .45) for r_, z in pf]; me = bpy.data.meshes.new('cun'); me.from_pydata(vs, [], [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(3) for j in range(k - 1)] + [tuple(range(k)), tuple(3 * k + j for j in reversed(range(k)))]); me.materials.append(m); me.materials.append(d); o = nuevo('cuna', me); o.parent = w; [setattr(p, 'material_index', 1) for p in me.polygons if p.center.z > .08]; return P
def bravas():
    P = vacio('bravas'); torno([(0, 0), (.11, 0), (.17, .05), (.2, .085), (.19, .085), (.16, .05), (.1, .012), (0, .012)], mat('barro', (.5, .16, .06), .3, coat=.6), padre=P, seg=52, n='cazuela'); rg = random.Random(5); m = mat('patata_b', (.93, .62, .16), .5, bump=.7, esc=40, coat=.15, var=.2); sa = mat('salsa_b', (.78, .13, .02), .15, coat=1, var=.12); al = mat('alioli', (.95, .9, .72), .25, coat=.8)
    L = [(math.cos(i * 2.4) * .034 * math.sqrt(i), math.sin(i * 2.4) * .034 * math.sqrt(i), .055 + .06 * (1 - i / 17) + rg.uniform(0, .012)) for i in range(17)]
    for x, y, z in L: o = caja((0, 0, 0), (.066, .058, .052), m, .012, 'patata', padre=P); o.location = (x, y, z); o.rotation_euler = (rg.uniform(-.6, .6), rg.uniform(-.6, .6), rg.uniform(0, 3))
    pon(fundir([esfera((x * .72, y * .72, z + .034 - .012 * (math.hypot(x, y) > .1)), (.036, .036, .011), 14) for x, y, z in L[:12]] + [e for x, y in ((.1, -.09), (-.11, -.07), (.02, -.13)) for e in capsula((x * .6, y * .6, .13), (x * 1.05, y * 1.05, .075), .012, .015, 6)], .0055, 5, 'salsa'), sa, P); tubos('ali', [([(-.1 + .2 * i / 9, -.055 + .11 * (i % 2) + .01 * math.sin(i), .155 - 2.2 * (-.1 + .2 * i / 9) ** 2) for i in range(10)], .0075, [1] * 10)], al, P, 4); return P
def ensalada():
    P = vacio('ensalada'); torno([(0, 0), (.09, 0), (.16, .05), (.21, .11), (.202, .112), (.15, .055), (.085, .012), (0, .012)], mat('cuenco', (.05, .25, .33), .2, coat=.8), padre=P, seg=52, n='cuenco'); rg = random.Random(6)
    for i in range(13): a = i * 2.4; r_ = .035 * math.sqrt(i); o = hoja_l('lech%d' % (i % 3), [(.2, .52, .06), (.32, .6, .1), (.12, .36, .06)][i % 3], rg.uniform(.055, .085), 5, .014, padre=P); o.location = (math.cos(a) * r_, math.sin(a) * r_, .12 + .045 * (1 - i / 13)); o.rotation_euler = (rg.uniform(-.7, .7), rg.uniform(-.7, .7), a)
    for i in range(6): a = i * 1.05 + .4; o = pon(esfera((0, 0, 0), .031, 22), mat('cherry', (.85, .05, .02), .12, coat=1, var=.05), P); o.location = (math.cos(a) * .115, math.sin(a) * .1, .165)
    for i in range(5): a = i * 1.25; o = pon(torno([(0, 0), (.03, 0), (.032, .005), (.03, .01), (0, .01)], mat('pepino', (.65, .8, .4), .3, coat=.6), seg=24, n='pepino'), None, P); o.location = (math.cos(a) * .06, math.sin(a) * .06, .185); o.rotation_euler = (rg.uniform(-.5, .5), rg.uniform(-.5, .5), 0)
    [setattr(caja((0, 0, 0), (.032, .032, .028), mat('feta', (.96, .95, .9), .6), .005, 'feta', (rg.random(), rg.random(), rg.random()), P), 'location', (rg.uniform(-.09, .09), rg.uniform(-.09, .09), .195)) for _ in range(7)]; [setattr(pon(esfera((0, 0, 0), (.017, .017, .02), 14), mat('aceituna', (.03, .02, .035), .15, coat=1), P), 'location', (rg.uniform(-.1, .1), rg.uniform(-.1, .1), .19)) for _ in range(6)]; return P
def pizza():
    P = vacio('pizza'); torno([(0, 0), (.27, 0), (.275, .008), (.27, .016), (0, .016)], madera('tabla_p', (.55, .32, .14), (.36, .18, .07), .5, 0, 1.6), padre=P, seg=56, n='tabla'); torno([(0, .018), (.2, .018), (.222, .024), (.23, .042), (.22, .058), (.2, .054), (.19, .04), (0, .038)], mat('masa', (.86, .53, .2), .55, bump=.6, esc=24, var=.25), padre=P, seg=60, n='masa'); rg = random.Random(7)
    pon(fundir([esfera((0, 0, .04), (.185, .185, .007), 32)] + [esfera((rg.uniform(-.13, .13), rg.uniform(-.13, .13), .043), (.045, .04, .007), 14) for _ in range(14)], .005, 3, 'queso_p'), mat('queso_p', (.97, .74, .28), .3, coat=.5, bump=.4, esc=30, var=.18), P)
    for i, (r_, a) in enumerate([(0, 0)] + [(.075, i * 1.256) for i in range(5)] + [(.148, i * .785 + .3) for i in range(8)]): o = pon(torno([(0, 0), (.029, 0), (.032, .005), (.028, .009), (0, .006)], mat('pepperoni', (.62, .06, .02), .3, coat=.7, bump=.4, esc=70, var=.15), seg=26, n='pepperoni'), None, P); o.location = (math.cos(a) * r_, math.sin(a) * r_, .049); o.rotation_euler = (rg.uniform(-.1, .1), rg.uniform(-.1, .1), 0)
    for i in range(7): a = i * .93 + .8; o = pon(esfera((0, 0, 0), (.026, .013, .004), 14), mat('albahaca', (.05, .32, .04), .35, coat=.5), P); o.location = (math.cos(a) * .11, math.sin(a) * .11, .058); o.rotation_euler = (.15, .1, a * 2)
    return P
def flan():
    P = vacio('flan'); loza(P, .23); ca = mat('caramelo', (.36, .1, .008), .06, coat=1, trans=.25, var=.05); torno([(0, .02), (.135, .02), (.137, .025), (.112, .125), (.1, .135), (0, .137)], mat('flan', (.95, .68, .22), .25, coat=.7, sss=.25, var=.03), padre=P, seg=56, n='flan'); torno([(0, .139), (.098, .138), (.112, .13), (.118, .11), (.1165, .108), (.1, .13), (0, .1365)], ca, padre=P, seg=56, n='caramelo'); pon(fundir([esfera((0, 0, .02), (.165, .165, .006), 30), esfera((.1, -.08, .02), (.07, .06, .006), 16), esfera((-.12, -.05, .02), (.06, .06, .006), 16)], .005, 3, 'charco'), ca, P)
    G = vacio('nata', (0, 0, .138), P); [tubos('nata', [([(math.cos(k * 1.1) * (.036 - .0033 * k), math.sin(k * 1.1) * (.036 - .0033 * k), .012 + .0062 * k) for k in range(11)], .0155, [1 - .06 * k for k in range(11)])], mat('nata', (.97, .95, .9), .5, sss=.2, var=.01), G, 4)]; o = pon(esfera((0, 0, .097), .02, 20), mat('cherry', (.85, .05, .02), .12, coat=1, var=.05), G); return P
def cana(padre=None):
    P = vacio('cana', (0, 0, 0), padre); v = mat('vidrio', (.95, .98, 1), .03, trans=.9, coat=.8, var=0, ior=1.2); torno([(0, 0), (.036, 0), (.039, .006), (.05, .16), (.0475, .16), (.037, .014), (0, .014)], v, padre=P, seg=36, n='vaso'); L = torno([(0, .01), (.0375, .01), (.0462, .128), (0, .128)], mat('cerveza', (1, .46, .012), .08, coat=1, emi=1.0, var=.02), padre=P, seg=32, n='liq'); E = pon(fundir([esfera((0, 0, .142), (.047, .047, .017), 22)] + [esfera((math.cos(a) * .03, math.sin(a) * .03, .155), .0165, 10) for a in range(6)], .005, 3, 'espuma'), mat('espuma', (.98, .95, .88), .6, var=.01), P); return P, L, E
def chupito():
    P = vacio('chupito'); torno([(0, 0), (.03, 0), (.032, .012), (.042, .095), (.0395, .095), (.029, .018), (0, .018)], mat('vidrio_ch', (.8, .9, 1), .08, trans=.25, coat=.9, emi=.1, var=0, ior=1.2), padre=P, seg=32, n='vaso'); L = torno([(0, .014), (.0335, .014), (.0418, .08), (0, .08)], mat('licor', (1, .3, .012), .05, coat=1, emi=.9, var=.02), padre=P, seg=28, n='liq'); return P, L

# ---------------------------------------------------------------- la cebolla
class Cebolla:
    """Una cebolla morada con cara y bracitos: feliz hasta que alguien toca «sin cebolla»."""
    def __init__(s, esc=1.0):
        P = s.root = vacio('cebolla'); P.scale = (esc,) * 3; s.esc = esc; mo = mat('ceb', (.42, .045, .24), .22, coat=.8, bump=.15, esc=20, var=.12); cl = mat('ceb_r', (.72, .3, .5), .3, coat=.6); pf = [(0, 0), (.05, .004), (.12, .04), (.158, .1), (.165, .15), (.15, .205), (.112, .25), (.065, .28), (.035, .305), (.026, .34), (.0, .35)]; s.cu = pon(torno(pf, mo, seg=56, n='cebolla'), None, P); s.cu.modifiers.new('s', 'SUBSURF').render_levels = 1
        s.pf = pf; R_ = lambda z: next((a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(pf, pf[1:]) if a[1] <= z <= b[1]), 0); s.R = R_; tubos('vetas', [([(math.cos(q) * R_(z) * .998, math.sin(q) * R_(z) * .998, z) for z in (.02, .07, .13, .19, .25, .29, .33)], .0032, [.3, 1, 1, 1, .9, .6, .2]) for q in [i * math.tau / 20 for i in range(20)]], cl, P, 2)
        tubos('brote', [([(0, 0, .33), (x * .3, y * .3, .41), (x, y, .5 + z)], .014, [1.1, 1, .15]) for x, y, z in ((.05, 0, 0), (-.045, .02, .03), (.0, -.03, .06), (.01, .04, -.02))], mat('brote', (.25, .52, .08), .4, coat=.3), P, 4); tubos('raiz', [([(math.cos(a) * .02, math.sin(a) * .02, .006), (math.cos(a) * .05, math.sin(a) * .05, -.012)], .003, [1, .3]) for a in range(7)], mat('raiz', (.75, .65, .45), .8), P, 2)
        bl, ng = mat('ojo_c', (.96, .95, .92), .06, coat=1, var=0), mat('pup_c', (.012, .01, .012), .05, coat=1, var=0); pa = mat('parp_c', (.42, .045, .24), .25, coat=.6, var=.04); s.oj = []
        for x in (1, -1): E = vacio('ojo_c', (x * .056, -.143, .178), P); pon(esfera((0, 0, 0), .05, 30), bl, E); q = pon(esfera((0, 0, 0), (.027, .012, .031), 20), ng, E); b = pon(esfera((0, 0, 0), .008, 10), mat('brillo_c', (1, 1, 1), .1, emi=1.5, var=0), E); l = esfera((0, 0, 0), .0535, 30); import bmesh; bm = bmesh.new(); bm.from_mesh(l.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.0005], context='VERTS'); bm.to_mesh(l.data); bm.free(); so = l.modifiers.new('g', 'SOLIDIFY'); so.thickness = .004; pon(l, pa, E); s.oj.append((x, q, b, l))
        mc = mat('ceja_c', (.12, .01, .07), .5); s.ce = [tubos('ceja_c', [([(-.03, 0, 0), (0, -.004, .01), (.03, 0, 0)], .0085, [.5, 1, .5])], mc, P, 4) for _ in (0, 1)]; s.br = [tubos('brazo_c', [([(0, 0, 0)] * 3, .0135, [1, .95, .9])], mat('brazo_c', (.55, .1, .33), .35, coat=.4), P, 5) for _ in (0, 1)]; [setattr(b, 'location', (0, 0, 0)) for b in s.br]
        for b in s.br: b.data.splines[0].use_cyclic_u = False
        s.ma = [pon(fundir([esfera((0, 0, 0), .026, 14)] + [esfera((math.cos(a) * .026, 0, math.sin(a) * .026), .0125, 10) for a in (.3, 1.3, 2.3)], .005, 3, 'mano_c'), mat('mano_c', (.9, .7, .82), .4, coat=.3), P) for _ in (0, 1)]; ml = mat('lagrima_c', (.2, .55, 1), .05, coat=1, var=0, emi=.4); s.la = [(x, k, pon(esfera((0, 0, 0), (.0115, .0115, .015), 12), ml)) for x in (1, -1) for k in range(8)]; s.boca = []; s.n = 'cebolla'
    def sup(s, x, z, d=0): r_ = max(.02, s.R(z)); return V3((x, -math.sqrt(max(1e-4, r_ * r_ - x * x)) - d, z))
    def pose(s, mira=(0, 0), parp=0, triste=0, ceja=0, boca=(.6, .07, 1), ma=(.2, -.08, .1), mb=(-.2, -.08, .1), llora=0, t=0):
        for (x, q, b, l), c in zip(s.oj, s.ce): d = V3((mira[0], -1, mira[1])).normalized(); q.location = d * .041; q.rotation_euler = d.to_track_quat('-Y', 'Z').to_euler(); b.location = d * .05 + V3((.011, 0, .013)); l.rotation_euler = (-.55 + 1.5 * parp, x * triste * .35, 0); c.location = (x * .056, -.183 + .012 * ceja, .24 + .016 * ceja); c.rotation_euler = (0, x * .5 * triste, 0)
        for i, (x, m) in enumerate(((1, ma), (-1, mb))): a = V3((x * .148, -.03, .125)); m = V3(m); el = a.lerp(m, .5) + V3((x * .035, .01, -.03)); [setattr(p, 'co', k) for p, k in zip(s.br[i].data.splines[0].bezier_points, (a, el, m))]; s.ma[i].location = m
        for o in s.boca: d = o.data; bpy.data.objects.remove(o); (bpy.data.curves if isinstance(d, bpy.types.Curve) else bpy.data.meshes).remove(d)
        ab, an, so = boca; s.boca = []; z0 = .088; X = [an * math.sin(-math.pi / 2 + math.pi * i / 10) for i in range(11)]; cu = lambda x: so * .4 * x * x / max(an, .02); up = [(x, z0 + cu(x) + .02 * ab * math.sqrt(max(0, 1 - (x / an) ** 2))) for x in X]; lo = [(x, z0 + cu(x) - .055 * ab * math.sqrt(max(0, 1 - (x / an) ** 2))) for x in X]
        if ab > .08:
            vs = [tuple(s.sup(x1 + (x2 - x1) * u, z1 + (z2 - z1) * u, .003)) for u in (0, .25, .5, .75, 1) for (x1, z1), (x2, z2) in zip(up, lo)]; me = bpy.data.meshes.new('b'); me.from_pydata(vs, [], [(j * 11 + i, j * 11 + i + 1, (j + 1) * 11 + i + 1, (j + 1) * 11 + i) for j in range(4) for i in range(10)]); s.boca.append(pon(nuevo('boca_c', me), mat('boca_ci', (.1, .005, .03), .5, var=0), s.root)); L = [s.sup(x, z, .004) for x, z in up] + [s.sup(x, z, .004) for x, z in reversed(lo[1:-1])]; L.append(L[0]); s.boca.append(tubos('labio_c', [(L, .005, [1] * len(L))], mat('labio_c', (.2, .01, .1), .4), s.root))
        else: s.boca.append(tubos('labio_c', [([s.sup(x, z0 + cu(x), .003) for x in X], .006, [.4] + [1] * 9 + [.4])], mat('labio_c', (.2, .01, .1), .4), s.root))
        for x, k, o in s.la: u = (t * 1.9 + k / 8 + (.06 if x > 0 else 0)) % 1; o.location = V3((x * (.09 + .24 * u), -.17 - .1 * u, .17 + .3 * u - .75 * u * u)); e = max(.01, min(1, u * 9) * (1 - .3 * u) * llora); o.scale = (e,) * 3
        return s
    def todos(s): return [o for o in hijos(s.root) if o.type != 'EMPTY' and o not in s.boca]
