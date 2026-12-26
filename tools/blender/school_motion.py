"""School gestures for the shared Xiaoman armature. Distances are in metres.
Blender Z points up, -Y is forward. Gestures return to idle. Reading
loops in place with both hands in contact with the open schoolbook.
"""
from dataclasses import replace
from math import sin, pi, degrees
from mathutils import Vector

from xiaoman_motion import (
    STAND, ANKLE, TOE, FPS, _Pose, _build_actions, _phase_frames, _target,
    _pair, _mirror, _rotation, _ease, _mix, _joint_positions
)


def _turn(arm):
    """Mirror three FK rotations across Xiaoman's sagittal plane."""
    return tuple((pitch, -roll, -yaw) for pitch, roll, yaw in arm)


def _swing(poses, swings):
    # Animate wrist follow-through independently of the pelvis and shoulders.
    # Ease the beginning/end of a beat, not every baked sample.
    i = 0
    for frame, pose, _ in poses:
        if frame in (0, swings[-1][0]):
            yield frame, STAND, None
            continue
        while frame > swings[i+1][0]:
            i += 1
        lo, a = swings[i]
        hi, b = swings[i+1]
        yield frame, pose, _mix(a, b, _ease((frame-lo)/(hi-lo)))


REST = ((0,0,0),)*3


def _hello():
    # The eyes lead the hand. The head tilts away as the elbow opens outward.
    a = _Pose(shift=(.011,.004,-.027), pelvis=(3,0,0), spine=(2,-3,-3), head=(-5,-4,-14))
    b = _Pose(shift=(.024,-.003,-.011), pelvis=(1,-1,0), spine=(-2,5,-5), head=(-2,3,1))
    c = replace(b, shift=(.023,0,-.019), spine=(1,4,-4), head=(-4,6,6))
    d = replace(b, shift=(.019,0,-.014), spine=(-1,3,-3), head=(1,2,4))
    e = replace(a, shift=(.007,.003,-.023), spine=(2,-1,-1), head=(-1,-3,1))
    body = _phase_frames(((0,STAND),(9,a),(24,b),(38,c),(50,d),(61,e),(72,STAND)))

    def wave(roll, flick):
        return ((-5,52,18), (-8,roll+15,6), (-2,flick*.55,-59))

    free = ((7,-4,0),(-10,2,0),(-6,1,0))
    swing = ((0,(REST,REST)),
             (8,(free,((5,6,3),(-19,10,0),(-8,3,6)))),
             (16,(free,((-10,52,12),(-29,66,0),(-5,-13,-45)))),
             (22,(free,wave(82,-8))), (28,(free,wave(105,9))),
             (34,(free,wave(86,-7))), (40,(free,wave(110,9))),
             (46,(free,wave(82,-9))), (52,(free,wave(102,3))),
             (60,(free,((-6,36,17),(-30,48,0),(-4,8,-39)))),
             (72,(REST,REST)))
    return _swing(body, swing)


def _torso(pose):
    pelvis = _rotation(pose.pelvis)
    base = Vector(pose.shift) + Vector((0,0,.76)) + pelvis @ Vector((0,0,.15))
    return base, pelvis @ _rotation(pose.spine)


def _elbow(poses, bend):
    # Near the face the forearms need to point up. Rotate the pole toward
    # the floor gradually as each hand leaves the side of the body.
    for frame, pose, _ in poses:
        amount = bend(frame)
        if not amount:
            yield frame, pose, None
            continue
        origin, spine = _torso(pose)
        arms = []
        for sign, (point, angles) in zip((1,-1), pose.hands):
            shoulder = origin + spine @ Vector((sign*.203,0,.31))
            arm, forearm = Vector((sign*.05,0,-.238)), Vector((sign*.025,-.012,-.189))
            pole = _mix((sign*.85,.48,-.24), (sign*.26,.11,-1), amount)
            elbow, wrist = _joint_positions(shoulder, Vector(point), spine @ Vector(pole),
                                             arm.length, forearm.length)
            upper = (spine @ arm).rotation_difference(elbow-shoulder) @ spine
            lower = (upper @ forearm).rotation_difference(wrist-elbow) @ upper
            local = spine.inverted() @ upper, upper.inverted() @ lower, lower.inverted() @ _rotation(angles)
            arms.append(tuple(tuple(map(degrees, q.to_euler())) for q in local))
        yield frame, pose, tuple(arms)


