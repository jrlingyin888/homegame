import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def area(name, location, energy, size, color):
    bpy.ops.object.light_add(type='AREA', location=location)
    light = bpy.context.object
    light.name = name
    light.data.energy = energy
    light.data.shape = 'DISK'
    light.data.size = size
    light.data.color = color
    aim(light, (0, 0, 1.02))


def studio(scene):
    bpy.ops.object.camera_add(location=(3.25, -7.8, 2.55))
    camera = bpy.context.object
    camera.name = 'Studio portrait'
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 2.19
    aim(camera, (0, -.02, .89))
    scene.camera = camera
    area('Window light', (1.8, -3.2, 4), 320, 3.2, (1, .89, .76))
    area('Soft fill', (-2.5, -2.2, 2.4), 170, 3, (.81, .90, 1))
    area('Hair light', (.8, 2.6, 3.4), 415, 2.3, (1, .93, .83))
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor = bpy.context.object
    floor.name = 'Studio floor'
    floor.location.z = -.016
    mat = bpy.data.materials.new('Warm paper')
    mat.diffuse_color = (.57, .50, .39, 1)
    floor.data.materials.append(mat)
    scene.world = bpy.data.worlds.new('Studio ambient')
    scene.world.color = (.22, .22, .22)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.render.resolution_x = 720
    scene.render.resolution_y = 850
    scene.render.resolution_percentage = 100


def build(root, render, variant):
    if variant == 'c':
        from xiaoman_c_model import build_character
        from xiaoman_c_motion import animate_character
    else:
        from xiaoman_model import build_character
        from xiaoman_motion import animate_character
    stem = 'xiaoman-c' if variant == 'c' else 'xiaoman'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    rig = build_character()
    clips = animate_character(rig)
    if variant == 'c':
        from xiaoman_c_hair_motion import animate_ponytail
        animate_ponytail(rig, clips)
    rig.animation_data.action = clips['Idle']
    scene.frame_start = 1
    scene.frame_end = max(2, math.ceil(clips['Idle'].frame_range[1]))
    scene.frame_set(scene.frame_start)
    assets = root / 'assets'
    assets.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(
        filepath=str(assets / (stem + '.glb')), export_format='GLB', use_selection=True,
        export_animation_mode='ACTIONS', export_force_sampling=True,
        export_anim_single_armature=True, export_optimize_animation_size=True,
        export_cameras=False, export_lights=False, export_all_vertex_colors=False,
    )
    studio(scene)
    if variant == 'c':
        scene.camera.location.x = -3.33
        aim(scene.camera, (0, -.02, .89))
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    for screen in bpy.data.screens:
        for area_view in screen.areas:
            if area_view.type == 'VIEW_3D':
                area_view.spaces.active.overlay.show_overlays = False
                area_view.spaces.active.region_3d.view_perspective = 'CAMERA'
                area_view.spaces.active.shading.color_type = 'MATERIAL'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(assets / (stem + '.blend')), compress=True)
    if render:
        preview = root / 'preview'
        preview.mkdir(parents=True, exist_ok=True)
        scene.render.filepath = str(preview / (stem + '-portrait.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    project = Path(__file__).resolve().parents[2]
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    build(project, '--render' in args, 'c' if '--variant-c' in args else 'original')
