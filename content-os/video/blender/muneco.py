"""Muñecos para Blender (Cycles): cabezas y manos fundidas como plastilina, ojos con párpados, boca pegada a la cara,
pelo a mechones y brazos con codo. Todo se mueve con pose(**). El muñeco mira hacia -Y; medidas en metros de juguete."""
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

MATS = {}
def mat(n, col=(.8, .8, .8), r=.5, bump=0, esc=60, sss=0, coat=0, metal=0, trans=0, emi=0, var=.08, img=None, ruido=None, ior=1.45, sheen=0):
    """Material con rugosidad variada, un poco de variación de color y relieve fino."""
    if n in MATS: return MATS[n]
    M = bpy.data.materials.new(n); M.use_nodes = True; N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = (*col, 1); I['Roughness'].default_value = r; I['Metallic'].default_value = metal; I['IOR'].default_value = ior
    I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.09, .035, .02); I['Subsurface Scale'].default_value = .35
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .12; I['Transmission Weight'].default_value = trans; I['Sheen Weight'].default_value = sheen
    tc = N.new('ShaderNodeTexCoord')
    if img:
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img, check_existing=True); L.new(tc.outputs['UV'], t.inputs[0]); L.new(t.outputs[0], I['Base Color'])
        if emi: L.new(t.outputs[0], I['Emission Color']); I['Emission Strength'].default_value = emi
    else:
        if emi: I['Emission Color'].default_value = (*col, 1); I['Emission Strength'].default_value = emi
        if var:
            z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 7; z.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], z.inputs['Vector'])
            hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = (*col, 1); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = 1 - var * 2; mr.inputs[4].default_value = 1 + var * 2
            L.new(z.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs['Value']); L.new(hs.outputs[0], I['Base Color'])
            m2 = N.new('ShaderNodeMapRange'); m2.inputs[3].default_value = max(0, r - .12); m2.inputs[4].default_value = min(1, r + .12); L.new(z.outputs[0], m2.inputs[0]); L.new(m2.outputs[0], I['Roughness'])
    if bump:
        z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = esc; z.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], z.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .004; L.new(z.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], I['Normal'])
    MATS[n] = M; return M

def piel(n, col, rosa=(.85, .28, .22), viejo=0):
    """Piel con dispersión, mofletes y nariz sonrosados (por distancia) y poro fino."""
    if n in MATS: return MATS[n]
    M = mat(n, col, .48, bump=.25 + .35 * viejo, esc=45, sss=.22, var=.03); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']
    ant = b.inputs['Base Color'].links[0].from_socket; tc = N.new('ShaderNodeTexCoord'); out = ant
    for c, rad, f in (((.15, -.2, -.075), .1, .5), ((-.15, -.2, -.075), .1, .5), ((0, -.32, -.025), .075, .55 + .2 * viejo), ((.29, .02, 0), .09, .35), ((-.29, .02, 0), .09, .35)):
        vm = N.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = c; L.new(tc.outputs['Object'], vm.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs[1].default_value = 0; mr.inputs[2].default_value = rad; mr.inputs[3].default_value = f; mr.inputs[4].default_value = 0; L.new(vm.outputs['Value'], mr.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (*rosa, 1); L.new(mr.outputs[0], mx.inputs[0]); L.new(out, mx.inputs[6]); out = mx.outputs[2]
    L.new(out, b.inputs['Base Color']); return M

def tela(n, col, punto=False, franja=None, r=.85):
    """Tejido: trama fina o punto gordo; franja = (color, ancho) pinta la camisa que asoma por delante."""
    if n in MATS: return MATS[n]
    M = mat(n, col, r, sheen=.35, var=.05); N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord')
    alt = None
    for eje in ('X', 'Z'):
        w = N.new('ShaderNodeTexWave'); w.bands_direction = eje; w.inputs['Scale'].default_value = 14 if punto else 48; w.inputs['Distortion'].default_value = .6; L.new(tc.outputs['Object'], w.inputs['Vector'])
        if alt is None: alt = w.outputs[1]
        else: mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(alt, mu.inputs[0]); L.new(w.outputs[1], mu.inputs[1]); alt = mu.outputs[0]
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55 if punto else .3; bp.inputs['Distance'].default_value = .01 if punto else .003; L.new(alt, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    if franja:
        c2, an = franja; s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0]); ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(s.outputs[0], ab.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .12; mr.inputs[2].default_value = .5; mr.inputs[3].default_value = 0; mr.inputs[4].default_value = an; L.new(s.outputs[2], mr.inputs[0])
        lt = N.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; L.new(ab.outputs[0], lt.inputs[0]); L.new(mr.outputs[0], lt.inputs[1])
        ly = N.new('ShaderNodeMath'); ly.operation = 'LESS_THAN'; ly.inputs[1].default_value = 0; L.new(s.outputs[1], ly.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(lt.outputs[0], mu.inputs[0]); L.new(ly.outputs[0], mu.inputs[1])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (*c2, 1); L.new(b.inputs['Base Color'].links[0].from_socket, mx.inputs[6]); L.new(mu.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], b.inputs['Base Color'])
    return M

def pon(o, m=None, padre=None, suave=True):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if padre: o.parent = padre
    if suave and o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def nuevo(n, me): o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); return o
def vacio(n, loc=(0, 0, 0), padre=None): o = nuevo(n, None); o.location = loc; o.parent = padre; o.empty_display_size = .05; return o
_ESF = {}
def _unidad(seg):   # esfera de radio 1 (vértices y caras), se calcula una vez por número de segmentos
    if seg not in _ESF:
        n = seg // 2; vs = [(0, 0, 1)] + [(math.sin(math.pi * i / n) * math.cos(math.tau * j / seg), math.sin(math.pi * i / n) * math.sin(math.tau * j / seg), math.cos(math.pi * i / n)) for i in range(1, n) for j in range(seg)] + [(0, 0, -1)]; f = lambda i, j: 1 + (i - 1) * seg + j % seg; u = len(vs) - 1
        fs = [(0, f(1, j), f(1, j + 1)) for j in range(seg)] + [(f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)) for i in range(1, n - 1) for j in range(seg)] + [(u, f(n - 1, j + 1), f(n - 1, j)) for j in range(seg)]; _ESF[seg] = (vs, fs)
    return _ESF[seg]
