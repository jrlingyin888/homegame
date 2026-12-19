"""Xiaoman's gameplay actions for Blender 4.5, authored at 30 fps.

Coordinates are armature-local: +Z up, -Y forward, +X to .L. The game
owns travel and furniture placement. Reclining about X is part of the pose.
"""

from dataclasses import astuple, dataclass, replace
from math import cos, pi, radians, sin, sqrt, tau

import bpy
from mathutils import Euler, Quaternion, Vector


FPS = 30
SIDES = ('L', 'R')
ZERO = (0, 0, 0)
TORSO = ('pelvis', 'spine', 'neck', 'head')
ARM = ('upper_arm', 'forearm', 'hand')
LEG = ('thigh', 'shin', 'foot')
BONES = TORSO + tuple(f'{part}.{side}' for side in SIDES for part in ARM + LEG)
ANKLE = Vector((.113, 0, .091))
WRIST = (.278, -.012, .793)
# Extreme Y points on the model's Z=0 outsole at rest.
HEEL = Vector((.113, .079, 0))
TOE = Vector((.113, -.193, 0))
OWNER = '_xiaoman_motion_rig'


def _rotation(angles):
    return Euler(tuple(map(radians, angles)), 'XYZ').to_quaternion()


def _target(x, y, z, pitch=0, roll=0, yaw=0):
    return ((x, y, z), (pitch, roll, yaw))


def _mirror(target):
    (x, y, z), (pitch, roll, yaw) = target
    return _target(-x, y, z, pitch, -roll, -yaw)


def _pair(target):
    return (target, _mirror(target))


STANDING_FEET = _pair((tuple(ANKLE), ZERO))
RESTING_HANDS = _pair((WRIST, ZERO))
CARRY_HANDS = (
    _target(.292, -.112, .826, -10, -4, -4),   # Left basket handle.
    _target(-.243, -.245, .945, -60, 2, -7),   # Right packet or can handle.
)


@dataclass(frozen=True)
class _Pose:
    shift: tuple = ZERO
    pelvis: tuple = ZERO
    spine: tuple = ZERO
    neck: tuple = ZERO
    head: tuple = ZERO
    hands: tuple = RESTING_HANDS
    feet: tuple = STANDING_FEET


STAND = _Pose()
CARRY_STAND = replace(STAND, hands=CARRY_HANDS)


class _Skeleton:
    """Solve armature-space targets, then express them as local bone deltas."""

    def __init__(self, rig):
        self.bones = {name: rig.data.bones[name] for name in BONES}
        self.heads = {name: bone.head_local.copy() for name, bone in self.bones.items()}
        self.rest = {name: bone.matrix_local.to_quaternion() for name, bone in self.bones.items()}

    def solve(self, pose, arm_swing=None):
        heads = {}
        axes = {}
        keys = {}

        def basis(name):
            parent = self.bones[name].parent
            if parent is None:
                return self.heads[name] + Vector(pose.shift), Quaternion()
            parent = parent.name
            parent_delta = axes[parent] @ self.rest[parent].inverted()
            return heads[parent] + parent_delta @ (self.heads[name] - self.heads[parent]), parent_delta

        def write(name, head, parent_delta, axis):
            heads[name] = head
            axes[name] = axis
            keys[name] = (parent_delta @ self.rest[name]).inverted() @ axis

        def rotate(name, angles):
            head, parent_delta = basis(name)
            write(name, head, parent_delta, parent_delta @ _rotation(angles) @ self.rest[name])

        def reach(chain, target, pole):
            upper, lower, end = chain
            start, parent_delta = basis(upper)
            goal, angles = target
            joint, tips = _joint_positions(
                start, Vector(goal), parent_delta @ Vector(pole),
                self.bones[upper].length, self.bones[lower].length,
            )

            def aim(name, direction):
                reference = parent_delta @ self.rest[name]
                return (reference @ Vector((0, 1, 0))).rotation_difference(direction) @ reference

            write(upper, start, parent_delta, aim(upper, joint - start))
            head, lower_delta = basis(lower)
            write(lower, head, lower_delta, aim(lower, tips - joint))
            head, end_delta = basis(end)
            write(end, head, end_delta, _rotation(angles) @ self.rest[end])

        for name in TORSO:
            rotate(name, getattr(pose, name))
        for index, side in enumerate(SIDES):
            sign = 1 if side == 'L' else -1
            arm = tuple(f'{part}.{side}' for part in ARM)
            leg = tuple(f'{part}.{side}' for part in LEG)
            if arm_swing is None:
                reach(arm, pose.hands[index], (sign * .85, .48, -.24))
            else:
                for name, angles in zip(arm, arm_swing[index]):
                    rotate(name, angles)
            reach(leg, pose.feet[index], (0, -1, 0))

        root_offset = self.rest['pelvis'].inverted() @ Vector(pose.shift)
        return keys, root_offset