def _strap_grips(pose, left, right):
    # The shoulder straps share the spine transform with bag-model.js.
    origin, spine = _torso(pose)
    hands = []
    for side, z in ((1,left),(-1,right)):
        rotation = (-194,-side*50,0)
        offset = Vector((side*.014,-.005,-.082))
        target = origin + spine @ Vector((side*.146,-.122,z))
        hands.append((tuple(target - _rotation(rotation) @ offset),rotation))
    return replace(pose,hands=tuple(hands))


def _straps():
    # Both hands arrive separately. The girl hitches the first strap higher,
    # then tugs the second into place and squares her shoulders.
    reach = _target(.235,-.212,.965,-103,-25,5)
    a = _Pose(shift=(.001,.003,-.018), pelvis=(1,0,0), spine=(3,1,-2),
              head=(10,2,4), hands=(reach,_target(-.255,-.138,.873,-44,13,1)))
    b = _strap_grips(replace(a, spine=(4,1,-1), head=(10,1,0)), .219,.219)
    b = replace(b, hands=(b.hands[0],_mirror(reach)))
    c = _strap_grips(replace(a, shift=(0,.001,-.037), pelvis=(3,0,0),
                             spine=(4,0,0), head=(5,0,2)), .210,.210)
    d = _strap_grips(_Pose(shift=(.009,0,-.009), spine=(-2,2,0), head=(-4,3,6)), .262,.218)
    e = _strap_grips(_Pose(shift=(-.009,.003,-.013), spine=(0,-2,0), head=(0,-4,-4)), .213,.255)
    f = _strap_grips(_Pose(shift=(0,0,-.013), spine=(1,0,0), head=(-4,0,3)), .21,.21)
    g = replace(a, head=(-5,1,1), hands=_pair(reach))
    poses = _phase_frames(((0,STAND),(8,a),(16,b),(22,c),(31,d),(39,e),(46,f),(55,g),(66,STAND)))
    return _elbow(poses, lambda f: .46*_ease(min(1,f/14,(66-f)/16)))


def _curious():
    # Follow a passing detail with the head, then hold a thinking pose.
    # Set the knuckles beside the jaw. Release the hand before looking away.
    reach = _target(-.221,-.247,.968,-94,15,3)
    loose = _target(.278,-.027,.80,-7)
    a = _Pose(shift=(.012,0,-.012), spine=(0,2,4), head=(-3,3,17))
    b = _Pose(shift=(-.016,0,-.023), spine=(4,-1,-3), head=(-1,-2,-16),
              hands=(loose,reach))
    c = replace(b, hands=(loose,_target(-.190,-.281,1.152,-135,19,13)),
                head=(-5,-7,-7))
    d = _Pose(shift=(-.023,-.002,-.014), pelvis=(1,1,0), spine=(0,-3,0),
              hands=(loose,_target(-.189,-.187,1.335,-184,18,4)), head=(-5,-8,3))
    e = replace(d, shift=(-.025,.001,-.023), head=(-8,-6,10))
    f = replace(c, head=(-10,-1,14))
    g = replace(b, shift=(-.005,-.004,-.018), head=(-5,2,6))
    poses = _phase_frames(((0,STAND),(11,a),(22,b),(30,c),(40,d),(46,d),
                           (55,e),(60,e),(68,f),(74,g),(84,STAND)))
    return _elbow(poses, lambda f: _ease(max(0,min(1,(f-20)/18,(76-f)/14))))


def _bow():
    # A counter-shift at the hips keeps the centre of mass above the shoes.
    # The wrists skim the thigh surfaces as the upper body hinges.
    a = _Pose(shift=(0,.004,-.005), spine=(-2,0,0), head=(-2,0,0),
              hands=_pair(_target(.244,-.097,.807,-10,1,0)))
    b = _Pose(shift=(0,.074,-.036), pelvis=(11,0,0), spine=(17,0,0),
              neck=(-2,0,0), head=(5,0,0),
              hands=_pair(_target(.202,-.178,.704,-3,3,0)))
    c = replace(b, shift=(0,.073,-.031), spine=(16,0,0), head=(2,0,0))
    d = replace(a, shift=(0,.009,-.009), spine=(-1,0,0), head=(-4,0,0))
    return _phase_frames(((0,STAND),(9,a),(25,b),(30,b),(36,c),(49,d),(60,STAND)))