def esfera(loc, r, seg=32):   # sin operadores de Blender: con muchos muñecos en escena eran lentísimos
    r = (r, r, r) if not hasattr(r, '__len__') else r; vs, fs = _unidad(seg); me = bpy.data.meshes.new('Sphere'); me.from_pydata([(loc[0] + x * r[0], loc[1] + y * r[1], loc[2] + z * r[2]) for x, y, z in vs], [], fs); o = nuevo('Sphere', me); return o
_AP = {}
def fundir(partes, vox=.012, suav=8, n='fundido'):
    """Une esferas/cápsulas en una sola masa, como plastilina."""
    vs, fs = [], []
    for p in partes: k = len(vs); m = p.matrix_basis; vs += [m @ v.co for v in p.data.vertices]; fs += [[k + i for i in q.vertices] for q in p.data.polygons]; d = p.data; bpy.data.objects.remove(p); bpy.data.meshes.remove(d)
    me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs)
    if 'esc' not in _AP: _AP['esc'] = bpy.data.scenes.new('taller')   # escena vacía donde se aplican los modificadores sin recalcular el bar entero
    T_ = _AP['esc']; o = bpy.data.objects.new(n, me); T_.collection.objects.link(o); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = suav; s.factor = .5
    with bpy.context.temp_override(scene=T_, view_layer=T_.view_layers[0]): dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    fin = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); fin.name = n; bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return nuevo(n, fin)
def capsula(a, b, r1, r2=None, n=7):
    a, b = Vector(a), Vector(b); r2 = r2 or r1; return [esfera(a.lerp(b, i / (n - 1)), r1 + (r2 - r1) * i / (n - 1), 16) for i in range(n)]