def _joint_positions(start, goal, pole, upper, lower):
    """Place a two-bone chain in the bend plane, with a soft extension limit."""
    delta = goal - start
    direction = delta.normalized()
    distance = max(abs(upper - lower) + .00001, min(delta.length, upper + lower - .00001))
    along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
    bend = (pole - direction * pole.dot(direction)).normalized()
    height = sqrt(max(0, upper * upper - along * along))
    return start + direction * along + bend * height, start + direction * distance


def _ease(t):
    return t * t * (3 - 2 * t)


def _mix(a, b, t):
    if isinstance(a, tuple):
        return tuple(_mix(left, right, t) for left, right in zip(a, b))
    return a + (b - a) * t


def _phase_frames(phases):
    """Interpolate pose controls before solving contacts at each export frame."""
    for (start, a), (end, b) in zip(phases, phases[1:]):
        a, b = astuple(a), astuple(b)
        for frame in range(start, end):
            yield frame, _Pose(*_mix(a, b, _ease((frame - start) / (end - start)))), None
    frame, pose = phases[-1]
    yield frame, pose, None


def _sole_roll(phase):
    if phase < .13:
        return -16 * (1 - _ease(phase / .13)), HEEL
    if phase > .43:
        return 30 * _ease((phase - .43) / .17), TOE
    return 0, ANKLE


def _contact(phase, stride):
    pitch, pivot = _sole_roll(phase)
    slide = Vector((0, stride * (phase - .30), 0))
    return pivot + _rotation((pitch, 0, 0)) @ (ANKLE - pivot) + slide, pitch


def _stride_foot(phase, stride, lift):
    # Stance stays fixed in world space if the game advances -Y by one stride
    # per cycle. During swing, keep the release/landing velocity continuous.
    if phase <= .60:
        ankle, pitch = _contact(phase, stride)
    else:
        start, takeoff = _contact(.60, stride)
        end, landing = _contact(0, stride)
        t = (phase - .60) / .40
        eased = _ease(t)
        ankle = start.lerp(end, eased)
        ankle.y += stride * .40 * t * (1 - t) * (1 - 2 * t)
        ankle.z += lift * sin(pi * t) ** 2
        pitch = _mix(takeoff, landing, eased) + 7 * sin(tau * t)
    return (tuple(ankle), (pitch, 0, 0))


def _gait(frames, stride, carry):
    for frame in range(frames + 1):
        phase = (frame % frames) / frames
        cycle = tau * phase
        step, weight = cos(cycle), sin(cycle)
        left = _stride_foot(phase, stride, .082 if carry else .105)
        right = _mirror(_stride_foot((phase + .5) % 1, stride, .082 if carry else .105))
        if carry:
            (lx, ly, lz), left_angles = CARRY_HANDS[0]
            (rx, ry, rz), right_angles = CARRY_HANDS[1]
            hands = (
                ((lx + .010 * weight, ly + .022 * step, lz + .012 * weight), left_angles),
                ((rx + .007 * weight, ry - .009 * step, rz + .006 * cos(2 * cycle)), right_angles),
            )
            arms = None
        else:
            hands = RESTING_HANDS
            arms = tuple(
                ((2 + 20 * p, -4 * sign, 2 * sign * w), (-10 + 5 * p, 0, 0), (-3, 0, 0))
                for p, w, sign in ((step, weight, 1), (-step, -weight, -1))
            )
        pose = _Pose(
            shift=((.020 if carry else .027) * weight, 0, -.045 - .021 * cos(2 * cycle)),
            pelvis=(3, -2.7 * weight, -4.5 * step),
            spine=(1 if carry else 2, 4.5 * weight, (6 if carry else 9) * step),
            neck=(-3, -1.3 * weight, -1.6 * step),
            head=(-1, -.5 * weight, -1.8 * step),
            hands=hands,
            feet=(left, right),
        )
        yield frame, pose, arms


