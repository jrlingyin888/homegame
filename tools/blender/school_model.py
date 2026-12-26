"""Rebuild the school edition of Xiaoman in Blender 4.5.
blender -b -t 5 --python-exit-code 1 -P school_model.py -- portrait
All geometry uses the shared +Z up / -Y forward school rig in metres.
"""
from pathlib import Path
from math import cos,sin,sqrt,pi,exp,atan2
import sys
import bpy
from mathutils import Vector
HERE=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path[:0]=[str(HERE)]
import xiaoman_model as base
from xiaoman_c_model import _sneakers
from xiaoman_c_motion import animate_character
from build_xiaoman import studio,aim
from xiaoman_model import (_ellipsoid as ell, _tube as tube, _Mesh as Mesh, _profile_at as at,
                           _angles as angles,_oval_disc as dot,_gaussian as gauss,_line as line)

COLORS=dict(skin='FFCEAA',rose='E28B71',face_line='803F31',hair='382325',hair_sheen='52302B',
    locks='432826',espresso='311E21',caramel='714332',ink='321D21',hazel='904633',pupil='291820',
    honey='DA8E48',eye_white='FFFAE9',ivory='FFF5DB',cotton='FFC236',rib='F19E21',
    denim='538568',denim_light='79A57B',stitch='D3CE88',brass='F7BB53',leather='FFF0D6',
    sole='B67848',berry='FD6353',mouth='722B2A',tongue='FA8B7B',star='FFFDF2',
    petals='FFF4C2',ear='F1987A',peach='FDA282',brow='66342A')
def materials():
    base.PALETTE.update({name:(rgb,.78 if name not in ('ink','pupil','hair','brass') else .53, .1 if name=='brass' else 0.) for name,rgb in COLORS.items()})
    mats=base._materials()
    for name,m in mats.items():
        tree=m.node_tree
        shader=tree.nodes.get('Principled BSDF')
        shader.inputs['Specular IOR Level'].default_value=.25 if name!='star' else .32
        if name=='skin':
            tint=tree.nodes.new('ShaderNodeVertexColor')
            tint.layer_name='Watercolour'
            tree.links.new(tint.outputs['Color'],shader.inputs['Base Color'])
        if name in ('star','eye_white'):
            shader.inputs['Emission Color'].default_value=m.diffuse_color
            shader.inputs['Emission Strength'].default_value=.26 if name=='star' else .085
    return mats

def soft_skin(obj,face=False):
    mesh=obj.data
    attrs=mesh.color_attributes.new(name='Watercolour',type='BYTE_COLOR',domain='CORNER')
    colors=[]
    for v in mesh.vertices:
        x,y,z=v.co
        cheek=(gauss(abs(x),z,.159,1.529,.070,.041)*.86+
               gauss(x,z,0,1.532,.036,.027)*.58+
               gauss(abs(x),z,.262,1.52,.054,.055)*.6) if face and y<.04 else 0
        colors.append((1,.81-.275*cheek,.67-.195*cheek,1))
    for poly in mesh.polygons:
        if mesh.materials[poly.material_index].name.endswith('/ Skin'):
            for index in poly.loop_indices:
                attrs.data[index].color_srgb=colors[mesh.loops[index].vertex_index]
        else:
            for index in poly.loop_indices:attrs.data[index].color_srgb=(1,1,1,1)

def daisy(m,x,y,z,r,bone,slant=0):
    for i in range(5):
        a=i*pi*.4
        dx=sin(a)*r*.57
        ell(m,(x+dx,y+slant*dx,z+cos(a)*r*.57),(.39*r,.20*r,.38*r),'petals',bone,12,7)
    ell(m,(x,y-.19*r,z),(.4*r,.25*r,.4*r),'brass',bone,16,8)

