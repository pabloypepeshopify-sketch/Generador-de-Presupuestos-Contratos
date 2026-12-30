"""El bar de Julián: barra, azulejo, botellas, lámparas, puerta a la calle, mesas de mármol y sillas de madera."""
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from muneco import mat, tela, pon, nuevo, vacio, esfera, tubos, fundir, capsula
R = random.Random(4)

def caja(c, d, m, bis=.012, n='caja', rot=(0, 0, 0), padre=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = n; o.scale = d; bpy.ops.object.transform_apply(scale=True); o.location = c; o.rotation_euler = rot
    if bis: b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = 3
    pon(o, m, padre, False); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)) if bis else None
    if bis: o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o
def torno(perfil, m, loc=(0, 0, 0), seg=40, n='torno', padre=None, suave=True):
    """Pieza torneada: perfil = [(radio, z)]."""
    vs = []; fs = []; k = len(perfil)
    for i in range(seg): a = math.tau * i / seg; vs += [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil]
    for i in range(seg):
        for j in range(k - 1): p = i * k + j; q = ((i + 1) % seg) * k + j; fs.append((p, q, q + 1, p + 1))
    me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs); o = nuevo(n, me); o.location = loc; pon(o, m, padre, suave)
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .9; return o
def plano(c, w, h, m, rot=(math.pi / 2, 0, 0), n='plano', padre=None):
    me = bpy.data.meshes.new(n); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', p) for i, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    o = nuevo(n, me); o.location = c; o.rotation_euler = rot; pon(o, m, padre, False); return o