SIT = _Pose(
    pelvis=(-6, 0, 0), spine=(7, 0, 0), neck=(-2, 0, 0), head=(1, 0, 0),
    hands=(_target(.184, -.262, .690, -67, 7, -12), _target(-.193, -.253, .703, -65, -6, 11)),
    feet=_pair(_target(.116, -.318, .289, 8)),
)
SIT_REACH = _Pose(
    shift=(0, -.018, -.035), pelvis=(12, 0, 0), spine=(15, 0, 0), neck=(-13, 0, 0),
    hands=(_target(.238, -.263, .741, -45, 5, -9), _target(-.232, -.245, .756, -43, -5, 8)),
)
SIT_LOWER = replace(
    SIT_REACH, shift=(0, .066, -.096), pelvis=(4, 0, 0), spine=(26, 0, 0), neck=(-16, 0, 0),
    hands=_pair(_target(.215, -.277, .685, -64)),
    feet=_pair(_target(.116, -.115, .103, -5)),
)
SIT_CATCH = replace(
    SIT, shift=(0, .022, -.016), pelvis=(-10, 0, 0), spine=(17, 0, 0),
    hands=_pair(_target(.170, -.268, .680, -72)), feet=_pair(_target(.116, -.295, .254, 11)),
)

LIE = _Pose(
    pelvis=(-90, 0, 0), spine=(2, 0, 0), neck=(2, 0, 0), head=(4, 0, 0),
    hands=(_target(.255, .036, .828, -86, 7, -9), _target(-.258, .019, .815, -87, -7, 10)),
    feet=(_target(.121, -.666, .749, -90, 1, -2), _target(-.121, -.661, .750, -87, -1, 3)),
)
LIE_BRACE = replace(
    SIT, pelvis=(-18, 0, 0), spine=(12, 0, 0), neck=(6, 0, 0), head=(8, 0, 0),
    hands=(_target(.277, .076, .742, -22, 13, -7), _target(-.288, .102, .728, -26, -13, 8)),
)
LIE_ELBOWS = replace(
    LIE_BRACE, pelvis=(-55, 0, 0), spine=(12, 0, 0), neck=(9, 0, 0), head=(10, 0, 0),
    hands=(_target(.275, .092, .758, -52, 10, -9), _target(-.283, .114, .743, -49, -10, 9)),
    feet=(_target(.123, -.489, .452, -41), _target(-.122, -.462, .438, -37)),
)
LIE_LOWER = replace(
    LIE, pelvis=(-82, 0, 0), spine=(7, 0, 0), neck=(8, 0, 0), head=(7, 0, 0),
    hands=(_target(.274, .059, .792, -77, 9, -9), _target(-.276, .042, .775, -75, -9, 8)),
    feet=(_target(.122, -.647, .668, -77), _target(-.121, -.629, .649, -75)),
)