def outfit(rig,collection,mat):
    m=Mesh()
    base._shirt(m)
    # Put softly turned cuffs and the sun-coloured long sleeves over the articulated elbow.
    for sign,suf in ((1,'.L'),(-1,'.R')):
        weight=lambda p:base._arm_weights(suf,p)
        def sleeve(rows,color):
            tube(m,[(x*sign,y,z,r,r*.985) for x,y,z,r in rows],color,weight,18)
        sleeve([(.233,-.004,1.124,.052),(.238,-.004,1.085,.062),(.246,0,1.032,.059),
                (.254,-.002,.99,.060),(.256,-.003,.956,.054),(.262,-.005,.914,.054),
                (.265,-.008,.896,.049),(.266,-.009,.885,.043)],'cotton')
        sleeve([(.262,-.005,.919,.054),(.263,-.005,.912,.057),(.265,-.007,.889,.055),
                (.268,-.009,.882,.045)],'rib')
        sleeve([(.265,-.007,.903,.057),(.266,-.007,.896,.057)],'cotton')
    base._trousers(m)
    base._overalls(m)
    _sneakers(m)
    daisy(m,0,-.14,1.006,.032,base._torso_weights)
    for i in [-1,1]:
        x=i*.099
        ell(m,(x,-.114,1.112),(.019,.007,.019),'brass',base._torso_weights)
        for n in (-1,1):
            ell(m,(x+n*.006,-.121,1.112),(.0028,.0018,.0028),'stitch',base._torso_weights,8,5)
        f='foot.L' if i==1 else 'foot.R'
        ell(m,(i*.179,-.073,.051),(.009,.022,.015),'berry',f)
    body=m.build('Sunflower dungarees',rig,collection,mat)
    soft_skin(body)
    # Hand-only shape keys keep waving fingers open and curl independently around each handle.
    hands=Mesh()
    base._arms(hands)
    arms=hands.build('Little hands',rig,collection,mat)
    soft_skin(arms)
    arms.shape_key_add(name='Basis')
    for sign,key in ((1,'GripLeft'),(-1,'GripRight')):
        grip=arms.shape_key_add(name=key)
        for pt in grip.data:
            x,y,z=pt.co
            if x*sign<=0 or z>.767:continue
            if y<-.047 and abs(x)<.284:
                u=base._smoothstep(.772,.727,z)
                pt.co=(x-sign*.035*u,y+.011*u,z-.002*u)
            else:
                # Bend along the finger centreline with a soft transition at the knuckles.
                t=max(0,min(1,(.752-z)/.062))
                a=t*2.84
                radius=.022+min(.014,max(-.009,abs(x)-.287))
                weight=base._smoothstep(.767,.744,z)
                pt.co=(x+(sign*(.264+cos(a)*radius)-x)*weight,y,z+(.752-sin(a)*radius-.013*t-z)*weight)

SKULL=[(1.364,.002,-.058,.003,.003),(1.379,.084,-.041,.098,.102),
       (1.406,.145,-.027,.150,.156),(1.443,.194,-.012,.181,.182),
       (1.485,.231,-.004,.199,.201),(1.533,.249,.001,.212,.214),
       (1.6,.258,.005,.221,.225),(1.679,.258,.007,.222,.228),
       (1.741,.247,.011,.216,.219),(1.812,.214,.017,.193,.195),
       (1.868,.153,.017,.144,.147),(1.904,.092,.015,.091,.095),(1.92,.001,.014,.003,.003)]
def skin(x,z,shape=None):
    width,mid,front,back=shape or at(SKULL,z)
    u=abs(x)/max(.0001,width)
    f=max(0,1-u*u)**.43
    relief=(.017*gauss(abs(x),z,.142,1.524,.082,.053)+.028*gauss(x,z,0,1.535,.024,.017)
        +.010*gauss(x,z,0,1.555,.029,.045)+.006*gauss(x,z,0,1.468,.065,.027))
    return mid-f*(front+relief)