def _jump_poses():
    # From the last toe contact to the first returning toe contact, move the
    # pelvis along a ballistic path. Lift the heels about their toe pivots.
    start, finish = 19, 29
    squat = _Pose(shift=(0,.051,-.128), pelvis=(10,0,0), spine=(10,0,0),
                  neck=(-6,0,0),head=(-8,0,0))
    wind = replace(squat, shift=(0,.02,-.039), pelvis=(4,0,0), spine=(2,0,0),
                   neck=(-1,0,0),head=(-6,0,4))
    for frame, pose, _ in _phase_frames(((0,STAND),(7,wind),(14,squat),(start,STAND),
                                         (finish,STAND),(34,squat),(44,wind),(54,STAND))):
        if frame <= 14 or frame >= 34:
            yield frame, pose, None
            continue
        t = max(0, min(1, (frame-start)/(finish-start)))
        load = max(0, start-frame, frame-finish)/5
        air = sin(pi*t)
        gravity = 9.81
        height = .5*gravity*((finish-start)/FPS)**2*t*(1-t)
        pitch = 9*(1-_ease(min(1,load*2))) + 9*air
        ankle = TOE + _rotation((pitch,0,0)) @ (ANKLE-TOE)
        ankle.z += height + .024*air
        foot = _target(*ankle, pitch)
        pose = replace(pose, feet=_pair(foot),
                       shift=(0, .051*_ease(load), .012 + height - .140*load*(2-load)),
                       spine=(pose.spine[0]-4*air,0,0), head=(pose.head[0]-5*air,2*air,0))
        yield frame, pose, None


def _hooray():
    back = ((17,5,1),(-4,2,0),(9,1,0))
    front = ((-12,32,8),(-18,17,0),(-5,2,-20))
    lift = ((-9,114,5),(-8,42,2),(-3,7,-66))
    wide = ((-13,88,6),(-10,35,0),(3,9,-45))
    recover = ((-7,15,7),(-15,4,0),(-8,-6,0))
    swing = ((0,(REST,REST)),(12,(_turn(back),back)),
             (17,(_turn(front),front)),(23,(_turn(lift),lift)),(26,(_turn(lift),lift)),
             (31,(_turn(wide),wide)),(39,(_turn(recover),recover)),
             (46,(_turn(back),back)),(54,(REST,REST)))
    return _swing(_jump_poses(),swing)


def _reading():
    # Follow a line left-to-right, look up briefly, then begin the next one.
    a = _Pose(shift=(0,0,-.012), spine=(3,1,0), neck=(7,0,0), head=(15,1,-7))
    b = replace(a, shift=(.007,0,-.015), spine=(4,0,0), head=(16,-2,8))
    c = replace(a, neck=(8,0,0), head=(15,-2,-8))
    d = replace(a, shift=(-.006,.002,-.014), spine=(3,-1,0), head=(17,1,3))
    e = _Pose(shift=(-.011,0,-.006), spine=(-1,-1,-1), neck=(-2,1,0), head=(-1,-3,-6))
    f = replace(e, shift=(-.006,0,-.01), spine=(-1,1,0), neck=(-1,0,0), head=(-1,5,7))
    poses = _phase_frames(((0,a),(22,b),(29,c),(51,d),(56,d),(68,e),(76,e),(85,f),
                           (91,f),(104,b),(111,a),(120,a)))
    for frame, pose, _ in poses:
        # Match the spine lift and wrist positions in book.js.
        lift = .009*sin(4*pi*frame/120)
        hands = _pair(_target(.215,-.261,1.024+lift,-104,11,-56))
        yield frame, replace(pose,hands=hands), None


def school_actions(rig):
    clips = _build_actions(rig, {'Hello': _hello(), 'Straps': _straps(), 'Curious': _curious(),
                                'Bow': _bow(), 'Hooray': _hooray(), 'ReadBook': _reading()})
    clips['ReadBook'].use_cyclic = True
    return clips