def _rest_clips():
    return {
        'Idle': ((0, STAND), (22, replace(STAND, shift=(.005, 0, -.010), spine=(1.5, -.9, -1),
                                           head=(1, .2, 2))),
                 (47, replace(STAND, shift=(.004, 0, -.003), pelvis=(1, -.7, 0),
                              spine=(-2.5, 1, 1), neck=(-.5, 0, 0), head=(-1, .3, 2))),
                 (71, replace(STAND, shift=(-.005, 0, -.008), spine=(1, 1, .5), head=(.5, -.5, -1))),
                 (96, STAND)),
        'CarryIdle': ((0, CARRY_STAND),
                      (23, replace(CARRY_STAND, shift=(-.005, 0, -.009), pelvis=(.6, .6, 0),
                                   spine=(1, -.7, 1), head=(1, 0, -1))),
                      (47, replace(CARRY_STAND, shift=(-.004, 0, -.003), spine=(-2.5, .8, 1),
                                   neck=(.7, 0, -.4), head=(-1, -.4, -1))),
                      (71, replace(CARRY_STAND, shift=(.002, 0, -.006), spine=(.7, .6, -.5),
                                   head=(1, 0, 1))), (96, CARRY_STAND)),
        'SitDown': ((0, STAND), (8, SIT_REACH), (19, SIT_LOWER), (30, SIT_CATCH), (36, SIT)),
        'SitIdle': ((0, SIT), (22, replace(SIT, spine=(6, -1, 1), head=(.5, 0, 3))),
                    (44, replace(SIT, spine=(4, -.6, -.8), neck=(-1, 0, 1), head=(-1, 1, 3))),
                    (66, replace(SIT, spine=(7.5, .8, 0), head=(2, -.8, -1))), (84, SIT)),
        'StandUp': ((0, SIT), (8, replace(SIT_CATCH, pelvis=(2, 0, 0), spine=(25, 0, 0))),
                    (17, SIT_LOWER), (24, replace(SIT_REACH, spine=(9, 0, 0))), (30, STAND)),
        'LieDown': ((0, STAND), (9, SIT_REACH), (19, SIT_LOWER), (26, LIE_BRACE),
                    (37, LIE_ELBOWS), (47, LIE_LOWER), (54, LIE)),
        'LieIdle': ((0, LIE), (29, replace(LIE, spine=(3, 0, -.5), neck=(1, 0, 0))),
                    (58, replace(LIE, spine=(4, .5, 0), neck=(1, 0, -.5), head=(3, 1, .7))),
                    (91, replace(LIE, spine=(1.5, 0, .5), head=(4, -.6, 0))), (120, LIE)),
        'GetUp': ((0, LIE), (7, replace(LIE_LOWER, spine=(14, 0, 0), head=(13, 0, 0))),
                  (17, replace(LIE_ELBOWS, spine=(21, 0, 0))), (25, LIE_BRACE),
                  (31, replace(SIT_CATCH, pelvis=(3, 0, 0), spine=(25, 0, 0))),
                  (39, SIT_LOWER), (48, STAND)),
    }


def _gesture(shift, pelvis, spine, head, left, right, neck=ZERO):
    return _Pose(shift, pelvis, spine, neck, head, (left, right))