def head(rig,collection,mat):
    m=Mesh()
    rings=[]
    for j in range(73):
        z=1.364+.556*(1-cos(j*pi/72))*.5
        shape=at(SKULL,z)
        width,mid,front,back=shape
        rings.append([(width*cos(a),skin(width*cos(a),z,shape) if sin(a)<0 else mid+back*sin(a),z) for a in angles(104)])
    m.shell(rings,'skin','head')
    for i in [-1,1]:
        ell(m,(i*.234,-.041,1.53),(.042,.034,.057),'skin','head',24,16)
        ell(m,(i*.251,-.065,1.53),(.018,.009,.032),'ear','head')
    face=m.build('Apricot cheeks',rig,collection,mat)
    soft_skin(face,True)

def expressions(rig,coll,mat):
    m=Mesh()
    eyes=[];lashes=[];brows=[]
    for side in (-1,1):
        cx,cz=.108*side,1.602
        def surface(x,z,layer=0):
            dx=(x-cx)/.055
            dz=(z-cz)/.065
            return skin(x,z)-.006-.011*(1.-dx*dx-dz*dz)-layer
        def iris(x,z,w,h,col,d):
            base._disc(m,(x,z),lambda a:(w*cos(a),h*sin(a)),lambda a,b:surface(a,b,d),col,36,6)
        first=len(m.points)
        iris(cx,cz,.053,.061,'ink',0)
        iris(cx,cz-.004,.051,.056,'eye_white',.0018)
        ix=cx-side*.003
        iris(ix,cz,.0434,.055,'ink',.004)
        iris(ix,cz-.004,.039,.048,'hazel',.0055)
        iris(ix,cz+.008,.037,.041,'pupil',.0075)
        iris(ix,cz-.033,.019,.007,'honey',.0085)
        iris(ix-.014,cz+.022,.013,.014,'star',.0105)
        iris(ix+.016,cz-.014,.006,.0065,'star',.010)
        eyes.extend(range(first,len(m.points)))
        first=len(m.points)
        rim=[]
        for i in range(21):
            a=pi*i/20
            x=cx+.052*cos(a)
            z=cz+.060*sin(a)
            rim.append((x,surface(x,z,.004),z))
        line(m,rim,.0048,'ink','head')
        lash=[]
        for k in range(6):
            x=cx+side*(.044+.0038*k);z=cz+.029+k*k*.00045
            lash.append((x,skin(x,z)-.010,z))
        line(m,lash,.0045,'ink','head')
        lashes.extend(range(first,len(m.points)))
        first=len(m.points)
        brow=[]
        for k in range(13):
            t=k/6-1
            x=cx+side*.047*t;z=1.686+.013*(1-t*t)-.004*t
            brow.append((x,skin(x,z)-.007,z,.003+.004*(1-t*t),.003+.005*(1-t*t)))
        tube(m,brow,'brow','head',8,reference=(0,1,0))
        brows.extend(range(first,len(m.points)))
        for u,v,r in [(.14,1.509,.003),(.158,1.516,.0034),(.176,1.511,.0026)]:
            dot(m,u*side,v,r,r,lambda x,z:skin(x,z)-.003,'rose',12)
    first=len(m.points)
    def lip(a):
        t=cos(a)
        return (.057*t,.013*t*t+(.006 if sin(a)>0 else .020)*sin(a))
    base._disc(m,(0.,1.467),lip,lambda x,z:skin(x,z)-.004,'mouth',40,5)
    dot(m,0,1.456,.029,.006,lambda x,z:skin(x,z)-.006,'tongue',26)
    line(m,[(.054*t,skin(.054*t,1.472+.008*t*t)-.005,1.472+.008*t*t)
            for t in (i/10 for i in range(-10,11))],.0038,'mouth','head')
    face=m.build('Bright eyes and smile',rig,coll,mat)
    face.shape_key_add(name='Basis')
    blink=face.shape_key_add(name='Blink')
    for i in eyes:
        p=blink.data[i]
        x,y,z=p.co
        z0=1.585-.020*((abs(x)-.108)/.055)**2
        p.co=(x,skin(x,z0)+.012,z0+.011*(z-1.602))
    # Sweep all six vertices of each eyelash section round the closed lid.
    # A simple vertical squash would turn the lid into a hairline at full blink.
    for j,i in enumerate(lashes):
        p=blink.data[i]
        n=(j//6)%27
        start=i-j%6
        ring=m.points[start:start+6]
        x=sum(v[0] for v in ring)/6
        u=(abs(x)-.108)/.054
        a=j%6*pi/3
        if n<=20:
            r=.004+.0048*(max(0,1-u*u)**.45)
            z=1.572+.029*(1-u*u)-r*sin(a)
        else:
            r=.0045-.0006*(n-21)
            z=1.581+.0006*(n-21)-r*sin(a)
        p.co=(x,skin(x,z)-.010+r*cos(a),z)
    joy=face.shape_key_add(name='Smile')
    for i in range(first,len(m.points)):
        p=joy.data[i];x,y,z=p.co
        u=x/.057
        nx=x*1.18;nz=z+(z-1.473)*.70-.006*u*u+.005
        p.co=(nx,skin(nx,nz)+y-skin(x,z),nz)
    for i in brows:
        p=joy.data[i];x,y,z=p.co;p.co=(x,skin(x,z+.009)+y-skin(x,z),z+.009)


# Bob silhouette: turned-under ends below the ears, scalloped at the nape.
BOB=[(1.306,.182,.15,.042),(1.327,.249,.214,.034),(1.396,.289,.257,.023),
     (1.484,.294,.264,.017),(1.609,.286,.257,.015),(1.702,.281,.254,.015),
     (1.784,.268,.244,.016),(1.859,.23,.212,.018),(1.917,.164,.154,.016),
     (1.95,.089,.086,.015),(1.963,.001,.001,.014)]
def bob(a,z,extra=0):
    w,d,c=at(BOB,z)
    v=.0023*cos(a*24+z*2)+.0018*sin(a*18+z*4)+extra
    return ((w+v)*sin(a),c-(d+v)*cos(a),z)
def fringe_y(x,z):
    w,d,c=at(BOB,z)
    return c-d*sqrt(max(.018,1-(x/w)**2))
def hair(rig,collection,mat):
    m=Mesh()
    rings=[]
    def edge(a):
        return 1.317+.006*cos(11*a)+.012*cos(5*a)+.017*cos(a)+.019*abs(sin(a))
    # A continuous cap. Its opening curves around the ears and face.
    for j in range(42):
        v=j/41
        z=1.339+(1.963-1.339)*v
        a0=1.32-.155*base._smoothstep(1.37,1.53,z)+.065*base._smoothstep(1.54,1.66,z)
        a0*=1-base._smoothstep(1.655,1.795,z)
        row=[]
        for i in range(93):
            a=a0+(2*pi-2*a0)*i/92
            h=z+(edge(a)-1.339)*max(0,1-v*3.5)
            row.append(bob(a,h,-.019*max(0,1-18*v)))
        rings.append(row)
    base._panel(m,rings,'hair','head')
    for i in (0,-1):
        tube(m,[(*row[i],.012,.011) for row in rings[:26]],'hair','head',12)
    # Close the underside rather than leave an empty shell when seen from below.
    base._panel(m,[[ (x*.63,y*.65,z+.055) for x,y,z in rings[0]],rings[0]],'hair','head')
    inner=[[ (x*.82,y*.83,z+.008) for x,y,z in row] for row in rings[:22]]
    base._panel(m,[list(reversed(row)) for row in inner],'espresso','head')
    for j in range(23):
        a0=1.355+j*(2*pi-2.71)/22
        points=[]
        for k in range(22):
            u=k/21
            a=a0+.051*sin(pi*u+.42)*sin(2*a0)+.024*cos(a0*9+u*2)
            z=edge(a)+.011+(1.908-edge(a))*u
            points.append((*bob(a,z,.0008),.002+.014*sin(pi*u),.002+.018*sin(pi*u)))
        tube(m,points,'espresso' if j%3==0 else 'locks','head',10,reference=(cos(a0),sin(a0),0))
    # Swept fringe. Each lock tapers independently and follows the skull.
    for j,(xa,xb,za,h,w) in enumerate([
        (-.085,-.226,1.888,1.548,.050),(-.091,-.185,1.897,1.673,.058),
        (-.094,-.126,1.895,1.719,.059),(-.069,-.053,1.91,1.711,.063),
        (-.049,.032,1.914,1.729,.059),(-.033,.103,1.91,1.716,.065),
        (-.015,.166,1.906,1.692,.059),(.021,.213,1.893,1.625,.051),(.063,.239,1.885,1.544,.035)]):
        path=[]
        for k in range(21):
            t=k/20
            x=xa+(xb-xa)*(sin(.5*pi*t)**1.17)
            z=za+(h-za)*t
            y=fringe_y(x,z)-.008-.006*sin(pi*t)
            size=.13+.87*sin(pi*t)**.52
            path.append((x,y,z,size*w,.009+.014*size))
        tube(m,path,'locks' if j in (1,4,7) else 'hair','head',14,reference=(1,.85*xb,0))
    # Warm fine accents drawn along the direction of the cut.
    for j in range(-5,6):
        a=j*.217
        line(m,[bob(a+.07*sin(k*.25),1.832+k*.008,.003) for k in range(10)],.0019,'hair_sheen','head')
    x,z=-.211,1.721
    daisy(m,x,fringe_y(x,z)-.048,z,.046,'head',-.93)
    m.build('Chestnut bob and daisy',rig,collection,mat)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=30
    coll=bpy.context.collection
    rig=base._armature(coll)
    mats=materials()
    outfit(rig,coll,mats)
    head(rig,coll,mats)
    hair(rig,coll,mats)
    expressions(rig,coll,mats)
    actions=animate_character(rig)
    from school_motion import school_actions
    actions.update(school_actions(rig))
    for a in actions.values():a.use_fake_user=True
    rig.animation_data.action=actions['Idle']
    scene.frame_start=1
    scene.frame_end=int(max(a.frame_range[1] for a in actions.values()))
    scene.frame_set(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=rig
    bpy.ops.export_scene.gltf(filepath=str(HERE.parents[1]/'assets'/'xiaoman-school.glb'),export_format='GLB',use_selection=True,
        export_animation_mode='ACTIONS',export_force_sampling=True,export_anim_single_armature=True,
        export_optimize_animation_size=True,export_cameras=False,export_lights=False,
        export_all_vertex_colors=False,export_morph=True,export_morph_normal=True)
    studio(scene)
    scene.camera.location=(-2.05,-7.88,2.21)
    scene.camera.data.ortho_scale=2.35
    aim(scene.camera,(0,-.02,.966))
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.view_settings.exposure=-.48
    # Curved seamless backdrop in the saved studio scene.
    paper=bpy.data.materials.get('Warm paper')
    paper.diffuse_color=(.70,.81,.65,1)
    edges=[(1,.0),(1.55,.0),(1.95,.08),(2.24,.32),(2.47,.70),(2.56,1.16),(2.56,4.6)]
    data=bpy.data.meshes.new('Studio cyclorama')
    data.from_pydata([(x,y,z-.024) for y,z in edges for x in (-10,10)],[],[(i,i+1,i+3,i+2) for i in range(0,12,2)])
    wall=bpy.data.objects.new('Mint studio',data)
    for p in data.polygons:p.use_smooth=True
    coll.objects.link(wall);data.materials.append(paper)
    scene.cycles.samples=12
    scene.render.resolution_x=800
    scene.render.resolution_y=860
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.overlay.show_overlays=False
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.shading.color_type='MATERIAL'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE.parents[1]/'assets'/'xiaoman-school.blend'),compress=True)
    if 'portrait' in sys.argv:
        rig.animation_data.action=actions['Hello']
        scene.frame_set(34)
        scene.render.filepath=str(HERE.parents[1]/'preview'/'town'/'xiaoman.png')
        bpy.ops.render.render(write_still=True)
if __name__=='__main__':build()
