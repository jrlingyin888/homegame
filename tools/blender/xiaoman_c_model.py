"""Xiaoman concept C in the shared animation rest space (+Z up, -Y forward)."""

from math import cos, exp, hypot, pi, sin, sqrt

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import xiaoman_model as base


PALETTE = {
    "skin": ("E5A069", 0.68, 0.0),
    "ear": ("CD8A61", 0.70, 0.0),
    "lip": ("C48165", 0.63, 0.0),
    "mouth": ("743C2B", 0.65, 0.0),
    "lid": ("603D29", 0.75, 0.0),
    "hair": ("1E1815", 0.56, 0.0),
    "hair_sheen": ("29211C", 0.56, 0.0),
    "band": ("D87246", 0.64, 0.0),
    "ink": ("110C0A", 0.42, 0.0),
    "iris": ("190F0A", 0.42, 0.0),
    "eye_white": ("DDC9B0", 0.58, 0.0),
    "glint": ("FFF6E6", 0.39, 0.0),
    "ivory": ("DFCCAA", 0.81, 0.0),
    "cotton": ("EAB654", 0.85, 0.0),
    "denim": ("294664", 0.87, 0.0),
    "denim_light": ("77848B", 0.87, 0.0),
    "pocket": ("344F6A", 0.85, 0.0),
    "stitch": ("A98659", 0.83, 0.0),
    "brass": ("C09755", 0.45, 0.34),
    "leather": ("844724", 0.76, 0.0),
    "sole": ("D6BF98", 0.82, 0.0),
}

PONY_ROOT = (-0.153, 0.108, 1.671)
PONY_JOINT = (-0.254, 0.187, 1.644)
PONY_END = (-0.269, 0.222, 1.474)