def _work_clips():
    carry = CARRY_STAND
    basket = CARRY_HANDS[0]
    loose = RESTING_HANDS[0]

    # Pinch the packet, lower to the furrow, release with the right wrist.
    sow_ready = _gesture((-.021, -.021, -.047), (7, 0, 0), (13, 1, 4), (13, 0, 4),
                         basket, _target(-.187, -.286, .856, -66, 12, 18))
    sow_reach = _gesture((-.034, -.081, -.222), (16, -1, 0), (34, 3, 6), (4, -2, 3),
                          _target(.281, -.248, .631, -20), _target(-.219, -.471, .492, -28, 12, 16),
                          (-13, 0, 0))
    sow_drop = replace(sow_reach, head=(9, -2, 2), hands=(sow_reach.hands[0],
                       _target(-.204, -.502, .449, 13, 4, 23)))

    # Gain control of the can, tip into a lateral pour, tip back, then lower.
    water_ready = _gesture((-.024, -.025, -.035), (5, -1, 0), (7, 2, 4), (7, 0, 5),
                           _target(.248, -.151, .808, -17), _target(-.231, -.313, .942, -62, 0, 2))
    water_tip = _gesture((-.035, -.074, -.078), (8, -2, 2), (14, 2, 8), (8, 0, 4),
                         _target(.261, -.184, .798, -20), _target(-.251, -.453, .832, -16, -6, -14))
    water_sweep = replace(water_tip, spine=(13, -1, -5), head=(9, 0, -4),
                          hands=(water_tip.hands[0], _target(-.097, -.490, .854, -19, 4, 13)))
    water_level = replace(water_ready, hands=(water_ready.hands[0], _target(-.177, -.357, .952, -63, 1, 10)))

    # Set the basket-side hand, pull upward, then deliver across to the basket.
    harvest_reach = _gesture((-.034, -.087, -.237), (15, -1, 0), (34, 3, 7), (7, 0, 4),
                              _target(.285, -.215, .618, -12), _target(-.249, -.452, .469, -26, 8, 6),
                              (-13, 0, 0))
    harvest_pull = _gesture((-.019, -.042, -.149), (9, -2, 1), (25, 1, 3), (4, 0, 1),
                             _target(.288, -.197, .686, -10), _target(-.204, -.419, .649, -52, 9, 18))
    harvest_stow = _gesture((.026, -.024, -.036), (4, 1, -3), (10, -3, -13), (10, 1, -10),
                             basket, _target(.116, -.281, .877, -62, -6, 41))

    # Cup the egg from below and shelter it with the other hand on the way up.
    collect_reach = _gesture((-.028, -.077, -.208), (13, 3, 2), (30, 4, 7), (9, 0, 6),
                              _target(.126, -.349, .621, -75, -10, -25),
                              _target(-.170, -.429, .518, -93, 2, 14), (-9, 0, 0))
    collect_cup = _gesture((-.017, -.049, -.124), (9, 1, 1), (20, 1, 4), (13, 0, 1),
                            _target(.052, -.350, .750, -89, -13, -35), _target(-.094, -.375, .699, -97, 7, 22))
    collect_stow = replace(harvest_stow, spine=(8, -3, -15), hands=(basket,
                           _target(.128, -.246, .845, -46, 0, 43)))

    # Open the receiving hand at stall height, draw back, tuck into the basket.
    buy_receive = _gesture((-.025, -.047, -.024), (3, -2, 0), (7, 2, 5), (-3, 0, 3),
                            basket, _target(-.208, -.399, 1.043, -104, 8, 11))
    buy_check = _gesture((0, -.013, -.014), (1, 0, 0), (3, 0, 0), (15, 0, 4),
                          basket, _target(-.157, -.285, 1.036, -100, 8, 24))
    buy_stow = replace(harvest_stow, hands=(basket, _target(.091, -.272, .858, -55, 4, 43)))

    # Sink into a squat with planted feet, then stroke twice from head to back.
    pet_look = _gesture((-.021, -.022, -.048), (7, -3, 2), (12, 3, 5), (15, 0, 5),
                         loose, _target(-.259, -.169, .726, -26, 6, 4))
    pet_front = _gesture((-.047, -.061, -.253), (16, -1, 0), (34, 3, 9), (7, -4, 4),
                          _target(.202, -.172, .552, -48, -4, -15),
                          _target(-.224, -.497, .440, -56, 5, 8), (-14, 0, 0))
    pet_back = replace(pet_front, spine=(34, 3, 5), head=(9, 0, 1),
                       hands=(pet_front.hands[0], _target(-.301, -.418, .456, -39, 10, 14)))
    pet_lift = replace(pet_front, hands=(pet_front.hands[0], _target(-.250, -.455, .502, -49, 6, 9)))

    # Alternate hands over the sink, then separate for the final rinse.
    wash_in = _gesture((0, -.055, -.034), (5, 0, 0), (13, 0, 0), (15, 0, 0),
                        _target(.088, -.340, .975, -86, -12, -29),
                        _target(-.077, -.369, .949, -78, 9, 27))
    wash_left = replace(wash_in, spine=(15, -1.5, -2), hands=(
                         _target(.054, -.370, .947, -88, -14, -34),
                         _target(-.019, -.374, .990, -91, 12, 35)))
    wash_right = replace(wash_in, spine=(14, 1.4, 2), hands=(
                          _target(.010, -.367, .992, -89, -10, -36),
                          _target(-.049, -.358, .943, -74, 8, 33)))
    wash_rinse = replace(wash_in, hands=(_target(.146, -.388, .945, -70, -5, -7),
                         _target(-.138, -.388, .945, -70, 5, 7)))

    # Left hand braces the bowl while the right wrist traces two circles.
    stir_left = _target(.188, -.325, .965, -72, -8, -20)
    stir_in = _gesture((-.014, -.047, -.039), (5, -1, 0), (11, 3, 3), (11, 0, 5),
                        stir_left, _target(-.144, -.317, 1.042, -61, 5, 15))
    stir_front = replace(stir_in, spine=(13, -1, -3), hands=(stir_left,
                          _target(-.072, -.390, 1.007, -49, 10, 27)))
    stir_inside = replace(stir_in, spine=(12, -2, -5), hands=(stir_left,
                           _target(.015, -.323, .997, -46, 15, 37)))
    stir_back = replace(stir_in, spine=(10, 1, -1), hands=(stir_left,
                         _target(-.075, -.265, .987, -54, 11, 23)))
    stir_outside = replace(stir_in, hands=(stir_left, _target(-.157, -.329, .998, -52, 2, 10)))
    stir_drain = replace(stir_in, hands=(stir_left, _target(-.083, -.334, 1.114, -65, 6, 23)))

    # Support a dish with both hands, offer it, and transfer its weight forward.
    serve_lift = _gesture((0, -.014, -.023), (3, 0, 0), (5, 0, 1), (7, 0, 0),
                           _target(.165, -.231, .981, -94, -6, -12),
                           _target(-.170, -.248, .983, -94, 6, 12))
    serve_offer = _gesture((0, -.072, -.037), (7, 0, 0), (11, 0, 0), (-4, 0, 0),
                            _target(.186, -.461, 1.016, -97, -6, -8),
                            _target(-.186, -.461, 1.016, -97, 6, 8))
    serve_place = replace(serve_offer, spine=(15, 0, 0), head=(8, 0, 0), hands=_pair(
                          _target(.191, -.456, .940, -85, -5, -7)))
    serve_release = replace(serve_place, hands=_pair(_target(.223, -.413, .945, -73, -10, 0)))

    table_ready = replace(serve_lift, hands=(_target(.210, -.226, .999, -85, -8, -18),
                           _target(-.154, -.276, 1.014, -74, 6, 13)))
    table_right = replace(serve_place, spine=(13, 2, 8), hands=(table_ready.hands[0],
                           _target(-.247, -.440, .948, -57, 10, 4)))
    table_left = replace(serve_place, spine=(14, -3, -8), hands=(
                          _target(.243, -.419, .943, -62, -12, -6), _target(-.211, -.247, .985, -66, 7, 5)))

    return {
        'Sow': ((0, carry), (6, sow_ready), (17, sow_reach), (21, sow_drop), (24, sow_drop),
                (29, sow_ready), (36, carry)),
        'Water': ((0, carry), (9, water_ready), (18, water_tip), (25, water_tip), (39, water_sweep),
                  (43, water_sweep), (49, water_level), (56, carry)),
        'Harvest': ((0, STAND), (8, sow_ready), (18, harvest_reach), (22, harvest_reach),
                    (27, harvest_pull), (35, harvest_stow), (39, harvest_stow), (46, STAND)),
        'Collect': ((0, STAND), (8, pet_look), (17, collect_reach), (21, collect_reach),
                    (29, collect_cup), (36, collect_stow), (39, collect_stow), (44, STAND)),
        'Buy': ((0, STAND), (9, buy_receive), (13, buy_receive), (19, buy_check),
                (26, buy_stow), (29, buy_stow), (35, STAND)),
        'Pet': ((0, STAND), (8, pet_look), (18, pet_front), (25, pet_back), (29, pet_lift),
                (33, pet_front), (41, pet_back), (46, pet_lift), (54, pet_look), (62, STAND)),
        'Wash': ((0, STAND), (8, wash_in), (14, wash_left), (20, wash_right), (26, wash_left),
                 (32, wash_right), (39, wash_rinse), (44, wash_rinse), (49, STAND)),
        'Stir': ((0, STAND), (9, stir_in), (15, stir_outside), (20, stir_front), (25, stir_inside),
                 (30, stir_back), (35, stir_outside), (39, stir_front), (43, stir_inside),
                 (47, stir_back), (51, stir_outside), (56, stir_drain), (60, stir_drain), (66, STAND)),
        'Serve': ((0, STAND), (9, serve_lift), (20, serve_offer), (25, serve_offer), (31, serve_place),
                  (35, serve_release), (44, STAND)),
        'SetTable': ((0, STAND), (8, table_ready), (17, table_right), (20, table_right),
                     (26, table_ready), (34, table_left), (37, table_left), (44, STAND)),
    }