def tubos(n, lineas, m, padre=None, res=3):
    """Muchos tubos afilados en un solo objeto: lineas = [([puntos], radio, [factor de radio por punto])]."""
    c = bpy.data.curves.new(n, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = res; c.resolution_u = 5; c.use_fill_caps = True
    for pts, r, f in lineas:
        s = c.splines.new('BEZIER'); cerrado = len(pts) > 3 and (Vector(pts[0]) - Vector(pts[-1])).length < 1e-5
        if cerrado: pts = pts[:-1]; s.use_cyclic_u = True
        s.bezier_points.add(len(pts) - 1)
        for bp, p, k in zip(s.bezier_points, pts, f): bp.co = p; bp.radius = r * k; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = nuevo(n, c); c.materials.append(m); o.parent = padre; return o

PIELES = {'clara': (.80, .47, .33), 'media': (.66, .35, .22), 'oscura': (.27, .125, .07), 'vieja': (.76, .43, .31)}
_VIEJAS = []
def jubila(o):   # quita una boca de la escena, pero no libera su memoria todavía: si se libera ya, Cycles puede tomar la boca nueva por la anterior
    for c in list(o.users_collection): c.objects.unlink(o)
    o.parent = None; _VIEJAS.append((o, o.data))
    while len(_VIEJAS) > 900: x, d = _VIEJAS.pop(0); bpy.data.objects.remove(x); (bpy.data.curves if isinstance(d, bpy.types.Curve) else bpy.data.meshes).remove(d)
class Muneco:
    def __init__(s, n, tono='clara', viejo=0, pelo='corto', cpelo=(.05, .03, .02), ropa=(.1, .3, .6), punto=False, camisa=None, pantalon=(.05, .06, .1), barriga=0, bigote=None, barba=None, gafas=None,
                 delantal=None, iris=(.12, .06, .03), esc=1, nariz=1, cejas=None, gorro=None, labios=(.55, .16, .13), pend=None, zapato=(.03, .02, .02), cej=1.0):
        s.n = n; s.rng = random.Random(n); R = s.root = vacio(n); R.scale = (esc,) * 3; s.esc = esc; s.objs = None
        s.cuerpo = vacio(n + '_cuerpo', (0, 0, .42), R); s.cab = vacio(n + '_cab', (0, -.01, .53), s.cuerpo); sk = s.sk = piel('piel_' + n, PIELES.get(tono, tono), viejo=viejo)
        # cabeza
        P = [esfera((0, 0, .03), (.27, .255, .275)), esfera((0, -.035, -.12), (.215 + .02 * viejo, .19, .16)), esfera((.13, -.14, -.085), .092 + .012 * viejo), esfera((-.13, -.14, -.085), .092 + .012 * viejo)]
        P += [esfera((0, -.285, -.025), (.056 * nariz, .066 * nariz, .05 * nariz)), esfera((0, -.25, .03), (.032, .04, .07))]
        P += [esfera((x * .278, .03, -.01), (.03, .055, .075 + .02 * viejo)) for x in (1, -1)]
        if viejo: P += [esfera((x * .04 * nariz, -.262, -.035), .032 * nariz) for x in (1, -1)]
        h = s.head = pon(fundir(P, .0105, 9, n + '_cabeza'), sk, s.cab); h.location = (0, 0, .235); s.C = Vector((0, 0, .235))
        s.bvh = BVHTree.FromPolygons([v.co.copy() for v in h.data.vertices], [p.vertices[:] for p in h.data.polygons])
        s.cara = vacio(n + '_cara', s.C, s.cab); F = s.cara
        # ojos, párpados y bolsas
        s.ojos = []; s.par = []; s.parb = []; Rj = s.Rj = .077; mo = s._ojo(n, iris)
        for x in (1, -1):
            c = Vector((x * .101, -.192, .06)); o = pon(esfera((0, 0, 0), Rj, 40), mo, F); o.location = c; s.ojos.append(o)
            for lst, k in ((s.par, 1), (s.parb, -1)):
                l = esfera((0, 0, 0), Rj * 1.1, 40); me = l.data; import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z * k < -.0005], context='VERTS'); bm.to_mesh(me); bm.free()
                so = l.modifiers.new('g', 'SOLIDIFY'); so.thickness = .006; so.offset = 0; pon(l, sk, F); l.location = c; lst.append(l)
        # cejas
        cc = cejas or cpelo; mc = mat(n + '_ceja', cc, .7, var=.1); s.cejas = []
        for x in (1, -1):
            e = vacio(n + '_ce', (x * .1, -.262, .165), F); L = []; nn = 9 if viejo else 5
            for i in range(nn):
                a = -.065 + .13 * i / (nn - 1); L.append(([(a, .012 * abs(a) * 10 - .004, -.012), (a + x * .012, -.012 + .1 * abs(a), .006), (a + x * .03, -.004 + .12 * abs(a), .014 + .006 * s.rng.random())], .0135 * cej, [.8, 1, .25]))
            s.cejas.append((e, tubos(n + '_ceja', L, mc, e)))
        s.mb = mat('boca', (.09, .008, .01), .5, var=0); s.ml = mat('labio_' + n, labios, .42, sss=.1, var=.03); s.md = mat('dientes', (.92, .88, .8), .2, coat=.4, var=0); s.mt = mat('lengua', (.62, .12, .12), .35, sss=.2, var=0); s.boca = []
        s.zb = -.165 if bigote else -.142
        # pelo
        mp = s.mp = mat(n + '_pelo', cpelo, .55, var=.14, sheen=.2); s._pelo(pelo, mp, viejo)
        if bigote:
            L = []; mb = mat(n + '_big', bigote, .6, var=.08, sheen=.3)
            for x in (1, -1):
                for i in range(13):
                    u = i / 12; z = -.078 - .03 * u + s.rng.uniform(-.004, .004); p0 = (x * (.004 + .03 * u), -.292 + .018 * u, z); p1 = (x * (.075 + .02 * u), -.272 + .012 * u, z - .022 - .012 * u); p2 = (x * (.15 - .025 * u), -.208 - .012 * u, z - .062 + .014 * u); L.append(([p0, p1, p2], .0165, [.75, 1.05, .2]))
            tubos(n + '_bigote', L, mb, F)
        if barba:
            L = []; mb = mat(n + '_bar', barba, .65, var=.12)
            for i in range(150):
                a = s.rng.uniform(-1.45, 1.45); z = s.rng.uniform(-.27, -.09 - .02 * (abs(a) < .5) * 4)
                if abs(a) < .42 and z > -.205: continue
                p = s.sup(math.sin(a) * .27, z, a)
                if p: q, no = p; L.append(([q - no * .006, q + no * .014 + Vector((0, 0, -.02)), q + no * .012 + Vector((0, 0, -.05))], .017, [1, .9, .2]))
            tubos(n + '_barba', L, mb, F)
        if gafas:
            mg = mat(n + '_gaf', gafas, .25, coat=.6, var=0); L = []
            for x in (1, -1):
                L.append(([(x * .1 + .096 * math.cos(t), -.292 + .02 * (abs(x * .1 + .096 * math.cos(t)) / .19) ** 2, .055 + .088 * math.sin(t)) for t in [i * math.tau / 12 for i in range(13)]], .0085, [1] * 13)); L.append(([(x * .187, -.27, .06), (x * .26, -.13, .06), (x * .285, .02, .05)], .007, [1] * 3))
            L.append(([(-.016, -.29, .06), (0, -.305, .068), (.016, -.29, .06)], .008, [1] * 3)); tubos(n + '_gafas', L, mg, F)
        if viejo:  # arrugas
            ma = mat(n + '_arr', tuple(c * .72 for c in PIELES.get(tono, tono)), .6, var=0); L = []
            for z in (.215, .245):
                L.append(([s.supo(x, z + .008 * math.cos(x * 14), .0) for x in (-.1, -.05, 0, .05, .1)], .0035, [.2, 1, 1, 1, .2]))
            for x in (1, -1): L += [([s.supo(x * .172, -.0 - k * .02, 0), s.supo(x * .2, .006 - k * .028, 0), s.supo(x * .222, .012 - k * .036, 0)], .003, [1, 1, .2]) for k in (0, 1)]
            tubos(n + '_arrugas', L, ma, F)
        if pend: [pon(esfera((x * .287, .0, -.1), .018, 20), mat(n + '_pend', pend, .2, metal=1), F) for x in (1, -1)]
        if gorro:
            mg = tela(n + '_gorro', gorro, True)
            g = pon(fundir([esfera((.02, .03, .285), (.3, .285, .06)), esfera((0, .03, .235), (.255, .24, .055)), esfera((.02, .02, .352), (.015, .015, .03))], .011, 5, n + '_boina'), mg, F); g.rotation_euler = (.08, .12, 0)
        # tronco
        b = barriga; T = [esfera((0, .005, .36), (.19, .14, .16)), esfera((0, -.02 - b * .5, .19), (.205 + b, .165 + b, .19)), esfera((0, .0, .05), (.19 + b * .7, .15 + b * .6, .12))] + [esfera((x * .165, .005, .425), .078) for x in (1, -1)]
        s.tr = pon(fundir(T, .013, 6, n + '_tronco'), tela(n + '_ropa', ropa, punto, camisa), s.cuerpo); s.bt = BVHTree.FromPolygons([v.co.copy() for v in s.tr.data.vertices], [p.vertices[:] for p in s.tr.data.polygons])
        pon(fundir(capsula((0, 0, .44), (0, -.01, .56), .082, .078), .012, 3, n + '_cuello'), sk, s.cuerpo)
        col = camisa[0] if camisa else tuple(min(1, c * 1.15) for c in ropa); tubos(n + '_solapa', [([(.095 * math.sin(t), -.01 - .092 * math.cos(t), .5 - .025 * math.cos(t)) for t in [-2.6 + 5.2 * i / 8 for i in range(9)]], .02, [1] * 9)], tela(n + '_col', col), s.cuerpo)
        if camisa: [pon(esfera(p, (.012, .006, .012), 16), mat(n + '_bot', (.9, .87, .8), .25, coat=.5), s.cuerpo) for p in [s._st(0, z) for z in (.42, .33)] if p]
        if delantal: s._delantal(delantal)
        # brazos, manos, piernas
        s.mr = tela(n + '_ropa', ropa, punto, camisa); s.mm = tela(n + '_manga', ropa, punto); s.br = []; s.manos = []; s.pun = []
        for x in (1, -1):
            c = tubos(n + '_brazo', [([(x * .2, 0, .8), (x * .3, 0, .6), (x * .3, -.1, .5)], .064, [1.05, .98, .88])], s.mm, R, 5); c.data.resolution_u = 14; s.br.append(c)
            s.pun.append(tubos(n + '_puno', [([(math.cos(t) * .052, math.sin(t) * .052, 0) for t in [i * math.tau / 8 for i in range(9)]], .017, [1] * 9)], tela(n + '_pu', col if camisa else tuple(min(1, c * 1.2) for c in ropa)), R)); s.manos.append({k: s._mano(k, x) for k in ('relax', 'puno', 'indice')})
        s.mpan = tela(n + '_pan', pantalon); s.mz = mat(n + '_zap', zapato, .3, coat=.3); s.pi = []; s.za = []
        for x in (1, -1):
            s.pi.append(tubos(n + '_pierna', [([(x * .1, 0, .42), (x * .1, 0, .22), (x * .1, 0, .07)], .082, [1.05, .95, .85])], s.mpan, R, 5)); z = pon(fundir([esfera((0, -.05, .04), (.062, .115, .045)), esfera((0, .01, .06), (.055, .06, .055))], .012, 4, n + '_zapato'), s.mz, R); s.za.append(z)
        s.pose()
    def _st(s, x, z, d=.0):
        h = s.bt.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0))); return h[0] + h[1] * d if h[0] else None
    def sup(s, x, z, a=0):  # punto de la cara y normal (en coordenadas de la cara)
        d = Vector((-math.sin(a), math.cos(a), 0)); h = s.bvh.ray_cast(Vector((x, 0, z)) - d * 1.2 + Vector((0, 0, 0)), d); return (h[0], h[1]) if h[0] else None
    def supo(s, x, z, d=.0): p = s.sup(x, z); return p[0] + p[1] * d if p else Vector((x, -.2, z))
    def _ojo(s, n, iris):
        M = mat(n + '_ojo', (.93, .91, .88), .08, coat=1, var=0); N = M.node_tree.nodes; L = M.node_tree.links; tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeVectorMath'); nz.operation = 'NORMALIZE'; L.new(tc.outputs['Object'], nz.inputs[0])
        dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.inputs[1].default_value = (0, -1, 0); L.new(nz.outputs[0], dt.inputs[0]); r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; r.color_ramp.interpolation = 'LINEAR'
        e[0].position = .0; e[0].color = (.93, .9, .86, 1); e[1].position = 1; e[1].color = (0.003, .003, .004, 1)
        for p, c in ((.775, (.93, .91, .88, 1)), (.79, (iris[0] * .25, iris[1] * .25, iris[2] * .25, 1)), (.82, (*iris, 1)), (.905, tuple(min(1, k * 1.9) for k in iris) + (1,)), (.918, (.003, .003, .004, 1))): q = e.new(p); q.color = c
        L.new(dt.outputs['Value'], r.inputs[0]); L.new(r.outputs[0], N['Principled BSDF'].inputs['Base Color']); return M
    def _pelo(s, tipo, m, viejo):
        L = []; rg = s.rng; F = s.cara; cr = Vector((0, 0, .03)); rad = Vector((.27, .255, .275))
        def cuero(th, ph, k=1.0): return cr + Vector((math.sin(ph) * math.sin(th) * rad.x, -math.cos(th) * math.sin(ph) * rad.y, math.cos(ph) * rad.z)) * k   # th=0 cara, ph=0 coronilla
        def mechon(th, ph, dth, dph, r, k0=1.0, k1=1.07): return ([cuero(th, ph, k0), cuero(th + dth * .5, ph + dph * .5, k1), cuero(th + dth, ph + dph, 1.03)], r, [.8, 1.05, .22])
        if tipo in ('calvo', 'boina'):
            for i in range(150):
                th = rg.uniform(1.5, math.tau - 1.5); ph = rg.uniform(1.18, 1.95) + .12 * (abs(th - math.pi) < .5)
                L.append(mechon(th, ph, .12 * (1 if th < math.pi else -1), .3, .026, .98, 1.1))
        elif tipo == 'corto':
            for i in range(330):
                th = rg.uniform(0, math.tau); lim = .92 + .75 * min(1, max(0, (abs(math.remainder(th, math.tau)) - .55) / .8)); ph = lim * math.sqrt(rg.random()); L.append(mechon(th, ph, .25, min(.42, lim + .08 - ph + .1), .03))
            for i in range(24): x = -.16 + .32 * i / 23; L.append(([(x * .8, -.16, .275), (x + .03, -.235, .27 + .02 * rg.random()), (x + .075, -.245, .215)], .028, [1, 1, .2]))
        elif tipo == 'rizos':
            P = []
            for i in range(120):
                th = rg.uniform(0, math.tau); lim = .95 + .85 * min(1, max(0, (abs(math.remainder(th, math.tau)) - .55) / .8)); ph = lim * math.sqrt(rg.random()); c = cuero(th, ph, 1.08); r = rg.uniform(.032, .05); a0 = rg.uniform(0, 6.28); ux = c.cross(Vector((.3, .5, .8))).normalized(); uy = c.cross(ux).normalized()
                L.append(([c + (ux * math.cos(a0 + t) + uy * math.sin(a0 + t)) * r + c.normalized() * .004 * t for t in (0, 1.2, 2.4, 3.6, 4.8, 6.0, 7.2)], .017, [.5, 1, 1, 1, 1, 1, .4]))
            pon(esfera((0, .02, .06), (.272, .255, .268)), m, F)
        elif tipo in ('mono', 'coletas', 'melena'):
            for i in range(300):
                th = rg.uniform(0, math.tau); lim = .95 + .95 * min(1, max(0, (abs(math.remainder(th, math.tau)) - .55) / .7)); ph = lim * math.sqrt(rg.uniform(0, 1)); a = math.remainder(th, math.tau); L.append(mechon(th, ph, .5 * (1 if a > 0 else -1) * (abs(a) < 2.6), .22, .028))
            if tipo == 'mono':
                c = Vector((0, .09, .345))
                for i in range(34): t = i * .37; u = i / 34 * math.pi; L.append(([c + Vector((math.cos(t + k) * .085 * math.sin(max(.35, u)), math.sin(t + k) * .085 * math.sin(max(.35, u)), .075 * math.cos(u))) for k in (0, .7, 1.4, 2.1)], .024, [.6, 1, 1, .4]))
                pon(esfera(c, .075), m, F)
            if tipo == 'coletas':
                for x in (1, -1):
                    c = Vector((x * .285, .06, .1)); pon(esfera(c, .038), mat(s.n + '_goma', (.9, .12, .2), .35, coat=.4), F)
                    for i in range(22): a = i * .9; q = Vector((math.cos(a) * .035, math.sin(a) * .05, 0)); L.append(([c, c + q * 1.3 + Vector((x * .07, .01, -.05)), c + q * .9 + Vector((x * .085, .02, -.17)), c + Vector((x * .06, .015, -.25))], .026, [.7, 1.1, 1, .15]))
            if tipo == 'melena':
                for i in range(130):
                    th = rg.uniform(1.25, math.tau - 1.25); p = cuero(th, 1.4, 1.03); o = Vector((p.x, p.y, 0)).normalized(); L.append(([p, p + o * .035 + Vector((0, 0, -.13)), p + o * .025 + Vector((0, 0, -.27 - .05 * rg.random()))], .03, [1, 1, .2]))
        if L: tubos(s.n + '_mechones', L, m, F)
    def _delantal(s, col):
        vs = []; fs = []; nx, nz = 18, 26
        for j in range(nz + 1):
            z = .455 - .5 * j / nz; w = .1 + (.105 * min(1, max(0, (j / nz - .22) * 6)))
            for i in range(nx + 1):
                x = -w + 2 * w * i / nx; p = s._st(x, max(z, .02), .012); y = p.y if p else -.12; vs.append((x, y - .004 - .008 * max(0, (j / nz - .3)) * math.sin(i * 1.3), z))
        for j in range(nz):
            for i in range(nx): a = j * (nx + 1) + i; fs.append((a, a + nx + 1, a + nx + 2, a + 1))
        me = bpy.data.meshes.new('del'); me.from_pydata(vs, [], fs); o = nuevo(s.n + '_delantal', me); so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = .012; o.modifiers.new('s', 'SUBSURF').render_levels = 1; m = tela(s.n + '_del', col); pon(o, m, s.cuerpo)
        tubos(s.n + '_tiras', [([s._st(x * .09, .45, .012), Vector((x * .1, -.09, .505)), Vector((x * .09, .03, .53)), Vector((0, .1, .5))], .011, [1] * 4) for x in (1, -1)], m, s.cuerpo)
        p = s._st(0, .16, .02); bo = tubos(s.n + '_bolsillo', [([(-.075, p.y, .2), (0, p.y - .01, .197), (.075, p.y, .2)], .007, [1] * 3), ([(-.075, p.y, .2), (-.072, p.y, .13), (0, p.y - .008, .115), (.072, p.y, .13), (.075, p.y, .2)], .004, [1] * 5)], m, s.cuerpo)
    def _mano(s, tipo, x):  # palma hacia abajo (-Z), dedos hacia -Y; x=1 mano de la derecha de la imagen
        k = ('mano_' + tipo + '_' + s.sk.name)
        if k in bpy.data.meshes: me = bpy.data.meshes[k]
        else:
            P = [esfera((0, -.045, 0), (.05, .055, .03)), esfera((0, -.005, 0), (.04, .04, .034))]
            for i in range(4):
                bx = -.036 + .024 * i; lg = (.056, .066, .062, .05)[i]; dob = tipo == 'puno' or (tipo == 'indice' and i != 0)
                if dob: P += capsula((bx, -.088, .008), (bx, -.1, -.022), .0145, n=4) + capsula((bx, -.1, -.022), (bx, -.062, -.036), .0135, n=4)
                else: P += capsula((bx, -.085, .004), (bx * 1.18, -.092 - lg, -.006 if tipo == 'relax' else .004), .0145, .0125, n=7)
            P += capsula((-.045, -.02, -.006), (-.076, -.062, -.012), .0165, .014) if tipo != 'puno' else capsula((-.045, -.03, -.016), (-.02, -.092, -.042), .016, .014)
            o = fundir(P, .0065, 4, k); me = o.data; me.name = k; bpy.data.objects.remove(o)
        o = nuevo(s.n + '_mano_' + tipo, me); pon(o, s.sk, s.root); return o
    # ------------------------------------------------------------------ pose
    def pose(s, sent=0, incl=(0, 0, 0), cab=(0, 0, 0), sube=0, mirada=(0, 0), parp=.12, pinf=.0, triste=0, ceja=0, cejag=0, boca=(0, .07, .25), ma=None, mb=None, tipoa='relax', tipob='relax', gira=(0, 0), girb=(0, 0), paso=0, squash=0):
        """ma/mb = mano derecha/izquierda de la imagen (x>0 / x<0) en coordenadas del muñeco; boca=(abre, ancho, sonrisa)."""
        c = s.cuerpo; c.location = (0, 0, (.50 if sent else .42) + sube); c.rotation_euler = incl; c.scale = (1 + squash * .5, 1 + squash * .5, 1 - squash); s.cab.rotation_euler = cab
        for i, x in enumerate((1, -1)):
            s.ojos[i].rotation_euler = (-mirada[1], 0, mirada[0])
            s.par[i].rotation_euler = Euler((-.8 + 1.2 * parp, 0, 0)).to_matrix().to_euler(); s.par[i].rotation_euler.rotate(Euler((0, x * triste * .42, 0)))
            s.parb[i].rotation_euler = (.72 - pinf * .75, 0, 0)
            e, o = s.cejas[i]; e.location = (x * (.1 - .006 * triste), -.262 + .02 * max(0, ceja), .165 + .035 * ceja); e.rotation_euler = (0, x * (.42 * triste - .5 * cejag), 0)
        s._boca(*boca); bpy.context.view_layer.update() if False else None
        M = Matrix.LocRotScale(c.location, c.rotation_euler, c.scale)
        for i, (x, m, tp, g) in enumerate(((1, ma, tipoa, gira), (-1, mb, tipob, girb))):
            sh = M @ Vector((x * .188, 0, .42)); m = Vector(m) if m is not None else M @ Vector((x * .285, -.05, .02)); d = m - sh; l = min(d.length, getattr(s, 'largo', .72)); a = max(.255, l * .51); m = sh + d.normalized() * l
            h = math.sqrt(max(0, a * a - (l / 2) ** 2)); dn = d.normalized(); pr = Vector((x * .75, .35, -.6)); pr = (pr - dn * pr.dot(dn)).normalized(); el = sh + dn * l / 2 + pr * h
            bz = s.br[i].data.splines[0].bezier_points; fin = m
            for bp, p in zip(bz, (sh, el, fin)): bp.co = p
            v = (fin - el).normalized(); zz = Vector((0, 0, 1)) if abs(v.z) < .85 else Vector((0, -1, 0)) * (1 if v.z > 0 else -1); yy = -v; xx = yy.cross(zz).normalized(); zz = xx.cross(yy).normalized(); Rm = Matrix((xx, yy, zz)).transposed()
            s.pun[i].matrix_basis = Matrix.LocRotScale(fin - v * .012, (Matrix((xx, zz, -yy)).transposed()).to_quaternion(), None)
            for k, o in s.manos[i].items():
                on = k == tp; o.hide_render = not on
                if on: o.matrix_basis = Matrix.LocRotScale(fin, (Rm @ Euler((g[0], g[1], 0)).to_matrix()).to_quaternion(), Vector((-x, 1, 1)))
        for i, x in enumerate((1, -1)):
            bz = s.pi[i].data.splines[0].bezier_points; f = math.sin(paso) * x
            pts = ((x * .1, .0, .5), (x * .115, -.3, .47), (x * .115, -.32, .08)) if sent else ((x * .1, 0, .43 + sube), (x * .102, -.05 * max(0, f) - .02, .24 + .03 * max(0, f)), (x * .1, -.12 * f, .07 + .07 * max(0, math.cos(paso) * x) * (paso != 0)))
            for bp, p in zip(bz, pts): bp.co = p
            s.za[i].location = (pts[2][0], pts[2][1], pts[2][2] - .07)
        return s
    def _boca(s, ab, an, so):
        s._boca2(ab, an, so)
        for o in s.boca: o.visible_camera = s.head.visible_camera   # la boca se rehace en cada pose
    def _boca2(s, ab, an, so):
        for o in s.boca: jubila(o)
        s.boca = []; z0 = s.zb; F = s.cara; n = 11
        arr = [(an * math.sin(-math.pi / 2 + math.pi * i / (n - 1))) for i in range(n)]; curv = lambda x: so * .42 * (x * x) / max(an, .02) * 1.0
        if ab < .06: s.boca.append(tubos('labio', [([s.supo(x, z0 + curv(x), .002) for x in arr], .0085, [.45] + [1] * (n - 2) + [.45])], s.ml, F)); return
        hh = .012 + .085 * ab; up = [(x, z0 + curv(x) + hh * .32 * math.sqrt(max(0, 1 - (x / an) ** 2))) for x in arr]; lo = [(x, z0 + curv(x) - hh * .95 * math.sqrt(max(0, 1 - (x / an) ** 2))) for x in arr]
        def parche(a, b, m, d, k=6):
            vs = []; fs = []; q = len(a)
            for j in range(k + 1):
                for (x1, z1), (x2, z2) in zip(a, b): u = j / k; vs.append(s.supo(x1 + (x2 - x1) * u, z1 + (z2 - z1) * u, d))
            for j in range(k):
                for i in range(q - 1): w = j * q + i; fs.append((w, w + 1, w + q + 1, w + q))
            me = bpy.data.meshes.new('b'); me.from_pydata(vs, [], fs); s.boca.append(pon(nuevo('boca', me), m, F))
        parche(up, lo, s.mb, .0025)
        if ab > .22:
            td = [(x * .8, z) for x, z in up[1:-1]]; parche([(x, z - .003) for x, z in td], [(x, z - min(.02, hh * .3)) for x, z in td], s.md, .0045, 2)
            tl = [(x * .62, z + hh * .06) for x, z in lo[1:-1]]; parche([(x, z + hh * .42 * math.sqrt(max(0, 1 - (x / (an * .62)) ** 2))) for x, z in tl], tl, s.mt, .0042, 3)
        an_ = [s.supo(x, z, .003) for x, z in up] + [s.supo(x, z, .003) for x, z in reversed(lo[1:-1])]; an_.append(an_[0]); s.boca.append(tubos('labio', [(an_, .0085, [1] * len(an_))], s.ml, F))
    def todos(s):
        r = []; 
        def rec(o):
            for c in o.children: r.append(c); rec(c)
        rec(s.root); return [o for o in r if o.type != 'EMPTY']
