"""Xiaoman C gameplay motion, baked at 30 fps in the shared rig coordinates.

The actor is floor-relative, with +Z up and -Y forward. Chair clips keep
their soles at Z=0. Bed clips use a fixed actor origin and a deck at Z=.885.
Walk and CarryWalk advance 1.000 and .900 units per full cycle respectively.
"""

from dataclasses import replace
from itertools import islice
from math import cos, pi, sin, tau

import bpy
from mathutils import Vector

from xiaoman_motion import (
    ANKLE, CARRY_HANDS, CARRY_STAND, HEEL, RESTING_HANDS, STAND, TOE,
    _Pose, _build_actions, _ease, _mirror, _mix, _pair, _phase_frames,
    _rest_clips, _rotation, _target, _work_clips,
)


BED_SURFACE = .885
BED_EDGE = -.22
# Outer contours of the shoe sole in bind (Y, Z), including the flared heel.
SOLE_PROFILE = ((.079, 0), (.083, .006), (.084, .020), (.080, .028),
                (-.193, 0), (-.201, .006), (-.204, .020), (-.198, .028))


def _roll_ankle(pitch):
    # Keep the ground-side end of the sole on the floor throughout the roll.
    pivot = HEEL if pitch < 0 else TOE
    return pivot + _rotation((pitch, 0, 0)) @ (ANKLE - pivot)


def _walk_foot(phase, stride, clearance):
    stance_end = .62
    if phase <= stance_end:
        if phase < .13:
            pitch = -12 * (1 - _ease(phase / .13))
        elif phase > .44:
            pitch = 21 * _ease((phase - .44) / (stance_end - .44))
        else:
            pitch = 0
        ankle = _roll_ankle(pitch)
        ankle.y += stride * (phase - stance_end / 2)
    else:
        t = (phase - stance_end) / (1 - stance_end)
        pitch = _mix(21, -12, _ease(t))
        start_y = _roll_ankle(21).y + stride * stance_end / 2
        end_y = _roll_ankle(-12).y - stride * stance_end / 2
        ankle = _roll_ankle(pitch)
        ankle.y = _mix(start_y, end_y, _ease(t)) + stride * (1 - stance_end) * t * (1 - t) * (1 - 2 * t)
        ankle.z += clearance * sin(pi * t) ** 2
    return (tuple(ankle), (pitch, 0, 0))


def _gait(frames, stride, carry):
    for frame in range(frames + 1):
        phase = (frame % frames) / frames
        cycle = tau * phase
        step, weight = cos(cycle), sin(cycle)
        lift = .047 if carry else .058
        left = _walk_foot(phase, stride, lift)
        right = _mirror(_walk_foot((phase + .5) % 1, stride, lift))
        if carry:
            hands = tuple(
                ((x + strength * .008 * weight, y + strength * .012 * step,
                  z + strength * .007 * cos(2 * cycle)), angles)
                for ((x, y, z), angles), strength in zip(CARRY_HANDS, (1, .60))
            )
            arms = None
        else:
            hands = RESTING_HANDS
            arms = tuple(
                ((1 + 11 * swing, -3 * sign, sign), (-8 + 3 * swing, 0, 0), (-2, 0, 0))
                for swing, sign in ((step, 1), (-step, -1))
            )
        pose = _Pose(
            shift=((.012 if carry else .017) * weight, 0, -.040 - .024 * cos(2 * cycle)),
            pelvis=(2, -1.5 * weight, -2.5 * step),
            spine=(2, 2.4 * weight, (3 if carry else 5) * step),
            neck=(-2, -.6 * weight, -1.0 * step),
            head=(-1, -.5 * weight, -1.0 * step),
            hands=hands, feet=(left, right),
        )
        yield frame, pose, arms