def _track(skeleton, frames):
    times = []
    rotations = {name: [] for name in BONES}
    offsets = []
    for frame, pose, arms in frames:
        keys, offset = skeleton.solve(pose, arms)
        times.append(frame)
        offsets.append(offset)
        for name, curve in rotations.items():
            rotation = keys[name].normalized()
            if curve and rotation.dot(curve[-1]) < 0:
                rotation.negate()
            curve.append(rotation)
    return times, rotations, offsets


def _write_action(rig, name, track, cyclic):
    action = bpy.data.actions.get(name)
    if action is None:
        action = bpy.data.actions.new(name)
        action[OWNER] = rig.name_full
        slot = action.slots.new(id_type='OBJECT', name=rig.name)
        layer = action.layers.new('Motion')
        bag = layer.strips.new(type='KEYFRAME').channelbag(slot, ensure=True)
    else:
        bag = action.layers[0].strips[0].channelbag(action.slots[0])
        bag.fcurves.clear()
    times, rotations, offsets = track
    action.use_fake_user = True
    action.frame_range = (times[0], times[-1])
    action.use_cyclic = cyclic

    def write(path, values):
        for index, component in enumerate(zip(*values)):
            curve = bag.fcurves.new(path, index=index)
            points = curve.keyframe_points
            points.add(len(times))
            points.foreach_set('co', [value for pair in zip(times, component) for value in pair])
            for point in points:
                point.interpolation = 'LINEAR'
            curve.update()

    for bone, values in rotations.items():
        write(rig.pose.bones[bone].path_from_id('rotation_quaternion'), values)
    write(rig.pose.bones['pelvis'].path_from_id('location'), offsets)
    return action


