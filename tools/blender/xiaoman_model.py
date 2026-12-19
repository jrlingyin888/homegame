"""Procedural Xiaoman character in Blender rest coordinates (+Z up, -Y forward)."""

from math import cos, exp, hypot, pi, sin, sqrt

import bpy
from mathutils import Vector


PALETTE = {
    "skin": ("EAB28D", 0.66, 0.0),
    "rose": ("C98173", 0.66, 0.0),
    "face_line": ("9D594E", 0.68, 0.0),
    "hair": ("282126", 0.48, 0.0),
    "hair_sheen": ("342A2B", 0.47, 0.0),
    "ink": ("24191A", 0.44, 0.0),
    "hazel": ("684830", 0.34, 0.0),
    "eye_white": ("E9DCCC", 0.53, 0.0),
    "ivory": ("F5EADF", 0.57, 0.0),
    "cotton": ("F2D58B", 0.81, 0.0),
    "denim": ("829473", 0.83, 0.0),
    "denim_light": ("93A285", 0.83, 0.0),
    "stitch": ("627965", 0.79, 0.0),
    "brass": ("DBAF58", 0.40, 0.25),
    "leather": ("B67755", 0.59, 0.0),
    "sole": ("79503C", 0.79, 0.0),
}


def _linear(channel):
    value = int(channel, 16) / 255.0
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def _materials():
    materials = {}
    for name, (hex_color, roughness, metallic) in PALETTE.items():
        material = bpy.data.materials.new(f"Xiaoman / {name.replace('_', ' ').title()}")
        color = tuple(_linear(hex_color[i:i + 2]) for i in (0, 2, 4)) + (1.0,)
        material.diffuse_color = color
        material.roughness = roughness
        material.metallic = metallic
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = color
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        materials[name] = material
    return materials


def _armature(collection):
    data = bpy.data.armatures.new("Xiaoman Skeleton")
    rig = bpy.data.objects.new("Xiaoman", data)
    collection.objects.link(rig)
    rig.show_in_front = True
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    def add(name, head, tail, parent=None, connected=False):
        bone = data.edit_bones.new(name)
        bone.head = head
        bone.tail = tail
        bone.roll = 0.0
        if parent:
            bone.parent = data.edit_bones[parent]
            bone.use_connect = connected

    add("pelvis", (0, 0, 0.76), (0, 0, 0.91))
    add("spine", (0, 0, 0.91), (0, 0, 1.22), "pelvis", True)
    add("neck", (0, 0, 1.22), (0, 0, 1.37), "spine", True)
    add("head", (0, 0, 1.37), (0, 0, 1.76), "neck", True)
    for suffix, sign in ((".L", 1), (".R", -1)):
        shoulder = (sign * 0.203, 0, 1.22)
        elbow = (sign * 0.253, 0, 0.982)
        wrist = (sign * 0.278, -0.012, 0.793)
        hip = (sign * 0.113, 0, 0.76)
        knee = (sign * 0.113, -0.012, 0.412)
        ankle = (sign * 0.113, 0, 0.091)
        add("upper_arm" + suffix, shoulder, elbow, "spine")
        add("forearm" + suffix, elbow, wrist, "upper_arm" + suffix, True)
        add("hand" + suffix, wrist, (sign * 0.293, -0.019, 0.697), "forearm" + suffix, True)
        add("thigh" + suffix, hip, knee, "pelvis")
        add("shin" + suffix, knee, ankle, "thigh" + suffix, True)
        add("foot" + suffix, ankle, (sign * 0.113, -0.122, 0.06), "shin" + suffix, True)

    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def _smoothstep(low, high, value):
    t = min(1.0, max(0.0, (value - low) / (high - low)))
    return t * t * (3.0 - 2.0 * t)


def _blend(first, second, amount):
    return ((first, 1.0 - amount), (second, amount))


def _torso_weights(point):
    return _blend("pelvis", "spine", _smoothstep(0.86, 1.01, point[2]))


def _neck_weights(point):
    z = point[2]
    if z < 1.29:
        return _blend("spine", "neck", _smoothstep(1.22, 1.29, z))
    return _blend("neck", "head", _smoothstep(1.34, 1.425, z))


def _head_weights(point):
    _, y, z = point
    head = max(_smoothstep(1.355, 1.422, z), 1.0 - _smoothstep(-0.082, -0.032, y))
    return _blend("neck", "head", head)


def _arm_weights(suffix, point):
    x, _, z = point
    if z > 1.145:
        arm = 0.55 + 0.45 * _smoothstep(0.15, 0.27, abs(x))
        arm += (1.0 - arm) * (1.0 - _smoothstep(1.145, 1.247, z))
        return _blend("spine", "upper_arm" + suffix, arm)
    if z > 0.87:
        return _blend("forearm" + suffix, "upper_arm" + suffix, _smoothstep(0.923, 1.043, z))
    return _blend("hand" + suffix, "forearm" + suffix, _smoothstep(0.756, 0.831, z))


def _leg_weights(suffix, point):
    x, _, z = point
    if z > 0.57:
        hip = max(_smoothstep(0.68, 0.85, z), 1.0 - _smoothstep(0.0, 0.092, abs(x)))
        return _blend("thigh" + suffix, "pelvis", hip)
    return _blend("shin" + suffix, "thigh" + suffix, _smoothstep(0.35, 0.48, z))