def madera(n, c1, c2, r=.38, eje=0, esc=1.0, coat=.25, tablas=0):
    """Madera con veta estirada; tablas>0 la corta en listones (suelo)."""
    from muneco import MATS
    if n in MATS: return MATS[n]
    M = mat(n, c1, r, coat=coat, var=0); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); s = [14 * esc] * 3; s[eje] = 1.1 * esc; mp.inputs['Scale'].default_value = s; L.new(tc.outputs['Object'], mp.inputs[0])
    z = N.new('ShaderNodeTexNoise'); z.inputs['Detail'].default_value = 8; z.inputs['Scale'].default_value = 1.6; z.inputs['Distortion'].default_value = 1.2; L.new(mp.outputs[0], z.inputs['Vector'])
    r1 = N.new('ShaderNodeValToRGB'); r1.color_ramp.elements[0].position = .32; r1.color_ramp.elements[0].color = (*c2, 1); r1.color_ramp.elements[1].position = .68; r1.color_ramp.elements[1].color = (*c1, 1); L.new(z.outputs[0], r1.inputs[0]); col = r1.outputs[0]; alt = z.outputs[0]
    if tablas:
        bk = N.new('ShaderNodeTexBrick'); bk.inputs['Scale'].default_value = 1; bk.inputs['Brick Width'].default_value = 1.9; bk.inputs['Row Height'].default_value = tablas; bk.inputs['Mortar Size'].default_value = .004; bk.inputs['Color1'].default_value = (.62, .62, .62, 1); bk.inputs['Color2'].default_value = (1.15, 1.1, 1.05, 1); bk.inputs['Mortar'].default_value = (.05, .05, .05, 1); L.new(tc.outputs['Object'], bk.inputs['Vector'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(col, mx.inputs[6]); L.new(bk.outputs[0], mx.inputs[7]); col = mx.outputs[2]
        ma = N.new('ShaderNodeMath'); ma.operation = 'SUBTRACT'; L.new(z.outputs[0], ma.inputs[0]); L.new(bk.outputs[1], ma.inputs[1]); alt = ma.outputs[0]
    L.new(col, b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .3; bp.inputs['Distance'].default_value = .004; L.new(alt, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = r - .12; mr.inputs[4].default_value = r + .15; L.new(z.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], b.inputs['Roughness']); return M
def azulejo():
    from muneco import MATS
    if 'azulejo' in MATS: return MATS['azulejo']
    M = mat('azulejo', (.05, .2, .16), .14, coat=.6, var=0); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); L.new(tc.outputs['Object'], mp.inputs[0])
    bk = N.new('ShaderNodeTexBrick'); bk.inputs['Scale'].default_value = 1; bk.inputs['Brick Width'].default_value = .26; bk.inputs['Row Height'].default_value = .13; bk.inputs['Mortar Size'].default_value = .006; bk.inputs['Mortar Smooth'].default_value = .4; bk.inputs['Color1'].default_value = (.03, .17, .135, 1); bk.inputs['Color2'].default_value = (.065, .27, .21, 1); bk.inputs['Mortar'].default_value = (.55, .5, .42, 1); L.new(mp.outputs[0], bk.inputs['Vector'])
    L.new(bk.outputs[0], b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.invert = True; bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .006; L.new(bk.outputs[1], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return M
def marmol():
    from muneco import MATS
    if 'marmol' in MATS: return MATS['marmol']
    M = mat('marmol', (.8, .78, .74), .16, coat=.5, var=0); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 3.2; z.inputs['Detail'].default_value = 9; z.inputs['Distortion'].default_value = 2.4; L.new(tc.outputs['Object'], z.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .44; e[0].color = (.8, .77, .72, 1); e[1].position = .56; e[1].color = (.83, .8, .76, 1); q = e.new(.5); q.color = (.42, .4, .4, 1); L.new(z.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); return M

NOGAL = lambda e=0, k='': madera('nogal%d%s' % (e, k), (.23, .1, .045), (.085, .032, .014), .36, e)
def mesa(x, y, z=.68, r=.42):
    P = vacio('mesa', (x, y, 0)); h = mat('hierro', (.02, .02, .022), .42, bump=.3, esc=90, metal=.6)
    torno([(0, z - .035), (r - .02, z - .035), (r, z - .03), (r + .004, z - .018), (r, z - .004), (r - .012, z), (0, z)], marmol(), padre=P, seg=64, n='tablero'); torno([(r + .001, z - .04), (r + .012, z - .038), (r + .013, z - .012), (r + .004, z - .008)], mat('laton', (.75, .5, .2), .25, metal=1), padre=P, seg=64, n='canto')
    torno([(.0, z - .04), (.1, z - .04), (.03, z - .1), (.026, .4), (.045, .36), (.026, .32), (.03, .1), (.2, .035), (.22, .0), (0, 0)], h, padre=P, n='pie'); return P
def silla(x, y, a=0, col=None):
    P = vacio('silla', (x, y, 0)); P.rotation_euler = (0, 0, a); m = madera('silla', (.36, .16, .07), (.16, .065, .028), .4, 2); as_ = tela('asiento', (.42, .06, .05), r=.6)
    torno([(0, .4), (.19, .4), (.205, .415), (.2, .435), (0, .44)], m, padre=P, n='aro'); pon(fundir([esfera((0, 0, .442), (.175, .175, .028))], .01, 2, 'cojin'), as_, P)
    L = [([(sx * .15, sy * .14, .41), (sx * .175, sy * .17, .2), (sx * .19, sy * .19, 0)], .019, [1, 1, .75]) for sx in (1, -1) for sy in (1, -1)]
    L += [([(-.17, .13, .4), (-.19, .2, .72), (-.12, .235, .92), (0, .245, .965), (.12, .235, .92), (.19, .2, .72), (.17, .13, .4)], .0195, [1] * 7), ([(-.08, .16, .42), (-.09, .215, .7), (0, .232, .82), (.09, .215, .7), (.08, .16, .42)], .013, [1] * 5)]
    tubos('patas', L, m, P, 4); return P
def botella(x, y, z, col, h=1.0, vidrio=True, tapon=(.55, .4, .12)):
    P = [(0, 0), (.036, 0), (.041, .008), (.042, .15 * h), (.036, .185 * h), (.017, .225 * h), (.0145, .285 * h), (.018, .29 * h), (.018, .3 * h), (0, .3 * h)]; k = 'vid%.2f%.2f%.2f' % col
    torno(P, mat(k, col, .07, coat=.7, trans=.55, var=0), (x, y, z), 24, 'botella'); torno([(.0425, .045), (.0431, .05), (.0431, .12 * h), (.0425, .125 * h)], mat('etq%d' % (int(x * 97 + z * 31) % 4), [(.85, .8, .68), (.7, .12, .08), (.88, .84, .78), (.12, .2, .3)][int(x * 97 + z * 31) % 4], .6), (x, y, z), 24, 'etiqueta'); torno([(0, .33 * h), (.017, .33 * h), (.0185, .285 * h), (0, .285 * h)], mat('tapon', tapon, .3, metal=.7), (x, y, z), 16, 'tapon')
def taza(x, y, z, padre=None):
    P = vacio('taza', (x, y, z), padre); lo = mat('loza', (.9, .87, .82), .12, coat=.8, var=.02)
    torno([(0, .006), (.05, .006), (.095, .018), (.1, .022), (.095, .022), (.05, .012), (0, .012)], lo, padre=P, n='plato', seg=48); torno([(0, .014), (.03, .014), (.05, .035), (.06, .075), (.062, .092), (.058, .092), (.054, .07), (.045, .036), (0, .03)], lo, padre=P, n='taza', seg=48)
    torno([(0, .08), (.0565, .08)], mat('cafe', (.035, .013, .006), .1, coat=.6, var=0), padre=P, n='cafe', seg=40); torno([(.03, .0803), (.052, .0805)], mat('crema', (.32, .16, .06), .3, var=.2), padre=P, n='crema', seg=40)
    tubos('asa', [([(.055, 0, .078), (.09, 0, .075), (.09, 0, .045), (.05, 0, .04)], .008, [1] * 4)], lo, P); tubos('cucharilla', [([(-.02, -.082, .026), (.04, -.078, .027), (.07, -.055, .03)], .0045, [2.2, .8, 1])], mat('acero', (.8, .8, .8), .18, metal=1), P); return P
def tarjeta(x, y, z, a=0, padre=None, esc=1.0, tex=None):
    """La tarjeta MENÚ de siempre: negra, cubiertos, «TOCA PARA VER · MENÚ», con peana transparente."""
    P = vacio('tarjeta', (x, y, z), padre); P.rotation_euler = (0, 0, a); P.scale = (esc,) * 3; c = vacio('t', (0, 0, .018), P); c.rotation_euler = (-.12, 0, 0)
    caja((0, 0, .15), (.2, .006, .297), mat('canto_t', (.012, .011, .01), .35, coat=.3), .003, 'tarjeta_cuerpo', padre=c); plano((0, -.0034, .15), .196, .291, mat('cara_t', img=tex, r=.38, coat=.25), n='tarjeta_cara', padre=c)
    caja((0, 0, .014), (.235, .075, .028), mat('metac', (.85, .93, 1), .04, trans=.92, coat=.5, var=0), .004, 'peana', padre=P); return P
def movil(tex, n='movil'):
    P = vacio(n); caja((0, 0, 0), (.15, .305, .015), mat('carcasa', (.02, .02, .025), .25, metal=.6, coat=.5), .007, n + '_c', padre=P); s = plano((0, 0, .0079), .138, .2924, mat('pant_' + n, img=tex, r=.12, emi=.9), (0, 0, 0), n + '_p', P); return P

def bar(alegre=0, sillas=True, tex='', cartel=True):
    """Devuelve dict con las piezas que se mueven o se ocultan."""
    r = {}; caja((0, 0, -.05), (9, 10, .1), madera('suelo', (.36, .18, .085), (.17, .075, .035), .34, 0, .8, .3, .16), 0, 'suelo'); pared = mat('pared', (.62, .4, .2), .85, bump=.5, esc=22, var=.05)
    caja((-1.53, 3.35, 1.6), (5.94, .1, 3.4), pared, 0, 'pared_f'); caja((3.0, 3.35, 1.6), (1.08, .1, 3.4), pared, 0, 'pared_f2'); caja((1.95, 3.35, 2.75), (1.04, .1, 1.1), pared, 0, 'pared_f3'); caja((-3.45, 0, 1.6), (.1, 10, 3.4), pared, 0, 'pared_i'); caja((3.45, -2, 1.6), (.1, 10, 3.4), pared, 0, 'pared_d')
    for c, d, ro in (((-3.38, -1, .55), (6.5, .03, 1.1), (0, 0, math.pi / 2)), ((3.38, -1, .55), (6.5, .03, 1.1), (0, 0, math.pi / 2)), ((2.98, 3.28, .55), (.9, .03, 1.1), (0, 0, 0))): caja(c, d, azulejo(), 0, 'zocalo', ro); caja((c[0], c[1], 1.12), (d[0], .06, .05), NOGAL(0), .01, 'rodapie', ro)
    # barra
    caja((-1.1, 1.75, .46), (4.3, .5, .92), azulejo(), 0, 'frente'); caja((-1.1, 1.49, .05), (4.3, .06, .1), NOGAL(0), .008); caja((-1.1, 1.72, .955), (4.46, .68, .07), madera('barra', (.3, .13, .055), (.12, .045, .02), .24, 0, 1, .7), .02, 'tapa'); tubos('reposapies', [([(-3.2, 1.38, .2), (-1, 1.38, .2), (1, 1.38, .2)], .018, [1] * 3)], mat('laton', (.75, .5, .2), .25, metal=1))
    # estantes con botellas y luz cálida
    caja((-1.1, 3.26, 1.75), (4.3, .05, 1.9), NOGAL(0, 'f'), 0, 'trasera'); cols = [(.05, .22, .08), (.45, .16, .03), (.55, .4, .1), (.4, .02, .03), (.08, .2, .35), (.7, .68, .6), (.18, .05, .02), (.1, .3, .2)]; luz = mat('tira', (1, .55, .2), emi=9, var=0)
    for z in (1.12, 1.6, 2.08):
        caja((-1.1, 3.12, z), (4.2, .26, .035), NOGAL(0), .006, 'estante'); caja((-1.1, 3.225, z + .03), (4.1, .012, .012), luz, 0, 'tira'); x = -3.05
        while x < .9: botella(x, 3.1 + R.uniform(-.02, .02), z + .018, R.choice(cols), R.uniform(.9, 1.25)); x += R.uniform(.105, .15) + (R.random() < .12) * .22
    for x in (-3.2, 1.0): caja((x, 3.14, 1.7), (.05, .3, 2.0), NOGAL(2), .008)
    # cafetera, vasos, grifo
    ac = mat('acero', (.8, .8, .8), .18, metal=1); caja((-2.2, 1.85, 1.16), (.6, .36, .3), ac, .04, 'cafetera'); caja((-2.2, 1.85, 1.34), (.64, .4, .04), mat('rojo', (.45, .02, .02), .25, coat=.8), .015); [torno([(.0, 0), (.03, 0), (.03, .05), (0, .05)], ac, (-2.35 + .3 * i, 1.62, 1.08)) for i in range(2)]
    torno([(0, 0), (.06, 0), (.05, .02), (.03, .05), (.03, .3), (.045, .33), (.045, .37), (0, .39)], mat('laton', (.75, .5, .2), .25, metal=1), (-.2, 1.75, .99)); tubos('grifo', [([(-.2, 1.72, 1.32), (-.2, 1.62, 1.33), (-.2, 1.6, 1.26)], .012, [1] * 3)], mat('laton', (0, 0, 0)))
    # puerta y calle de noche
    ma = madera('puerta', (.1, .2, .14), (.05, .11, .075), .35, 2); D = r['puerta'] = vacio('puerta', (1.45, 3.27, 0)); [caja(c, d, ma, .012, 'puerta', padre=D) for c, d in (((.06, 0, 1.05), (.12, .07, 2.1)), ((.94, 0, 1.05), (.12, .07, 2.1)), ((.5, 0, 2.04), (.8, .07, .13)), ((.5, 0, .28), (.8, .06, .56)), ((.5, 0, 1.1), (.8, .05, .04)))]
    plano((.5, 0, 1.3), .78, 1.42, mat('cristal', (.9, .97, 1), .03, trans=.97, var=0, ior=1.05), padre=D); caja((.12, -.07, 1.0), (.03, .05, .2), mat('laton', (0, 0, 0)), .01, padre=D); [caja(c, d, NOGAL(2), .012, 'marco') for c, d in (((1.39, 3.27, 1.08), (.1, .14, 2.2)), ((2.51, 3.27, 1.08), (.1, .14, 2.2)), ((1.95, 3.27, 2.2), (1.22, .14, .1)))]
    caja((1.95, 4.6, -.06), (5, 2.6, .1), mat('acera', (.12, .12, .14), .35, bump=.4), 0, 'acera'); plano((1.95, 5.8, 1.6), 7, 4.4, mat('noche', (.012, .022, .06), .9, emi=.35 , var=0)); [pon(esfera((R.uniform(.4, 3.6), 5.7, R.uniform(.5, 2.8)), R.uniform(.035, .075), 12), mat('bok%d' % (i % 3), [(1, .55, .15), (1, .8, .45), (.35, .6, 1)][i % 3], emi=7, var=0)) for i in range(26)]
    ca = tubos('campanilla', [([(1.7, 3.12, 2.32), (1.7, 3.12, 2.22)], .004, [1, 1])], mat('laton', (0, 0, 0))); torno([(0, .07), (.02, .065), (.03, .03), (.045, 0), (.042, 0), (0, .05)], mat('laton', (0, 0, 0)), (1.7, 3.12, 2.15))
    # lámparas
    for x, y in ((-2.1, 1.3), (-.7, 1.3), (.7, 1.3), (-1.5, -.6), (1.4, -.4)):
        torno([(.03, .2), (.04, .19), (.06, .13), (.17, .02), (.175, 0), (.168, 0), (.055, .12), (.0, .15)], mat('pantalla', (.05, .19, .15), .25, coat=.7, var=.03), (x, y, 2.06), n='lampara'); pon(esfera((x, y, 2.09), .042, 20), mat('bombilla', (1, .62, .28), emi=26, var=0)); tubos('cable', [([(x, y, 2.25), (x, y, 3.3)], .006, [1, 1])], mat('hierro', (.02, .02, .022), .42)); l = bpy.data.lights.new('b', 'POINT'); l.energy = 16; l.color = (1, .6, .3); l.shadow_soft_size = .06; o = nuevo('luz_l', l); o.location = (x, y, 2.0); r.setdefault('lamp', []).append(o)
    # mesas y sillas (20 sillas)
    r['mesas'] = [(-2.35, -1.7), (-1.05, -2.1), (1.05, -2.1), (2.4, -1.6), (-2.5, .25), (-.95, .1), (.95, .1), (2.45, .4), (2.3, 1.95), (-2.2, -3.4)]; r['sillas'] = []
    for i, (x, y) in enumerate(r['mesas']): r['mesas'][i] = (x, y, mesa(x, y)); r['sillas'] += [silla(x - .62, y + .1, math.pi / 2 + .15), silla(x + .62, y + .1, -math.pi / 2 - .15)] if sillas else []
    return r
def luces(modo='triste', foco=(0, 0, 1), escala=1.0):
    """Luz de estudio: principal suave, relleno y contra; fría y apagada (triste) o cálida (alegre)."""
    k = {'triste': dict(p=(95, (1, .84, .68)), r=(16, (.5, .68, 1)), c=(110, (.55, .72, 1)), amb=((.03, .045, .09), .55)), 'alegre': dict(p=(150, (1, .86, .7)), r=(48, (1, .8, .66)), c=(150, (1, .74, .45)), amb=((.17, .13, .1), .8)), 'foco': dict(p=(20, (1, .84, .7)), r=(5, (.5, .65, 1)), c=(50, (.55, .7, 1)), amb=((.02, .03, .06), .3))}[modo]; f = Vector(foco)
    for n, off, sz in (('p', (-1.5, -2.0, 1.5), 1.1), ('r', (1.9, -1.8, .4), 2.0), ('c', (1.1, 1.7, 1.5), .7)):
        l = bpy.data.lights.new('L' + n, 'AREA'); l.energy = k[n][0] * escala ** 2; l.color = k[n][1]; l.size = sz * escala; o = nuevo('L' + n, l); o.location = f + Vector(off) * escala; o.rotation_euler = (f - o.location).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('m'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*k['amb'][0], 1); b.inputs[1].default_value = k['amb'][1]
def camara(pos, mira, focal=50, foco=None, f=1.8, res=(1242, 2208), spp=24):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; s.render.resolution_x, s.render.resolution_y = res; s.render.resolution_percentage = 100
    d = bpy.data.cameras.new('cam'); o = nuevo('cam', d); s.camera = o; o.location = pos; v = Vector(mira) - Vector(pos); o.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler(); d.lens = focal; d.sensor_fit = 'VERTICAL'; d.sensor_height = 36; d.dof.use_dof = True; d.dof.aperture_fstop = f / 1.0; d.dof.focus_distance = (Vector(foco) - Vector(pos)).length if foco else v.length
    c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 5; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; s.render.use_persistent_data = True
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; return o