def _build_actions(rig, frames):
    if rig.type != 'ARMATURE':
        raise TypeError('Xiaoman motion needs an armature object')
    skeleton = _Skeleton(rig)
    for name in frames:
        action = bpy.data.actions.get(name)
        if action is not None and action.get(OWNER) != rig.name_full:
            raise ValueError(f'Cannot create Xiaoman action {name!r}: that name is already in use')

    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.render.fps_base = 1
    rig.animation_data_create()
    for name in BONES:
        bone = rig.pose.bones[name]
        if bone.rotation_mode != 'QUATERNION':
            basis = bone.matrix_basis.copy()
            bone.rotation_mode = 'QUATERNION'
            bone.matrix_basis = basis

    loops = {'Idle', 'Walk', 'CarryIdle', 'CarryWalk', 'SitIdle', 'LieIdle'}
    return {name: _write_action(rig, name, _track(skeleton, clip), name in loops)
            for name, clip in frames.items()}


def animate_character(rig: bpy.types.Object) -> dict[str, bpy.types.Action]:
    """Build slotted actions on the supplied Xiaoman armature at 30 fps.

    Walk covers 1.000 units in 32 frames. CarryWalk covers 0.900 in 36.
    Both are in-place and use -Y as the travel direction. Use the distance
    per full left/right cycle for phase-locking to game movement.
    """
    frames = {name: _phase_frames(phases) for name, phases in (_rest_clips() | _work_clips()).items()}
    frames['Walk'] = _gait(32, 1.0, carry=False)
    frames['CarryWalk'] = _gait(36, .9, carry=True)
    return _build_actions(rig, frames)
