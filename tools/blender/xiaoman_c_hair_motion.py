from math import pi, sin, tau

from mathutils import Euler


def animate_ponytail(rig, clips):
    chain = [rig.pose.bones[name] for name in ('ponytail', 'ponytail_tip')]
    for bone in chain:
        bone.rotation_mode = 'QUATERNION'

    for name, action in clips.items():
        channelbag = action.layers[0].strips[0].channelbag(action.slots[0])
        start, end = action.frame_range
        cyclic = action.use_cyclic
        walk = name in {'Walk', 'CarryWalk'}
        resting = name in {'Idle', 'CarryIdle', 'SitIdle', 'LieIdle'}
        amplitude = .12 if walk else .018 if resting else .065
        for depth, bone in enumerate(chain):
            rotations = []
            for frame in range(round(start), round(end) + 1):
                phase = (frame - start) / max(1, end - start)
                angle = tau * phase - depth * .44
                envelope = 1 if cyclic else sin(pi * phase) ** 2
                strength = amplitude * (1 + depth * .47) * envelope
                lift = sin(2 * angle + .31) * strength * .40
                swing = sin(angle) * strength
                twist = sin(angle + .74) * strength * .50
                rotations.append((frame, Euler((lift, twist, swing)).to_quaternion()))
            for index in range(4):
                curve = channelbag.fcurves.new(bone.path_from_id('rotation_quaternion'), index=index)
                curve.keyframe_points.add(len(rotations))
                for point, (frame, rotation) in zip(curve.keyframe_points, rotations):
                    point.co = (frame, rotation[index])
                    point.interpolation = 'LINEAR'
                curve.update()