def _chair_clips():
    seated = _Pose(
        shift=(0, .310, -.280), pelvis=(-5, 0, 0), spine=(11, 0, 0), neck=(-4, 0, 0),
        hands=(_target(.154, .150, .548, -65, -10, 1),
               _target(-.155, .155, .550, -64, 10, -2)),
    )
    reach = replace(
        seated, shift=(0, .058, -.047), pelvis=(9, 0, 0), spine=(18, 0, 0), neck=(-12, 0, 0),
        hands=_pair(_target(.199, -.138, .748, -30)),
    )
    hover = replace(
        seated, shift=(0, .264, -.221), pelvis=(12, 0, 0), spine=(29, 0, 0), neck=(-24, 0, 0),
        hands=_pair(_target(.165, .082, .594, -60)),
    )
    touch = replace(seated, pelvis=(-3, 0, 0), spine=(18, 0, 0), neck=(-7, 0, 0))
    lean = replace(
        seated, pelvis=(9, 0, 0), spine=(37, 0, 0), neck=(-29, 0, 0),
        hands=_pair(_target(.151, .118, .533, -68)),
    )
    lift = replace(
        lean, shift=(0, .155, -.132), pelvis=(11, 0, 0), spine=(26, 0, 0), neck=(-23, 0, 0),
        hands=_pair(_target(.163, .023, .604, -54)),
    )
    release = replace(reach, shift=(0, .028, -.025), spine=(6, 0, 0), neck=(-6, 0, 0))
    return {
        'SitDown': ((0, STAND), (9, reach), (21, hover), (31, touch), (36, seated)),
        'SitIdle': ((0, seated), (22, replace(seated, spine=(10, -.7, 1), head=(1, 0, 3))),
                    (47, replace(seated, spine=(8, .6, 0), head=(-1, 1, 1))),
                    (66, replace(seated, head=(1, -.8, -2))), (84, seated)),
        'StandUp': ((0, seated), (9, lean), (17, lift), (24, release), (30, STAND)),
    }


def _bed_clips():
    # The actor approaches with the deck to her right. The deck's near edge
    # is X=-.22 and the support surface is Z=.885 in armature space.
    palm_contact = Vector((-.455, .215, BED_SURFACE))
    palm_angles = (-90, 90, 0)
    palm_offset = Vector((.023, -.005, -.045))
    brace = (tuple(palm_contact - _rotation(palm_angles) @ palm_offset), palm_angles)
    reach = _Pose(
        shift=(.003, -.018, -.055), pelvis=(-5, -2, 0), spine=(-2, -17, -3), neck=(5, 6, 0),
        head=(13, 2, -8), hands=(_target(.235, -.149, .799, -24, -7, 10), brace),
    )
    right_tuck = replace(
        reach, shift=(.010, -.033, -.061), pelvis=(-10, -1, 0), spine=(-4, -20, -6),
        hands=(_target(.220, -.156, .862, -62, -10, 18), brace),
        feet=(STAND.feet[0], _target(-.095, -.315, .454, 0, 0, 5)),
    )
    right_high = replace(
        right_tuck, shift=(.006, -.029, -.037), pelvis=(-15, -1, 0), spine=(-6, -21, -4),
        feet=(STAND.feet[0], _target(-.131, -.316, .995, -20, 0, 5)),
    )
    step = replace(
        right_high, shift=(-.028, -.015, .005), pelvis=(-17, -1, 0), spine=(-9, -18, -3),
        feet=(_target(.109, -.031, .131), _target(-.445, -.405, .976)),
    )
    perch = replace(
        step, shift=(-.082, .028, .195), pelvis=(-27, -3, 0), spine=(-8, -11, 0),
        neck=(13, 4, 0), head=(10, 1, -5),
        hands=(_target(.032, -.225, .985, -67, -8, 14), brace),
        feet=(_target(.013, -.345, .636, -22), step.feet[1]),
    )
    both_up = replace(
        perch, shift=(-.385, .073, .216), pelvis=(-47, -4, 0), spine=(-5, -6, 0),
        neck=(15, 3, 0), head=(11, 1, -4),
        hands=(_target(-.158, -.108, 1.096, -75, 4, 21), brace),
        feet=(_target(-.195, -.462, 1.023, -42), perch.feet[1]),
    )
    settle_legs = replace(
        both_up, shift=(-.415, .090, .226), pelvis=(-67, -2, 0), spine=(0, -5, 0),
        neck=(16, 2, 0), head=(12, 0, -3),
        feet=(_target(-.300, -.533, 1.013, -70), _target(-.528, -.506, .989, -65)),
    )
    lying = _Pose(
        shift=(-.427, .096, .231), pelvis=(-86, 0, 0), spine=(4, 0, 0),
        neck=(5, 0, 0), head=(10, 0, 0),
        hands=(_target(-.300, .244, 1.108, -74, 24, -13),
               _target(-.548, .238, 1.106, -77, -24, 11)),
        feet=(_target(-.311, -.553, .969, -90), _target(-.545, -.548, .969, -90)),
    )
    lower = replace(
        lying, shift=(-.427, .096, .239), pelvis=(-81, -1, 0), spine=(3, -4, 0),
        neck=(10, 2, 0), head=(12, 0, -4), hands=(lying.hands[0], brace),
    )
    return {
        'LieDown': ((0, STAND), (11, reach), (16, right_tuck), (21, right_high),
                    (25, step), (30, perch), (36, both_up), (41, settle_legs), (45, lower), (54, lying)),
        'LieIdle': ((0, lying), (32, replace(lying, spine=(5, -.4, 0), head=(11, 1, 0))),
                    (62, replace(lying, spine=(5, .5, 0), neck=(6, 0, 1))),
                    (93, replace(lying, head=(10, -.7, 0))), (120, lying)),
        'GetUp': ((0, lying), (8, lower), (12, settle_legs), (17, both_up), (23, perch),
                  (28, step), (32, right_high), (37, right_tuck), (42, reach), (48, STAND)),
    }