def _armature(collection):
    rig = base._armature(collection)
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    pony = bones.new("ponytail")
    pony.head, pony.tail = PONY_ROOT, PONY_JOINT
    pony.parent = bones["head"]
    tip = bones.new("ponytail_tip")
    tip.head, tip.tail = PONY_JOINT, PONY_END
    tip.parent = pony
    tip.use_connect = True
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def _materials():
    materials = {}
    for name, (hex_color, roughness, metallic) in PALETTE.items():
        material = bpy.data.materials.new(f"Xiaoman C / {name.replace('_', ' ').title()}")
        color = tuple(base._linear(hex_color[i:i + 2]) for i in (0, 2, 4)) + (1.0,)
        material.diffuse_color = color
        material.roughness = roughness
        material.metallic = metallic
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = color
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        if name.startswith("hair"):
            shader.inputs["Specular IOR Level"].default_value = 0.29
        if name in {"ink", "iris"}:
            shader.inputs["Specular IOR Level"].default_value = 0.23
        materials[name] = material

    skin = materials["skin"].node_tree
    tint = skin.nodes.new("ShaderNodeVertexColor")
    tint.layer_name = "Skin Tint"
    skin.links.new(tint.outputs["Color"], skin.nodes.get("Principled BSDF").inputs["Base Color"])

    shirt = materials["cotton"]
    # A packed, repeating image keeps the knit bands visible in a glTF export.
    image = bpy.data.images.new("Xiaoman C / Knit stripe", width=4, height=64, alpha=False)
    colors = [tuple(int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1,)
              for color in ("F4E2BA", "E9AD44")]
    image.pixels.foreach_set([channel for row in range(64)
                               for channel in colors[int(row >= 28)] * 4])
    image.update()
    image.pack()
    nodes = shirt.node_tree.nodes
    stripe = nodes.new("ShaderNodeTexImage")
    stripe.image = image
    shirt.node_tree.links.new(stripe.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"])
    return materials


def _shirt_uv(body, cotton):
    data = body.data
    uv = data.uv_layers.new(name="Knit")
    for polygon in data.polygons:
        if data.materials[polygon.material_index] != cotton:
            continue
        for index in polygon.loop_indices:
            x, y, z = data.vertices[data.loops[index].vertex_index].co
            sleeve = max(0.0, abs(x) - 0.16)
            uv.data[index].uv = (0.25, (z + sleeve * 0.29 + y * 0.023) / 0.032)


def _skin_tint(body, head_start):
    data = body.data
    layer = data.color_attributes.new(name="Skin Tint", type="BYTE_COLOR", domain="CORNER")
    raw = PALETTE["skin"][0]
    skin = tuple(int(raw[i:i + 2], 16) / 255 for i in (0, 2, 4))
    tint = (.78, .36, .22)
    for polygon in data.polygons:
        is_skin = data.materials[polygon.material_index].name.endswith(' / Skin')
        for loop_index in polygon.loop_indices:
            if not is_skin:
                layer.data[loop_index].color = (1, 1, 1, 1)
                continue
            vertex_index = data.loops[loop_index].vertex_index
            x, y, z = data.vertices[vertex_index].co
            amount = 0.0
            if vertex_index >= head_start and y < 0:
                cheek = base._gaussian(abs(x), z, .110, 1.507, .045, .033)
                dimple = base._gaussian(abs(x), z, .060, 1.466, .010, .013)
                nose = base._gaussian(x, z, 0, 1.532, .033, .019)
                amount = (.18 * cheek + .34 * dimple + .08 * nose) * base._smoothstep(.02, .11, -y)
            layer.data[loop_index].color_srgb = (*[a + amount * (b - a) for a, b in zip(skin, tint)], 1.0)


def _shorts(mesh):
    # Keep the shared connected seat and crotch. Tailor the leg portion by
    # tapering the old ankle-to-thigh profile into a roomy mid-thigh opening.
    start = len(mesh.points)
    base._trousers(mesh)
    for i in range(start, len(mesh.points)):
        x, y, z = mesh.points[i]
        if z >= 0.655:
            continue
        sign = 1 if x > 0 else -1
        center = sign * 0.113
        height, width, depth = base._profile_at((
            (.150, .548, 1.62, 1.61), (.194, .584, 1.46, 1.45),
            (.347, .612, 1.27, 1.29), (.485, .633, 1.14, 1.13),
            (.655, .655, 1.00, 1.00),
        ), z)
        point = (center + (x - center) * width, y * depth, height)
        mesh.points[i] = point
        mesh.weights[i] = base._leg_weights(".L" if sign > 0 else ".R", point)

    for sign, suffix in ((1, ".L"), (-1, ".R")):
        x = sign * 0.113
        def weights(point):
            return base._leg_weights(suffix, point)

        # Tapered calves, a softly flattened knee and a small heelward calf swell.
        profile = (
            (0.0, 0.128, 0.039, 0.041), (0.001, 0.166, 0.039, 0.042),
            (0.004, 0.198, 0.042, 0.045), (0.010, 0.248, 0.049, 0.052),
            (0.012, 0.298, 0.055, 0.062), (0.007, 0.346, 0.059, 0.065),
            (-0.007, 0.385, 0.059, 0.060), (-0.013, 0.414, 0.061, 0.064),
            (-0.010, 0.439, 0.064, 0.065), (-0.003, 0.476, 0.069, 0.070),
            (0.001, 0.513, 0.073, 0.077), (0.002, 0.549, 0.075, 0.079),
            (0.003, 0.586, 0.072, 0.075),
        )
        base._loft(mesh, [(x, *row) for row in profile], "skin", weights, 36)


def _overalls(mesh):
    torso = base._torso_weights
    fabric = BVHTree.FromPolygons(mesh.points, mesh.faces)

    def fitted(surface, x, z, side, gap):
        hit, _, _, _ = surface.ray_cast((x, side, z), (0, -side, 0))
        return (x, hit.y + side * gap if hit is not None else side * .10, z)

    bib = (
        (.909, .155), (.937, .148), (.980, .138), (1.032, .128), (1.081, .120), (1.123, .117),
    )
    rows = [[fitted(fabric, width * u / 12, z, -1, .006)
             for u in range(-12, 13)] for z, width in bib]
    base._panel(mesh, rows, "denim", torso)
    for side in (0, -1):
        base._line(mesh, [(x * 0.96, y - 0.006, z) for x, y, z in (row[side] for row in rows)],
                   0.0017, "stitch", torso)
    base._line(mesh, [(x, y - 0.002, z - 0.004) for x, y, z in rows[-1]], 0.0016, "stitch", torso)

    bib_surface = BVHTree.FromPolygons(mesh.points, mesh.faces)
    pocket = (
        (.970, .045), (.980, .070), (1.010, .073), (1.062, .074),
    )
    patch = [[fitted(bib_surface, width * u / 6,
                     z - .012 * (1 - abs(u / 6)) if row == 0 else z, -1, .0035)
              for u in range(-6, 7)] for row, (z, width) in enumerate(pocket)]
    base._panel(mesh, patch, "pocket", torso)
    edge = [row[0] for row in reversed(patch)] + patch[0][1:-1] + [row[-1] for row in patch]
    base._line(mesh, [(x, y - 0.002, z) for x, y, z in edge], 0.0017, "stitch", torso)
    base._line(mesh, [(x, y - 0.002, z - 0.003) for x, y, z in patch[-1]],
               0.002, "stitch", torso)

    for sign in (-1, 1):
        strap = [
            (sign * x, y, z) for x, y, z in (
                (0.100, -0.108, 1.106), (0.106, -0.108, 1.139), (0.112, -0.102, 1.168),
                (0.122, -0.087, 1.216), (0.127, -0.064, 1.252), (0.129, -0.037, 1.273),
                (0.128, -0.008, 1.284), (0.126, 0.025, 1.282), (0.123, 0.054, 1.266),
                (0.113, 0.084, 1.235), (0.084, 0.106, 1.194), (0.054, 0.121, 1.152),
                (0.024, 0.126, 1.105), (0.0, 0.125, 1.071), (-0.037, 0.125, 1.018),
                (-0.076, 0.122, 0.969), (-0.105, 0.112, 0.924),
            )
        ]
        strap = [fitted(fabric, x, z, 1, .009) if y > .06 and z < 1.245 else (x, y, z)
                 for x, y, z in strap]
        # Lift the outer strap over the other through the crossed section.
        if sign > 0:
            strap = [(x, y + 0.013 * exp(-((z - 1.072) / 0.051) ** 2) * (y > 0), z)
                     for x, y, z in strap]
        base._tube(mesh, [(*p, 0.023, 0.0056) for p in strap], "denim", torso, 12)
        for edge in (-1, 1):
            marks = []
            for i, point in enumerate(strap):
                tangent = Vector(strap[min(i+1, len(strap)-1)]) - Vector(strap[max(i-1, 0)])
                normal = Vector((0, -tangent.z, tangent.y)).normalized()
                along = normal.cross(tangent).normalized()
                marks.append(Vector(point) + 0.018 * edge * along + 0.0049 * normal)
            base._line(mesh, marks, 0.00145, "stitch", torso, reference=(1, 0, 0))

        base._ellipsoid(mesh, (sign * 0.100, -0.115, 1.111), (0.013, 0.007, 0.013),
                        "brass", torso)
        buckle = ((-0.021, -0.008), (-0.021, 0.008), (0.021, 0.008),
                  (0.021, -0.008), (-0.021, -0.008))
        base._line(mesh, [(sign * (0.108 + x), -0.115, 1.151 + z - 0.15 * x) for x, z in buckle],
                   0.0026, "brass", torso)
        base._ellipsoid(mesh, (sign * 0.151, -0.064, 0.915), (0.009, 0.004, 0.009),
                        "brass", torso, 12, 8)
        side_pocket = [(sign * x, y, z) for x, y, z in (
            (0.140, -0.073, 0.907), (0.145, -0.078, 0.877),
            (0.158, -0.070, 0.850), (0.176, -0.054, 0.824), (0.192, -0.036, 0.803),
        )]
        base._line(mesh, side_pocket, 0.0023, "stitch", torso)

        suffix = ".L" if sign > 0 else ".R"
        def seat(point):
            return base._leg_weights(suffix, point)

        rear = [[fitted(fabric, sign * (0.093 + u * w),
                        z - (0.018 * (1 - abs(u)) if i == 0 else 0), 1, .0045)
                 for u in (1, 0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.75, -1)]
                for i, (z, w) in enumerate(((0.733, 0.041), (0.762, 0.052), (0.806, 0.055), (0.829, 0.057)))]
        if sign < 0:
            rear = [row[::-1] for row in rear]
        base._panel(mesh, rear, "pocket", seat)
        seam = [row[0] for row in reversed(rear)] + rear[0][1:-1] + [row[-1] for row in rear] + rear[-1][-2::-1]
        base._line(mesh, [(x, y + 0.0015, z) for x, y, z in seam], 0.0015, "stitch", seat)

    def belt_ring(z, width, depth, over_bib):
        return [(width * cos(a), .010 + depth * sin(a) + min(0, sin(a)) * over_bib, z)
                for a in base._angles(48)]

    mesh.shell([belt_ring(*row) for row in (
        (.883, .194, .123, 0), (.892, .194, .124, .003),
        (.932, .177, .122, .009), (.940, .172, .117, .009),
    )], "denim", torso, caps=False)
    for row in ((.892, .194, .125, .003), (.931, .178, .123, .009)):
        ring = belt_ring(*row)
        base._line(mesh, ring + ring[:1], 0.0015, "stitch", torso, reference=(0, 0, 1))
    fly = [(0.003, -0.115, 0.883), (0.012, -0.115, 0.849), (0.013, -0.109, 0.812),
           (0.011, -0.107, 0.777), (0.003, -0.106, 0.760)]
    base._line(mesh, fly, 0.0019, "stitch", torso)


def _sneakers(mesh):
    start = len(mesh.faces)
    base._footwear(mesh)
    socks = {i for face, material in zip(mesh.faces[start:], mesh.face_materials[start:])
             if material == "ivory" for i in face}
    for i in socks:
        x, y, z = mesh.points[i]
        center = .113 if x > 0 else -.113
        scale = .78 + .22 * base._smoothstep(.099, .128, z)
        mesh.points[i] = (center + (x - center) * scale, y * scale, z)
    for sign, suffix in ((1, ".L"), (-1, ".R")):
        x = sign * 0.113
        foot, shin = "foot" + suffix, "shin" + suffix
        def sock_weight(point):
            return base._blend(foot, shin, base._smoothstep(0.067, 0.156, point[2]))

        rings = []
        for z, width, depth in ((0.124, .049, .058), (.138, .051, .059), (.15, .055, .06),
                                (.16, .054, .059), (.177, .053, .057), (.182, .050, .054),
                                (.181, .046, .050)):
            rings.append([(x + (width + .0014 * cos(20 * a)) * cos(a),
                           .001 + (depth + .0014 * cos(20 * a)) * sin(a), z)
                          for a in base._angles(80)])
        mesh.shell(rings, "ivory", sock_weight, caps=False)
        for offset in (0, 0.0037):
            positions = [(x + .030 * u, -.134 - .017 * (1-u*u) + offset,
                          .074 - .015 * u*u) for u in (-1, -.7, -.35, 0, .35, .7, 1)]
            base._line(mesh, positions, 0.0022, "ivory", foot)
        for i in range(4):
            y = -.133 + .014 * i
            z = .075 + .0105 * i
            end = .021 - .001 * i
            for slope in (-1, 1):
                base._line(mesh, [(x - end, y - slope * .006, z - slope * .004),
                                  (x, y, z + .004),
                                  (x + end, y + slope * .006, z + slope * .004)],
                           .0030, "ivory", foot)


# Height, half-width, center Y, front depth, and rear depth of the skull.
HEAD = (
    (1.369, .002, -.051, .002, .002), (1.380, .065, -.046, .052, .063),
    (1.403, .108, -.035, .076, .089), (1.437, .137, -.020, .105, .112),
    (1.475, .154, -.009, .128, .127), (1.512, .173, .000, .147, .140),
    (1.552, .182, .005, .152, .150), (1.594, .181, .008, .151, .151),
    (1.643, .178, .011, .150, .151), (1.683, .168, .012, .144, .143),
    (1.723, .144, .014, .126, .124), (1.758, .105, .016, .096, .093),
    (1.782, .062, .017, .055, .052), (1.796, .002, .017, .002, .002),
)


def _face_y(x, z, shape=None):
    shape = shape if shape is not None else base._profile_at(HEAD, z)
    g = base._gaussian
    return (base._face_y(x, z, shape)
            + .009 * g(x, z, 0, 1.527, .026, .016)
            + .012 * g(abs(x), z, .060, 1.466, .010, .013)
            - .0035 * g(abs(x), z, .103, 1.489, .038, .035))


def _head(mesh):
    rings = []
    for i in range(77):
        z = HEAD[0][0] + (HEAD[-1][0] - HEAD[0][0]) * (1 - cos(pi * i / 76)) / 2
        shape = base._profile_at(HEAD, z)
        width, cy, _, back = shape
        rings.append([(width * cos(a), _face_y(width * cos(a), z, shape) if sin(a) < 0
                       else cy + back * sin(a), z) for a in base._angles(100)])
    mesh.shell(rings, "skin", base._head_weights)
    for sign in (-1, 1):
        base._ellipsoid(mesh, (sign * .174, -.006, 1.527),
                        (.028, .030, .047), "skin", "head", 24, 14)
        base._ellipsoid(mesh, (sign * .184, -.029, 1.529),
                        (.014, .010, .029), "ear", "head", 18, 12)
        helix = [(sign * x, y, z) for x, y, z in (
            (.175, -.034, 1.549), (.188, -.034, 1.550), (.192, -.037, 1.538),
            (.190, -.038, 1.526), (.182, -.038, 1.514), (.179, -.033, 1.507),
        )]
        base._line(mesh, helix, .0047, "skin", "head")


def _eyes(mesh):
    for sign in (-1, 1):
        cx, cz = sign * .070, 1.577
        width, upper, lower = .042, .019, .014

        def arch(u):
            return max(0, 1 - u*u) ** .63

        def boundary(x, upward):
            u = (x - cx) / width
            return cz + sign * .005 * u + arch(u) * (upper if upward else -lower)

        def surface(x, z):
            u = (x - cx) / width
            mid = cz + sign * .005 * u
            span = abs(boundary(x, z >= mid) - mid)
            v = (z - mid) / max(.0001, span)
            return _face_y(x, z) - .0018 - .008 * arch(u) * max(0, 1 - v*v)

        ix, iz = cx + sign * .004, cz + .0015
        angles = base._angles(56)
        rim, iris = [], []
        for a in angles:
            # Intersect each ray with the almond opening so the dark iris
            # disappears cleanly underneath the lids from a grazing angle.
            dx, dz = cos(a), sin(a)
            lo, hi = 0.0, .058
            for _ in range(16):
                r = (lo + hi) / 2
                x, z = ix + r * dx, iz + r * dz
                if abs(x - cx) < width and boundary(x, False) <= z <= boundary(x, True):
                    lo = r
                else:
                    hi = r
            r = min(.0235, lo * .977)
            rim.append((ix + lo * dx, iz + lo * dz))
            iris.append((ix + r * dx, iz + r * dz))

        center = mesh.vertex((ix, surface(ix, iz), iz), "head")
        previous = None
        for t, material in ((.48, "ink"), (.88, "iris"), (1.0, "ink"),
                            (1.32, "eye_white"), (1.68, "eye_white"), (2, "eye_white")):
            points = []
            for (x, z), (rx, rz) in zip(iris, rim):
                if t <= 1:
                    px, pz = ix + t * (x - ix), iz + t * (z - iz)
                else:
                    px, pz = x + (t - 1) * (rx - x), z + (t - 1) * (rz - z)
                points.append((px, surface(px, pz), pz))
            ring = mesh.ring(points, "head")
            if previous is None:
                for i in range(len(ring)):
                    mesh.face((center, ring[i], ring[(i + 1) % len(ring)]), material)
            else:
                mesh.bridge(ring, previous, material)
            previous = ring

        for x, z, r in ((ix - .005, iz + .006, .0036), (ix + .005, iz - .005, .0015)):
            base._oval_disc(mesh, x, z, r, r, lambda a, b: surface(a, b) - .0013, "glint", 16)

        for upward, material, thickness in ((True, "ink", .0021), (False, "ear", .0012)):
            points = []
            for i in range(29):
                x = cx - width * cos(pi*i/28)
                z = boundary(x, upward)
                points.append((x, surface(x, z) - .0006, z))
            base._line(mesh, points, thickness, material, "head")

        brow = []
        for i in range(18):
            t = i / 17
            x = sign * (.032 + .083 * t)
            z = 1.614 + .012 * sin(pi * t) + .004 * t
            r = .0006 + .004 * sin(pi * t) ** .6
            brow.append((x, _face_y(x, z) - .0014, z, r * .6, r))
        base._tube(mesh, brow, "hair", "head", 8, reference=(0, 1, 0))


def _smile(mesh):
    for sign in (-1, 1):
        base._oval_disc(mesh, sign * .020, 1.512, .0035, .0018,
                        lambda x, z: _face_y(x, z) - .0013, "lid", 18)

    z0, width = 1.454, .049
    def lip(a):
        u, v = cos(a), sin(a)
        return width * u, .014 * u*u + (.0080 if v > 0 else .0090) * v

    def skin(x, z):
        return _face_y(x, z) - .0018 - .0022 * base._gaussian(x, z, 0, z0, .037, .012)

    base._disc(mesh, (0, z0), lip, skin, "lip", 40, 5)

    def opening(a):
        u, v = cos(a), sin(a)
        return .0475 * u, .013 * u*u + (.0038 if v > 0 else .0048) * v

    base._disc(mesh, (0, z0 + .0009), opening, lambda x, z: skin(x, z) - .0012, "mouth", 40, 5)
    teeth = []
    for raised in (0, 1):
        row = []
        for i in range(21):
            u = i / 10 - 1
            x = .038 * u
            z = z0 + .002 + .0095 * u*u + raised * .0029 * (1 - u*u)
            row.append((x, skin(x, z) - .0021, z))
        teeth.append(row)
    base._panel(mesh, teeth, "glint", "head")


CAP = (
    (1.412, .107, .047, .088), (1.449, .147, .033, .127),
    (1.490, .177, .024, .148), (1.535, .191, .018, .163),
    (1.581, .194, .014, .167), (1.627, .195, .012, .169),
    (1.672, .188, .013, .165), (1.713, .169, .016, .148),
    (1.750, .145, .017, .128), (1.780, .114, .018, .100),
    (1.804, .074, .019, .069), (1.820, .034, .021, .032),
    (1.826, .001, .022, .001),
)


def _hairline(a):
    angle = (a + pi) % (2*pi) - pi
    profile = (
        (0.0, 1.695), (.32, 1.722), (.63, 1.684), (1.04, 1.606),
        (1.34, 1.567), (1.53, 1.581), (1.75, 1.578), (2.00, 1.490),
        (2.40, 1.445), (pi, 1.423),
    )
    return base._profile_at(profile, abs(angle - .11))[0]


def _cap_point(a, z, offset=0):
    w, y, depth = base._profile_at(CAP, z)
    ribs = (.0020 * sin(27 * a + 15 * z) + .0008 * sin(49 * a + 21 * z))
    ribs *= 1 - base._smoothstep(1.77, 1.826, z)
    return (w + ribs + offset) * sin(a), y - (depth + ribs + offset) * cos(a), z


def _scalp(mesh):
    angles = base._angles(104)
    low = [_hairline(a) for a in angles]
    previous = mesh.ring([_cap_point(a, z + .005, -.013) for a, z in zip(angles, low)], "head")
    for i in range(31):
        t = sin(pi * i / 62)
        current = mesh.ring([_cap_point(a, z + (1.826 - z) * t) for a, z in zip(angles, low)], "head")
        mesh.bridge(previous, current, "hair")
        previous = current
    crown = mesh.vertex((0, .022, 1.826), "head")
    for i in range(len(previous)):
        mesh.face((previous[i], previous[(i + 1) % len(previous)], crown), "hair")

    # Comb the sides and nape toward the single tie.
    for i in range(42):
        side = i / 41
        azimuth = 1.07 + 4.1 * side
        target = 3.98 + .42 * side
        points = []
        start = _hairline(azimuth) + .009 + .026 * (i % 3)
        for j in range(25):
            t = j / 24
            a = azimuth + (target - azimuth) * t
            z = start + (1.678 - start) * t + .046 * sin(pi * t) * sin(pi * side)
            points.append(_cap_point(a, z, .0007))
        base._line(mesh, points, .0007 + .00013 * (i % 3), "hair_sheen", "head")


def _sample_path(path, count):
    profile = [(i / (len(path) - 1), *point) for i, point in enumerate(path)]
    return [base._profile_at(profile, i / (count - 1)) for i in range(count)]


def _fringe(mesh):
    # Swept locks sprout at the off-center part, with skin visible between tips.
    locks = (
        ((.040, 1.789, .019), (.005, 1.750, .040), (-.066, 1.712, .045),
         (-.118, 1.666, .026), (-.149, 1.611, .001)),
        ((.050, 1.781, .010), (.030, 1.737, .025), (-.003, 1.694, .023),
         (-.046, 1.662, .012), (-.069, 1.644, .0008)),
        ((.010, 1.789, .014), (-.056, 1.755, .031), (-.118, 1.711, .027),
         (-.154, 1.662, .019), (-.172, 1.566, .001)),
        ((-.031, 1.793, .013), (-.092, 1.747, .026), (-.147, 1.693, .025),
         (-.177, 1.632, .014), (-.179, 1.558, .001)),
        ((.054, 1.785, .013), (.090, 1.743, .027), (.118, 1.694, .028),
         (.153, 1.645, .018), (.169, 1.600, .0008)),
        ((.075, 1.783, .012), (.121, 1.739, .023), (.147, 1.681, .021),
         (.174, 1.630, .016), (.187, 1.557, .001)),
        ((.088, 1.774, .007), (.107, 1.736, .011), (.119, 1.692, .009),
         (.132, 1.659, .006), (.148, 1.631, .0008)),
    )
    for index, lock in enumerate(locks):
        path = _sample_path(lock, 31)
        rows = []
        for i, (x, z, width) in enumerate(path):
            before, after = path[max(0, i - 1)], path[min(i + 1, len(path) - 1)]
            dx, dz = after[0] - before[0], after[1] - before[1]
            length = hypot(dx, dz)
            row = []
            for u in (-1, -.75, -.48, -.22, 0, .27, .52, .78, 1):
                px, pz = x + width * u * dz / length, z - width * u * dx / length
                w, cy, d = base._profile_at(CAP, pz)
                cap = cy - d * sqrt(max(.01, 1 - (px / w) ** 2))
                skin = _face_y(px, pz)
                # Over the crown the locks sit flush with the cap. At the
                # eyelid and cheek they taper back almost to the skin.
                cover = base._smoothstep(1.60, 1.77, pz)
                height = (.002 + .007 * (1 - u*u)) * sin(pi * (.08 + .90 * i / 30))
                outward = min(skin - .005 - .020 * cover, cap - .001)
                row.append((px, outward - height - .0012 * index, pz))
            rows.append(row)
        base._panel(mesh, rows, "hair" if index % 3 else "hair_sheen", "head")
        for column in (2, 5, 7):
            base._line(mesh, [(x, y - .0008, z) for x, y, z in (row[column] for row in rows[2:-1])],
                       .00088, "hair_sheen", "head")

    for sign in (-1, 1):
        wisps = (
            ((.172, -.050, 1.622), (.185, -.057, 1.581), (.185, -.063, 1.533),
             (.174, -.077, 1.488), (.151, -.082, 1.459)),
            ((.177, -.017, 1.584), (.201, -.035, 1.545), (.194, -.050, 1.500),
             (.181, -.058, 1.468), (.165, -.064, 1.450)),
        )
        for j, wisp in enumerate(wisps):
            path = _sample_path([(sign*x, y, z + (.011 if sign > 0 else 0)) for x, y, z in wisp], 23)
            radii = [.0003 + (.0029 - .0008*j) * (1 - i/22) ** .8 for i in range(23)]
            base._tube(mesh, [(*point, r, r * .64) for point, r in zip(path, radii)],
                       "hair", "head", 8, reference=(0, 1, 0))


def _ponytail(mesh):
    def weights(point):
        return base._blend("ponytail_tip", "ponytail", base._smoothstep(1.60, 1.69, point[2]))

    root = (
        (*PONY_ROOT, .028, .031), (-.174, .122, 1.675, .025, .027),
        (-.199, .141, 1.679, .035, .034), (-.231, .169, 1.681, .045, .044),
        (-.257, .191, 1.660, .052, .051), (-.275, .202, 1.624, .048, .048),
        (-.288, .213, 1.585, .039, .040), (-.288, .225, 1.544, .023, .029),
        (-.281, .234, 1.505, .010, .016), (-.265, .235, 1.481, .0012, .0012),
    )
    profile = _sample_path(root, 38)
    base._tube(mesh, profile, "hair", weights, 40, reference=(0, 0, 1))

    gathered = (
        (-.113, .078, 1.653, .060, .059), (-.135, .094, 1.662, .054, .057),
        (-.152, .108, 1.668, .043, .042), (-.165, .119, 1.673, .032, .031),
        (-.178, .127, 1.676, .023, .024),
    )
    base._tube(mesh, _sample_path(gathered, 20), "hair", "head", 32, reference=(0, 0, 1))
    elastic = (
        (-.170, .119, 1.674, .030, .031), (-.175, .122, 1.675, .032, .033),
        (-.180, .126, 1.675, .031, .032), (-.183, .128, 1.676, .030, .031),
        (-.186, .131, 1.677, .033, .034), (-.191, .135, 1.678, .035, .035),
        (-.196, .139, 1.678, .033, .033),
    )
    base._tube(mesh, _sample_path(elastic, 22), "band", "ponytail", 32, reference=(0, 0, 1))

    # Carve the silhouette with leaf-shaped, overlapping locks and flyaways.
    for i in range(13):
        angle = 2*pi*i/13
        path = []
        for j, (x, y, z, w, d) in enumerate(profile[8:]):
            t = j / (len(profile) - 9)
            a = angle + .29 * sin(pi * t)
            separation = sin(pi * t) ** .7
            spread = .013 * t + .005 * sin(3*i) * t
            rx, ry = (w + spread) * cos(a), (d + spread) * sin(a)
            radius = .0012 + .009 * separation
            path.append((x + .82 * rx, y + .82 * ry, z + .022 * t * cos(1.7*i),
                         radius, radius * .76))
        base._tube(mesh, path, "hair_sheen" if i % 3 == 0 else "hair",
                   weights, 10, reference=(0, 1, 0))


def build_character():
    """Build Xiaoman C in the active collection and return her armature."""
    collection = bpy.context.collection
    rig = _armature(collection)
    materials = _materials()

    body = base._Mesh()
    base._shirt(body)
    base._arms(body)
    _shorts(body)
    _overalls(body)
    _sneakers(body)
    head_start = len(body.points)
    _head(body)
    mesh = body.build("Xiaoman C Body", rig, collection, materials)
    _shirt_uv(mesh, materials["cotton"])
    _skin_tint(mesh, head_start)

    details = base._Mesh()
    _eyes(details)
    _smile(details)
    _scalp(details)
    _fringe(details)
    _ponytail(details)
    details.build("Xiaoman C Head Details", rig, collection, materials)
    return rig