class _Mesh:
    """Collect surfaces into one skinned mesh with shared material slots."""

    def __init__(self):
        self.points = []
        self.weights = []
        self.faces = []
        self.face_materials = []

    def vertex(self, point, weights):
        index = len(self.points)
        self.points.append(tuple(point))
        self.weights.append(weights(point) if callable(weights) else weights)
        return index

    def face(self, indices, material):
        self.faces.append(tuple(indices))
        self.face_materials.append(material)

    def ring(self, points, weights):
        return [self.vertex(point, weights) for point in points]

    def bridge(self, first, second, material, closed=True):
        count = len(first)
        for index in range(count if closed else count - 1):
            following = (index + 1) % count
            self.face((first[index], first[following], second[following], second[index]), material)

    def shell(self, rings, material, weights, caps=True):
        previous = self.ring(rings[0], weights)
        if caps:
            self.face(reversed(previous), material)
        for points in rings[1:]:
            current = self.ring(points, weights)
            self.bridge(previous, current, material)
            previous = current
        if caps:
            self.face(previous, material)

    def build(self, name, rig, collection, materials):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.points, [], self.faces)
        data.update()
        slots = {name: index for index, name in enumerate(dict.fromkeys(self.face_materials))}
        for material in slots:
            data.materials.append(materials[material])
        for polygon, material in zip(data.polygons, self.face_materials):
            polygon.material_index = slots[material]
            polygon.use_smooth = True

        mesh = bpy.data.objects.new(name, data)
        collection.objects.link(mesh)
        mesh.parent = rig
        grouped = {}
        for index, weights in enumerate(self.weights):
            influences = ((weights, 1.0),) if isinstance(weights, str) else weights
            for bone, weight in influences:
                if weight > 0.0:
                    grouped.setdefault(bone, {}).setdefault(weight, []).append(index)
        for bone, groups in grouped.items():
            vertex_group = mesh.vertex_groups.new(name=bone)
            for weight, indices in groups.items():
                vertex_group.add(indices, weight, "REPLACE")

        modifier = mesh.modifiers.new("Xiaoman Skin", "ARMATURE")
        modifier.object = rig
        return mesh


def _angles(count):
    return [2.0 * pi * i / count for i in range(count)]


def _oval_ring(x, y, z, width, depth, count=24):
    return [(x + width * cos(a), y + depth * sin(a), z) for a in _angles(count)]


def _loft(mesh, profile, material, weights, count=24, caps=True):
    rings = [_oval_ring(*row, count) for row in profile]
    mesh.shell(rings, material, weights, caps)


def _tube(mesh, profile, material, weights, count=10, reference=(1, 0, 0), caps=True):
    centers = [Vector(row[:3]) for row in profile]
    reference = Vector(reference)
    rings = []
    angles = _angles(count)
    for index, (center, row) in enumerate(zip(centers, profile)):
        before = centers[max(0, index - 1)]
        after = centers[min(len(centers) - 1, index + 1)]
        tangent = (after - before).normalized()
        u = (reference - tangent * reference.dot(tangent)).normalized()
        v = tangent.cross(u)
        rings.append([center + u * (row[3] * cos(a)) + v * (row[4] * sin(a)) for a in angles])
    mesh.shell(rings, material, weights, caps)


def _ellipsoid(mesh, center, radii, material, weights, count=16, levels=10):
    x, y, z = center
    width, depth, height = radii
    south = mesh.vertex((x, y, z - height), weights)
    north = mesh.vertex((x, y, z + height), weights)
    previous = None
    for index in range(1, levels):
        latitude = pi * (index / levels - 0.5)
        radius = cos(latitude)
        ring = mesh.ring(_oval_ring(x, y, z + height * sin(latitude), width * radius, depth * radius, count), weights)
        if previous is None:
            for side in range(count):
                mesh.face((south, ring[(side + 1) % count], ring[side]), material)
        else:
            mesh.bridge(previous, ring, material)
        previous = ring
    for side in range(count):
        mesh.face((previous[side], previous[(side + 1) % count], north), material)


def _line(mesh, points, radius, material, weights, reference=(0, 1, 0)):
    count = len(points)
    profile = []
    for index, point in enumerate(points):
        taper = 0.45 if index in (0, count - 1) else 1.0
        profile.append((*point, radius * taper, radius * taper))
    _tube(mesh, profile, material, weights, count=6, reference=reference)