def _bed_frames(phases):
    for frame, pose, arms in _phase_frames(phases):
        feet = []
        for center, angles in pose.feet:
            x, y, z = center
            if z > BED_SURFACE and x < BED_EDGE + .077:
                rotation = _rotation(angles)
                sole = min((rotation @ Vector((0, py, pz - ANKLE.z))).z for py, pz in SOLE_PROFILE)
                z = max(z, BED_SURFACE - sole)
            feet.append(((x, y, z), angles))
        yield frame, replace(pose, feet=tuple(feet)), arms


def _sow():
    gather = replace(
        CARRY_STAND, shift=(-.008, .034, -.082), pelvis=(6, 0, 0), spine=(14, 1, 6),
        neck=(3, 0, 4), head=(14, 0, 3),
        hands=(_target(.191, -.212, .769, -47, -12, -10),
               _target(.070, -.277, .795, -58, 9, 32)),
    )
    squat = replace(
        gather, shift=(-.011, .115, -.353), pelvis=(15, -1, 0), spine=(33, 2, 5),
        neck=(-10, 0, 0), head=(14, 0, 3),
        hands=(_target(.160, -.226, .575, -55, -13, -6),
               _target(-.176, -.309, .442, -21, 17, 12)),
    )
    pinch = replace(squat, hands=(squat.hands[0], _target(-.182, -.323, .408, -6, 17, 14)))
    drop = replace(pinch, hands=(pinch.hands[0], _target(-.186, -.330, .399, 8, 9, 18)))
    clear = replace(squat, hands=(squat.hands[0], _target(-.171, -.267, .483, -24, 13, 14)))
    recover = replace(gather, shift=(-.003, .056, -.137), hands=(gather.hands[0], _target(-.204, -.235, .655, -26)))
    return _phase_frames(((0, CARRY_STAND), (7, gather), (20, squat), (25, pinch), (28, drop),
                          (31, drop), (35, clear), (40, recover), (48, CARRY_STAND)))


def _stir():
    wrist = _target(.189, -.343, .966, -67, -12, -18)
    setup = _Pose(
        shift=(-.012, -.049, -.039), pelvis=(5, -1, 0), spine=(11, 1, 2),
        head=(13, 0, 3), hands=(wrist, _target(-.121, -.328, 1.027, -57, 7, 12)),
    )

    def stroke(frame):
        theta = tau * (frame - 14) / 19
        c, s = cos(theta), sin(theta)
        hand = _target(-.067 - .062 * c, -.343 - .047 * s, 1.026 + .007 * c,
                       -56 + 5 * s, 7 + 4 * s, 19 - 8 * c)
        return replace(setup, spine=(11 + 1.7 * s, 1 + c, 2 - 2 * c), hands=(wrist, hand))

    yield from islice(_phase_frames(((0, STAND), (8, setup), (14, stroke(14)))), 14)
    for frame in range(14, 52):
        yield frame, stroke(frame), None
    drain = replace(setup, hands=(wrist, _target(-.089, -.340, 1.108, -64, 8, 15)))
    yield from _phase_frames(((52, stroke(52)), (58, drain), (61, drain), (66, STAND)))


def animate_character(rig: bpy.types.Object) -> dict[str, bpy.types.Action]:
    """Build the 20 gameplay actions for the C model on the shared rig."""
    poses = _rest_clips() | _work_clips() | _chair_clips() | _bed_clips()
    frames = {name: _phase_frames(phases) for name, phases in poses.items()}
    for name in ('LieDown', 'LieIdle', 'GetUp'):
        frames[name] = _bed_frames(poses[name])
    frames.update(Walk=_gait(32, 1.0, carry=False), CarryWalk=_gait(36, .9, carry=True),
                  Sow=_sow(), Stir=_stir())
    return _build_actions(rig, frames)
