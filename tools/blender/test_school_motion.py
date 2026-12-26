"""Run with Blender 4.5 -b --factory-startup --python-exit-code 1 --python test_school_motion.py."""
from math import degrees
from pathlib import Path
import sys
import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here)]

from xiaoman_model import _armature
from xiaoman_motion import animate_character, BONES
from school_motion import school_actions

def exercise():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    rig = _armature(scene.collection)
    idle = animate_character(rig)['Idle']
    clips = school_actions(rig)
    assert set(clips) == {'Hello', 'Hooray', 'Straps', 'Curious', 'Bow', 'ReadBook'}
    rig.animation_data.action = idle
    scene.frame_set(0)
    bones = rig.pose.bones
    base = {k: bones[k].matrix.copy() for k in BONES}
    errors = []
    for name, frames in [('Hello',72),('Hooray',54),('Straps',66),('Curious',84),('Bow',60),('ReadBook',120)]:
        action = clips[name]
        assert tuple(action.frame_range) == (0, frames)
        rig.animation_data.action = action
        old = {}
        first = {}
        fastest = (0, None)
        low, high, drift = 0, 0, 0
        tips = []
        for frame in range(frames+1):
            scene.frame_set(frame)
            foot = bones['foot.R']
            floor = min((foot.matrix @ base['foot.R'].inverted() @ Vector((-.113, y, 0))).z for y in [-.193, .079])
            low, high = min(low, floor), max(high, floor)
            for k in BONES:
                bone = bones[k]
                if frame == 0: first[k]=bone.matrix.copy()
                if frame in (0, frames):
                    expected = first[k] if name == 'ReadBook' else base[k]
                    drift = max(drift, (bone.head - expected.translation).length,
                                (bone.tail - expected @ Vector((0, bone.length, 0))).length)
                q = bone.rotation_quaternion.copy()
                if k in old:
                    d = degrees(q.rotation_difference(old[k]).angle)
                    d = min(d, 360-d)
                    if d > fastest[0]:
                        fastest = (d, (k,frame))
                old[k] = q
            if name=='ReadBook':
                from math import tau,sin
                for side, sign in [('L',1),('R',-1)]:
                    offset=.009*sin(tau*2*frame/120)
                    wrist=Vector((sign*.215,-.261,1.024+offset))
                    assert (bones['hand.'+side].head-wrist).length < .0001
            if name=='Hello' and frame==34:
                palm=(bones['hand.R'].matrix @ base['hand.R'].inverted()).to_3x3() @ Vector((1,0,0))
                assert palm.y < -.82
                assert bones['forearm.R'].head.z < 1.14
            tips.append(bones['hand.R'].tail.copy())
            if '--trace' in sys.argv and frame%4 == 0:
                points = [bones[k].head for k in ('upper_arm.R','forearm.R','hand.R')]+[tips[-1]]
                print(name, frame, '  '.join(str(tuple(round(a, 3) for a in p)) for p in points))
        print(name, 'max frame angle', fastest, 'floor', low, high, 'idle drift', drift)
        if fastest[0]>40 or drift>.0001 or low<-.0005: errors.append(name)
        if name=='Hooray':
            if not (.11<high<.21 and max(p.z for p in tips)>1.73): errors.append('jump')
        elif high>.0005: errors.append(name+' floating')
        if name=='Hello' and max(p.x for p in tips[24:46])-min(p.x for p in tips[24:46])<.095: errors.append('wave')
    assert not errors, errors

exercise()