def _shirt(mesh):
    profile = (
        (0, 0.013, 0.898, 0.153, 0.092), (0, 0.010, 0.930, 0.155, 0.095),
        (0, 0.010, 0.993, 0.160, 0.101), (0, 0.008, 1.057, 0.175, 0.109),
        (0, 0.008, 1.125, 0.187, 0.117), (0, 0.010, 1.188, 0.197, 0.113),
        (0, 0.008, 1.231, 0.198, 0.093), (0, 0.009, 1.255, 0.181, 0.078),
        (0, 0.010, 1.273, 0.135, 0.068), (0, 0.009, 1.280, 0.072, 0.062),
    )
    count, bottom, top, half_opening = 36, 4, 8, 4
    openings = (range(-half_opening, half_opening), range(count // 2 - half_opening, count // 2 + half_opening))
    side_columns = {i % count for opening in openings for i in opening}
    hole_interiors = {i % count for opening in openings for i in list(opening)[1:]}
    rings = []
    for row, shape in enumerate(profile):
        rings.append([
            None if bottom < row < top and i in hole_interiors else mesh.vertex(point, _torso_weights)
            for i, point in enumerate(_oval_ring(*shape, count))
        ])
    mesh.face(reversed(rings[0]), "cotton")
    for row, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for i in range(count):
            if bottom <= row < top and i in side_columns:
                continue
            j = (i + 1) % count
            mesh.face((lower[i], lower[j], upper[j], upper[i]), "cotton")
    mesh.face(rings[-1], "cotton")

    for suffix, sign, center in ((".L", 1, 0), (".R", -1, count // 2)):
        h = half_opening
        # Traverse the hole in the same order as the removed torso faces.
        edge = ([(bottom, i) for i in range(-h, h + 1)]
                + [(row, h) for row in range(bottom + 1, top)]
                + [(top, i) for i in range(h, -h - 1, -1)]
                + [(row, -h) for row in range(top - 1, bottom, -1)])
        previous = [rings[row][(center + column) % count] for row, column in edge]
        directions = []
        for row, column in edge:
            up, across = 2.0 * (row - bottom) / (top - bottom) - 1.0, column / h
            length = hypot(up, across)
            directions.append((up / length, sign * across / length))

        for cx, cy, cz, rx, ry, rz, outer_round, inner_round, arm_share in (
            (0.223, 0.003, 1.193, 0.041, 0.080, 0.066, 0.015, 0.011, 0.58),
            (0.232, 0.002, 1.177, 0.055, 0.077, 0.062, 0.011, 0.013, 0.81),
            (0.237, 0.001, 1.153, 0.064, 0.073, 0.044, 0.003, 0.011, 0.96),
            (0.239, -0.002, 1.119, 0.066, 0.069, 0.013, 0.000, 0.003, 1.00),
            (0.241, -0.003, 1.106, 0.065, 0.067, 0.011, 0.000, 0.000, 1.00),
            (0.241, -0.003, 1.102, 0.061, 0.064, 0.010, 0.000, 0.000, 1.00),
        ):
            points = []
            for up, across in directions:
                x = cx + rx * up - outer_round * max(0.0, up) ** 2 + inner_round * min(0.0, up) ** 2
                points.append((sign * x, cy + ry * across, cz + rz * up))
            current = mesh.ring(points, _blend("spine", "upper_arm" + suffix, arm_share))
            mesh.bridge(previous, current, "cotton")
            previous = current
        mesh.face(previous, "cotton")

    _loft(mesh, (
        (0, 0.007, 1.272, 0.083, 0.072), (0, 0.007, 1.283, 0.082, 0.070),
        (0, 0.007, 1.296, 0.077, 0.065), (0, 0.008, 1.302, 0.075, 0.064),
        (0, 0.008, 1.303, 0.070, 0.060),
    ), "cotton", _torso_weights, 32, caps=False)
    _loft(mesh, (
        (0, 0.007, 1.246, 0.075, 0.066), (0, 0.008, 1.289, 0.071, 0.060),
        (0, 0.009, 1.321, 0.067, 0.059), (0, 0.010, 1.351, 0.066, 0.057),
        (0, 0.009, 1.383, 0.073, 0.065), (0, 0.003, 1.414, 0.080, 0.073),
        (0, 0.004, 1.443, 0.082, 0.071),
    ), "skin", _neck_weights, 28)


def _arms(mesh):
    for suffix, sign in ((".L", 1), (".R", -1)):
        def arm_weights(point):
            return _arm_weights(suffix, point)

        def mirror(profile):
            return [(sign * x, y, z, width, depth) for x, y, z, width, depth in profile]

        # Taper the covered upper arm into the underarm curve before the cuff.
        _tube(mesh, mirror((
            (0.211, 0.000, 1.203, 0.043, 0.051), (0.228, -0.002, 1.145, 0.033, 0.049),
            (0.232, -0.003, 1.123, 0.039, 0.050), (0.235, -0.004, 1.106, 0.047, 0.053),
            (0.237, -0.004, 1.086, 0.053, 0.055), (0.246, -0.004, 1.043, 0.049, 0.050),
            (0.251, -0.003, 1.013, 0.046, 0.046), (0.253, 0.000, 0.983, 0.046, 0.044),
            (0.256, -0.002, 0.957, 0.047, 0.044), (0.262, -0.005, 0.922, 0.044, 0.044),
            (0.269, -0.009, 0.876, 0.039, 0.041), (0.274, -0.011, 0.831, 0.032, 0.033),
            (0.278, -0.012, 0.801, 0.027, 0.030), (0.280, -0.015, 0.784, 0.026, 0.031),
            (0.283, -0.017, 0.767, 0.027, 0.036), (0.286, -0.015, 0.747, 0.025, 0.039),
            (0.287, -0.014, 0.728, 0.021, 0.034), (0.285, -0.013, 0.718, 0.016, 0.026),
        )), "skin", arm_weights, count=20)

        for y, length, radius in ((-0.043, 0.040, 0.010), (-0.023, 0.046, 0.010),
                                  (-0.003, 0.043, 0.0095), (0.016, 0.034, 0.0085)):
            _tube(mesh, mirror((
                (0.287, y, 0.736, radius * 1.12, radius * 1.12),
                (0.291, y, 0.727, radius, radius),
                (0.291, y - 0.001, 0.736 - length * 0.67, radius * 0.88, radius * 0.90),
                (0.286, y - 0.003, 0.736 - length * 0.92, radius * 0.68, radius * 0.70),
                (0.283, y - 0.004, 0.736 - length, radius * 0.24, radius * 0.27),
            )), "skin", "hand" + suffix, count=10)

        _tube(mesh, mirror((
            (0.278, -0.036, 0.773, 0.016, 0.015), (0.270, -0.052, 0.760, 0.014, 0.014),
            (0.267, -0.062, 0.746, 0.012, 0.012), (0.269, -0.064, 0.734, 0.009, 0.010),
            (0.271, -0.063, 0.729, 0.003, 0.004),
        )), "skin", "hand" + suffix, count=12)


LEG_PROFILE = (
    (0.000, 0.151, 0.057, 0.057), (0.000, 0.167, 0.061, 0.060),
    (0.002, 0.197, 0.063, 0.063), (0.001, 0.239, 0.066, 0.068),
    (-0.002, 0.292, 0.070, 0.073), (-0.008, 0.347, 0.073, 0.075),
    (-0.014, 0.390, 0.074, 0.076), (-0.014, 0.419, 0.077, 0.077),
    (-0.009, 0.449, 0.079, 0.080), (-0.005, 0.485, 0.082, 0.087),
    (-0.002, 0.532, 0.087, 0.095), (0.002, 0.584, 0.092, 0.101),
    (0.005, 0.633, 0.094, 0.108), (0.008, 0.655, 0.095, 0.108),
)


def _trousers(mesh):
    count = 28
    angles = _angles(count)
    crotch = {}
    outer = {}
    for suffix, sign in ((".L", 1), (".R", -1)):
        def leg_weights(point):
            return _leg_weights(suffix, point)

        x = sign * 0.113
        rings = [mesh.ring(_oval_ring(x, *row, count), leg_weights) for row in LEG_PROFILE]
        mesh.face(reversed(rings[0]), "denim")
        for first, second in zip(rings, rings[1:]):
            mesh.bridge(first, second, "denim")

        terminal = []
        for index, angle in enumerate(angles):
            across = cos(angle)
            depth = 0.009 + 0.111 * sin(angle)
            if across * sign > 1e-6:
                vertex = mesh.vertex((0.205 * across, depth, 0.795), leg_weights)
                outer[index] = vertex
            else:
                key = index if sign == 1 else (count // 2 - index) % count
                if key not in crotch:
                    point = (0, depth, 0.795 - 0.116 * abs(across) ** 0.85)
                    crotch[key] = mesh.vertex(point, "pelvis")
                vertex = crotch[key]
                if abs(across) <= 1e-6:
                    outer[index] = vertex
            terminal.append(vertex)

        middle = []
        for lower, upper in zip(rings[-1], terminal):
            below, above = mesh.points[lower], mesh.points[upper]
            middle.append(tuple(a + 0.56 * (b - a) for a, b in zip(below, above)))
        middle = mesh.ring(middle, leg_weights)
        mesh.bridge(rings[-1], middle, "denim")
        mesh.bridge(middle, terminal, "denim")

        _loft(mesh, (
            (x, 0.000, 0.150, 0.058, 0.058), (x, 0.000, 0.155, 0.063, 0.063),
            (x, 0.001, 0.172, 0.065, 0.065), (x, 0.002, 0.190, 0.065, 0.066),
            (x, 0.002, 0.194, 0.063, 0.065),
        ), "denim_light", leg_weights, 24, caps=False)
        seam = [(sign * (0.113 + width * 0.985), y - depth * 0.17, z)
                for y, z, width, depth in LEG_PROFILE[2:]]
        seam.extend((sign * width, 0.009 - 0.018, z) for z, width in ((0.730, 0.204), (0.795, 0.204)))
        _line(mesh, seam, 0.0017, "stitch", leg_weights)

    previous = [outer[index] for index in range(count)]
    for row in (
        (0, 0.010, 0.836, 0.203, 0.120), (0, 0.010, 0.874, 0.194, 0.121),
        (0, 0.010, 0.910, 0.179, 0.119), (0, 0.010, 0.936, 0.172, 0.118),
        (0, 0.010, 0.943, 0.170, 0.116),
    ):
        current = mesh.ring(_oval_ring(*row, count), _torso_weights)
        mesh.bridge(previous, current, "denim")
        previous = current
    mesh.face(previous, "denim")


def _footwear(mesh):
    for suffix, sign in ((".L", 1), (".R", -1)):
        x = sign * 0.113
        foot = "foot" + suffix

        def sock_weights(point):
            return _blend(foot, "shin" + suffix, _smoothstep(0.067, 0.156, point[2]))

        _loft(mesh, (
            (x, -0.006, 0.062, 0.056, 0.065), (x, -0.004, 0.096, 0.048, 0.058),
            (x, -0.002, 0.121, 0.047, 0.056), (x, 0.000, 0.143, 0.050, 0.057),
            (x, 0.000, 0.159, 0.053, 0.057), (x, 0.001, 0.172, 0.052, 0.055),
        ), "ivory", sock_weights, 20)

        def shoe_ring(y, z, width, depth):
            return [(x + width * cos(a) * (1.0 - 0.11 * sin(a)) + sign * 0.006 * sin(a),
                     y + depth * sin(a), z) for a in _angles(28)]

        sole = ((-0.057, 0.000, 0.071, 0.136), (-0.059, 0.006, 0.077, 0.142),
                (-0.060, 0.020, 0.078, 0.144), (-0.059, 0.028, 0.075, 0.139))
        mesh.shell([shoe_ring(*row) for row in sole], "sole", foot)
        upper = ((-0.059, 0.023, 0.075, 0.139), (-0.060, 0.038, 0.072, 0.137),
                 (-0.056, 0.054, 0.069, 0.126), (-0.046, 0.070, 0.064, 0.109),
                 (-0.028, 0.086, 0.060, 0.093), (-0.010, 0.105, 0.055, 0.073),
                 (-0.005, 0.117, 0.052, 0.067), (-0.004, 0.121, 0.049, 0.061))
        mesh.shell([shoe_ring(*row) for row in upper], "leather", foot)

        saddle = [(x + 0.060 * t, -0.084 - 0.007 * (1.0 - t * t),
                   0.083 - 0.036 * t * t, 0.008, 0.007) for t in (-1, -0.75, -0.5, 0, 0.5, 0.75, 1)]
        _tube(mesh, saddle, "leather", foot, count=8, reference=(0, 1, 0))
        _ellipsoid(mesh, (x + sign * 0.055, -0.087, 0.063), (0.005, 0.008, 0.008),
                   "brass", foot, count=10, levels=6)


def _panel(mesh, rows, material, weights):
    previous = mesh.ring(rows[0], weights)
    for points in rows[1:]:
        current = mesh.ring(points, weights)
        mesh.bridge(previous, current, material, closed=False)
        previous = current


def _overalls(mesh):
    bib = (
        (0.899, 0.161, -0.121), (0.927, 0.164, -0.118), (0.947, 0.161, -0.117),
        (0.987, 0.150, -0.118), (1.046, 0.143, -0.121), (1.095, 0.130, -0.123),
        (1.123, 0.121, -0.121), (1.130, 0.116, -0.119),
    )

    def front(x, y, z, width):
        return (x, y + 0.043 * (x / width) ** 2, z)

    rows = [[front(width * step / 8, y, z, width) for step in range(-8, 9)] for z, width, y in bib]
    _panel(mesh, rows, "denim", _torso_weights)
    for side in (-1, 1):
        border = [front(side * (width - 0.005), y - 0.002, z, width) for z, width, y in bib[1:]]
        _line(mesh, border, 0.0022, "stitch", _torso_weights)
    _line(mesh, [(x, y - 0.002, z + 0.0007) for x, y, z in rows[-1]], 0.0025, "stitch", _torso_weights)

    rear = (
        (0.912, 0.164, 0.137), (0.944, 0.160, 0.134), (0.987, 0.146, 0.132),
        (1.041, 0.130, 0.131), (1.070, 0.118, 0.130),
    )
    back = [[(-width * step / 8, y - 0.042 * (step / 8) ** 2, z)
             for step in range(-8, 9)] for z, width, y in rear]
    _panel(mesh, back, "denim", _torso_weights)

    pocket = (
        (0.960, 0.060, -0.120), (0.971, 0.079, -0.124), (0.988, 0.087, -0.129),
        (1.029, 0.090, -0.130), (1.043, 0.090, -0.129),
    )
    patch = [[(width * t / 6, y + 0.019 * (t / 6) ** 2, z)
              for t in range(-6, 7)] for z, width, y in pocket]
    _panel(mesh, patch, "denim_light", _torso_weights)
    hem = [row[0] for row in reversed(patch)] + patch[0][1:-1] + [row[-1] for row in patch]
    _line(mesh, [(x, y - 0.0025, z) for x, y, z in hem], 0.0020, "stitch", _torso_weights)
    _line(mesh, [(x, y - 0.002, z - 0.003) for x, y, z in patch[-1]], 0.0025,
          "stitch", _torso_weights)

    for sign in (-1, 1):
        centers = (
            (0.099, -0.101, 1.101), (0.105, -0.103, 1.130), (0.112, -0.096, 1.166),
            (0.122, -0.080, 1.216), (0.127, -0.064, 1.253), (0.129, -0.037, 1.274),
            (0.128, -0.008, 1.284), (0.127, 0.025, 1.283), (0.125, 0.054, 1.266),
            (0.122, 0.081, 1.235), (0.115, 0.104, 1.198), (0.105, 0.119, 1.157),
            (0.093, 0.122, 1.101), (0.082, 0.123, 1.048),
        )
        strap = [(sign * x, y, z, 0.025, 0.005) for x, y, z in centers]
        _tube(mesh, strap, "denim", _torso_weights, count=12)
        for edge in (-1, 1):
            marks = []
            for index, (x, y, z) in enumerate(centers):
                start = Vector(centers[max(index - 1, 0)])
                end = Vector(centers[min(index + 1, len(centers) - 1)])
                tangent = (end - start).normalized()
                outward = Vector((0, -tangent.z, tangent.y)).normalized()
                marks.append((sign * (x + edge * 0.019), y + outward.y * 0.0045, z + outward.z * 0.0045))
            _line(mesh, marks, 0.0015, "stitch", _torso_weights, reference=(1, 0, 0))
        _ellipsoid(mesh, (sign * 0.100, -0.111, 1.115), (0.0135, 0.006, 0.0135), "brass", _torso_weights)


# Profile rows are (height, half-width, center Y, front depth, rear depth).
HEAD_PROFILE = (
    (1.387, 0.000, -0.051, 0.000, 0.000), (1.404, 0.058, -0.043, 0.050, 0.064),
    (1.430, 0.095, -0.030, 0.074, 0.096), (1.462, 0.124, -0.014, 0.100, 0.115),
    (1.499, 0.146, -0.005, 0.124, 0.126), (1.530, 0.166, 0.002, 0.142, 0.135),
    (1.566, 0.178, 0.005, 0.149, 0.142), (1.605, 0.183, 0.007, 0.152, 0.147),
    (1.646, 0.183, 0.010, 0.153, 0.151), (1.684, 0.175, 0.012, 0.146, 0.147),
    (1.719, 0.155, 0.015, 0.131, 0.132), (1.752, 0.123, 0.015, 0.108, 0.108),
    (1.779, 0.082, 0.014, 0.074, 0.073), (1.796, 0.000, 0.013, 0.000, 0.000),
)


def _profile_at(profile, z):
    """Interpolate the sculpted profile with slopes limited at local extrema."""
    def slope(index, column):
        if index in (0, len(profile) - 1):
            neighbor = index + (1 if index == 0 else -1)
            return (profile[neighbor][column] - profile[index][column]) / (profile[neighbor][0] - profile[index][0])
        left, center, right = profile[index - 1:index + 2]
        a = (center[column] - left[column]) / (center[0] - left[0])
        b = (right[column] - center[column]) / (right[0] - center[0])
        return 2.0 * a * b / (a + b) if a * b > 0.0 else 0.0

    if z <= profile[0][0]:
        return profile[0][1:]
    if z >= profile[-1][0]:
        return profile[-1][1:]
    for index, (a, b) in enumerate(zip(profile, profile[1:])):
        if z <= b[0]:
            width = b[0] - a[0]
            t = (z - a[0]) / width
            t2, t3 = t * t, t * t * t
            return tuple(
                (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * width * slope(index, c)
                + (-2 * t3 + 3 * t2) * b[c] + (t3 - t2) * width * slope(index + 1, c)
                for c in range(1, len(a))
            )


def _gaussian(x, z, center_x, center_z, width, height):
    return exp(-((x - center_x) / width) ** 2 - ((z - center_z) / height) ** 2)


def _face_y(x, z, profile=None):
    width, y, front, _ = profile if profile is not None else _profile_at(HEAD_PROFILE, z)
    if width == 0.0:
        return y
    u = min(1.0, abs(x) / width)
    facing = sqrt(1.0 - u * u)
    relief = (
        0.015 * _gaussian(abs(x), z, 0.111, 1.523, 0.053, 0.037)
        - 0.007 * _gaussian(abs(x), z, 0.074, 1.575, 0.044, 0.025)
        + 0.010 * _gaussian(x, z, 0, 1.556, 0.021, 0.043)
        + 0.032 * _gaussian(x, z, 0, 1.527, 0.027, 0.018)
        + 0.007 * _gaussian(abs(x), z, 0.024, 1.515, 0.013, 0.010)
        + 0.010 * _gaussian(x, z, 0, 1.474, 0.060, 0.027)
    )
    return y - front * facing ** 0.78 - relief * facing


def _head(mesh):
    count = 88
    angles = _angles(count)
    bottom, top = HEAD_PROFILE[0][0], HEAD_PROFILE[-1][0]
    chin = mesh.vertex((0, HEAD_PROFILE[0][2], bottom), _head_weights)
    crown = mesh.vertex((0, HEAD_PROFILE[-1][2], top), "head")
    previous = None
    for index in range(1, 57):
        z = bottom + (top - bottom) * (1.0 - cos(pi * index / 57)) * 0.5
        shape = _profile_at(HEAD_PROFILE, z)
        width, center_y, _, back = shape
        points = []
        for a in angles:
            x = width * cos(a)
            y = _face_y(x, z, shape) if sin(a) < 0 else center_y + back * sin(a)
            points.append((x, y, z))
        ring = mesh.ring(points, _head_weights)
        if previous is None:
            for side in range(count):
                mesh.face((chin, ring[(side + 1) % count], ring[side]), "skin")
        else:
            mesh.bridge(previous, ring, "skin")
        previous = ring
    for side in range(count):
        mesh.face((previous[side], previous[(side + 1) % count], crown), "skin")

    for sign in (-1, 1):
        _ellipsoid(mesh, (sign * 0.170, -0.015, 1.546), (0.035, 0.033, 0.052), "skin", "head")
        _ellipsoid(mesh, (sign * 0.185, -0.042, 1.547), (0.016, 0.008, 0.029), "rose", "head", 12, 8)


def _disc(mesh, center, boundary, surface, material, count=28, rings=3):
    x, z = center
    tip = mesh.vertex((x, surface(x, z), z), "head")
    previous = None
    for index in range(1, rings + 1):
        factor = index / rings
        points = []
        for angle in _angles(count):
            dx, dz = boundary(angle)
            px, pz = x + dx * factor, z + dz * factor
            points.append((px, surface(px, pz), pz))
        current = mesh.ring(points, "head")
        if previous is None:
            for side in range(count):
                mesh.face((tip, current[side], current[(side + 1) % count]), material)
        else:
            mesh.bridge(current, previous, material)
        previous = current


def _oval_disc(mesh, x, z, width, height, surface, material, count=20):
    _disc(mesh, (x, z), lambda a: (width * cos(a), height * sin(a)), surface, material, count, 2)


def _eyes(mesh):
    for sign in (-1, 1):
        cx, cz = sign * 0.077, 1.578
        width, upper, lower, tilt = 0.047, 0.021, 0.0165, 0.0085

        def boundary(angle):
            u, v = cos(angle), sin(angle)
            return (width * u, sign * tilt * u + (upper if v >= 0 else lower) * v * (0.85 + 0.15 * abs(v)))

        def eye_y(x, z):
            u = (x - cx) / width
            vertical = z - cz - sign * tilt * u
            arch = sqrt(max(0.0, 1.0 - u * u))
            half_height = (upper if vertical >= 0 else lower) * arch * (0.85 + 0.15 * arch)
            v = vertical / max(half_height, 0.0001)
            return _face_y(x, z) - 0.0022 - 0.020 * arch * max(0.0, 1.0 - v * v)

        ix, iz = cx - sign * 0.0030, cz + 0.0026
        angles = _angles(40)
        iris = [(ix + 0.0245 * cos(a), iz + 0.0166 * sin(a)) for a in angles]
        rim = [(cx + dx, cz + dz) for dx, dz in map(boundary, angles)]
        tip = mesh.vertex((ix, eye_y(ix, iz), iz), "head")
        previous = None
        # A single lens surface keeps pupil, iris, and sclera flush under grazing light.
        for radius, material in ((0.27, "ink"), (0.57, "ink"), (0.76, "hazel"),
                                 (0.92, "hazel"), (1.0, "ink"), (1.25, "eye_white"),
                                 (1.55, "eye_white"), (1.8, "eye_white"), (2.0, "eye_white")):
            points = []
            for (x, z), (outer_x, outer_z) in zip(iris, rim):
                if radius <= 1.0:
                    px, pz = ix + radius * (x - ix), iz + radius * (z - iz)
                else:
                    px, pz = x + (radius - 1.0) * (outer_x - x), z + (radius - 1.0) * (outer_z - z)
                points.append((px, eye_y(px, pz), pz))
            current = mesh.ring(points, "head")
            if previous is None:
                for i in range(len(current)):
                    mesh.face((tip, current[i], current[(i + 1) % len(current)]), material)
            else:
                mesh.bridge(current, previous, material)
            previous = current

        _oval_disc(mesh, ix - 0.0059, iz + 0.0068, 0.0042, 0.0045,
                   lambda x, z: eye_y(x, z) - 0.0028, "ivory", 14)
        _oval_disc(mesh, ix + 0.0080, iz - 0.0058, 0.0018, 0.0020,
                   lambda x, z: eye_y(x, z) - 0.0023, "ivory", 12)

        for upper_lid, material, radius in ((True, "ink", 0.0028), (False, "rose", 0.0019)):
            rim = []
            for index in range(19):
                angle = pi * index / 18 + (0.0 if upper_lid else pi)
                dx, dz = boundary(angle)
                x, z = cx + dx, cz + dz
                rim.append((x, _face_y(x, z) - 0.0029, z))
            _line(mesh, rim, radius, material, "head")

        brow = []
        for index in range(13):
            t = index / 12
            x = sign * (0.032 + 0.094 * t)
            z = 1.618 + 0.016 * sin(pi * t * 0.94) + 0.002 * t
            radius = 0.0009 + 0.0052 * sin(pi * t) ** 0.65
            brow.append((x, _face_y(x, z) - 0.0022, z, radius * 0.65, radius))
        _tube(mesh, brow, "hair", "head", count=8, reference=(0, 1, 0))


def _mouth_and_nose(mesh):
    for sign in (-1, 1):
        _oval_disc(mesh, sign * 0.0215, 1.514, 0.0050, 0.0022,
                   lambda x, z: _face_y(x, z) - 0.0016, "face_line", 14)

    z_center = 1.472
    width = 0.050

    def smile(x):
        return z_center + 0.0125 * (x / width) ** 2

    def lip_shape(angle):
        t, lift = cos(angle), sin(angle)
        cupid = 0.0072 - 0.0024 * exp(-(t / 0.16) ** 2)
        return width * t, smile(width * t) - z_center + (cupid if lift >= 0.0 else 0.0095) * lift

    def lip_y(x, z):
        return _face_y(x, z) - 0.0022 - 0.0038 * _gaussian(x, z, 0, z_center - 0.001, 0.044, 0.010)

    _disc(mesh, (0, z_center), lip_shape, lip_y, "rose", 36, 4)
    seam = []
    for index in range(19):
        x = width * (index / 9 - 1.0)
        z = smile(x)
        seam.append((x, lip_y(x, z) - 0.0013, z))
    _line(mesh, seam, 0.0019, "face_line", "head")


HAIR_PROFILE = (
    (1.414, 0.172, 0.027, 0.132), (1.443, 0.194, 0.022, 0.150),
    (1.491, 0.207, 0.017, 0.162), (1.545, 0.214, 0.015, 0.172),
    (1.601, 0.215, 0.014, 0.174), (1.652, 0.214, 0.014, 0.179),
    (1.693, 0.202, 0.016, 0.176), (1.729, 0.181, 0.017, 0.163),
    (1.761, 0.145, 0.019, 0.134), (1.786, 0.106, 0.021, 0.102),
    (1.805, 0.067, 0.024, 0.063), (1.817, 0.026, 0.025, 0.026),
    (1.820, 0.000, 0.025, 0.000),
)


def _hair_hem(angle):
    wrap = (angle + pi) % (2 * pi) - pi
    side = abs(wrap + 0.11)
    drop = _smoothstep(0.62, 1.32, side)
    fringe = 1.662 + 0.020 * exp(-((wrap - 0.27) / 0.23) ** 2) + 0.007 * sin(7 * wrap + 0.8)
    bob = 1.431 + 0.012 * cos(2 * wrap + 0.15) + 0.005 * sin(11 * wrap + 0.6)
    return fringe + drop * (bob - fringe)


def _hair_point(angle, z, offset=0.0, profile=None):
    width, y, depth = profile if profile is not None else _profile_at(HAIR_PROFILE, z)
    sweep = _smoothstep(1.44, 1.817, z)
    a = angle + 0.24 * sweep
    ribs = (0.0025 * sin(13 * angle + 1.4 * sweep) + 0.0012 * sin(23 * angle - 2.2 * sweep))
    ribs *= (1.0 - _smoothstep(1.76, 1.82, z))
    x = 0.006 * sweep + (width + ribs + offset) * sin(a)
    return x, y - (depth + ribs + offset) * cos(a), z


def _hair(mesh):
    count = 88
    angles = _angles(count)
    edge = [_hair_hem(angle) for angle in angles]
    previous = mesh.ring([_hair_point(a, z + 0.008, -0.019) for a, z in zip(angles, edge)], "head")
    for index in range(27):
        t = sin(pi * index / 54)
        points = [_hair_point(a, z + (1.82 - z) * t) for a, z in zip(angles, edge)]
        current = mesh.ring(points, "head")
        mesh.bridge(previous, current, "hair")
        previous = current
    crown = mesh.vertex((0.006, 0.025, 1.82), "head")
    for side in range(count):
        mesh.face((previous[side], previous[(side + 1) % count], crown), "hair")

    # Tapered locks follow the groom from crown to fringe and nape.
    for center, width in ((-2.45, 0.052), (-1.74, 0.060), (-1.25, 0.074), (-0.81, 0.056),
                          (-0.27, 0.052), (0.34, 0.072), (0.87, 0.062), (1.44, 0.058), (2.19, 0.062)):
        rows = []
        for index in range(14):
            t = index / 13
            angle = center - 0.13 * sin(pi * t) + 0.07 * t
            z = _hair_hem(angle) + 0.014 + (1.788 - _hair_hem(angle) - 0.014) * t
            extent = width * (0.13 + 0.87 * sin(pi * t) ** 0.75)
            rows.append([_hair_point(angle + extent * u, z, 0.0014 + 0.0011 * (1.0 - u * u))
                         for u in (-1, -0.5, 0.0, 0.5, 1)])
        _panel(mesh, rows, "hair_sheen", "head")

    clip = []
    for index in range(10):
        t = index / 9
        point = _hair_point(-0.93 + 0.40 * t, 1.647 + 0.018 * t, 0.0065)
        round_end = 0.33 + 0.67 * sin(pi * t) ** 0.33
        clip.append((*point, 0.0038 * round_end, 0.0095 * round_end))
    _tube(mesh, clip, "brass", "head", count=10, reference=(0, 1, 0))


def build_character():
    """Build Xiaoman in the current collection and return her armature object."""
    collection = bpy.context.collection
    rig = _armature(collection)
    materials = _materials()

    body = _Mesh()
    _shirt(body)
    _arms(body)
    _trousers(body)
    _overalls(body)
    _footwear(body)
    _head(body)
    body.build("Xiaoman Body", rig, collection, materials)

    details = _Mesh()
    _eyes(details)
    _mouth_and_nose(details)
    _hair(details)
    details.build("Xiaoman Head Details", rig, collection, materials)
    return rig
