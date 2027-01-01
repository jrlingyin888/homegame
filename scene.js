/* 小满的院子 · classic script, Three.js r160 */
(function () {
  'use strict';

  window.makeYard = function makeYard(canvas, onArrive, {onStart, onFrame, onNear, canApproach, school, rideOnly=false} = {}) {
    const T = window.THREE;
    const variant=window.document?.body?.dataset.variant;
    const variantC = variant==='c'||variant==='school';
    const variant2D = !rideOnly&&variant==='2d';
    const schoolTown=!rideOnly&&variant==='school'&&!!school;
    const villaEnabled=schoolTown&&!!window.makeFamilyVilla;
    const cycling=schoolTown||rideOnly;
    if (!T) throw new Error('小满的院子需要 Three.js');
    const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'low-power'});
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, schoolTown?132:100);
    const bg = 0xe2ead8;
    scene.background = new T.Color(bg);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const pi = Math.PI, tau = pi * 2;
    const C = {
      oat: '#ead6af', plaster: '#f1dfbc', cream: '#fff1d5', linen: '#efdab4',
      honey: '#bb8351', oak: '#a87349', edge: '#855735', darkWood: '#644734',
      lightWood: '#d5a16c', plank: '#c6905d', straw: '#d4ae6d', reed: '#ba915b',
      grass: '#a7b876', moss: '#7f995d', leaf: '#749452', lightLeaf: '#a0b86b',
      deepLeaf: '#506e49', sage: '#839f79', jade: '#638778', tile: '#e4e2c9',
      soil: '#8c6347', wet: '#644a3e', stone: '#d8cbb0', seam: '#a79877',
      blush: '#d69880', coral: '#d87760', red: '#cf5943', gold: '#e7b95d',
      hair: '#403229', ink: '#3d3831', skin: '#ecc09c', pink: '#efa99b',
      blue: '#8ba3a5', metal: '#687a75', white: '#f8edd6'
    };
    const world = new T.Group();
    scene.add(world);
    const opaque = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.93});
    const geometries = new Map(), colors = new Map();
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const up = V(0, 1, 0);
    let seed = 41267;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function choose(list) { return list[Math.floor(random() * list.length)]; }
    function geom(key, create) {
      if (!geometries.has(key)) geometries.set(key, create());
      return geometries.get(key);
    }
    function group(parent, x = 0, y = 0, z = 0) {
      const g = new T.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    }
    // Each moving part or selectable area gets one vertex-coloured draw batch.
    function piece(parent, x, y, z, place) {
      const g = group(parent, x, y, z);
      g.userData.batchRoot = true;
      if (place) g.userData.place = place;
      return g;
    }
    function part(parent, geometry, tint, x, y, z, sx = 1, sy = 1, sz = 1) {
      const m = new T.Mesh(geometry, opaque);
      if (!colors.has(tint)) colors.set(tint, new T.Color(tint));
      m.userData.tint = colors.get(tint);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    }
    const cube = geom('cube', () => new T.BoxGeometry(1, 1, 1));
    const sphere = geom('sphere', () => new T.SphereGeometry(1, 14, 10));
    const berry = geom('berry', () => new T.SphereGeometry(1, 9, 6));
    // Round the corners in world units so a long plank keeps short, even bevels.
    function easedBox(w, h, d, radius) {
      const half = [w / 2, h / 2, d / 2];
      const r = Math.min(radius, ...half.map(n => n * 0.96));
      const pos = [], norm = [], idx = [];
      for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3, v = (axis + 2) % 3;
        for (const sign of [-1, 1]) {
          const start = pos.length / 3;
          const stops = n => [-n, r - n, n - r, n];
          for (const b of stops(half[v])) for (const a of stops(half[u])) {
            const p = [0, 0, 0];
            p[axis] = sign * half[axis]; p[u] = a; p[v] = b;
            const core = p.map((n, i) => T.MathUtils.clamp(n, r - half[i], half[i] - r));
            const delta = p.map((n, i) => n - core[i]);
            const length = Math.hypot(...delta);
            const normal = delta.map(n => n / length);
            pos.push(...core.map((n, i) => n + r * normal[i]));
            norm.push(...normal);
          }
          for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
            const k = start + j * 4 + i;
            if (sign > 0) idx.push(k, k + 1, k + 5, k, k + 5, k + 4);
            else idx.push(k, k + 5, k + 1, k, k + 4, k + 5);
          }
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      g.setIndex(idx);
      return g;
    }
    function box(p, x, y, z, w, h, d, c, r = 0) {
      if (!r) return part(p, cube, c, x, y, z, w, h, d);
      return part(p, geom(['box',w,h,d,r].join('/'), () => easedBox(w,h,d,r)), c, x,y,z);
    }
    function oval(p, x, y, z, a, b, d, c, small = false) {
      return part(p, small ? berry : sphere, c, x,y,z,a,b,d);
    }
    function cyl(p, x,y,z, top,bottom,h,c, sides = 12) {
      const ratio = Math.round(top / bottom * 1000) / 1000;
      const g = geom('c/' + ratio + '/' + sides, () => new T.CylinderGeometry(ratio,1,1,sides));
      return part(p,g,c,x,y,z,bottom,h,bottom);
    }
    function twig(p, a, b, radius, tip, c, sides = 8) {
      const dir = V(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
      const m = cyl(p,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,tip,radius,dir.length(),c,sides);
      m.quaternion.setFromUnitVectors(up,dir.normalize());
      return m;
    }
    function lathe(p, x,y,z, profile, c, s = 1) {
      const g = geom('lathe/' + profile.join('/'), () =>
        new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r,h)), 16));
      return part(p,g,c,x,y,z,s,s,s);
    }
    const leafGeometry = geom('leaf', () => {
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([
        0,0,0, -.53,.39,.04, -.32,.77,.10, 0,1,.16, .32,.77,.10, .53,.39,.04,
        0,.43,.21, 0,.46,-.08
      ],3));
      const idx = [];
      for (let i=0; i<6; i++) idx.push(6,(i+1)%6,i,7,i,(i+1)%6);
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    });
    function leaf(p,x,y,z,length,width,angle,lean,c) {
      const m = part(p,leafGeometry,c,x,y,z,width,length,width);
      m.rotation.order = 'YXZ';
      m.rotation.set(lean,angle,0,'YXZ');
      return m;
    }
    function rosette(p,x,y,z,size,shade = C.leaf, count = 6) {
      for (let i=0; i<count; i++) {
        leaf(p,x,y,z,size*(.78+.22*Math.sin(i*1.7+1)),size*.54,i*tau/count,.48+i%3*.26,i%3 ? shade : C.lightLeaf);
      }
    }
    function flower(p,x,y,z,size,petal) {
      for (let i=0; i<5; i++) {
        const a = i*tau/5;
        oval(p,x+Math.sin(a)*size*.52,y+size*.05,z+Math.cos(a)*size*.52,size*.42,size*.23,size*.42,petal,true);
      }
      oval(p,x,y+size*.20,z,size*.28,size*.25,size*.28,C.gold,true);
    }
    function bake(root) {
      root.updateWorldMatrix(true,true);
      const inverse = root.matrixWorld.clone().invert();
      const parts = [], discard = [];
      function visit(o) {
        if (o.userData.batchRoot) { bake(o); return; }
        if (o.isMesh && o.userData.tint) parts.push(o);
        for (const child of o.children) visit(child);
      }
      for (const child of root.children) {
        visit(child);
        if (!child.userData.batchRoot && (child.isGroup || child.userData.tint)) discard.push(child);
      }
      if (!parts.length) return;
      let vertices = 0, indices = 0;
      for (const {geometry:g} of parts) {
        vertices += g.attributes.position.count;
        indices += g.index ? g.index.count : g.attributes.position.count;
      }
      const pos = new Float32Array(vertices*3), norm = new Float32Array(vertices*3);
      const rgb = new Float32Array(vertices*3);
      const idx = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
      const matrix = new T.Matrix4(), normal = new T.Matrix3(), vec = V(0,0,0);
      let base = 0, write = 0;
      for (const m of parts) {
        const g = m.geometry, a = g.attributes;
        matrix.multiplyMatrices(inverse,m.matrixWorld);
        normal.getNormalMatrix(matrix);
        for (let i=0; i<a.position.count; i++) {
          const offset = (base+i)*3;
          vec.fromBufferAttribute(a.position,i).applyMatrix4(matrix).toArray(pos,offset);
          vec.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(norm,offset);
          m.userData.tint.toArray(rgb,offset);
        }
        const count = g.index ? g.index.count : a.position.count;
        for (let i=0; i<count; i++) idx[write++] = base + (g.index ? g.index.getX(i) : i);
        base += a.position.count;
      }
      for (const child of discard) root.remove(child);
      const g = new T.BufferGeometry();
      for (const [name, data] of [['position',pos],['normal',norm],['color',rgb]]) {
        g.setAttribute(name,new T.BufferAttribute(data,3));
      }
      g.setIndex(new T.BufferAttribute(idx,1));
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g,opaque);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }

    const light = new T.HemisphereLight(0xfff9ed,0xdbcfbb,1.86);
    scene.add(light);
    const sun = new T.DirectionalLight(0xffe6bd,2.05);
    sun.position.set(-16,32,18);
    sun.castShadow = true;
    const extended=!!(window.makeCampus&&window.makeEastTown);
    Object.assign(sun.shadow.camera,extended?{left:-28,right:62,top:42,bottom:-27,near:.1,far:95}:
      {left:-27,right:29,top:24,bottom:-24,near:.1,far:75});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.bias = -.00035;
    sun.shadow.normalBias = .018;
    scene.add(sun);
    const groundGeometry = new T.PlaneGeometry(160,160);
    const groundMaterial = new T.ShadowMaterial({opacity:.18});
    const ground = new T.Mesh(groundGeometry,groundMaterial);
    ground.rotation.x = -pi/2;
    ground.position.y = -.69;
    ground.receiveShadow = true;
    scene.add(ground);

    // A rounded plan outline, like the routed edge of a wooden toy base.
    function slab(p,x,y,z,w,d,h,r,c) {
      const g = geom(['slab',w,d,h,r].join('/'),() => {
        const s = new T.Shape(), a=w/2, b=d/2;
        s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r);
        s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b); s.lineTo(-a+r,b);
        s.quadraticCurveTo(-a,b,-a,b-r); s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b);
        const bevel = Math.min(.056,h*.23);
        const geo = new T.ExtrudeGeometry(s,{depth:h-2*bevel,bevelEnabled:true,bevelSize:bevel,
          bevelThickness:bevel,bevelSegments:2,curveSegments:5});
        geo.rotateX(-pi/2); geo.translate(0,bevel,0);
        return geo;
      });
      return part(p,g,c,x,y,z);
    }
    const wingWidth=4.2, baseX=-wingWidth/2;
    const lawnBounds=[villaEnabled?-28.25:-18.20,-12.40,extended?57.60:25.50,17.35];
    const northBounds=schoolTown&&extended?[-3.55,-26.25,25.45,lawnBounds[1]]:null;
    // Join the new board along the market's back edge, west of the river.
    function townBoard([left,back,right,front]){
      const x=(left+right)/2,z=(back+front)/2,w=right-left,d=front-back;
      slab(world,x,-.67,z,w-.05,d-.05,.17,.55,C.edge);
      slab(world,x,-.52,z,w+.13,d+.13,.49,.58,C.honey);
      slab(world,x,-.12,z,w+.16,d+.16,.055,.6,'#cfa06c');
      slab(world,x,-.034,z,w,d,.12,.55,C.grass);
    }
    townBoard(lawnBounds);
    if(northBounds)townBoard(northBounds);
    const home = piece(world,0,0,0), kitchen = piece(world,0,0,0,'kitchen');
    const garden = piece(world,0,0,0), coop = piece(world,1.52,0,-2.9,'coop');
    const market = piece(world,5.94,0,-3.18,'market'), cats = piece(world,0,0,0);
    const low = .34;
    // Preserve a separate pivot per movable object when baking the house.
    const originals=new Map();
    function furniture(id,node,w,d,options={}){
      if(villaEnabled){
        node.userData.batchRoot=true;
        originals.set(id,{node,w,d,...options});
      }
      return node;
    }
    // Some decorations were authored in floor coordinates. Keep them with
    // the piece they belong to, including the quilt, tassels and cushions.
    function detail(node){
      const local=group(node);
      local.position.copy(node.position).negate();
      return local;
    }
    const roomBounds=[-7.75-wingWidth,-3.75,-.80,2.60];
    const annexBounds=[-11.78,-10.80,-.80,-6.70];
    const verandaBounds=[-9.67,annexBounds[3],-8.31,roomBounds[1]];
    const hallBounds=[-11.78,-6.70,-.80,-3.75];
    const raisedFloors=[roomBounds,annexBounds,villaEnabled?hallBounds:verandaBounds];
    slab(home,-4.27+baseX,.085,-.57,6.94+wingWidth,6.32,.22,.11,C.edge);
    const boards = ['#d9ad7d','#e2b78c','#dcb183','#e3bb90','#d5a77a'];
    for (let row=0; row<13; row++) {
      const z = -3.51 + row*.488;
      const split = -6.55 + row%4*.86;
      box(home,-7.72+baseX,.318,z,wingWidth-.016,.047,.475,boards[(row+1)%5],.012);
      for (const [a,b] of [[-7.72,split],[split+.016,-.80]]) {
        box(home,(a+b)/2,.318,z,b-a,.047,.475,boards[(row+(a===split+.016?2:0))%5],.012);
      }
    }
    // The two tall walls are independent cutaways when viewed from the reverse side.
    const backWall = piece(home,0,0,0,'home'), sideWall = piece(home,0,0,0,'home');
    const wz = -3.68;
    box(backWall,-4.28,.95,wz,7.01,1.30,.21,C.plaster,.035);
    box(backWall,-4.28,3.74,wz,7.01,.48,.21,C.plaster,.035);
    for (const [x,w] of [[-7.42,.73],[-3.68,.49],[-1.23,.91]]) {
      box(backWall,x,2.55,wz,w,1.96,.22,C.plaster,.025);
    }
    function windowFrame(center,width) {
      const bottom=1.57, top=3.53;
      for (const x of [center-width/2,center+width/2]) {
        box(backWall,x,2.55,wz+.035,.12,2.08,.26,C.oak,.02);
      }
      for (const y of [bottom,top]) box(backWall,center,y,wz+.045,width+.13,.115,.27,C.oak,.02);
      box(backWall,center,bottom-.055,wz+.12,width+.29,.095,.42,C.honey,.025);
      const panes = width>2 ? 3 : 2;
      for (let i=1; i<panes; i++) box(backWall,center-width/2+width*i/panes,2.55,wz,.045,1.85,.07,C.darkWood);
      box(backWall,center,2.49,wz,width,.055,.08,C.darkWood);
    }
    windowFrame(-5.49,3.18); windowFrame(-2.56,1.80);
    box(backWall,-4.28,4.005,wz,7.16,.135,.30,C.oak,.025);
    box(backWall,-4.28,.46,wz+.11,6.97,.23,.10,C.honey,.015);
    box(backWall,-7.62,2.13,wz+.10,.20,3.68,.20,C.honey,.015);
    const sill = piece(home,0,0,0,'home');
    box(sill,-7.68,.92,-1.83,.22,1.17,3.78,C.plaster,.025);
    box(sill,-7.68,1.54,-1.83,.30,.10,3.87,C.oak,.025);
    box(sill,-7.68,.55,.40,.21,.45,.70,C.plaster,.04);
    box(sill,-7.68,.80,.40,.28,.09,.70,C.lightWood,.025);
    // The low partition ends before the front aisle, leaving a level doorway.
    for (const [left,right] of [[-11.925,verandaBounds[0]],[verandaBounds[2],-7.775]]) {
      const x=(left+right)/2;
      box(backWall,x,1.28,wz,right-left,1.90,.21,'#e3c5af',.04);
      box(backWall,x,2.26,wz,right-left+.04,.10,.29,C.oak,.025);
    }
    for (const x of [verandaBounds[0],verandaBounds[2]]) box(backWall,x,1.38,wz,.12,2.08,.22,C.lightWood,.018);
    box(backWall,-8.99,2.47,wz,1.56,.12,.25,C.honey,.023);
    box(sideWall,-11.88,1.00,-.57,.21,1.34,6.32,'#e3c5af',.04);
    box(sideWall,-11.88,1.70,-.57,.28,.09,6.34,C.lightWood,.025);
    // A hand-marked measuring post by the open kitchen doorway.
    const trim = piece(home,0,0,0,'home');
    box(trim,-.86,1.49,-1.28,.20,2.32,.22,C.honey,.03);
    for (let i=0; i<11; i++) {
      box(trim,-.91+(i%3===0?.024:0),.83+i*.133,-1.163,i%3===0?.14:.073,.018,.012,C.darkWood);
    }
    for (const [i,tint] of [[2,C.jade],[5,C.coral],[8,C.gold]]) {
      oval(trim,-.81,.83+i*.133,-1.15,.026,.026,.008,tint,true);
    }

    function rug(p,x,y,z,w,d,base,trim) {
      slab(p,x,y,z,w,d,.028,.09,base);
      for (const sign of [-1,1]) {
        for (const off of [.12,.20]) box(p,x,y+.03,z+sign*(d/2-off),w-.15,.01,.027,trim);
        for (let i=0; i<Math.floor(w/.14); i++) {
          box(p,x-w/2+.10+i*.14,y+.013,z+sign*(d/2+.035),.045,.022,.11,trim,.008);
        }
      }
    }
    const livingRug=detail(furniture('livingRug',piece(home,-5.53,low,-.33),3.57,2.68,{flat:true}));
    rug(livingRug,-5.53,low,-.33,3.57,2.68,'#cfa67a','#efce9d');
    const bedsideRug=detail(furniture('rug1',piece(home,-9.88,low,1.20),2.44,1.35,{flat:true}));
    rug(bedsideRug,-9.88,low,1.20,2.44,1.35,'#90a5a0','#e7d7af');
    const bed=piece(home,-10.36,low,-1.32,'bedroom');
    for (const x of [-.86,.86]) for (const z of [-1.34,1.34]) {
      box(bed,x,.20,z,.15,.40,.16,C.oak,.03);
    }
    box(bed,0,.42,0,2.01,.28,2.98,C.honey,.07);
    box(bed,0,.91,-1.46,2.02,1.12,.15,C.lightWood,.09);
    box(bed,0,.68,0,1.95,.34,2.86,C.cream,.12);
    box(bed,variantC?.39:0,.94,variantC?-.73:-.98,1.32,.22,.65,'#fae3cb',.11);
    box(bed,0,.82,.50,1.99,.19,1.84,'#929fbd',.09);
    box(bed,0,.91,-.31,1.99,.11,.24,'#bac5d7',.05);
    for (const z of [.32,.74,1.16]) for (const x of [-.66,0,.66]) {
      box(bed,x,.918,z,.12,.01,.12,C.cream).rotation.y=pi/4;
    }
    const nightstand=group(home,-8.32,low,-2.61);
    box(nightstand,0,.32,0,.64,.64,.61,C.honey,.05);
    box(nightstand,0,.67,0,.74,.08,.69,C.lightWood,.035);
    box(nightstand,0,.48,.32,.52,.22,.04,C.plank,.02);
    oval(nightstand,0,.48,.36,.04,.04,.03,C.gold,true);
    cyl(nightstand,0,.76,0,.14,.17,.10,C.jade);
    cyl(nightstand,0,.96,0,.038,.048,.36,C.oak);
    cyl(nightstand,0,1.21,0,.14,.26,.34,'#f2c888',12);
    cyl(nightstand,0,1.06,0,.25,.26,.04,C.coral,12);
    for (let i=0;i<7;i++) for (const side of [-1,1]) {
      box(livingRug,-6.77+i*.41,low+.034,-.33+side*.89,.13,.01,.13,'#e9c698').rotation.y=pi/4;
    }
    const sofa = piece(home,-5.58,low,-2.27,'sofa');
    for (const x of [-1.43,1.43]) for (const z of [-.42,.44]) cyl(sofa,x,.16,z,.084,.07,.31,C.edge,8);
    box(sofa,0,.47,0,3.39,.56,1.35,C.linen,.14);
    box(sofa,0,.99,-.50,3.21,.91,.35,C.cream,.15).rotation.x=-.08;
    for (const x of [-.72,.72]) box(sofa,x,.75,.12,1.44,.27,1.02,C.cream,.10);
    for (const x of [-1.57,1.57]) box(sofa,x,.80,.04,.35,.71,1.37,'#f4e3c2',.15);
    function cushion(p,x,y,z,c,tilt) {
      const pillow=box(p,x,y,z,.64,.62,.23,c,.135);
      pillow.rotation.set(-.18,.04,tilt);
      oval(p,x,y,z+.125,.043,.043,.018,c,true);
    }
    cushion(sofa,.97,1.11,-.18,C.blush,-.15);
    cushion(sofa,-1.02,1.08,-.19,'#b2ba90',.14);
    box(sofa,-1.14,.88,.13,.47,.035,.92,'#d1b680',.017);
    box(sofa,-1.14,.67,.61,.47,.44,.044,'#d1b680',.018);
    for (const x of [-1.30,-1.24,-1.03]) box(sofa,x,.67,.637,.024,.43,.014,C.cream);

    const potProfile = [[0,0],[.22,0],[.29,.38],[.32,.40],[.32,.46],[.26,.46],[.255,.39]];
    const bowlProfile = [[0,0],[.14,0],[.20,.06],[.28,.19],[.28,.22],[.25,.22],[.20,.10],[.10,.048],[0,.048]];
    function potPlant(p,x,y,z,s,c) {
      lathe(p,x,y,z,potProfile,c,s);
      cyl(p,x,y+.40*s,z,.255*s,.255*s,.018*s,C.soil);
      rosette(p,x,y+.40*s,z,s*.83,C.leaf,8);
    }
    potPlant(furniture('fern',piece(home,-8.894,low,2.09),.66,.66),0,0,0,1.14,'#b99173');
    const chair = piece(home,villaEnabled?-7.09:-6.50,low,villaEnabled?-.37:.86,'chair');
    chair.rotation.y=2.54;
    if(variantC){
      for(const x of [-.265,.265])for(const z of [-.16,.16])cyl(chair,x,.146,z,.041,.036,.292,C.oak,8);
      box(chair,0,.314,0,.68,.072,.42,C.sage,.029);
      for(const x of [-.265,.265])box(chair,x,.566,-.182,.068,.46,.075,C.oak,.017);
      for(const y of [.586,.74])box(chair,0,y,-.18,.61,.094,.07,C.lightWood,.02);
    }else{
      for (const x of [-.37,.37]) for (const z of [-.31,.31]) cyl(chair,x,.18,z,.055,.045,.36,C.oak,8);
      box(chair,0,.48,0,.98,.36,.88,C.sage,.12);
      box(chair,0,.85,-.34,.98,.70,.23,C.sage,.11);
      for (const x of [-.45,.45]) box(chair,x,.70,-.01,.17,.34,.85,C.sage,.07);
    }

    const fridge=piece(kitchen,-3.53,low,-3.04,'fridge');
    for (let row=0;row<3;row++) for (let col=0;col<6;col++) {
      box(home,-3.76+col*.53,low+.008,-3.34+row*.53,.52,.016,.52,
        (row+col)%2===0?'#dbd6ba':'#d0d3b8');
    }
    box(fridge,0,1.02,0,.94,2.04,.98,C.jade,.08);
    for (const [y,h] of [[.68,1.23],[1.67,.68]]) {
      box(fridge,0,y,.49,.93,h,.13,'#b4cfbb',.05);
      box(fridge,-.31,y,.59,.06,.30,.075,C.cream,.026);
    }
    box(fridge,.17,1.65,.57,.27,.29,.02,C.oat).rotation.z=-.08;
    oval(fridge,.17,1.77,.59,.038,.038,.017,C.coral,true);
    const counter = piece(kitchen,-1.99,low,-3.04,'kitchen');
    counter.scale.x=.70;
    box(counter,0,.53,0,2.79,1.04,1.02,C.honey,.05);
    box(counter,0,1.10,0,2.94,.14,1.13,C.tile,.04);
    for (const x of [-.91,0,.91]) {
      box(counter,x,.58,.52,.84,.84,.044,C.lightWood,.026);
      box(counter,x,.83,.563,.24,.040,.045,C.darkWood,.012);
    }
    box(counter,-.67,1.18,.04,.98,.04,.69,C.metal,.09);
    box(counter,-.67,1.20,.04,.77,.016,.50,'#a6bbb4',.07);
    twig(counter,[-.67,1.16,-.33],[-.67,1.55,-.33],.035,.034,C.metal);
    twig(counter,[-.67,1.55,-.33],[-.67,1.55,-.10],.035,.035,C.metal);
    box(counter,.81,1.19,0,.85,.05,.76,C.ink,.035);
    cyl(counter,.80,1.40,.03,.32,.29,.37,C.jade,18);
    cyl(counter,.80,1.61,.03,.18,.34,.08,C.metal,18);
    oval(counter,.80,1.68,.03,.067,.060,.067,C.darkWood,true);
    for (const x of [.42,1.18]) box(counter,x,1.46,.03,.20,.06,.10,C.darkWood,.025);

    // A window shelf keeps the cooker, sink and fridge within reach. All
    // three vessels share the kitchen hit target and have no new footprint.
    function waterShelf(){
      const ledge=piece(kitchen,-1.98,low+1.95,-3.25,'kitchen');
      ledge.name='waterShelf';
      box(ledge,0,-.045,0,1.93,.09,.58,C.lightWood,.032);
      box(ledge,0,-.045,.27,1.90,.065,.062,C.oak,.025);
      for(const x of [-.81,.81]){
        box(ledge,x,-.21,-.25,.086,.34,.074,C.oak,.018);
        twig(ledge,[x,-.365,-.248],[x,-.087,.165],.037,.037,C.honey);
      }
      const ivory='#fff4d2',teal='#267b75',aqua='#3cc5e7',orange='#f48635',lemon='#ffca50';
      const kettle=piece(ledge,-.48,0,0);
      kettle.name='electricKettle';
      cyl(kettle,0,.035,0,.234,.249,.07,teal,20);
      lathe(kettle,0,.07,0,[[0,0],[.18,0],[.213,.018],[.235,.065],[.237,.255],
        [.213,.353],[.174,.408],[.148,.408],[.146,.34],[0,.34]],lemon);
      cyl(kettle,0,.437,0,.14,.145,.012,teal,24);
      const kettleLid=piece(kettle,0,0,0);kettleLid.name='kettleLid';
      cyl(kettleLid,0,.486,0,.176,.187,.036,ivory,20);
      oval(kettleLid,0,.505,0,.161,.043,.161,lemon);
      oval(kettleLid,0,.571,0,.066,.046,.066,orange);
      twig(kettle,[-.144,.405,0],[-.35,.448,0],.037,.047,teal);
      twig(kettle,[-.35,.448,0],[-.39,.217,0],.046,.04,teal);
      twig(kettle,[-.39,.217,0],[-.206,.134,0],.04,.035,teal);
      twig(kettle,[.157,.312,0],[.338,.478,0],.105,.061,orange,12);
      twig(kettle,[.338,.478,0],[.342,.482,0],.043,.043,C.darkWood,12);
      for(const s of [-1,1]){
        oval(kettle,s*.084,.34,.217,.018,.026,.018,C.ink,true);
        oval(kettle,s*.132,.298,.201,.028,.015,.01,C.coral,true);
      }
      oval(kettle,0,.297,.232,.057,.024,.027,orange);
      box(kettle,0,.177,.23,.184,.082,.029,ivory,.014);
      const water=piece(kettle,0,.177,.246);
      water.name='kettleWater';
      box(water,0,0,0,.15,.053,.017,aqua,.008);
      const ready=piece(kettle,0,.038,.245);
      ready.name='kettleReady';
      oval(ready,0,0,0,.067,.023,.012,'#9df59e');

      const cup=piece(ledge,.117,0,.062);
      cup.name='waterCup';
      cyl(cup,0,.018,0,.184,.16,.035,ivory,18);
      lathe(cup,0,.035,0,[[0,0],[.095,0],[.127,.044],[.143,.247],[.119,.247],
        [.112,.056],[0,.041]],'#f98785');
      const handle=geom('mug-handle',()=>new T.TorusGeometry(.075,.023,7,16));
      part(cup,handle,orange,.144,.161,0);
      const blossom=group(cup,0,.161,.133);
      blossom.rotation.x=pi/2;
      flower(blossom,0,0,0,.061,ivory);
      const serving=piece(cup,0,.252,0);
      serving.name='cupWater';
      cyl(serving,0,0,0,.119,.119,.011,aqua,18);

      const flask=piece(ledge,.66,0,0);
      flask.name='schoolFlask';
      cyl(flask,0,.05,0,.161,.148,.10,teal,18);
      cyl(flask,0,.29,0,.153,.156,.425,'#72d7be',18);
      cyl(flask,0,.491,0,.123,.153,.064,ivory,18);
      const flaskCap=piece(flask,0,0,0);flaskCap.name='flaskCap';
      cyl(flaskCap,0,.546,0,.145,.144,.071,teal,18);
      oval(flaskCap,0,.581,0,.141,.048,.141,orange);
      box(flaskCap,0,.557,.15,.095,.096,.043,ivory,.019);
      box(flask,0,.284,.146,.114,.343,.023,ivory,.011);
      const level=piece(flask,0,.133,.162);
      level.name='flaskWater';
      box(level,0,.15,0,.078,.30,.016,'#267dc4',.007);
      for(let i=1;i<=3;i++)box(flask,.023,.133+i*.075,.173,.037,.012,.009,ivory);
      return life=>{
        water.visible=life?.kettle===1||life?.kettle===2;
        ready.visible=life?.kettle===2;
        level.visible=life?.flask>0;
        if(level.visible)level.scale.y=life.flask/4;
        serving.visible=!!life?.cup;
      };
    }
    const updateWater=variant==='school'&&!rideOnly?waterShelf():null;

    const table = piece(kitchen,-3.09,low,-.63,'table');
    for (const x of [-.96,.96]) for (const z of [-.43,.43]) box(table,x,.49,z,.115,.97,.115,C.oak,.024);
    box(table,0,.88,0,2.12,.21,.99,C.honey,.035);
    for (let i=0;i<4;i++) box(table,0,1.045,(i-1.5)*.32,2.38,.15,.312,boards[(i+2)%5],.031);
    box(table,.48,1.127,0,.44,.016,1.23,'#a7b29b');
    for (const x of [.33,.39,.58]) box(table,x,1.137,0,.016,.009,1.22,C.cream);
    lathe(table,-.19,1.13,-.05,bowlProfile,'#f3e4c7',1.21);
    for (let i=0;i<5;i++) oval(table,-.19+Math.cos(i*2.4)*.145,1.34,-.05+Math.sin(i*2.4)*.12,.10,.085,.095,i%2?C.red:C.gold,true);
    for (const [x,z] of [[-.84,.25],[.88,-.20]]) lathe(table,x,1.13,z,bowlProfile,C.blue,.63);
    const tableSeats=piece(kitchen,0,0,0,'table');
    function diningChair(id,x,z,angle) {
      const q=furniture(id,group(tableSeats,x,low,z),.64,.58,{seat:.59}); q.rotation.y=angle;
      for (const a of [-.24,.24]) for (const b of [-.20,.20]) box(q,a,.25,b,.073,.50,.073,C.oak);
      box(q,0,.53,0,.64,.12,.56,C.honey,.045);
      for (const a of [-.24,.24]) box(q,a,.77,-.22,.073,.52,.08,C.oak);
      box(q,0,.98,-.22,.63,.18,.10,C.lightWood,.032);
    }
    diningChair('diningA',-3.49,.39,pi-.10); diningChair('diningB',-4.45,-.69,pi/2);
    diningChair('diningC',-2.87,-1.58,-.08);

    // The north rooms share an open gallery and a full-width step into the lane.
    // Floors stay untagged so tapping the gallery or a rug still starts a walk.
    const annex=piece(world,0,0,0);
    const annexBack=piece(annex,0,0,0);
    const roomCenters=[-9.95,-6.29,-2.63];
    const roomIds=['bath','study','toys'];
    box(annex,-6.29,.195,-8.75,10.98,.22,4.10,C.edge,.065);
    if(!villaEnabled){
      for (const [left,right] of [[annexBounds[0],verandaBounds[0]],[verandaBounds[2],annexBounds[2]]]) {
        box(annex,(left+right)/2,.134,-6.48,right-left,.10,.45,C.stone,.035);
      }
      // A flush, railed veranda joins the bedroom doorway to the open gallery.
      const veranda=group(annex,-8.99,0,-5.225);
      box(veranda,0,.218,0,1.36,.19,2.95,C.edge,.025);
      for (let i=0;i<14;i++) {
        box(veranda,0,.321,-1.475+(i+.5)*2.95/14,1.36,.038,2.95/14-.012,boards[i%boards.length]);
      }
      for (const side of [-1,1]) {
        const x=side*.66;
        for (const z of [-1.34,0,1.34]) {
          box(veranda,x,.63,z,.09,.59,.09,C.honey,.015);
          box(veranda,x,.95,z,.13,.07,.13,C.cream,.015);
        }
        for (const y of [.57,.84]) box(veranda,x,y,0,.065,.075,2.75,C.lightWood,.015);
      }
    }
    if(villaEnabled){
      box(annex,-6.29,.218,-5.225,10.98,.19,2.95,C.edge);
      for(let i=0;i<7;i++)box(annex,-6.29,.321,-6.7+(i+.5)*2.95/7,10.98,.038,2.95/7-.012,boards[i%5]);
    }
    for (const [i,x] of roomCenters.entries()) {
      const color=['#aacac1','#c69165','#d6ae83'][i];
      box(annex,x,.317,-8.75,3.65,.046,4.10,color);
      if (i===0) {
        for (let j=-2;j<=2;j++) box(annex,x+j*.70,.342,-8.75,.024,.004,4.09,C.cream);
        for (let j=-2;j<=2;j++) box(annex,x,.344,-8.75+j*.73,3.65,.004,.026,C.cream);
      } else {
        for (let j=-3;j<=3;j++) box(annex,x,.341,-8.75+j*.54,3.64,.003,.014,C.honey);
      }
      // These back panels follow the original rear wall's quarter-turn cutaway.
      const panel=piece(annexBack,x,low,-10.71,roomIds[i]);
      box(panel,0,.83,0,3.66,1.66,.16,['#c9ded0','#d9c3a7','#e2b6a6'][i],.025);
      box(panel,0,1.67,0,3.66,.09,.22,C.lightWood,.018);
      for (const side of [-1,1]) box(panel,side*1.73,.83,.09,.09,1.68,.06,C.cream);
      if (i===0) {
        box(panel,.96,1.01,.12,.61,.82,.06,C.cream,.04);
        box(panel,.96,1.01,.16,.51,.70,.024,C.blue,.03);
      } else if (i===1) {
        box(panel,.20,1.19,.12,.99,.69,.06,C.honey,.03);
        box(panel,.20,1.19,.16,.89,.59,.023,'#8ca897');
        for (const [dx,dy] of [[-.21,-.12],[.02,.09],[.27,.01]]) {
          cyl(panel,.20+dx,1.19+dy,.18,.041,.041,.016,C.cream,5).rotation.x=pi/2;
        }
      } else {
        for (let j=0;j<7;j++) {
          const y=1.48-.12*Math.sin(j*pi/6);
          cyl(panel,(j-3)*.32,y,.14,.14,0.001,.23,[C.gold,C.jade,C.blush][j%3],3);
        }
      }
    }
    const partitions=[annexBounds[0],-8.12,-4.46,annexBounds[2]];
    for (const x of partitions) {
      const outside=x===annexBounds[0] || x===annexBounds[2];
      const z=outside?-8.75:-9.42, depth=outside?4.10:2.76;
      box(annex,x,.64,z,.12,.60,depth,C.plaster,.02);
      box(annex,x,.96,z,.17,.065,depth,C.lightWood,.015);
    }

    const tub=piece(annex,-10.36,low,-9.32,'bath');
    for (const x of [-.66,.66]) for (const z of [-.32,.32]) {
      oval(tub,x,.11,z,.11,.13,.09,C.oak,true);
    }
    const enamel=lathe(tub,0,.13,0,[[0,0],[.66,0],[.86,.14],[1,.56],[1,.61],[.94,.62],[.87,.42],[.65,.17],[0,.16]],C.cream);
    enamel.scale.z=.63;
    oval(tub,0,.655,0,.95,.026,.58,'#8ecbc4');
    twig(tub,[-.89,.18,-.28],[-.89,.98,-.28],.043,.043,C.metal);
    twig(tub,[-.89,.98,-.28],[-.61,.98,-.28],.043,.040,C.metal);
    oval(tub,.39,.73,.06,.15,.093,.102,C.gold,true);
    oval(tub,.48,.82,.08,.091,.092,.085,C.gold,true);
    oval(tub,.556,.80,.11,.075,.031,.045,C.coral,true);
    const suds=piece(tub,-.23,.68,.05);
    for (const [x,y,z,r] of [[0,0,0,.12],[-.15,.035,-.08,.075],[.12,.065,.04,.09],[-.06,.11,.12,.055]]) {
      oval(suds,x,y,z,r,r,r,'#d9f0e4',true);
    }
    const bathShelf=piece(annex,-8.92,low,-10.24,'bath');
    box(bathShelf,0,.37,0,.91,.74,.54,C.jade,.04);
    box(bathShelf,0,.78,0,1.01,.10,.62,C.cream,.03);
    lathe(bathShelf,0,.82,0,bowlProfile,C.white,.90);
    for (let i=0;i<2;i++) box(bathShelf,0,.46+i*.105,.30,.55,.095,.14,i?C.linen:C.blue,.025);
    rug(furniture('bathRug',piece(annex,-10.30,low,-8.15),1.58,.70,{flat:true}),0,0,0,1.58,.70,'#86aca4',C.cream);

    const desk=piece(annex,-6.08,low,-9.61,'study');
    for (const x of [-.96,.96]) for (const z of [-.36,.36]) box(desk,x,.44,z,.12,.88,.12,C.oak,.016);
    box(desk,0,.91,0,2.22,.13,1.04,C.lightWood,.045);
    box(desk,.60,.72,0,.76,.27,.84,C.honey,.022);
    oval(desk,.60,.72,.44,.07,.03,.02,C.gold,true);
    for (const x of [-.24,.24]) {
      box(desk,x,.99,.14,.50,.045,.58,C.jade,.015);
      box(desk,x,1.035,.14,.47,.07,.55,C.cream,.012);
      for (let j=-1;j<=1;j++) box(desk,x,1.073,.14+j*.105,.31,.007,.018,C.reed);
    }
    const page=piece(desk,0,1.08,.14);
    box(page,.224,.004,0,.448,.012,.53,'#fff3d7');
    for (let j=-1;j<=1;j++) box(page,.224,.013,j*.10,.28,.006,.014,C.reed);
    cyl(desk,-.81,1.02,-.18,.16,.21,.09,C.jade);
    twig(desk,[-.81,1.04,-.18],[-.81,1.48,-.18],.025,.025,C.metal);
    cyl(desk,-.81,1.55,-.18,.10,.23,.25,C.gold);
    cyl(desk,.83,1.12,-.16,.11,.085,.28,C.blush);
    for (let j=0;j<3;j++) twig(desk,[.78+j*.05,1.18,-.16],[.74+j*.09,1.43+j*.026,-.17],.014,.012,[C.ink,C.coral,C.jade][j],5);
    const stool=piece(annex,-6.88,low,-8.67,'study');
    for (const x of [-.19,.19]) for (const z of [-.17,.17]) box(stool,x,.25,z,.065,.50,.065,C.oak);
    box(stool,0,.53,0,.55,.11,.49,C.sage,.04);
    const shelf=piece(annex,-7.59,low,-9.72,'study');
    for (const z of [-.68,.68]) box(shelf,0,.53,z,.53,1.06,.08,C.honey);
    for (const y of [.08,.55,1.05]) box(shelf,0,y,0,.53,.08,1.42,C.lightWood);
    for (let i=0;i<6;i++) {
      const h=.25+i%3*.06;
      box(shelf,0,.59+h/2,-.49+i*.16,.38,h,.12,[C.blue,C.coral,C.jade,C.straw][i%4]);
    }

    const trainTable=piece(annex,-2.55,low,-9.25,'toys');
    for (const x of [-.93,.93]) for (const z of [-.51,.51]) box(trainTable,x,.27,z,.13,.54,.13,C.honey);
    box(trainTable,0,.57,0,2.29,.13,1.38,'#b9c99a',.06);
    for (const r of [.89,1.05]) for (let i=0;i<20;i++) {
      const a=i*tau/20, b=(i+1)*tau/20;
      twig(trainTable,[r*Math.cos(a),.66,r*.50*Math.sin(a)],[r*Math.cos(b),.66,r*.50*Math.sin(b)],.023,.023,C.edge,5);
    }
    const engine=piece(trainTable,.97,.67,0);
    box(engine,0,.12,0,.17,.14,.39,C.coral,.022);
    box(engine,0,.24,-.11,.18,.21,.15,C.blue,.018);
    box(engine,0,.36,-.11,.23,.06,.20,C.cream,.012);
    cyl(engine,0,.245,.12,.058,.042,.12,C.ink,8);
    for (const x of [-.095,.095]) for (const z of [-.12,.12]) cyl(engine,x,.065,z,.060,.060,.028,C.ink,8).rotation.z=pi/2;
    const toyChest=piece(annex,-2.63,low,-10.34,'toys');
    box(toyChest,0,.27,0,2.23,.53,.50,'#96afa7',.03);
    box(toyChest,0,.56,0,2.31,.08,.54,C.jade,.025);
    for (let i=0;i<5;i++) box(toyChest,(i-2)*.35,.75,0,.29,.30,.30,[C.gold,C.coral,C.blue][i%3],.025);
    cyl(toyChest,.68,1.00,0,0,.20,.22,C.coral,4).rotation.y=pi/4;
    rug(furniture('toyRug',piece(annex,-2.59,low,-7.94),2.14,.78,{flat:true}),0,0,0,2.14,.78,'#cf9a80',C.cream);

    // The north wing opens like a dollhouse. Keep the two flights separate from
    // the shell so each landing can be picked from either end of its stairs.
    const floorY=[0,low,3.24,6.08], villaX=-6.29, villaZ=-8.75;
    let currentFloor=1;
    const facade=piece(world,villaX,0,villaZ,'stairs');
    const arcade=piece(world,villaX,0,villaZ);
    const roofCover=piece(world,villaX,0,villaZ,'stairs');
    const outsideSteps=piece(world,-4.82,.12,-5.29,'stairs');
    const stairFoot=piece(world,-4.82,.12,-5.29,'stairs');
    const musicRoom=piece(world,0,floorY[2],0);
    const loft=piece(world,0,floorY[3],0);
    const musicBack=piece(musicRoom,0,0,0), loftBack=piece(loft,0,0,0);
    const insideSteps=piece(world,-4.63,floorY[2],-9.56,'attic');
    const clay=villaEnabled?'#296764':'#bd5942', terracotta=villaEnabled?'#468982':'#dc7752';
    const cypress='#39776e', glass='#88c8cd';
    function flight(p,dir,rise,foot=p) {
      const run=2.64, count=12;
      for (let i=0;i<count;i++) {
        const x=dir*(i+.5)*run/count, y=(i+1)*rise/count;
        const section=i<4?foot:p;
        box(section,x,y-.135,0,run/count,.25,1.16,i%2?C.honey:C.oak);
        box(section,x-dir*.012,y-.033,0,run/count+.035,.065,1.22,C.lightWood,.012);
        if (i%3===0 || i===11) {
          box(p,x,y+.27,.56,.073,.62,.073,C.cream);
          if (i===0 || i===11) oval(p,x,y+.64,.56,.092,.10,.092,C.gold,true);
        }
      }
      for (const side of [-1,1]) {
        twig(p,[0,.04,side*.52],[dir*run,rise-.08,side*.52],.093,.093,C.edge,6);
        twig(p,[0,.71,side*.56],[dir*run,rise+.70,side*.56],.055,.055,cypress);
      }
      for (const x of [0,run*.5,run]) box(p,dir*x,Math.max(.1,x*rise/run/2),-.56,.08,x*rise/run+.62,.08,C.cream);
      box(p,dir*3.02,rise-.09,0,.78,.18,1.22,C.honey,.025);
    }
    flight(outsideSteps,-1,floorY[2]-.12,stairFoot);
    box(outsideSteps,-3.02,3.03,-.99,.79,.18,.81,C.honey);
    for (const z of [-1.31,.54]) {
      box(outsideSteps,-3.34,1.88,z,.13,3.73,.13,C.oak,.02);
      box(outsideSteps,-3.34,3.76,z,.18,.10,.18,C.cream);
    }
    box(outsideSteps,-3.34,3.67,-.39,.09,.09,1.88,cypress);
    flight(insideSteps,1,floorY[3]-floorY[2]);
    // Painted arrows are geometry, so there is no font or texture dependency.
    function directionSign(p,x,y,z,upward) {
      const sign=group(p,x,y,z);
      cyl(sign,0,0,0,.365,.365,.11,C.cream,20).rotation.x=pi/2;
      cyl(sign,0,0,0,.318,.318,.13,upward?cypress:clay,20).rotation.x=pi/2;
      for (const face of [-1,1]) {
        const k=upward?1:-1;
        box(sign,0,-.035*k,face*.071,.086,.35,.018,C.white);
        for (const side of [-1,1]) box(sign,side*.087,k*.102,face*.071,.084,.30,.021,C.white).rotation.z=k*side*pi/4;
      }
    }
    const upMarker=piece(stairFoot);
    box(upMarker,-.17,.69,.58,.084,.79,.084,C.oak);
    directionSign(upMarker,-.17,1.15,.58,true);
    directionSign(insideSteps,.18,1.14,.58,true);
    const exitMusic=piece(musicRoom,-7.87,0,-6.78,'downstairs');
    const exitLoft=piece(loft,-3.27,0,-8.88,'downstairs');
    for (const exit of [exitMusic,exitLoft]) {
      box(exit,0,.39,0,.095,.78,.09,C.oak);
      directionSign(exit,0,.90,0,false);
    }

    if(!villaEnabled){
      // Cream stucco, mint shutters and a small flower balcony over the gallery.
      for (const x of [-5.43,-1.83,1.83,5.43]) {
        for (const z of [-1.94,1.94]) {
          box(arcade,x,1.71,z,.16,2.77,.16,C.honey,.015);
          for (const y of [.50,2.87]) box(arcade,x,y,z,.25,.24,.25,C.cream,.025);
        }
        for (const s of [-1,1]) if (Math.abs(x+s*.52)<5.46)
          twig(arcade,[x,2.28,1.94],[x+s*.58,2.99,1.94],.075,.075,C.honey,6);
      }
      box(facade,0,3.06,0,11.10,.30,4.22,C.edge,.045);
      box(facade,0,3.22,0,11.27,.13,4.36,C.lightWood,.025);
      // Perimeter walls carry the loft even when the roof has lifted. Leave
      // the middle hollow so the steps are visible through the opening above.
      for (const s of [-1,1]) {
        box(facade,0,4.55,s*1.96,10.98,2.60,.18,'#ffe3b1',.026);
        box(facade,s*5.40,4.55,0,.18,2.60,3.76,'#ffe3b1',.025);
        for (const y of [3.43,5.73]) {
          box(facade,0,y,s*2.055,11.06,.13,.10,C.cream);
          box(facade,s*5.48,y,0,.10,.13,4.10,C.cream);
        }
        for (const x of [-5.4,-1.83,1.83,5.4]) box(facade,x,4.55,s*2.015,.19,2.61,.19,C.oak,.022);
      }
    }
    function villaWindow(p,x,y,z,door=false) {
      const w=door?1.56:1.42, h=door?2.22:1.44;
      const frame=group(p,x,y,z);
      box(frame,0,0,0,w+.22,h+.20,.10,C.cream,.045);
      box(frame,0,0,.065,w,h,.06,cypress);
      for (const s of [-1,1]) {
        const xx=s*w*.24;
        box(frame,xx,0,.10,w*.432,h-.14,.04,glass);
        box(frame,xx,.11,.135,w*.43,.055,.04,C.cream);
        box(frame,xx,.38,.128,.05,.30,.014,'#d1efde').rotation.z=-.53;
        if (door) {
          box(frame,xx,-.71,.14,w*.43,.65,.06,cypress);
          oval(frame,s*.124,-.16,.19,.045,.045,.056,C.gold,true);
        } else {
          const shutter=s*(w*.5+.31);
          box(frame,shutter,0,.043,.40,h+.10,.095,'#649e8e',.024);
          for (let i=-2;i<=2;i++) box(frame,shutter,i*.24,.10,.32,.11,.045,cypress);
        }
      }
      box(frame,0,h*.5+.11,.08,w+.44,.11,.25,C.lightWood,.025);
      if (door) return;
      box(frame,0,-.79,.12,1.87,.11,.52,C.cream,.022);
      box(frame,0,-.68,.26,1.61,.22,.30,clay,.03);
      for (let i=-3;i<=3;i++) {
        const fx=i*.224, fy=-.46+.055*Math.sin(i*3.7);
        leaf(frame,fx,-.61,.26,.32,.21,i*1.85,.56,C.leaf);
        oval(frame,fx,fy,.33,.107,.107,.088,[C.gold,C.coral,C.cream][(i+3)%3],true);
      }
    }
    if(!villaEnabled){
      for (const x of [-3.66,3.66]) villaWindow(facade,x,4.65,2.058);
      const rear=group(facade,0,0,-2.058);
      rear.rotation.y=pi;
      for (const x of [-3.66,0,3.66]) villaWindow(rear,x,4.65,0);
      villaWindow(facade,0,4.40,2.058,true);
      for (const side of [-1,1]) {
        const end=group(facade,side*5.486,4.65,0);
        end.rotation.y=side*pi/2;
        villaWindow(end,0,0,0);
      }
      box(facade,.27,3.25,2.46,2.68,.18,1.02,C.honey,.04);
      for (let i=0;i<11;i++) box(facade,-1+i*.25,3.68,2.90,.076,.76,.075,C.cream);
      box(facade,.26,4.05,2.90,2.73,.10,.13,cypress,.02);
      box(facade,1.50,4.05,2.52,.11,.10,.79,cypress);

    }
    // A gable is an actual triangular prism, with its ridge along local Z.
    function gable(p,half,rise,depth,color) {
      const geo=geom(['gable',half,rise,depth].join('/'),()=>{
        const shape=new T.Shape();
        shape.moveTo(-half,0); shape.lineTo(half,0); shape.lineTo(0,rise); shape.closePath();
        return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).translate(0,0,-depth/2);
      });
      part(p,geo,color,0,0,0);
    }
    function pitchedRoof(p,half,rise,depth,rows,palette) {
      const [dark,tile,rim]=palette||[clay,terracotta,villaEnabled?'#74b3a2':'#e58b60'];
      gable(p,half,rise,depth,C.plaster);
      const slope=Math.atan2(rise,half), over=.29, run=half+over;
      for (const s of [-1,1]) {
        const angle=-s*slope;
        const panel=(x,dy,z,w,h,d,c)=>box(p,s*x,rise*(1-x/half)+dy,z,w,h,d,c).rotation.z=angle;
        panel(run/2,.025,0,run/Math.cos(slope),.19,depth+.58,C.edge);
        for (let i=0;i<rows;i++) {
          const x=(i+.5)*run/rows;
          panel(x,.18,0,run/rows/Math.cos(slope)+.018,.13,depth+.59,i%2?dark:tile);
          panel(x+run/rows*.42,.24,0,.079,.068,depth+.60,rim);
        }
        for (const end of [-1,1]) panel(run/2,.092,end*(depth/2+.31),run/Math.cos(slope),.21,.10,C.cream);
      }
      twig(p,[0,rise+.21,-depth/2-.36],[0,rise+.21,depth/2+.36],.14,.14,dark,10);
    }
    if(!villaEnabled){
      box(roofCover,0,5.96,0,11.06,.24,4.18,C.lightWood);
      const villaRoof=group(roofCover,0,6.05,0);
      villaRoof.rotation.y=pi/2;
      pitchedRoof(villaRoof,2.10,2.37,11.07,7);
      const dormer=group(roofCover,0,5.95,1.52);
      box(dormer,0,.56,0,2.83,1.18,2.10,C.plaster);
      const smallRoof=group(dormer,0,1.15,0);
      pitchedRoof(smallRoof,1.42,1.17,2.10,4);
      for (const side of [-1,1]) {
        box(dormer,side*1.32,.62,1.08,.14,1.33,.11,C.honey);
        box(dormer,side*.85,.57,1.07,.13,1.26,.12,C.honey).rotation.z=-side*.71;
      }
      for (const [r,z,tint] of [[.76,1.09,C.cream],[.66,1.15,cypress],[.55,1.20,glass]])
        cyl(dormer,0,1.01,z,r,r,.12,tint,28).rotation.x=pi/2;
      for (const a of [0,pi/2]) box(dormer,0,1.01,1.28,.07,1.15,.06,C.cream).rotation.z=a;
      box(dormer,0,.11,1.11,2.96,.15,.27,C.oak,.02);
      const chimney=group(roofCover,3.81,7.28,-.87);
      box(chimney,0,0,0,.78,2.74,.71,'#cb7959',.035);
      for (let i=0;i<5;i++) box(chimney,i%2?.18:-.16,.04+i*.254,.36,.33,.13,.018,'#e3a77c');
      box(chimney,0,1.34,0,1.01,.21,.93,C.cream,.035);
      box(chimney,0,1.48,0,.93,.12,.86,clay,.025);
      box(chimney,0,1.55,0,.60,.013,.54,C.darkWood);

    }
    // The loft floor wraps around the stair opening. The near roof slope is
    // removed in section so the illustrated character can use the entire aisle.
    function floorboards(p,left,right,back,front,n) {
      const step=(front-back)/n, x=(left+right)/2;
      box(p,x,-.17,(back+front)/2,right-left,.24,front-back,C.edge);
      for (let i=0;i<n;i++) box(p,x,-.03,back+(i+.5)*step,right-left,.06,step-.013,boards[i%5]);
    }
    floorboards(musicRoom,-11.78,-.8,-10.8,-6.7,10);
    floorboards(loft,-11.78,-4.69,-10.8,-6.7,10);
    floorboards(loft,-4.69,-.8,-8.86,-6.7,5);
    floorboards(loft,-4.69,-.8,-10.8,-10.24,2);
    floorboards(loft,-1.18,-.8,-10.24,-8.86,3);
    for (const p of [loft,musicRoom]) {
      box(p,villaX,-.14,-6.695,11.02,.094,.045,C.cream);
      for (const side of [-1,1]) {
        const x=villaX+side*5.43;
        box(p,x,.19,villaZ,.12,.38,4.1,C.plaster);
        box(p,x,.4,villaZ,.16,.075,4.1,C.honey);
      }
    }
    box(musicBack,villaX,1.31,-10.71,10.96,2.62,.15,'#abcfc2');
    for (const x of roomCenters) if(!villaEnabled||x!==villaX) villaWindow(musicBack,x,1.56,-10.63);
    for (const x of partitions) box(musicBack,x,1.34,-10.60,.11,2.68,.14,C.cream);
    for (const y of [.13,2.58]) box(musicBack,villaX,y,-10.6,11,.16,.13,C.lightWood);
    // A felted upright, a book of notes, brass pedals and a padded duet bench.
    const piano=piece(musicRoom,-9.46,0,-9.88,'piano');
    const walnut='#6c4034', paint='#305e5e';
    box(piano,0,.81,0,2.82,1.62,.69,paint,.065);
    box(piano,0,1.66,0,2.97,.11,.82,walnut,.028);
    box(piano,0,1.50,.36,2.57,.043,.046,C.gold);
    box(piano,0,.86,.52,2.89,.13,.63,walnut,.022);
    for (const s of [-1,1]) {
      box(piano,s*1.34,.55,.59,.15,1.1,.41,paint,.025);
      box(piano,s*1.34,.09,.60,.21,.13,.5,C.gold,.025);
      box(piano,s*.14,.08,.51,.106,.058,.31,C.gold,.016);
      box(piano,s*.25,1.25,.44,.49,.49,.063,C.cream,.018).rotation.x=-.16;
      for (let i=-1;i<=1;i++) box(piano,s*.25,1.25+i*.09,.48-i*.015,.37,.016,.016,C.oak);
    }
    for (let i=0;i<21;i++) {
      const x=(i-10)*.118;
      box(piano,x,.962,.59,.111,.079,.45,C.cream);
      if (![2,6].includes(i%7)) box(piano,x+.06,1.03,.51,.068,.085,.273,C.ink);
    }
    const pianoBench=furniture('pianoBench',piece(musicRoom,-9.46,0,-8.45),1.33,.49,{seat:.565});
    pianoBench.rotation.y=pi;
    box(pianoBench,0,.47,0,1.33,.19,.49,'#cb7862',.073);
    for (const x of [-.54,.54]) for (const z of [1.28,1.58]) box(pianoBench,x,.206,z-1.43,.085,.412,.085,walnut);
    const notes=piece(piano,.81,1.83,.36);
    for (let i=0;i<3;i++) {
      const x=i*.29, y=i%2*.19, tint=[C.coral,C.gold,paint][i];
      oval(notes,x,y,0,.122,.087,.058,tint,true).rotation.z=.37;
      box(notes,x+.086,y+.166,0,.043,.36,.042,tint);
      box(notes,x+.141,y+.307,0,.136,.07,.042,tint).rotation.z=-.36;
    }
    function bookcase(p,x,z) {
      const unit=furniture(p===loft?'books3':'books2',group(p,x,0,z),2,.56,{top:1.13});
      for (const side of [-1,1]) box(unit,side*.93,.56,0,.09,1.12,.51,C.oak);
      for (const y of [.09,.57,1.085]) box(unit,0,y,0,2,.085,.56,C.lightWood,.018);
      for (let i=0;i<20;i++) {
        const h=.26+i%4*.044, y=i<10?.132:.614;
        box(unit,(i%10-4.5)*.17,y+h/2,0,.145,h,.43,[C.coral,cypress,glass,C.cream,C.gold][i%5]);
      }
      potPlant(unit,-.57,1.13,0,.73,C.blush);
    }
    bookcase(musicRoom,-6.38,-10.08);
    rug(furniture('musicRug',piece(musicRoom,-7.04,.002,-8.19),3.08,1.6,{flat:true}),0,0,0,3.08,1.60,'#d38a70','#ffe4b6');
    for (const s of [-1,1]) {
      const x=-6.38+s*.54;
      const pouf=furniture(s<0?'poufA':'poufB',piece(musicRoom,x,0,-9.34),.73,.73,{seat:.57});
      cyl(pouf,0,.23,0,.37,.32,.46,C.jade);
      oval(pouf,0,.48,0,.39,.116,.39,C.linen);
    }

    const atticBlue='#405c7c';
    box(loftBack,villaX,.50,-10.69,10.96,1,.13,atticBlue);
    for (let i=0;i<4;i++) box(loftBack,villaX,1.07+i*.28,-10.62+i*.21,11,.12,.36,
      i%2?C.honey:C.lightWood).rotation.x=-.927;
    for (const x of partitions) {
      box(loftBack,x,.50,-10.55,.13,1,.15,C.edge);
      twig(loftBack,[x,.94,-10.54],[x,2.14,-9.63],.096,.096,C.edge,6);
    }
    function star(p,x,y,z,r,tint) {
      for (const a of [0,pi/2]) oval(p,x,y,z,r*.32,r,.04,tint,true).rotation.z=a;
    }
    for (let i=0;i<11;i++) {
      const x=-11.18+i*.972, y=.80+(i%3)*.40;
      const z=-10.37+Math.max(0,y-.93)*.76;
      twig(loftBack,[x,y,z],[x,2.01,-9.86],.009,.009,C.straw,5);
      star(loftBack,x,y,z,i%2?.119:.18,i%2?C.cream:C.gold);
    }
    bookcase(loft,-10.24,-9.84);
    const windowSeat=detail(furniture('windowSeat',piece(loft,-10.17,0,-8.99),1.98,.91,{seat:.50,front:.22}));
    box(windowSeat,-10.17,.25,-8.99,1.98,.5,.91,'#7f98b2',.115);
    cushion(windowSeat,-10.69,.66,-9.20,C.blush,.24);
    cushion(windowSeat,-9.86,.64,-9.23,C.gold,-.18);
    const starRug=detail(furniture('starRug',piece(loft,-6.81,0,-8.84),3.74,2.66,{flat:true}));
    rug(starRug,-6.81,.002,-8.84,3.74,2.66,atticBlue,'#98c7c0');
    for (let i=0;i<9;i++) {
      const a=i*tau/9;
      box(starRug,-6.81+1.54*Math.cos(a),.036,-8.84+.86*Math.sin(a),.118,.012,.118,C.gold).rotation.y=pi/4;
    }
    const telescope=piece(loft,-6.82,0,-9.24,'telescope');
    for (let i=0;i<3;i++) {
      const a=i*tau/3+.11;
      const x=.73*Math.cos(a),z=.66*Math.sin(a);
      twig(telescope,[x,.05,z],[0,1.36,0],.052,.072,C.oak);
      twig(telescope,[x*.5,.73,z*.5],[0,.73,0],.029,.029,C.gold);
      cyl(telescope,x,.064,z,.07,.091,.126,paint);
    }
    oval(telescope,0,1.36,0,.231,.20,.20,C.gold);
    const scopeTube=piece(telescope,0,1.48,0);
    scopeTube.rotation.z=-1.10;
    cyl(scopeTube,0,.19,0,.228,.185,1.68,paint,20);
    cyl(scopeTube,0,-.82,0,.115,.087,.34,C.edge);
    for (const [y,r] of [[-.96,.135],[-.59,.207],[.38,.23],[1.02,.264]]) cyl(scopeTube,0,y,0,r,r,.122,C.gold,20);
    cyl(scopeTube,0,1.088,0,.216,.216,.016,glass,20);
    const lensStar=piece(scopeTube,0,1.37,0);
    star(lensStar,0,0,0,.24,C.gold);

    function stone(p,x,y,z,w,d,c,angle=0) {
      const variant = Math.floor(random()*9);
      const g = geom('pebble/'+variant,() => {
        const shape = new T.Shape();
        for (let i=0;i<8;i++) {
          const a=i*tau/8, r=.48+.07*Math.sin(i*8.3+variant*5.3);
          const u=Math.cos(a)*r, v=Math.sin(a)*r;
          if (i) shape.lineTo(u,v); else shape.moveTo(u,v);
        }
        shape.closePath();
        const g=new T.ExtrudeGeometry(shape,{depth:.038,bevelThickness:.018,bevelSize:.022,bevelSegments:1});
        g.rotateX(-pi/2);
        return g;
      });
      const mesh=part(p,g,c,x,y,z,w,1,d);
      mesh.rotation.y=angle;
      return mesh;
    }
    const paving=['#e1d5bb','#d6c8ac','#cbbea4','#e7dcc5'];
    const pavingLevels=[];
    function path(a,b,width) {
      const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
      const n=Math.max(1,Math.round(len/.70)), angle=Math.atan2(dx,dz);
      for (let i=0;i<n;i++) {
        const t=(i+.5)/n, x=a[0]+t*dx, z=a[1]+t*dz;
        const stagger=(i%2-.5)*.12;
        // The cap rises .056 above its origin. Seat it at the .12 walking
        // surface so the painted foot shadow also clears the paving.
        const paver=stone(world,x+stagger*dz/len,.064,z-stagger*dx/len,width*(.80+random()*.20),
          len/n*(.86+random()*.12),choose(paving),angle+(random()-.5)*.3);
        // At junctions two lanes can cover the same patch of ground. Compare
        // footprints at their common base height before seating each stone.
        const bounds=new T.Box3().setFromObject(paver);
        let level=0;
        while (pavingLevels[level]?.some(other=>other.intersectsBox(bounds))) level++;
        (pavingLevels[level] ??= []).push(bounds);
        paver.position.y-=level*.004;
      }
    }
    path([-.64,1.50],[.28,.12],1.03);
    path([.28,.12],[5.95,-.17],1.21);
    path([5.95,-.17],[5.85,-1.80],1.08);
    path([2.04,.04],[1.72,-1.07],.80);
    path([.30,.26],[.49,3.73],.84);
    path([.49,3.73],[6.38,3.87],.78);
    // The east walk connects both market lanes without entering the animal pen.
    path([5.95,-.17],[8.50,-.17],.92);
    path([8.50,-.17],[8.50,-5.71],.96);
    path([.27,-6.06],[-7.97,-6.06],1.02);
    // Staggered paving and a brick edge make one market square.
    const marketCourt=group(world,4.40,0,-7.22);
    slab(marketCourt,0,.086,0,8.45,2.98,.025,.18,'#c19e7c');
    for (let row=0;row<5;row++) {
      const shift=row%2*.41;
      for (let i=-1;i<11;i++) {
        const left=Math.max(-4.10,-4.10+i*.82+shift);
        const right=Math.min(4.10,-4.10+(i+1)*.82+shift);
        if (right-left>.04) box(marketCourt,(left+right)/2,.117,(row-2)*.53,right-left-.025,.012,.50,
          ['#d8baa0','#dfc6a8','#e1caae'][(i+row+3)%3]);
      }
    }
    path([.05,-.28],[-.32,-1.58],.57);
    path([-.32,-1.58],[-.32,-5.77],.55);
    path([.49,3.73],[.49,10.45],.84);
    for (const z of [7.69,10.69]) path([.49,z],[7.04,z],.78);
    path([.49,4.53],[-10.58,4.53],.87);
    stone(home,-.61,.165,1.48,.69,1.48,'#c4b397');

    // Split-rail edging leaves space for the hens and the path between stalls.
    function fence(p,from,to,height,count) {
      const dx=(to[0]-from[0])/count, dz=(to[1]-from[1])/count;
      const angle=Math.atan2(dx,dz);
      for (let i=0; i<=count; i++) {
        const x=from[0]+dx*i, z=from[1]+dz*i;
        box(p,x,height/2+.08,z,.15,height,.15,C.honey,.028);
        cyl(p,x,height+.12,z,.016,.105,.12,C.lightWood,4).rotation.y=pi/4;
        if (i<count) for (const rise of [.32,.73]) {
          box(p,x+dx/2,height*rise+.08,z+dz/2,.085,.12,Math.hypot(dx,dz),C.lightWood,.018).rotation.y=angle;
        }
      }
    }
    fence(world,[.56,-4.14],[4.13,-4.14],.85,4);
    fence(coop,[1.68,-.89],[1.68,1.66],.60,3);
    // Miniature hutch with individually lapped cedar shingles and a little ramp.
    const hutch=group(coop,-.20,0,-.06);
    for (const x of [-.80,.80]) for (const z of [-.55,.55]) box(hutch,x,.39,z,.14,.62,.14,C.edge,.024);
    box(hutch,0,.65,0,1.93,.18,1.47,C.edge,.04);
    box(hutch,0,1.23,-.64,1.88,1.05,.13,C.honey);
    for (const x of [-.87,.87]) box(hutch,x,1.24,0,.13,1.08,1.33,C.honey);
    for (let i=0;i<7;i++) {
      const x=(i-3)*.264, opening=i===3||i===4;
      box(hutch,x,opening?1.63:1.23,.655,.257,opening?.24:1.04,.11,boards[(i+1)%5],.016);
    }
    box(hutch,.14,1.12,.49,.61,.76,.04,C.darkWood);
    const roofPitch=.39, ridge=2.17;
    for (const side of [-1,1]) {
      const panel=box(hutch,0,ridge-.195,side*.48,2.23,.12,1.08,C.edge,.025);
      panel.rotation.x=side*roofPitch;
      for (let row=0;row<3;row++) for (let i=0;i<7;i++) {
        const z=.19+.32*row, x=(i-3)*.321;
        const m=box(hutch,x,ridge+.084-z*Math.tan(roofPitch)+(.004*(2-row)),side*z,.312,.079,.39,
          ['#c28e5e','#be8759','#af774c','#d09a68'][(i+row*3)%4],.018);
        m.rotation.x=side*roofPitch;
      }
    }
    box(hutch,0,ridge+.11,0,2.31,.12,.17,C.lightWood,.033);
    const ramp=group(hutch,.14,.43,1.12); ramp.rotation.x=.46;
    box(ramp,0,0,0,.51,.085,1.12,C.honey,.018);
    for (let i=0;i<5;i++) box(ramp,0,.064,-.40+i*.20,.48,.053,.050,C.lightWood);
    lathe(coop,1.01,.105,1.68,bowlProfile,'#c29c72',1.18);
    cyl(coop,1.01,.28,1.68,.265,.25,.018,'#a5bbb0');

    function bird(parent,x,z,kind,heading) {
      const b=piece(parent,x,.12,z,'coop'); b.rotation.y=heading;
      const duck=kind==='duck', chick=kind==='chick';
      const feathers=duck?'#eee6cc':chick?'#f3c768':'#c98b54';
      const wing=duck?'#d9cfaa':chick?'#e4ad50':'#ac6b43';
      for (const s of [-1,1]) {
        cyl(b,s*.11,.115,.02,.028,.025,.18,C.honey,7);
        oval(b,s*.11,.047,.075,.080,.030,.11,'#c98b44',true);
      }
      oval(b,0,.40,0,.28,.26,.38,feathers);
      for (const s of [-1,1]) {
        oval(b,s*.22,.42,-.035,.096,.17,.23,wing).rotation.x=-.38;
        if (!chick) oval(b,s*.14,.52,-.32,.08,.18,.13,wing,true).rotation.x=-.62;
      }
      const neck=piece(b,0,.48,.21);
      oval(neck,0,.15,.025,.19,duck?.23:.21,.19,feathers);
      for (const s of [-1,1]) oval(neck,s*.136,.19,.151,.028,.030,.020,C.ink,true);
      oval(neck,0,.104,.225,duck?.112:.074,.046,duck?.124:.084,'#dd9c46',true);
      if (!duck&&!chick) {
        for (let i=0;i<3;i++) oval(neck,0,.348+.018*Math.sin(i),-.065+i*.087,.053,.084,.067,C.red,true);
        oval(neck,0,.03,.179,.050,.069,.035,C.coral,true);
      }
      return {body:b,neck,heading,kind};
    }
    const hen=bird(coop,-.72,1.80,'hen',.66);
    const grownChick=bird(coop,-.09,2.18,'hen',.86);
    grownChick.body.scale.setScalar(.94);
    const duck=bird(coop,1.02,2.21,'duck',-.67), chick=bird(coop,-.09,2.18,'chick',.86);

    // Canvas-free modelling keeps all produce, including the shop sign, visible offline.
    function tomato(p,x,y,z,s,ripe=true) {
      oval(p,x,y,z,s,.85*s,s,ripe?C.red:'#93aa65',true);
      for (let i=0;i<4;i++) leaf(p,x,y+s*.79,z,s*.56,s*.38,i*pi/2,1.30,C.deepLeaf);
      twig(p,[x,y+s*.78,z],[x+s*.11,y+s*1.10,z],s*.07,s*.05,C.deepLeaf,5);
    }
    function radish(p,x,y,z,s) {
      oval(p,x,y,z,s*.80,s,s*.80,'#e4a196',true);
      oval(p,x,y-s*.50,z,s*.62,s*.65,s*.62,'#f0d7b7',true);
      rosette(p,x,y+s*.76,z,s*1.34,C.leaf,4);
    }
    const packetColors={tomatoSeed:C.red,radishSeed:C.blush,carrotSeed:'#e88b38',eggplantSeed:'#80528b'};
    function seedPacket(parent,item,x,y,z) {
      const packet=group(parent,x,y,z),colour=packetColors[item];
      box(packet,0,0,0,.30,.39,.065,C.cream,.016);
      box(packet,0,.145,0,.30,.054,.071,colour);
      box(packet,0,-.164,0,.30,.028,.071,colour);
      if (item==='carrotSeed') {
        cyl(packet,0,-.048,.048,.062,.009,.18,colour,8).rotation.z=-.32;
      } else {
        const round=item==='tomatoSeed';
        oval(packet,0,-.038,.043,round?.092:.066,round?.077:.095,.031,colour,true);
      }
      for (const side of [-1,1]) oval(packet,side*.031,.061,.061,.049,.021,.013,C.deepLeaf,true).rotation.z=side*.53;
      return packet;
    }
    function crate(p,x,y,z,w,d) {
      const q=group(p,x,y,z);
      box(q,0,.06,0,w,.10,d,C.edge,.012);
      for (const side of [-1,1]) {
        box(q,side*(w/2-.03),.17,0,.075,.30,d,C.lightWood,.016);
        for (const h of [.11,.255]) box(q,0,h,side*d/2,w,.11,.064,C.plank,.014);
      }
      return q;
    }
    for (const x of [-1.27,1.27]) for (const z of [-.71,.69]) {
      box(market,x,1.53,z,.13,2.85,.13,C.oak,.028);
    }
    const canopy=group(market,0,.39,0);
    box(canopy,0,2.52,.68,2.76,.14,.14,C.lightWood,.02);
    box(market,0,.65,.63,2.74,1.06,.85,C.edge,.052);
    for (let i=0;i<9;i++) box(market,(i-4)*.294,.65,1.077,.28,.94,.05,
      [C.plank,C.honey,C.lightWood][i%3],.019);
    box(market,0,1.22,.64,2.91,.14,1.01,C.lightWood,.035);
    for (const [i,item] of Object.keys(packetColors).entries()) {
      const c=crate(market,(i-1.5)*.68,1.28,.63,.62,.77);
      for (const z of [-.18,.09]) {
        const packet=seedPacket(c,item,z*.35,z<0?.50:.42,z);
        packet.scale.setScalar(1.29);
        packet.rotation.x=-.23;
      }
    }
    // Stitched canvas panels with a pitched ridge and a scalloped front valance.
    const awning=['#90a985','#a9b898'];
    for (let i=0;i<9;i++) {
      const x=(i-4)*.354, c=awning[i%2];
      for (const side of [-1,1]) {
        box(canopy,x,2.73,side*.56,.357,.083,1.205,c,.021).rotation.x=side*.275;
      }
      box(canopy,x,2.50,1.12,.355,.19,.078,c,.025);
      oval(canopy,x,2.41,1.12,.177,.117,.040,c);
    }
    for (const x of [-1.57,1.57]) {
      twig(canopy,[x,2.54,-1.12],[x,2.91,0],.04,.04,C.honey);
      twig(canopy,[x,2.91,0],[x,2.54,1.12],.04,.04,C.honey);
    }
    // A painted sprig on the market's hanging wooden medallion.
    for (const x of [-.26,.26]) twig(market,[x,1.20,1.12],[x,.95,1.14],.018,.018,C.darkWood,5);
    box(market,0,.83,1.13,.84,.42,.075,C.oat,.075);
    for (const s of [-1,1]) oval(market,s*.12,.80,1.177,.116,.095,.020,s===1?C.red:C.coral,true);
    for (const s of [-1,1]) oval(market,s*.070,.929,1.179,.092,.035,.018,C.leaf,true).rotation.z=s*.50;
    potPlant(market,1.50,.09,.64,.65,'#bc8062');
    const basketProfile=[[0,0],[.24,0],[.30,.08],[.33,.34],[.35,.36],[.35,.40],[.29,.40],[.27,.13],[0,.10]];
    function basket(p,x,y,z,s) {
      const q=group(p,x,y,z); q.scale.setScalar(s);
      lathe(q,0,0,0,basketProfile,C.straw);
      for (const h of [.12,.21,.30]) cyl(q,0,h,0,.301+h*.10,.301+h*.10,.022,C.reed,16);
      for (let i=0;i<9;i++) {
        const a=i*pi/9, b=(i+1)*pi/9;
        twig(q,[.31*Math.cos(a),.36+.34*Math.sin(a),0],[.31*Math.cos(b),.36+.34*Math.sin(b),0],.026,.026,C.reed);
      }
    }
    basket(market,-1.50,.10,.89,.96);

    // Open-front counters keep the merchandise visible under the little awnings.
    function stall(id,x,awningColors) {
      const p=piece(world,x,.09,-9.40,id);
      for (const sign of [-1,1]) {
        box(p,sign*1.39,1.02,-.53,.12,2.04,.12,C.oak,.02);
        twig(p,[sign*1.39,1.47,-.53],[sign*1.39,1.97,.38],.045,.045,C.honey);
      }
      for (let i=0;i<8;i++) {
        const tint=awningColors[i%2], x=(i-3.5)*.405;
        box(p,x,2.11,-.21,.405,.075,1.36,tint,.018).rotation.x=.16;
        box(p,x,1.94,.46,.405,.17,.055,tint,.018);
      }
      box(p,0,.48,.25,2.87,.94,.99,C.honey,.045);
      for (let i=-3;i<=3;i++) box(p,i*.395,.45,.754,.37,.82,.038,i%2?C.plank:C.lightWood,.012);
      box(p,0,1.01,.25,3.04,.14,1.16,id==='poultry'?C.tile:C.lightWood,.035);
      return p;
    }
    const produce=stall('produce',1.72,['#dca955','#f3d39a']);
    for (let bin=0;bin<3;bin++) {
      const tray=crate(produce,(bin-1)*.96,1.08,.26,.87,.91);
      for (let j=0;j<6;j++) {
        const x=(j%3-1)*.24,z=(Math.floor(j/3)-.5)*.36;
        if (bin===0 && j>=3) radish(tray,x,.32,z,.115);
        else if (bin===1 && j>=3) tomato(tray,x,.31,z,.118);
        else if (bin===0) {
          cyl(tray,x,.30,z,.088,.018,.29,'#dc894d',8).rotation.z=-.22;
          rosette(tray,x+.03,.43,z,.16,C.leaf,3);
        } else if (bin===1) {
          oval(tray,x,.30,z,.105,.095,.17,'#806783',true);
          rosette(tray,x,.34,z-.10,.10,C.sage,4);
        } else {
          oval(tray,x,.32,z,.113,.125,.12,'#edc85f',true);
          leaf(tray,x,.43,z,.11,.072,.4,.70,C.leaf);
        }
      }
    }
    const poultry=stall('poultry',6.05,['#80aaa8','#c9dfd3']);
    for (const p of [produce,poultry]) {
      box(p,0,.59,.79,.65,.38,.055,C.oat,.045);
      if (p===produce) {
        for (const x of [-.085,.085]) oval(p,x,.56,.831,.088,.078,.023,C.red,true);
        leaf(p,0,.59,.85,.13,.075,.16,.26,C.leaf);
      } else {
        for (const x of [-.09,.09]) oval(p,x,.59,.832,.069,.105,.026,x<0?C.white:C.straw,true);
      }
    }
    // Bunting follows the stall posts around the square, high above the walk.
    function bunting(from,to,count) {
      const yaw=Math.atan2(from[2]-to[2],to[0]-from[0]);
      const at=t=>[T.MathUtils.lerp(from[0],to[0],t),
        T.MathUtils.lerp(from[1],to[1],t)-.18*Math.sin(pi*t),T.MathUtils.lerp(from[2],to[2],t)];
      for (let i=0;i<count;i++) {
        twig(world,at(i/count),at((i+1)/count),.014,.014,C.reed,5);
        const [x,y,z]=at((i+.5)/count);
        const flag=cyl(world,x,y-.144,z,.17,.002,.28,[C.blush,C.gold,C.jade,C.cream][i%4],4);
        flag.scale.z*=.13; flag.rotation.y=yaw;
      }
    }
    bunting([3.11,2.20,-9.93],[4.66,2.20,-9.93],4);
    bunting([7.44,2.20,-9.93],[7.21,2.94,-3.89],12);
    for (const x of [-.99,-.53]) {
      box(poultry,x,1.12,.23,.43,.075,.81,C.straw,.025);
      for (const dx of [-.095,.095]) for (const dz of [-.23,0,.23]) {
        oval(poultry,x+dx,1.255,.23+dz,.087,.132,.089,(dx<0?C.cream:'#e0c198'),true);
      }
    }
    for (const x of [.17,.95]) {
      box(poultry,x,1.12,.24,.70,.085,.86,C.metal,.04);
      box(poultry,x,1.17,.24,.62,.024,.77,'#d5e4db',.03);
    }
    for (const z of [.06,.41]) {
      oval(poultry,.10,1.27,z,.18,.105,.132,'#dba78a',true);
      twig(poultry,[.17,1.27,z],[.39,1.30,z+.06],.064,.042,C.cream);
      oval(poultry,.39,1.30,z+.06,.052,.048,.063,C.cream,true);
      oval(poultry,.95,1.235,z,.264,.055,.158,C.linen,true);
      oval(poultry,.95,1.26,z,.226,.053,.128,'#c97870',true);
      box(poultry,1.00,1.31,z,.14,.012,.022,C.blush).rotation.y=-.44;
    }
    const pantry=piece(home,-4.83,low,1.93,'pantry');
    const hamper=group(pantry); hamper.scale.set(1.43,1,.90);
    basket(hamper,0,0,0,1.55);
    box(pantry,0,.56,.06,1.26,.11,.72,'#c27864',.05);
    box(pantry,.15,.39,.38,.58,.34,.06,'#c27864',.024);
    for (const x of [-.04,.10,.24,.38]) box(pantry,x,.39,.42,.032,.30,.015,C.cream);
    for (const [x,h,color] of [[-.36,.19,C.sage],[.36,.24,C.gold]]) {
      cyl(pantry,x,.63,0,.13,.14,h,color,12);
      cyl(pantry,x,.64+h/2,0,.14,.14,.045,C.oak,12);
    }

    function eyes(p,y,z,spread,size) {
      for (const side of [-1,1]) {
        oval(p,side*spread,y,z,size*.71,size,size*.48,C.ink,true);
        oval(p,side*spread-size*.17,y+size*.30,z+size*.41,size*.19,size*.19,size*.10,C.cream,true);
      }
    }
    function humanHead(p,x,y,z,s,keeper) {
      const head=group(p,x,y,z); head.scale.setScalar(s);
      oval(head,0,.015,-.050,.337,.371,.303,C.hair);
      oval(head,0,-.015,.060,.298,.316,.259,C.skin);
      for (const a of [-1,1]) {
        oval(head,a*.279,-.015,.078,.060,.082,.055,C.skin,true);
        oval(head,a*.202,-.071,.259,.064,.035,.019,'#db9b81',true).rotation.y=a*.48;
      }
      eyes(head,.018,.302,.109,.036);
      oval(head,0,-.056,.315,.043,.038,.029,'#e2ac89',true);
      twig(head,[-.048,-.122,.290],[.007,-.137,.298],.012,.009,'#9f6452',6);
      twig(head,[.007,-.137,.298],[.056,-.115,.29],.009,.012,'#9f6452',6);
      for (let i=0;i<5;i++) {
        const xx=(i-2)*.091;
        oval(head,xx,.206+(.020*Math.abs(i-2)),.227-.032*Math.abs(i-2),
          .112,.109+(i===0?.044:0),.073,C.hair).rotation.z=.41;
      }
      for (const a of [-1,1]) {
        oval(head,a*.265,.052,.017,.095,keeper?.22:.267,.191,C.hair).rotation.z=a*.09;
      }
      if (keeper) oval(head,.17,-.078,-.267,.177,.172,.167,C.hair);
      else {
        const clip=oval(head,.269,.136,.185,.062,.025,.025,C.gold,true);
        clip.rotation.z=-.48;
      }
      return head;
    }
    const keeper=group(market,.13,.13,.06);
    oval(keeper,0,1.02,0,.33,.49,.238,'#bd8577');
    box(keeper,0,.96,.189,.42,.54,.082,'#c6ad85',.064);
    for (const s of [-1,1]) {
      twig(keeper,[s*.15,1.42,.105],[s*.16,1.18,.209],.038,.04,'#c6ad85');
      twig(keeper,[s*.259,1.22,.005],[s*.33,1.02,.22],.094,.081,'#bd8577');
      oval(keeper,s*.32,1.05,.31,.082,.076,.121,C.skin);
    }
    humanHead(keeper,0,1.68,0,1.10,true);

    // Keep save slots 0–5 in place. The two shallower southern rows share a crosswalk.
    const bedCenters=[[2.38,2.15],[5.62,2.15],[2.38,6.08],[5.62,6.08],[2.38,9.29],[5.62,9.29]];
    const southRows=[12.56,15.74], ditchX=-.50, bridgeZ=14.15;
    for (const z of southRows) for (const x of [-7.35,-3.40,2.40,6.35]) bedCenters.push([x,z]);
    const bedDepth=i=>i<6?1:.80;
    // All the stones, reeds and boards are static parts of the garden batch.
    const brook=group(garden,ditchX,0,bridgeZ);
    box(brook,0,.092,0,.98,.032,4.98,'#827c59',.015);
    box(brook,0,.111,0,.78,.012,4.91,'#65a6a2');
    for (const s of [-1,1]) {
      for (let i=0;i<7;i++) {
        const z=s*(.68+i*.27);
        for(const edge of [-1,1]){
          oval(brook,edge*(.42+.025*Math.sin(i*3)),.118,z,.103,.054,.152,
            [C.stone,'#beb798','#a7a68a'][(i+edge+1)%3],true);
        }
        box(brook,Math.sin(i*2)*.19,.119,z,.09+i%3*.061,.005,.029,'#b8e0cc').rotation.y=.24*s;
      }
      for (const z of [.91,2.21]) {
        const x=s*(z>1?.48:-.47);
        rosette(brook,x,.134,s*z,.34,C.leaf,5);
        twig(brook,[x,.13,s*z],[x+.03,.42,s*z],.016,.010,C.deepLeaf,5);
        flower(brook,x+.03,.425,s*z,.108,s>0?C.cream:C.gold);
      }
      for (let i=0;i<11;i++) {
        const x=s*(1.25+i*.69);
        box(brook,x,.101,.05*Math.sin(i*2),.625,.030,.72+i%3*.07,
          [C.stone,'#dfceaa','#e7d7b4'][i%3],.014).rotation.y=.04*Math.cos(i);
      }
      box(brook,0,.136,s*.51,1.84,.078,.062,C.honey,.012);
    }
    for (let i=-3;i<=3;i++) {
      box(brook,i*.255,.107,0,.245,.032,1.02,i%2?C.lightWood:C.plank,.014);
      for (const s of [-1,1]) cyl(brook,i*.255,.125,s*.39,.021,.021,.008,C.edge,6);
    }
    // Small, tilted number plates remain part of each selectable wooden frame.
    function bedNumber(frame,n) {
      const post=group(frame,-1.01,0,-.80);
      box(post,0,.56,0,.07,.53,.07,C.edge,.012);
      const board=group(post,0,.82,0);
      board.rotation.x=-.56;
      box(board,0,0,0,.48,.34,.06,n>6?C.jade:C.edge,.026);
      box(board,0,0,.033,.43,.285,.018,C.cream,.008);
      const digits=String(n),segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
      for (let i=0;i<digits.length;i++) {
        const dx=(i-(digits.length-1)/2)*.185, bars=segments[digits[i]];
        for (const [k,x,y] of [['a',0,2],['b',1,1],['c',1,-1],['d',0,-2],['e',-1,-1],['f',-1,1],['g',0,0]]) {
          if (bars.includes(k)) box(board,dx+x*.058,y*.05,.046,x?.028:.116,x?.10:.028,.012,C.deepLeaf);
        }
      }
    }
    const soils=[], plants=[];
    for (const [index,[x,bedZ]] of bedCenters.entries()) {
      const id='bed'+index;
      const frame=piece(garden,x,.095,bedZ,id);
      frame.scale.z=bedDepth(index);
      box(frame,0,.18,0,2.58,.32,2.09,C.edge,.065);
      for (const s of [-1,1]) {
        box(frame,0,.28,s*1.05,2.78,.32,.135,index<6?C.plank:C.lightWood,.03);
        box(frame,s*1.32,.28,0,.14,.32,2.05,C.honey,.03);
        for (const end of [-1,1]) {
          box(frame,s*1.30,.28,end*1.045,.145,.45,.16,C.lightWood,.026);
          oval(frame,s*1.19,.31,end*1.122,.026,.026,.012,C.edge,true);
        }
      }
      // The soil and its furrows share a tint that changes independently for each bed.
      const soil=piece(garden,x,.095,bedZ,id);
      soil.scale.z=bedDepth(index);
      box(soil,0,.28,0,2.5,.13,1.98,'#ffffff',.054);
      for (const dz of [-.60,0,.60]) oval(soil,0,.337,dz,1.17,.064,.18,'#f2e1cd',true);
      soils.push(soil);
      const crop=piece(garden,x,.478,bedZ,id);
      crop.scale.z=bedDepth(index);
      plants.push(crop);
      bedNumber(frame,index+1);
    }
    function carrotTop(p,stage) {
      const ripe=stage===3, base=ripe?.15:0;
      if (ripe) {
        cyl(p,0,.018,0,.137,.04,.24,'#da702b',9);
        oval(p,0,.115,0,.14,.085,.14,'#f3993c',true);
      }
      for (let j=0;j<5;j++) {
        const a=j*2.4, h=(.14+stage*.088)*(j%2?.80:1);
        const dx=.56*h*Math.sin(a), dz=.56*h*Math.cos(a);
        twig(p,[0,base-.04,0],[dx,base+h,dz],.014,.007,C.leaf,5);
        for (const side of [-1,1]) leaf(p,dx*.6,base+h*.56,dz*.6,h*.54,h*.21,
          a+side*.93,.93,j%2?C.leaf:C.lightLeaf);
        leaf(p,dx,base+h,dz,h*.35,h*.17,a,.6,C.deepLeaf);
      }
    }
    function eggplantBush(p,stage) {
      const h=.14+stage*.127;
      twig(p,[0,-.04,0],[.03,h,0],.032,.019,'#6d6351',6);
      for (let j=0;j<5;j++) {
        const a=j*2.4, x=.18*Math.sin(a), z=.18*Math.cos(a), y=h*(.52+.108*j);
        twig(p,[0,y-.13,0],[x,y,z],.015,.011,C.deepLeaf,5);
        leaf(p,x,y,z,.23+stage*.021,.24,a,1.13,j%2?C.leaf:C.deepLeaf);
        if (stage===3 && j%2===0) flower(p,x,y+.018,z,.095,'#c28ad3');
        if (stage>=4 && (j===1 || j===4)) {
          const fruit=group(p,x,y,z);
          fruit.rotation.z=x<0?-.29:.29;
          fruit.scale.setScalar(stage===4?.56:1);
          oval(fruit,0,-.183,0,.122,.201,.122,stage===4?'#ad83b8':'#70437e',true);
          oval(fruit,0,-.093,0,.086,.115,.085,'#80518d',true);
          for (let k=0;k<4;k++) leaf(fruit,0,0,0,.127,.08,k*pi/2,2.32,C.leaf);
        }
      }
      rosette(p,.03,h,0,.20,C.leaf,4);
    }
    function cropGeometry(plot) {
      const p=new T.Group(),stage=plot.growth;
      if (plot.composted) {
        for (let i=0;i<18;i++) {
          const x=(i%6-2.5)*.37+.056*Math.sin(i),z=(Math.floor(i/6)-1)*.60;
          leaf(p,x,.022,z,.15,.095,i*2.4,1.52,[C.straw,C.oak,'#dcb574'][i%3]);
        }
      }
      if (!stage) {
        for(const x of [-.70,0,.70]){
          oval(p,x,.012,0,.205,.076,.153,'#ac7850',true);
          oval(p,x,.082,0,.043,.018,.070,C.straw,true).rotation.y=x;
        }
      }
      if (stage>=3 && (plot.kind==='tomato'||plot.kind==='eggplant')) {
        for (const x of [-1.05,0,1.05]) twig(p,[x,-.045,0],[x,1.01,0],.032,.024,C.reed,6);
        for (const y of [.43,.81]) twig(p,[-1.13,y,0],[1.13,y,0],.021,.021,C.straw,6);
      }
      if (stage>0)
      for (let row=0;row<2;row++) for (let col=0;col<3;col++) {
        const x=(col-1)*.76+(row-.5)*.05, z=(row-.5)*.90;
        const q=group(p,x,0,z);
        q.rotation.y=(col*2+row)*.71;
        if (stage===1) {
          twig(q,[0,-.042,0],[0,.115,0],.018,.013,C.leaf,5);
          for (const a of [0,pi]) leaf(q,0,.10,0,.215,.123,a,1.03,a?C.leaf:C.lightLeaf);
        } else if (plot.kind==='carrot') {
          carrotTop(q,stage);
        } else if (plot.kind==='eggplant') {
          eggplantBush(q,stage);
        } else if (plot.kind==='tomato') {
          const h=.21+stage*.16;
          twig(q,[0,-.03,0],[.04,h,0],.027,.016,C.deepLeaf);
          for (let i=0;i<2+stage;i++) {
            const a=i*2.40, rise=h*(.28+i*.108);
            const end=[Math.sin(a)*.21,rise+.105,Math.cos(a)*.21];
            twig(q,[.015,rise-.055,0],end,.014,.009,C.leaf,6);
            leaf(q,...end,.22+.019*stage,.20,a,1.03,i%2?C.deepLeaf:C.leaf);
            if (i%2===0 && stage>=3) tomato(q,end[0],rise+.015,end[2],stage===4?.113:.081,stage===4);
            else if (stage===2 && i===1) flower(q,...end,.051,C.gold);
          }
          rosette(q,.04,h-.04,0,.20,C.leaf,4);
        } else {
          radish(q,0,.055,0,.182);
          rosette(q,0,.165,0,.42,C.leaf,6);
        }
      }
      bake(p);
      return p.children[0].geometry;
    }
    function growPlants(index,plot,key) {
      // One mesh per planted bed. Equal stages share geometry until the yard is disposed.
      const bedPlants=plants[index];
      bedPlants.clear();
      if (!plot) return;
      const mesh=new T.Mesh(geom('crop/'+key,()=>cropGeometry(plot)),opaque);
      mesh.castShadow=mesh.receiveShadow=true;
      bedPlants.add(mesh);
    }
    function wateringCan(p) {
      cyl(p,0,.27,0,.211,.23,.46,C.jade,16);
      cyl(p,0,.50,0,.218,.218,.043,C.sage,16);
      cyl(p,0,.525,0,.157,.157,.014,C.deepLeaf,16);
      twig(p,[-.165,.19,0],[-.46,.48,0],.083,.048,C.jade);
      oval(p,-.49,.50,0,.113,.06,.123,C.sage,true).rotation.z=-.71;
      for (let i=0;i<8;i++) {
        const a=i*pi/8-pi/2,b=(i+1)*pi/8-pi/2;
        twig(p,[.18+.16*Math.cos(a),.32+.17*Math.sin(a),0],[.18+.16*Math.cos(b),.32+.17*Math.sin(b),0],.029,.029,C.jade);
      }
    }
    const canStand=piece(garden,-.52,.09,cycling?2.94:3.44,'can');
    if (!variant2D) {
      for (const x of [-.29,.29]) box(canStand,x,.15,0,.13,.30,.49,C.oak,.025);
      box(canStand,0,.32,0,.88,.12,.63,C.lightWood,.045);
    } else box(canStand,0,.030,0,.78,.06,.57,C.lightWood,.025);
    const standingCan=piece(canStand,0,variant2D?.07:.36,0);
    standingCan.name='standingCan';
    standingCan.rotation.y=-.44;
    wateringCan(standingCan);

    function cat(x,y,z,heading,tux) {
      const p=piece(cats,x,y,z,tux?'tux':'ginger'); p.rotation.y=heading;
      const fur=tux?'#504a43':'#cf9053', chest=tux?C.cream:'#f1c48c';
      const stripe=tux?'#423f3a':'#a7683c';
      const body=piece(p,0,0,0);
      oval(body,0,.37,-.07,.255,.32,.32,fur);
      oval(body,0,.37,.117,.190,.251,.177,chest);
      const paws=[];
      for (const s of [-1,1]) {
        // Opposite front and hind feet share one moving draw batch.
        const pair=piece(p,0,0,0);
        oval(pair,s*.116,.197,.16,.082,.173,.091,fur);
        oval(pair,s*.116,.065,.199,.092,.064,.113,chest);
        oval(pair,-s*.18,.18,-.15,.109,.15,.14,fur);
        oval(pair,-s*.18,.059,-.15,.085,.058,.106,fur);
        paws.push(pair);
      }
      const face=group(body,0,.68,.113);
      oval(face,0,0,0,.26,.226,.224,fur);
      for (const s of [-1,1]) {
        const ear=cyl(face,s*.165,.198,-.018,0,.117,.235,fur,3);
        ear.scale.z*=.73; ear.rotation.y=pi; ear.rotation.z=-s*.18;
        const inner=cyl(face,s*.166,.199,.039,0,.076,.166,'#cc9a84',3);
        inner.scale.z*=.32; inner.rotation.y=pi; inner.rotation.z=-s*.18;
        oval(face,s*.062,-.060,.190,.085,.072,.062,chest,true);
        if (!tux) {
          for (let i=0;i<2;i++) oval(face,s*(.11+i*.047),.107-i*.035,.177,
            .020,.062,.017,stripe,true).rotation.z=-s*.53;
        }
        for (let i=0;i<2;i++) {
          twig(face,[s*.12,-.058-i*.032,.202],[s*.30,-.04-i*.055,.177],.008,.004,chest,5);
        }
      }
      eyes(face,.027,.20,.110,.032);
      oval(face,0,-.042,.25,.038,.024,.023,'#c88476',true);
      const tail=piece(p,-.19,.21,-.22);
      const curve=new T.CatmullRomCurve3([V(0,0,0),V(-.17,.04,-.09),V(-.29,.27,-.08),
        V(-.34,.53,-.02),V(-.27,.64,.02)]);
      for (let i=0;i<8;i++) {
        const a=curve.getPoint(i/8).toArray(), b=curve.getPoint((i+1)/8).toArray();
        const r=.066-i*.0025, c=!tux&&i%3===1?stripe:fur;
        twig(tail,a,b,r,r-.0025,c);
        oval(tail,...a,r,r,r,c,true);
      }
      oval(tail,-.27,.64,.02,.047,.056,.048,tux?C.cream:fur,true);
      return {id:p.userData.place,root:p,body,paws,tail,spot:{
        stand:[x,z],center:p.position,yaw:heading,anchor:[x,y+.68,z]
      },path:[],nextStop:0,detours:0,wait:tux?4.8:1.7,speed:tux?.69:.86,phase:tux?pi/2:0,gait:0};
    }
    // In the town the old mat is occupied by the kitchen bin. The new
    // doormat sits outside the largest of the four building footprints.
    const mat=villaEnabled?[-2.42,.132,3.55]:[-1.79,low,1.99];
    rug(cats,...mat,1.44,.78,'#ac9c7b','#d8c7a1');
    const ginger=cat(mat[0]+.49,mat[1]+.028,mat[2]-.04,.46,false);
    const tux=cat(mat[0]-.41,mat[1]+.028,mat[2]-.01,-.19,true);
    const houseCats=[ginger,tux];
    ginger.stops=[[.45,2.78],[4.00,.27],[-2.86,1.55],[-1.45,-1.44],[-1.30,1.95]];
    tux.stops=[[-3.72,1.20],[-5.42,-.42],[2.08,.24],[.38,3.83],[-2.20,1.98]];

    const girl=piece(world,variant2D?-3.06:-.97,low,1.41);
    const figure=piece(girl,0,0,0);
    figure.rotation.order='YXZ';
    // Delivery only needs the position marker for camera cutaways and NPCs.
    const {torso,arms,legs,knees,carryBasket,equipment={},props}=rideOnly?{}:walkingFigure();
    function walkingFigure(){
      const torso=piece(figure,0,0,0);
      const denim='#87976a', seam='#657c56', shirt='#e8b657';
      oval(torso,0,.97,0,.227,.317,.169,shirt);
      oval(torso,0,.757,0,.239,.208,.176,denim);
      box(torso,0,.94,.136,.335,.286,.076,denim,.063);
      for (const s of [-1,1]) {
        twig(torso,[s*.126,1.205,.069],[s*.120,1.005,.157],.036,.037,denim);
        oval(torso,s*.120,1.032,.181,.025,.025,.015,C.gold,true);
      }
      box(torso,0,.921,.184,.151,.09,.018,seam,.024);
      box(torso,0,.935,.197,.14,.014,.012,C.straw);
      cyl(torso,0,1.268,0,.089,.107,.15,C.skin,12);
      humanHead(torso,0,1.558,0,1.03,false);
      const arms=[], legs=[], knees=[];
      for (const s of [-1,1]) {
        const arm=piece(torso,s*.195,1.155,0);
        twig(arm,[0,0,0],[s*.093,-.232,.022],.096,.086,shirt,12);
        twig(arm,[s*.093,-.223,.021],[s*.104,-.385,.044],.070,.057,C.skin,10);
        oval(arm,s*.106,-.392,.049,.067,.083,.063,C.skin,true);
        arms.push(arm);
        const leg=piece(figure,s*.112,.70,0);
        cyl(leg,0,-.215,0,.114,.096,.44,denim,12);
        const knee=piece(leg,0,-.40,0);
        cyl(knee,0,-.025,0,.101,.097,.080,'#b2b493',12);
        cyl(knee,0,-.111,0,.069,.063,.125,C.skin,10);
        cyl(knee,0,-.185,0,.068,.067,.080,C.cream,10);
        oval(knee,0,-.225,.039,.096,.067,.143,'#bf8f67');
        oval(knee,0,-.258,.046,.102,.034,.150,C.cream,true);
        knees.push(knee);
        legs.push(leg);
      }
      const carryBasket=piece(arms[1],.105,-.64,.054);
      basket(carryBasket,0,0,0,.37);
      const equipment={};
      for (const item of [...Object.keys(packetColors),'can']) {
        const prop=piece(arms[0],-.105,-.40,.06);
        equipment[item]=prop;
        prop.name=item;
        prop.visible=false;
        if (item==='can') {
          const vessel=group(prop,-.20,-.24,0);
          vessel.scale.setScalar(.68);
          wateringCan(vessel);
        } else {
          seedPacket(prop,item,0,-.105,0).scale.setScalar(.87);
        }
      }
      const props={};
      for (const action of ['sow','water','harvest','buy','collect','prep','wash','serve','table']) {
        props[action]=piece(arms[0],-.108,-.43,.065);
        props[action].name=action;
      }
      for (const [x,y] of [[0,0],[.06,-.11],[-.035,-.19]]) {
        oval(props.sow,x,y,.02,.026,.036,.025,C.gold,true);
      }
      const pouringCan=group(props.water,0,-.23,.18);
      pouringCan.rotation.y=pi/2;
      pouringCan.scale.setScalar(.68);
      wateringCan(pouringCan);
      for (let i=0;i<3;i++) oval(props.water,0,.09-i*.06,.53+i*.045,.022,.028,.027,C.blue,true);
      radish(props.harvest,0,-.045,.03,.13);
      box(props.buy,0,-.03,.035,.18,.24,.045,C.straw,.02);
      leaf(props.buy,0,-.11,.065,.15,.08,0,.05,C.leaf);
      oval(props.collect,0,-.05,.045,.092,.123,.091,C.cream);
      twig(props.prep,[0,.015,0],[0,-.24,.16],.024,.026,C.oak);
      oval(props.prep,0,-.25,.18,.078,.035,.084,C.honey);
      tomato(props.wash,0,-.051,.04,.094);
      for (const [action,shade] of [['serve',C.cream],['table',C.blue]]) {
        oval(props[action],0,-.065,.10,.22,.035,.18,shade);
        oval(props[action],0,-.054,.10,.177,.027,.143,C.oat);
      }
      for (let pieceIndex=0;pieceIndex<5;pieceIndex++) {
        const angle=pieceIndex*2.4;
        oval(props.serve,.105*Math.cos(angle),-.030,.10+.074*Math.sin(angle),.057,.024,.049,pieceIndex%2?C.red:C.gold,true);
      }
      for (const prop of Object.values(props)) prop.visible=false;
      return {torso,arms,legs,knees,carryBasket,equipment,props};
    }
    // Match the drawn hand at the existing eight headings, leaving the painted clips intact.
    const packetRight=V(0,0,0);
    function placeSeedPacket(heading,clip,phase,scale) {
      if (!Object.hasOwn(packetColors,held)) return;
      const packet=equipment[held];
      packet.visible=clip==='idle'||clip==='walk'||clip==='stop';
      if (!packet.visible) return;
      const side=heading==='right'||heading==='left', back=heading.startsWith('back');
      const direction=heading.endsWith('left')?-1:1;
      const swing=clip==='walk'?Math.cos(phase*tau):0;
      const offset=side?(clip==='walk'?-.035-.30*swing:-.19):back?.27+.065*swing:-.27-.045*swing;
      packet.position.copy(spritePosition).addScaledVector(packetRight.setFromMatrixColumn(camera.matrixWorld,0),direction*offset*scale);
      packet.position.y+=(.56+.036*swing*swing)*scale/camera.matrixWorld.elements[5];
      packet.quaternion.copy(camera.quaternion);
      packet.scale.setScalar(1.12*scale);
    }

    // Branch forks carry loose, overlapping masses of foliage and blossom sprays.
    function crownGeometry() {
      const g=new T.IcosahedronGeometry(1,1);
      const p=g.attributes.position;
      const normals=[];
      for (let i=0;i<p.count;i++) {
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const ripple=1+.075*Math.sin(5*x+3*z)*Math.cos(3*y-z);
        p.setXYZ(i,x*ripple,y*ripple,z*ripple);
        normals.push(x,y,z);
      }
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      return g;
    }
    const crown=geom('crown',crownGeometry);
    function tree(x,z,scale,blossom) {
      const t=group(world,x,.09,z); t.scale.setScalar(scale);
      const bark='#8b6b4e';
      twig(t,[0,0,0],[-.09,1.37,.04],.194,.145,bark,11);
      twig(t,[-.09,1.37,.04],[.105,2.34,0],.155,.101,bark,10);
      for (let i=0;i<4;i++) {
        const a=i*tau/4+.52;
        twig(t,[0,.32,0],[Math.cos(a)*.42,.03,Math.sin(a)*.36],.096,.037,bark);
      }
      const shades=blossom?['#aab378','#b4bd82','#adba79','#c3c68a']:['#88a16a','#9bab71','#a6b675'];
      for (let i=0;i<9;i++) {
        const angle=i*2.399, radius=i===8?.18:1.03+.30*Math.sin(i*1.9);
        const x=Math.cos(angle)*radius, z=Math.sin(angle)*radius*.75;
        const y=2.44+(i%3)*.42+(i===8?.39:0);
        const fork=[x*.49,y-.61,z*.41];
        twig(t,[.013,1.45+i%3*.30,0],fork,.108,.063,bark);
        twig(t,fork,[x,y+.04,z],.067,.023,bark);
        const size=.52+random()*.23;
        const top=part(t,crown,choose(shades),x,y+.20,z,size,size*.73,size*.82);
        top.rotation.y=random()*tau;
        for (let j=0;j<6;j++) {
          const a=j*2.4+i, d=size*(.70+random()*.19);
          const lx=x+Math.cos(a)*d, lz=z+Math.sin(a)*d*.81, ly=y+.26+(random()-.39)*.42;
          if (j%2===0) twig(t,[x,y,z],[lx,ly,lz],.026,.012,bark,6);
          leaf(t,lx,ly,lz,.244,.161,a,.72,choose(shades));
          leaf(t,lx,ly,lz,.201,.143,a+1.5,1.12,C.lightLeaf);
          if (blossom && j%2!==1) {
            flower(t,lx,ly+.076,lz,.094,j%4===0?'#f4d6c0':'#f0e4c6');
            oval(t,lx+.092,ly+.08,lz-.03,.049,.057,.044,'#daa58f',true);
          }
        }
      }
    }
    tree(-10.77,8.88,.76,true);
    tree(3.87,-3.90,.86,false);
    if(!villaEnabled){
      // A climbing branch can be seen through the window's open panes.
      twig(world,[-6.84,.11,-4.17],[-6.63,2.34,-4.17],.083,.045,C.edge);
      twig(world,[-6.63,2.34,-4.17],[-5.17,3.38,-4.12],.047,.017,C.edge);
      for (let i=0;i<14;i++) {
        const t=i/13,x=-6.67+t*1.49,y=2.28+t*1.10;
        leaf(world,x,y,-4.12,.30,.18,i*1.61,.85,C.leaf);
        if (i%3===0) flower(world,x+.06,y+.10,-4.10,.09,C.cream);
      }
    }
    const flowerColors=[C.cream,'#d19889','#e8c266','#d0b4bf'];
    // Two play lawns sit inside the flower borders. Flat markings are walkable.
    const chalk=piece(garden,-8.65,.091,5.36,'hopscotch');
    slab(chalk,0,0,1.94,1.89,4.24,.047,.18,'#c9a88a');
    const digitSegments=['','bc','abged','abgcd','fgbc','afgcd','afgecd','abc'];
    const segmentLines=[
      ['a',0,-.14,.15,.024],['b',.077,-.07,.024,.13],['c',.077,.07,.024,.13],
      ['d',0,.14,.15,.024],['e',-.077,.07,.024,.13],['f',-.077,-.07,.024,.13],['g',0,0,.15,.024]
    ];
    const chalkSpacing=.68;
    const tiles=[];
    let tileNumber=0;
    for (let row=0;row<5;row++) {
      const z=(row+1)*chalkSpacing;
      for (const x of row%2?[-.34,.34]:[0]) {
        const digit=++tileNumber;
        tiles.push([chalk.position.x+x,chalk.position.z+z]);
        box(chalk,x,.053,z,.65,.009,.65,C.cream);
        box(chalk,x,.059,z,.56,.009,.56,[C.sage,C.blue,C.blush][row%3]);
        for (const [seg,dx,dz,w,d] of segmentLines) {
          if (digitSegments[digit].includes(seg)) box(chalk,x+dx,.066,z+dz,w,.009,d,C.cream);
        }
      }
    }
    const skippingStone=piece(chalk,-.64,.081,.20);
    oval(skippingStone,0,0,0,.105,.044,.083,C.gold,true);
    const pitch=piece(garden,-3.70,.089,7.76);
    for (const x of [-1.28,1.28]) box(pitch,x,.009,0,.035,.014,4.18,'#e8e4bb');
    for (const z of [-2.08,2.08]) box(pitch,0,.009,z,2.58,.014,.035,'#e8e4bb');
    const goalZ=1.79;
    for (const x of [-.94,.94]) {
      twig(pitch,[x,0,goalZ],[x,.97,goalZ],.047,.047,C.cream);
      twig(pitch,[x,.97,goalZ],[x,.04,goalZ+.39],.037,.037,C.honey);
    }
    twig(pitch,[-.94,.97,goalZ],[.94,.97,goalZ],.048,.048,C.cream);
    for (let i=-3;i<=3;i++) {
      twig(pitch,[i*.23,.93,goalZ],[i*.23,.07,goalZ+.37],.013,.013,C.straw,4);
    }
    for (const t of [.25,.50,.75]) {
      twig(pitch,[-.94,.97-.93*t,goalZ+.39*t],[.94,.97-.93*t,goalZ+.39*t],.012,.012,C.straw,4);
    }
    const ball=piece(pitch,0,.225,-1.37,'ball');
    const ballRest=ball.position.clone();
    oval(ball,0,0,0,.225,.225,.225,C.cream);
    for (const sign of [-1,1]) {
      oval(ball,0,0,sign*.204,.095,.095,.034,C.coral,true);
      oval(ball,sign*.204,0,0,.034,.095,.095,C.jade,true);
      oval(ball,0,sign*.204,0,.095,.034,.095,C.gold,true);
    }

    // Repeated drifts of daisies, cup-shaped poppies and lavender spires.
    const flowerBeds=[
      [-11.04,6.43,1.03,1.72,0],[-10.73,9.85,1.18,.64,1],
      [-9.23,10.15,2.19,1.00,2],[villaEnabled?-3.38:-6.39,10.16,2.38,.98,0],
      [villaEnabled?-10.62:-6.27,villaEnabled?8.34:7.26,villaEnabled?.76:1.24,villaEnabled?1.42:2.22,2],[-1.24,8.29,1.06,2.93,1]
    ];
    for (const [x,z,w,d,kind] of flowerBeds) {
      slab(garden,x,.089,z,w,d,.07,.30,'#8b9b69');
      const cols=Math.max(2,Math.round(w/.39)), rows=Math.max(2,Math.round(d/.40));
      for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
        const xx=x+((i+.38+.24*random())/cols-.5)*w;
        const zz=z+((j+.38+.24*random())/rows-.5)*d;
        const h=.37+.19*random();
        twig(garden,[xx,.15,zz],[xx+.028,h,zz],.014,.009,C.leaf,5);
        leaf(garden,xx,.16,zz,.24,.12,i*2.4,.76,C.sage);
        leaf(garden,xx,.21,zz,.20,.10,j*2.4+2,1.0,C.leaf);
        if (kind===0) flower(garden,xx+.028,h,zz,.10,i%3?C.cream:C.gold);
        else if (kind===1) {
          cyl(garden,xx+.028,h,zz,.119,.045,.10,i%3?C.coral:C.pink,7);
          cyl(garden,xx+.028,h+.052,zz,.034,.034,.012,C.darkWood,7);
        } else {
          for (let k=0;k<3;k++) oval(garden,xx+.028,h+k*.064,zz,.062-k*.011,.065,.062-k*.011,k===2?'#bda8c1':'#9883a5',true);
        }
      }
    }
    function border(x,z,r,n,flowering) {
      for (let i=0;i<n;i++) {
        const a=random()*tau,d=Math.sqrt(random())*r;
        const xx=x+Math.cos(a)*d, zz=z+Math.sin(a)*d*.53;
        const h=.20+.22*random();
        rosette(world,xx,.089,zz,h,choose([C.leaf,C.moss,C.lightLeaf]),4);
        if (flowering && i%2===0) {
          twig(world,[xx,.11,zz],[xx+.045,h+.12,zz],.012,.009,C.leaf,5);
          flower(world,xx+.045,h+.13,zz,.064+.041*random(),flowerColors[i%3===0?1:i%4]);
        }
      }
    }
    for (const [x,z,r,n] of [[-6.52,3.37,.81,16],[-4.38,3.06,.82,14],[-1.89,3.2,.81,16],
      [-2.71,-4.93,.61,12],[.96,2.49,.38,8],[7.34,2.05,.48,11],[7.26,-.78,.59,15],
      [3.82,-1.25,.46,12],[1.25,-3.91,.57,8]]) if(!villaEnabled||Math.abs(x+6.344)>1.96)border(x,z,r,n,true);
    for (const [x,z] of [[-5.49,3.58],[-3.50,3.46],[-.66,3.66],[2.17,4.11],[5.40,4.05],[7.41,3.44]]) {
      if(villaEnabled&&Math.abs(x+6.344)<1.78)continue;
      border(x,z,.36,5,false);
      stone(world,x+.20,.117,z+.03,.26,.18,'#b8b49a',random()*pi);
    }
    potPlant(furniture('succulent',piece(home,-.99,low,.36),.37,.37),0,0,0,.65,'#c18b6c');
    // Orchard, wash yard and well are set to the west of a continuous path.
    // Reuse the garden's seeded paving and borders without changing later seeds.
    const gardenSeed=seed;
    path([-13.15,-10.56],[-13.15,9.96],1.06);
    path([-13.15,-5.05],[-9.97,-5.05],.87);
    path([-13.15,4.53],[-10.58,4.53],.87);
    for (const z of [-6.24,1.26,6.91]) path([-13.15,z],[-16.02,z],.77);
    for (const z of [-10.36,-3.25,2.52,8.75]) {
      border(-16.41,z,1.13,11,true);
      border(-14.67,z+.15,.46,5,false);
    }
    // Sunflowers face the path. Keep these low and clear of the washing line.
    for (const z of [-2.78,2.91,8.68]) {
      for (let i=0;i<5;i++) {
        const x=-17.45+.51*i, h=.58+.37*Math.sin((i+1)*.51);
        const stem=group(garden,x,.09,z+.16*Math.sin(2*i));
        twig(stem,[0,0,0],[.08,h,0],.024,.018,C.deepLeaf,5);
        for (const s of [-1,1]) leaf(stem,.03,h*.32,0,.37,.19,s*1.42,1.04,C.leaf);
        const head=group(stem,.08,h,0);
        head.rotation.x=.98;
        for (let j=0;j<8;j++) {
          const a=j*tau/8;
          leaf(head,0,0,0,.225,.127,a,1.42,i%2?'#ffcb4b':'#f7ac50');
        }
        cyl(head,0,.039,0,.09,.12,.062,C.edge,10);
      }
    }
    seed=gardenSeed;
    const orchard=piece(world,-16.26,.09,-7.72,'orchard');
    const appleSets=[piece(orchard),piece(orchard)];
    function apple(p,x,y,z,r) {
      oval(p,x,y,z,r,r*.96,r,'#e55235',true);
      leaf(p,x,y+r*.8,z,r*1.1,r*.77,.84,1.19,C.deepLeaf);
      oval(p,x+r*.36,y+r*.48,z+r*.77,r*.22,r*.18,r*.12,'#ffc6a3',true);
    }
    for (const [x,z,k] of [[-.34,-1.43,1],[.07,.59,.88],[.42,3.03,.83]]) {
      const t=group(orchard,x,0,z);
      t.scale.setScalar(k);
      const fruit=appleSets.map(set=>{
        const cluster=group(set,x,0,z);
        cluster.scale.setScalar(k);
        return cluster;
      });
      cyl(t,0,.016,0,.80,.83,.028,'#8d9f61',12);
      twig(t,[0,0,0],[-.12,1.6,0],.18,.112,C.oak);
      for (let i=0;i<6;i++) {
        const a=i*2.4, dx=Math.cos(a)*.68, dz=Math.sin(a)*.67, y=1.89+i%3*.35;
        twig(t,[-.08,1.19,0],[dx,y,dz],.089,.039,C.edge);
        part(t,crown,[C.leaf,'#8ead57','#a5bf62'][i%3],dx,y+.17,dz,.74,.69,.73);
        apple(fruit[i%2],dx*1.99,y+.19,dz*1.99,.153);
        apple(fruit[1-i%2],dx*1.33,y-.41,dz*1.33,.134);
      }
      part(t,crown,'#99bb60',0,2.9,0,.81,.65,.85);
      for (let i=0;i<5;i++) rosette(t,.62*Math.cos(i*2.4),.019,.57*Math.sin(i*2.4),.32,C.moss,4);
    }
    basket(orchard,1.08,.02,1.17,1.34);
    for (const [i,dx] of [-.18,.11].entries()) apple(appleSets[i],1.08+dx,.49,1.18,.15);
    const fallingFruit=piece(appleSets[0],1.09,1.71,1.14);
    apple(fallingFruit,0,0,0,.18);

    const well=piece(world,-16.08,.09,-.12,'well');
    cyl(well,0,.04,0,1.19,1.24,.08,C.seam,16);
    for (let j=0;j<3;j++) for (let i=0;i<14;i++) {
      const a=(i+j*.5)*tau/14, r=j===2?.82:.79;
      box(well,r*Math.sin(a),.22+j*.256,r*Math.cos(a),.354,.25,j===2?.39:.28,
        [C.stone,'#bec2ac','#e3d7bb'][(i+j)%3],.025).rotation.y=a;
    }
    cyl(well,0,.43,0,.679,.679,.038,'#54a8b0',18);
    for (const s of [-1,1]) {
      box(well,s*.84,1.47,0,.15,2.18,.18,C.oak,.021);
      box(well,s*.84,2.35,0,.18,.13,1.68,C.honey);
      twig(well,[s*.84,1.84,0],[s*.84,2.32,.63],.062,.062,C.edge);
      box(well,0,2.63,s*.48,2.41,.13,1.19,cypress,.03).rotation.x=s*.53;
      for (let j=1;j<=3;j++) box(well,0,2.995-j*.18,s*j*.31,2.47,.072,.097,'#78a899');
    }
    box(well,0,2.965,0,2.58,.105,.156,C.cream,.024);
    twig(well,[-1.03,1.85,0],[1.14,1.85,0],.104,.104,C.edge);
    twig(well,[1.12,1.85,0],[1.12,1.56,.14],.05,.05,C.metal);
    twig(well,[1.12,1.56,.14],[1.36,1.56,.14],.063,.063,C.honey);
    const wellRope=piece(well,0,1.84,0), bucket=piece(well,0,.56,0);
    cyl(wellRope,0,-.35,0,.022,.022,.7,C.straw,6);
    cyl(bucket,0,.19,0,.276,.205,.38,C.plank);
    for (const [y,r] of [[.08,.23],[.34,.278]]) cyl(bucket,0,y,0,r,r,.045,C.metal);
    cyl(bucket,0,.387,0,.24,.24,.013,glass);
    for (const s of [-1,1]) twig(bucket,[s*.223,.31,0],[0,.60,0],.021,.021,C.metal);
    potPlant(well,-.94,.09,.71,.87,C.blush);

    const laundry=piece(world,-15.91,.09,5.84,'laundry');
    const washLine=piece(laundry,0,2.07,0);
    const shirts=piece(washLine), foldedStack=piece(laundry);
    for (const s of [-1,1]) {
      cyl(laundry,s*1.68,1.15,0,.065,.091,2.30,C.honey);
      oval(laundry,s*1.68,2.31,0,.105,.13,.105,cypress,true);
      twig(laundry,[s*1.68,2.17,0],[0,1.97,0],.016,.016,C.edge);
      rosette(laundry,s*1.68,0,0,.43,C.leaf);
    }
    for (let i=-1;i<=1;i++) {
      const cloth=group(i?shirts:washLine,i*.99,-.10+Math.abs(i)*.117,0);
      cloth.rotation.z=i*.118;
      const tint=i===0?C.cream:i<0?'#7dbab8':'#eb8976';
      box(cloth,0,-.48,0,i?.62:.74,.99,.085,tint,.038);
      for (const side of [-1,1]) {
        if (i) box(cloth,side*.358,-.203,0,.261,.35,.09,tint,.033).rotation.z=side*.42;
        box(cloth,side*.218,.005,.043,.063,.184,.064,C.gold,.011);
      }
      for (const y of [-.86,-.74]) box(cloth,0,y,0,i?.61:.72,.06,.093,i?C.cream:C.blue);
      if (i) {
        const badge=group(cloth,0,-.44,.044);
        badge.rotation.x=pi/2;
        flower(badge,0,0,0,.135,C.gold);
      }
      else box(cloth,0,-.107,0,.73,.088,.095,C.blue);
    }
    basket(laundry,-1.23,.01,.67,1.37);
    for (let i=0;i<3;i++) box(foldedStack,-1.23,.48+i*.115,.67,.62,.138,.49,[C.cream,C.blue,C.blush][i],.065);
    for (const hidden of [loft,musicRoom,insideSteps,notes,lensStar]) hidden.visible=false;
    // Optional classic script. Build before baking and register footprints before routing.
    const pasture=window.makePasture?.({T,C,world,piece,group,box,oval,cyl,twig,leaf,rosette,flower,eyes});
    const town=window.makeEastTown?.({
      T,C,world,girl,camera,piece,group,part,geom,box,oval,cyl,twig,leaf,rosette,basket,crate,eyes,
      walkable,clearLine,findPath,passAround,approachAngle,begin,feet,houseFloor:low,cycling,rideOnly,north:northBounds
    });
    const vessels=kitchen.getObjectByName('waterShelf');
    if(villaEnabled){
      furniture('bedroom',bed,2.02,3.07,{bed:.92});
      furniture('nightstand',nightstand,.74,.69,{top:.71});
      furniture('sofa',sofa,3.46,1.41,{seat:.88,front:.34});
      furniture('chair',chair,.68,.42,{seat:.35,front:.05});
      furniture('fridge',fridge,.94,1.1,{top:2.04});
      furniture('kitchen',counter,2.06,1.13);
      // The kettle and cups move with their worktop, without rescaling them.
      counter.attach(vessels);
      furniture('table',table,2.38,1.29,{top:1.13});
      furniture('pantry',pantry,1.53,1.04);
      furniture('bath',tub,2,1.26);
      furniture('washstand',bathShelf,1.01,.62,{top:.83});
      furniture('study',desk,2.22,1.04,{top:.98});
      furniture('stool',stool,.55,.49,{seat:.585});
      stool.rotation.y=pi;
      furniture('shelf',shelf,.53,1.50,{top:1.1});
      furniture('toys',trainTable,2.29,1.38,{top:.64});
      furniture('toyChest',toyChest,2.31,.54,{top:.60});
      furniture('piano',piano,2.97,1.02,{top:1.72});
      furniture('telescope',telescope,1.46,1.35);
    }
    const villa=villaEnabled?window.makeFamilyVilla({
      world,C,home,backWall,bed,furniture,detail,musicRoom,musicBack,loft,loftBack,low,floorboards,
      piece,group,box,cyl,oval,twig,lathe,leaf,flower,rug,star,potPlant,pitchedRoof
    }):null;
    if(villa)raisedFloors.push(villa.parentBounds);
    const cleanup=villa?window.makeSanitation({world,figure,C,box,cyl,oval,twig,piece,low,canvas}):null;
    bake(world);
    const furnishing=villa?window.XiaomanDecor?.mount({T,spots:villa.sockets,originals,floorY,parents:[annex,home,musicRoom,loft]}):null;
    let tour=null,routine=null,lesson=null,aid=null,park=null,steps=null,walkSpeed=0,spine=null,expression=null,backpack=null;
    let homePose=null,dollMesh=null,gear=null;
    let bagStyle=schoolTown?school.bag():null;
    let rigPlayer=null, character=null, rightGrip=null, leftGrip=null;
    let characterName='', characterWeight=0, walkPhase=0, dismount=null, mountHeading=0;
    const sprite=variant2D?window.Xiaoman2D.create(T,scene,camera):null;
    const canPickMaterial=variant2D?new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}):null;
    if (sprite) canvas.dataset.character='loading';
    else if (!rideOnly&&window.XiaomanCharacter) {
      canvas.dataset.character='loading';
      window.XiaomanCharacter.load().then(model=>{
        const player=window.XiaomanCharacter.player(model);
        if(disposed){player.dispose();return;}
        model.scene.updateMatrixWorld(true);
        const find=name=>{
          let result;
          model.scene.traverse(node=>{if(node.userData.name===name || node.name===name)result=node;});
          return result;
        };
        const handR=find('hand.R'),handL=find('hand.L');
        if(!handR||!handL){player.dispose();throw new Error('小满的模型缺少手部骨骼');}
        if(schoolTown){
          window.XiaomanCharacter.dress(model,window.XiaomanCharacter.look,window.XiaomanCharacter.design);
          steps=window.makeGait(T,model);
          spine=find('spine');
          expression=window.schoolExpression(model.scene);
          homePose=window.makeHomePose?.(T,model,expression);
          window.BagModel.syncSkin(scene,model.scene);
          if(bagStyle)wearBag(bagStyle);
        }
        const anchor=hand=>{
          const grip=new T.Group();
          grip.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert());
          grip.position.set(0,-.057,.027).applyQuaternion(grip.quaternion);
          hand.add(grip);
          return grip;
        };
        rightGrip=anchor(handR);leftGrip=anchor(handL);
        if(schoolTown&&window.makeWeatherGear)gear=window.makeWeatherGear({T,model,figure,grip:rightGrip,canvas,piece,twig,oval,bake});
        carryBasket.position.set(0,-.26,.015);leftGrip.add(carryBasket);
        for(const item of [...Object.values(equipment),...Object.values(props)]){
          item.position.set(0,0,0);rightGrip.add(item);
        }
        for(const part of [torso,...legs])part.visible=false;
        model.scene.traverse(node=>{
          if(node.isMesh){node.castShadow=true;node.receiveShadow=false;node.frustumCulled=false;}
        });
        if(schoolTown&&window.makeRoutine){
          const env={T,canvas,scene,renderer,figure,model,player,expression,steps,trip,bag:()=>backpack,
            piece,oval,cyl,box,twig,lathe,bake,counter,table,tableSeats,backWall,heading:()=>angle,shelf:vessels,resize,
            prepare(){
              gear?.hide();
              homePose?.release(true);
              stopGesture();steps.reset();trip.clear();
              for(const prop of Object.values(equipment))prop.visible=false;
              carryBasket.visible=false;
            },
            finish(){
              showEquipment();sampleCharacter(0,elapsed,0,figure.rotation.y);
              shadowDirty=projectionDirty=true;last=0;
            }
          };
          routine=window.makeRoutine(env);
          lesson=window.makeLesson?.(env);
          aid=window.makeSchoolAid?.(env);
          park=window.makeHappyPark?.(env);
        }
        figure.add(model.scene);character=model.scene;rigPlayer=player;
        if(schoolTown)sampleCharacter(0,0,0,figure.rotation.y);
        canvas.dataset.character='blender';shadowDirty=true;
      }).catch(()=>{
        if(!disposed)canvas.dataset.character='simple';
      });
    }
    const soilMaterials=soils.map(g=>{
      const mat=opaque.clone();
      g.children[0].material=mat;
      return mat;
    });

    const drops=schoolTown?780:92, rainArray=new Float32Array(drops*6), rainSeeds=[];
    const areaOf=([l,b,r,f])=>(r-l)*(f-b);
    const extra=northBounds?areaOf(northBounds):0;
    const northDrops=Math.round(drops*extra/(areaOf(lawnBounds)+extra));
    for(let i=0;i<drops;i++){
      const [l,b,r,f]=i<northDrops?northBounds:lawnBounds;
      rainSeeds.push([l+random()*(r-l),random()*5,b+random()*(f-b)]);
    }
    const rainGeo=new T.BufferGeometry();
    const rainAttribute=new T.BufferAttribute(rainArray,3).setUsage(T.DynamicDrawUsage);
    rainGeo.setAttribute('position',rainAttribute);
    const rainMat=new T.LineBasicMaterial({color:0x92acb0,transparent:true,opacity:.52,depthWrite:false});
    const rain=new T.LineSegments(rainGeo,rainMat);
    rain.frustumCulled=false;
    scene.add(rain);
    function rainAt(seconds) {
      for (let i=0;i<drops;i++) {
        const [x,start,z]=rainSeeds[i], y=5-((start+seconds*3.6)%5);
        const j=i*6, xx=x+y*.14;
        if(climate?.sheltered(xx,z)){rainArray.fill(0,j,j+6);continue;}
        rainArray[j]=xx; rainArray[j+1]=.14+y; rainArray[j+2]=z;
        rainArray[j+3]=xx+.025; rainArray[j+4]=.31+y; rainArray[j+5]=z;
      }
      rainAttribute.needsUpdate=true;
    }

    // Navigation footprints cover solid objects. The low, open floor edges are walkable.
    const yardBounds=[lawnBounds[0]+.27,(northBounds||lawnBounds)[1]+.29,lawnBounds[2]-.27,lawnBounds[3]-.29];
    const blocks=[];
    function block(x,z,w,d,pad=.22) {
      blocks.push([x-w/2-pad,z-d/2-pad,x+w/2+pad,z+d/2+pad]);
    }
    block(-7.68,-1.48,.22,4.47);
    block(-11.88,-.57,.22,6.32);
    for (const [left,right] of [[roomBounds[0],verandaBounds[0]+.06],[verandaBounds[2]-.06,roomBounds[2]]]) {
      block((left+right)/2,-3.68,right-left,.22);
    }
    if(!villa)for (const x of [verandaBounds[0],verandaBounds[2]]) block(x,-5.225,.09,2.81);
    if(!villa){
      block(bed.position.x,bed.position.z,2.02,3.07);
      block(nightstand.position.x,nightstand.position.z,.74,.69);
      block(pantry.position.x,pantry.position.z,1.53,1.04);
    }
    block(-6.29,-10.71,10.98,.16);
    for (const x of partitions) {
      const outside=x===annexBounds[0] || x===annexBounds[2];
      block(x,outside?-8.75:-9.42,.17,outside?4.10:2.78);
    }
    if(!villa){
      block(tub.position.x,tub.position.z,2.00,1.26);
      block(bathShelf.position.x,bathShelf.position.z,1.01,.62);
      block(desk.position.x,desk.position.z,2.22,1.04);
      block(stool.position.x,stool.position.z,.55,.49);
      block(shelf.position.x,shelf.position.z,.53,1.50);
      block(trainTable.position.x,trainTable.position.z,2.29,1.38);
      block(toyChest.position.x,toyChest.position.z,2.31,.54);
    }
    const legacy=new Set(blocks);
    for (const p of [produce,poultry]) block(p.position.x,p.position.z+.10,3.04,1.50);
    for (const [x,z,w,d] of flowerBeds) block(x,z,w,d,.12);
    block(pitch.position.x,pitch.position.z+goalZ+.19,1.97,.49);
    block(-.86,-1.28,.20,.22);
    if(!villa){
      block(-5.58,-2.27,3.46,1.41);
      block(-7.16,-2.64,.66,.66);
      if(variantC){
        block(-6.64,1.06,.64,.51,.085);
        block(-6.85,.80,.18,.24,.05);
      }else block(-6.50,.86,1.27,1.27,.19);
      block(counter.position.x,counter.position.z,2.94*counter.scale.x,1.13);
      block(fridge.position.x,fridge.position.z+.04,.94,1.10);
      block(-3.09,-.63,2.38,1.29);
      for (const [x,z] of [[-3.49,.39],[-4.45,-.69],[-2.87,-1.58]]) block(x,z,.64,.58);
    }
    if(!villa)block(-.99,.36,.37,.37);
    for (const [i,[x,z]] of bedCenters.entries()) block(x,z,2.78,2.23*bedDepth(i));
    // The gap between the two banks leaves the plank bridge open to pathfinding.
    for (const z of southRows) block(ditchX,z,.98,1.87,.14);
    block(canStand.position.x,canStand.position.z,.88,.63);
    block(5.94,-3.12,3.08,2.15);
    block(4.44,-2.29,.60,.60);
    block(7.44,-2.54,.39,.39);
    block(1.32,-2.96,2.15,1.69);
    block(1.46,-1.80,.51,1.0);
    block(2.53,-1.22,.57,.57);
    for (const bird of [hen,grownChick,duck]) {
      block(coop.position.x+bird.body.position.x,coop.position.z+bird.body.position.z,.45,.48,.14);
    }
    block(3.20,-2.51,.15,2.55);
    block(2.345,-4.14,3.57,.15);
    block(-10.77,8.88,.56,.54);
    block(3.87,-3.90,.58,.54);
    block(-6.52,-5.29,3.40,1.22);const stairKeepOut=blocks.at(-1);
    block(-7.84,-6.30,.74,.78,.16);const stairPost=blocks.at(-1);
    if(cleanup){
      legacy.add(stairKeepOut);legacy.add(stairPost);
      for(const b of cleanup.blocks)block(...b);
      legacy.add(blocks[blocks.length-cleanup.blocks.length]);
    }
    for (const [x,z] of [[-16.60,-9.15],[-16.19,-7.13],[-15.84,-4.69]]) block(x,z,1.36,1.32);
    block(-15.18,-6.55,.80,.80,.14);
    block(-16.08,-.12,2.34,2.02);
    block(-15.91,5.84,3.54,.40);
    block(-17.14,6.51,.84,.84,.15);
    if (villa) for (const footprint of villa.ground) block(...footprint);
    if (pasture) for (const footprint of pasture.blocks) block(...footprint);
    if (town) for (const footprint of town.blocks) block(...footprint);
    if(northBounds){
      // Close both sides of the extension for taps, pathfinding and wheels.
      blocks.push([lawnBounds[0],northBounds[1],northBounds[0]+.38,lawnBounds[1]+.29],
        [northBounds[2]-.38,northBounds[1],lawnBounds[2],lawnBounds[1]+.29]);
    }
    const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    function inside([x,z],[left,back,right,front]) {
      return x>=left && x<=right && z>=back && z<=front;
    }
    // Separate graphs keep ground residents on the lawn even when Xiaoman
    // is upstairs. The upper rectangles include a child's clearance.
    const floorBounds=[null,yardBounds,[-11.43,-10.30,-1.14,-7.02],[-11.43,-10.03,-1.14,-7.12]];
    const floorBlocks=[null,blocks,[
      [-11.12,-10.8,-7.79,-8.82],[-10.36,-8.9,-8.56,-7.96],
      [-7.60,-10.8,-5.18,-8.73],[-4.87,-10.8,-.80,-8.69]
    ],[
      [-11.46,-10.8,-8.92,-8.27],[-7.79,-10.34,-5.85,-8.36],[-4.92,-10.8,-.80,-8.59]
    ]];
    if(villa)for(const level of [2,3]){
      floorBounds[level]=villa.upperBounds[level];
      floorBlocks[level]=villa.upperBlocks[level].slice();
    }
    function walkableOn(p,level) {
      return inside(p,floorBounds[level]) && !floorBlocks[level].some(rect=>inside(p,rect));
    }
    function walkable(p) { return walkableOn(p,1); }
    // Clip the continuous segment against each padded footprint. Checking
    // entire segments also prevents diagonal corner cutting during redirects.
    function clearLine(a,b,level=1) {
      // The school doubles the number of distant pairs in the visibility
      // graph. Skip buildings entirely outside the segment's bounding box.
      const left=Math.min(a[0],b[0]),right=Math.max(a[0],b[0]);
      const back=Math.min(a[1],b[1]),front=Math.max(a[1],b[1]);
      return !floorBlocks[level].some(rect=>{
        if(right<rect[0]||front<rect[1]||left>rect[2]||back>rect[3])return false;
        let enter=0, leave=1;
        for (let axis=0;axis<2;axis++) {
          const delta=b[axis]-a[axis], lo=rect[axis], hi=rect[axis+2];
          if (Math.abs(delta)<1e-9) {
            if (a[axis]<lo || a[axis]>hi) return false;
          } else {
            const t0=(lo-a[axis])/delta, t1=(hi-a[axis])/delta;
            enter=Math.max(enter,Math.min(t0,t1));
            leave=Math.min(leave,Math.max(t0,t1));
            if (enter>leave) return false;
          }
        }
        return true;
      });
    }
    const graphs=[];
    function graph(level){
      const corners=[];
      for (const [left,back,right,front] of floorBlocks[level]) {
        for (const x of [left-.012,right+.012]) for (const z of [back-.012,front+.012]) {
          if (walkableOn([x,z],level)) corners.push([x,z]);
        }
      }
      const edges=corners.map(()=>[]);
      for (let i=0;i<corners.length;i++) for (let j=0;j<i;j++) {
        if (!clearLine(corners[i],corners[j],level)) continue;
        const cost=distance(corners[i],corners[j]);
        edges[i].push([j,cost]); edges[j].push([i,cost]);
      }
      return {corners,edges};
    }
    function findPath(start,end,level=1) {
      if (!walkableOn(end,level)) return null;
      if (clearLine(start,end,level)) return [end];
      const {corners,edges}=graphs[level]??=graph(level);
      // Attach the two exact endpoints to a precomputed visibility graph.
      const costs=corners.map(p=>clearLine(start,p,level)?distance(start,p):Infinity);
      const previous=corners.map(()=>-1), visited=new Set();
      let best=Infinity, last=-1;
      for (;;) {
        let current=-1, cheapest=best;
        for (let i=0;i<costs.length;i++) {
          if (!visited.has(i) && costs[i]<cheapest) { current=i; cheapest=costs[i]; }
        }
        if (current<0) break;
        visited.add(current);
        const p=corners[current], total=cheapest+distance(p,end);
        if (total<best && clearLine(p,end,level)) { last=current; best=total; }
        for (const [next,weight] of edges[current]) {
          if (cheapest+weight<costs[next]) {
            costs[next]=cheapest+weight; previous[next]=current;
          }
        }
      }
      if (last<0) return null;
      const path=[end];
      for (let i=last;i>=0;i=previous[i]) path.push(corners[i]);
      return path.reverse();
    }
    const floorExits=[null,null,
      {floor:2,stand:[-7.65,-7.27],yaw:0,anchor:[-7.87,floorY[2]+.90,-6.78],to:1},
      {floor:3,stand:[-2.32,-8.08],yaw:pi,anchor:[-3.27,floorY[3]+.90,-8.88],to:1}
    ];
    const spots={
      ...town?.spots,
      ...villa?.spots,...cleanup?.spots,
      ...(pasture?{pasture:pasture.spot}:{}),
      stairs:{stand:[-3.56,-5.29],yaw:-pi/2,anchor:[-5.37,.88,-5.29],to:2},
      attic:{floor:2,stand:[-4.62,-8.18],yaw:pi,anchor:[-4.45,floorY[2]+1.14,-8.98],to:3},
      downstairs:floorExits[2],
      piano:{floor:2,stand:[-9.16,-7.69],yaw:pi,anchor:[-9.46,floorY[2]+1.20,-9.46]},
      telescope:{floor:3,stand:[-7.37,-8.03],yaw:2.67,anchor:[-6.65,floorY[3]+1.56,-9.24]},
      orchard:{stand:[-14.48,-6.24],yaw:-1.99,anchor:[-16.19,2.03,-7.13]},
      well:{stand:[-14.76,1.26],yaw:-2.38,anchor:[-16.08,2.88,-.12]},
      laundry:{stand:[-15.91,6.91],yaw:pi,anchor:[-15.91,1.59,5.84]},
      // stand, look direction, and an anchor on the actual mesh
      chair: {stand:variantC?[-6.50+.375*Math.sin(chair.rotation.y),.86+.375*Math.cos(chair.rotation.y)]:[-5.92,-.095], yaw:chair.rotation.y, anchor:variantC?[-6.60,1.08,1.00]:[-6.50,1.10,.89]},
      sofa: {stand:variantC?[-5.53,-1.30]:[-5.53,-1.22], yaw:variantC?-pi/2:pi, anchor:[-6.17,1.24,-2.22]},
      bedroom: {stand:variantC?[-9.12,-1.27]:[-9.04,-.66], yaw:variantC?0:-pi/2, anchor:[-10.36,1.25,-1.12]},
      ginger: ginger.spot,
      tux: tux.spot,
      market: {stand:[5.82,-1.72], yaw:pi, anchor:[5.89,1.63,-2.52]},
      kitchen: {stand:[-1.71,-2.14], yaw:pi, anchor:[-1.43,1.75,-3.01]},
      fridge: {stand:[-3.48,-2.17], yaw:pi, anchor:[-3.53,2.10,-2.55]},
      pantry: {stand:[-4.83,1.08], yaw:0, anchor:[-4.83,.91,2.20]},
      can: {stand:[variant2D?.18:.40,canStand.position.z], yaw:-pi/2, anchor:[-.52,.41,canStand.position.z]},
      table: {stand:[-2.68,.48], yaw:pi, anchor:[-3.24,1.65,-.67]},
      coop: {stand:[1.80,-.42], yaw:-2.88, anchor:[1.45,1.58,-2.30]},
      home: {stand:[-1.39,-1.19], yaw:-.66, anchor:[-.86,2.02,-1.28]},
      bath: {stand:[-10.36,-8.25], yaw:pi, anchor:[-10.36,1.00,-9.32]},
      study: {stand:[-6.08,-8.64], yaw:pi, anchor:[-6.08,1.43,-9.47]},
      toys: {stand:[-2.55,-8.13], yaw:pi, anchor:[-2.55,.98,-9.25]},
      produce: {stand:[1.72,-8.13], yaw:pi, anchor:[1.72,1.41,-9.14]},
      poultry: {stand:[6.05,-8.13], yaw:pi, anchor:[6.22,1.37,-9.16]},
      hopscotch: {stand:[chalk.position.x,chalk.position.z], yaw:0, anchor:[chalk.position.x,.16,chalk.position.z+2.04]},
      ball: {stand:[pitch.position.x,5.96], yaw:0, anchor:[pitch.position.x,.32,pitch.position.z+ball.position.z]}
    };
    const climate=villa&&window.townClimate?.({T,scene,world,opaque,canvas,girl,camera,renderer,piece,box,cyl,oval,twig,bake});
    if(climate){
      spots.snowFriend={floor:1,stand:[-5.43,7.18],sides:[[-6,7.14],[-4.22,6.32]],anchor:[-4.22,.59,7.18]};
      spots.snowPath={floor:1,yaw:.68,stand:[-6.34,5.8],anchor:[-6.34,.32,5.8]};
    }
    for (const [i,[x,z]] of bedCenters.entries()) {
      const reach=i<6?1.39:1.21;
      spots['bed'+i]={stand:[x,z-reach],yaw:0,anchor:[x,.46,z],
        sides:[[x,z+reach],[x+(i%2?1.66:-1.66),z]]};
    }
    function canonical(id) {
      return id==='garden'?'bed0':id==='cats'?'ginger':Object.hasOwn(spots,id)?id:null;
    }
    function floorAt(x,z,level=1) {
      if (level>1) return floorY[level];
      if (town?.campus?.upstairs&&inside([x,z],[33,-10.55,51,-4.65]))return town.campus.height;
      if (extended&&x>25.14&&x<29.86&&Math.abs(z-9.35)<1.33)return .16;
      if(villa&&Math.abs(x-HomeLayout.entry.x)<1.34&&z>2.48&&z<4)
        return T.MathUtils.lerp(low,.12,T.MathUtils.smoothstep(z,2.84,3.86));
      if (raisedFloors.some(bounds=>inside([x,z],bounds))) return low;
      if(villa&&x>=villa.parentBounds[0]&&x<=villa.parentBounds[2]&&z>villa.parentBounds[3])
        return T.MathUtils.lerp(low,.12,T.MathUtils.smoothstep(z-villa.parentBounds[3],0,.53));
      if (x>=annexBounds[0] && x<=annexBounds[2] && z>annexBounds[3] && z<annexBounds[3]+.45)
        return low-(low-.12)*(z-annexBounds[3])/.45;
      // Ease the low step over one footfall, including diagonal crossings at the corner.
      const [left,back,east,front]=roomBounds;
      const frontX=T.MathUtils.clamp(x,left,east), eastZ=T.MathUtils.clamp(z,back,front);
      const run=Math.min(Math.hypot(x-frontX,z-front),Math.hypot(x-east,z-eastZ));
      return T.MathUtils.lerp(low,.12,T.MathUtils.smoothstep(run,0,.50));
    }
    function ring(radius,color) {
      const m=new T.Mesh(new T.RingGeometry(radius*.72,radius,32),
        new T.MeshBasicMaterial({color,transparent:true,opacity:.88,depthWrite:false}));
      m.rotation.x=-pi/2; m.visible=false;
      scene.add(m);
      return m;
    }
    const destination=ring(.27,0xffd375), hover=ring(.16,0xfff4d4);
    destination.material.depthTest=false;
    destination.renderOrder=1;
    const navigation=furnishing&&window.homeNavigation({items:furnishing.items,spots,floorY,floorBlocks,
      walkableOn,invalidated(){graphs.length=0;}});
    const homes=villa?window.makeLiveHomes({T,C,pi,tau,V,geom,part,group,piece,box,cyl,oval,twig,flower,leaf,rosette,bake},
      {world,floorY,makePorch:villa.makePorch,spots,floorBlocks,floorBounds,legacy,exits:floorExits,items:furnishing.items,canvas}):null;
    let lastLayout='',editor=null,editorState,carrying=null;
    const homeRooms=()=>window.HomeLayout.layout(homes?.active?.key).rooms;
    function cuddle(id){
      if(carrying){
        const original=furnishing.items.get(carrying);
        if(original)original.node.visible=true;
        homePose?.release(true);
        dollMesh.removeFromParent();dollMesh.geometry.dispose();dollMesh.material.dispose();
        dollMesh=null;carrying=null;delete canvas.dataset.carrying;
      }
      const toy=furnishing?.items.get(id);
      if(toy?.doll){
        carrying=id;
        toy.node.visible=false;
        dollMesh=window.XiaomanDecor.model(T,toy.product);
        canvas.dataset.carrying=id;
      }
      shadowDirty=true;
      const button=document.getElementById('put-doll');
      if(button){
        button.hidden=!carrying;
        button.textContent=carrying?'放回'+toy.name:'';
        button.onclick=()=>cuddle(null);
      }
    }
    function refreshHome(state){
      if(!furnishing||editor?.active)return;
      const estate=state.life?.estate;
      const style=window.Household.key(estate);
      const key=JSON.stringify([style,estate?.placed,estate?.layout,estate?.removed]);
      if(lastLayout===key)return;
      lastLayout=key;
      stopThing();
      if(carrying)cuddle(null);
      if((homes.active?.key||'start')!==style){
        stopTrip();route=[];intent=mount=arrived=null;weight=0;
        homes.switchTo(style);furnishing.usePlan(homes.active);
        navigation.rebase();
      }
      canvas.dataset.house=style;
      furnishing.update(state);
      const active=homes.active;
      navigation.sync(active?.fixed,active);
      resetCatPaths();
      if(!active){
        const bin=cleanup.spots.homeBin;
        spots.homeBin={...bin,stand:navigation.nearby(bin.stand,1)};
      }
      if(active){
        for(const [id,point] of Object.entries(active.entries))spots[id]={...point,stand:navigation.nearby(point.stand,point.floor||1)};
        for(const level of [2,3])floorExits[level]={...active.down[level],stand:navigation.nearby(active.down[level].stand,level)};
      }
      spots.downstairs=floorExits[currentFloor]||floorExits[2];
      for(const level of [2,3]){
        if(active)break;
        const exit=floorExits[level];
        exit.stand=navigation.nearby(level===2?[-7.65,-7.27]:[-2.32,-8.08],level);
      }
      const [x,z]=navigation.nearby(feet(),currentFloor);
      girl.position.set(x,floorAt(x,z,currentFloor),z);
      shadowDirty=hoverDirty=projectionDirty=true;
    }
    const motion=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced=()=>Boolean(motion && motion.matches);
    let route=[], intent=null, arrived=null, mount=null, weight=0, facing=.51;
    let held=null, gesture=null, gestureTime=0, gestureDuration=1.25, stride=0, gait=0;
    const activitySeconds={bath:2.0,study:1.65,toys:2.8,hopscotch:.48,ball:1.6,
      piano:1.65,telescope:1.85,orchard:1.05,laundry:1.50,well:1.65};
    let activity=null, ballFlight=null;
    let dropPhase=1;
    let spriteSpeed=0, spriteTravel=0, settle=1;
    let disposed=false, shadowDirty=true;
    figure.rotation.y=.51;
    // A redirect during the short stair animation starts on the last safe
    // landing, never in the middle of a blocked stairwell.
    function feet() {
      return intent?.crossing ? spots[intent.id].stand : [girl.position.x,girl.position.z];
    }
    function stampPosition() {
      const x=girl.position.x+figure.position.x, z=girl.position.z+figure.position.z;
      const value=x.toFixed(3)+','+z.toFixed(3);
      if(!intent?.steps&&canvas.dataset.traversal)delete canvas.dataset.traversal;
      if (canvas.dataset.position!==value) canvas.dataset.position=value;
    }
    canvas.dataset.motion='idle'; canvas.dataset.target=''; stampPosition();
    canvas.dataset.floor='1';
    const mainVolume=new T.Box3(V(-12.12,.14,-10.93),V(-.57,8.97,2.97));
    const parentVolume=new T.Box3(V(-27.02,.14,-7.85),V(-18.72,5.27,.16));
    const villaVolume=new T.Box3(V(-12.1,2.80,-11.15),V(-.43,8.66,-5.80));
    const sightLine=new T.Ray();
    function revealVilla() {
      const {x,z}=girl.position, front=Math.cos(angle)>-.20;
      const north=x>=-12.35 && x<=-.25 && z<-3.81;
      const seeWall=front && !(x<=-.25 && z<-3.81);
      sightLine.origin.copy(girl.position);
      sightLine.origin.y+=1.35;
      sightLine.direction.setFromMatrixColumn(camera.matrixWorld,2);
      if(villa){
        const panorama=zoom===1&&currentFloor===1;
        const full=canvas.dataset.view==='villa';
        const atDoor=Math.abs(x-HomeLayout.entry.x)<1.22&&z<3.46&&z>1.8;
        const insideHome=currentFloor>1||(!panorama&&!full&&(atDoor||sightLine.intersectsBox(mainVolume)));
        const visiting=!panorama&&currentFloor===1&&canvas.dataset.view!=='parents'&&sightLine.intersectsBox(parentVolume);
        const cut=insideHome&&currentFloor===1;
        if(villa.reveal(insideHome,visiting,front,currentFloor)||backWall.visible!==seeWall||
           annexBack.visible!==front||musicBack.visible!==front||home.visible!==(cut&&!homes.active))shadowDirty=hoverDirty=true;
        const upgraded=homes.active;
        // Follow the same lower flight in either direction. Uncover the
        // destination floor once the child steps out of the stairwell.
        const lower=intent?.steps?Math.min(currentFloor,spots[intent.id].to):currentFloor;
        homes.reveal(lower,insideHome||!!intent?.steps,angle);
        cleanup.home.visible=cut;
        if(upgraded){
          musicRoom.visible=loft.visible=insideSteps.visible=outsideSteps.visible=stairFoot.visible=false;
          villa.foundation.visible=false;
        }
        home.visible=kitchen.visible=annex.visible=cut&&!upgraded;
        // Trees remain planted even when the ground floor is hidden.
        villa.trees.visible=front&&z>-10.80;
        backWall.visible=seeWall;
        annexBack.visible=musicBack.visible=loftBack.visible=front;
        outsideSteps.visible=!upgraded&&(currentFloor===2||cut&&(front&&!north||!!intent?.crossing||z>=-5.86));
        stairFoot.visible=cut&&!upgraded;
        return;
      }
      const showHouse=currentFloor===1 && front && !(north && z<-5.86) && !sightLine.intersectsBox(villaVolume);
      const showFlight=currentFloor>1 || !!intent?.crossing || front && !(north && z<-5.86);
      if (backWall.visible!==seeWall || roofCover.visible!==showHouse || annexBack.visible!==front ||
          outsideSteps.visible!==showFlight) {
        shadowDirty=hoverDirty=true;
      }
      backWall.visible=seeWall;
      annexBack.visible=musicBack.visible=loftBack.visible=front;
      roofCover.visible=showHouse;
      facade.visible=showHouse || currentFloor===3;
      arcade.visible=showHouse || currentFloor>1;
      // The top landing would cover the sofa when looking back from the north.
      outsideSteps.visible=showFlight;
    }
    const houseView=()=>['villa','furnishing','parents'].includes(canvas.dataset.view);
    function setFloor(level,entry) {
      if (disposed || !Number.isInteger(level) || level<1 || level>3) return false;
      if (level===currentFloor) {
        if(houseView()){
          delete canvas.dataset.view;
          districtView=true;tilt=0;frameCamera();
        }
        return true;
      }
      stopTrip();
      if(houseView()){districtView=true;tilt=0;}
      delete canvas.dataset.view;
      stopGesture();
      route=[]; intent=arrived=mount=dismount=groundNearby=null;
      weight=gait=spriteSpeed=characterWeight=0; settle=dropPhase=1;
      destination.visible=hover.visible=false;
      currentFloor=level;
      town?.campus?.setUpper(false);
      spots.downstairs=floorExits[level] || floorExits[2];
      musicRoom.visible=level===2;
      loft.visible=level===3;
      upMarker.visible=level===1;
      insideSteps.visible=level!==1;
      outsideSteps.userData.place=stairFoot.userData.place=level===1?'stairs':'downstairs';
      insideSteps.userData.place=level===2?'attic':'downstairs';
      const landing=entry||homes?.active?.landing[level]||(level===1?spots.stairs.stand:level===2?[-6.93,-7.49]:[-2.32,-7.62]);
      const [x,z]=navigation?navigation.nearby(landing,level):landing;
      girl.position.set(x,floorAt(x,z,level),z);
      figure.position.set(0,0,0); figure.rotation.set(0,facing=level===1?1.35:0,0);
      spritePosition.copy(girl.position);
      canvas.dataset.floor=String(level);
      canvas.dataset.motion='idle'; canvas.dataset.target=''; stampPosition();
      delete canvas.dataset.hover;
      shadowDirty=hoverDirty=projectionDirty=true;
      frameCamera();
      sampleSprite(0,0,0);
      return true;
    }
    function showEquipment() {
      for (const [item,prop] of Object.entries(equipment)) prop.visible=item===held && !gesture && !activity;
      const lifted=gesture==='pickup' && gestureTime/gestureDuration>=.47;
      standingCan.visible=held!=='can' && gesture!=='water' && !lifted;
    }
    function stopGesture() {
      stopThing();
      if (activity) {
        suds.position.y=.68;
        page.rotation.z=0;
        engine.position.set(.97,.67,0); engine.rotation.y=0;
        skippingStone.position.set(-.64,.081,.20);
        notes.visible=lensStar.visible=false;
        scopeTube.rotation.z=-1.10;
        washLine.rotation.x=0;
        fallingFruit.position.y=1.71;
        bucket.position.y=.56; wellRope.scale.y=1;
        activity=null; shadowDirty=true;
      }
      if (props[gesture]) props[gesture].visible=false;
      gesture=null; gestureTime=0; delete canvas.dataset.pose;
      showEquipment();
    }
    function begin(id,end,path=findPath(feet(),end,currentFloor),tile=null) {
      if (disposed) return false;
      if (!path) return false;
      trip?.cancel();
      if(canvas.dataset.view==='campus'||canvas.dataset.view==='north'||houseView()||
         (villa&&zoom===1&&['frontDoor','parentsDoor','mom','dad'].includes(id))){
        delete canvas.dataset.view;
        districtView=true;
        frameCamera();
      }
      if (intent?.crossing) {
        const [x,z]=feet();
        girl.position.set(x,floorAt(x,z,currentFloor),z);
      }
      stopGesture();
      dismount=mount && weight===1 ? mount : null;
      arrived=null; intent={id,tile}; route=path;
      if (id) {
        const spot=spots[id];
        facing=spot.seat?.yaw??spot.bed?.yaw??(spot.sides?Math.atan2(spot.anchor[0]-end[0],spot.anchor[2]-end[1]):spot.yaw??figure.rotation.y);
      }
      const marker=tile===null?end:tiles[tile];
      destination.position.set(marker[0],floorAt(...marker,currentFloor)+.075,marker[1]);
      destination.visible=true;
      canvas.dataset.motion='walking'; canvas.dataset.target=id || 'ground';
      shadowDirty=true;
      onStart?.(id);
      return true;
    }
    function approachCat(cat) {
      const {x,z}=cat.root.position, center=[x,z], start=feet();
      const inbound=findPath(start,center);
      if (!inbound) return false;
      // Stop on the incoming side so the hand needn't reach through a wall.
      const from=inbound.at(-2) || start;
      const angle=Math.atan2(from[0]-x,from[1]-z);
      const other=(cat===ginger?tux:ginger).root.position;
      for (const offset of [0,pi/4,-pi/4,pi/2,-pi/2,3*pi/4,-3*pi/4,pi]) {
        const yaw=angle+offset, end=[x+.59*Math.sin(yaw),z+.59*Math.cos(yaw)];
        if (!walkable(end) || !clearLine(center,end) || Math.hypot(end[0]-other.x,end[1]-other.z)<.48) continue;
        let path;
        if (offset===0 && distance(from,center)>=.59) {
          inbound[inbound.length-1]=end;
          path=inbound;
        } else path=findPath(start,end);
        if (!path) continue;
        cat.spot.stand=end;
        cat.spot.yaw=yaw+pi;
        cat.path=[];
        cat.wait=1.7+random()*2;
        return begin(cat.id,end,path);
      }
      return false;
    }
    function nearestTile(point) {
      let best=0;
      for(let i=1;i<tiles.length;i++) if(distance(point,tiles[i])<distance(point,tiles[best])) best=i;
      return best;
    }
    function approachTile(requested) {
      const start=feet(), near=nearestTile(start);
      const tile=Number.isInteger(requested) && tiles[requested]?requested:
        distance(start,tiles[near])<.25?(near+1)%tiles.length:0;
      if (intent?.id==='hopscotch' && intent.tile===tile) return true;
      const end=tiles[tile], path=findPath(start,end);
      if (!path) return false;
      // Walk only as far as takeoff. The last short segment is a single hop
      // along the same collision-free route, ending on the selected square.
      const from=path.at(-2)||start, len=distance(from,end);
      const hop=len<1.12?len:.80;
      const takeoff=len>0?[end[0]+(from[0]-end[0])*hop/len,end[1]+(from[1]-end[1])*hop/len]:end;
      path[path.length-1]=takeoff;
      const started=begin('hopscotch',takeoff,path,tile);
      if (started && !mount && path.length===1 && distance(start,takeoff)<.001) {
        route=[];spriteSpeed=0;finish();
      }
      return started;
    }
    function approach(id,tile) {
      id=canonical(id);
      if (!id || disposed) return false;
      if(canApproach&&!canApproach(id))return true;
      trip?.cancel();
      if (spots[id].to && intent?.id===id) return true;
      if (intent?.steps&&spots[id].to) return false;
      if (spots[id].to===currentFloor) return true;
      setFloor(spots[id].floor || 1);
      // Switch at the school landing, then walk along the gallery. The
      // villa keeps its own staircase and separate upper-floor graphs.
      if(town?.campus && town.campus.upstairs!==!!spots[id].upper)
        goDistrict(spots[id].upper?'artRoom':'locker');
      if (activity?.id===id) {
        if(['piano','telescope','orchard','laundry','well'].includes(id))onArrive?.(id);
        return true;
      }
      if (id==='ball' && ballFlight && !intent) return true;
      if (spots[id]?.thing&&intent?.id===id)return true;
      if (id==='hopscotch') return approachTile(tile);
      if (Object.hasOwn(activitySeconds,id)) {
        if (intent?.id===id) return true;
        if (arrived===id) { const played=playActivity(id);if(played)onArrive?.(id);return played; }
      }
      if (arrived===id && mount) {
        // Step clear when the child taps her seat or her cat a second time.
        const stand=spots[id].stand;
        const anchor=spots[id].anchor;
        const dx=stand[0]-anchor[0], dz=stand[1]-anchor[2], len=Math.hypot(dx,dz);
        const away=[stand[0]+.40*dx/len,stand[1]+.40*dz/len];
        const catCenter=spots[id].center;
        if (catCenter && !clearLine(away,[catCenter.x,catCenter.z])) return begin(null,stand);
        return begin(null,walkableOn(away,currentFloor) && clearLine(stand,away,currentFloor)?away:stand);
      }
      if (id==='ginger' || id==='tux') return approachCat(id==='ginger'?ginger:tux);
      if (town?.residents.has(id)) return town.approach(id);
      const spot=spots[id];
      if (!spot.sides) return begin(id,spot.stand);
      const start=feet();
      let shortest=null, best=Infinity;
      for (const end of [spot.stand,...spot.sides]) {
        const path=findPath(start,end,currentFloor);
        if (!path) continue;
        const length=path.reduce((sum,p,i)=>sum+distance(i?path[i-1]:start,p),0);
        if (length<best) { best=length; shortest=path; }
      }
      return shortest?begin(id,shortest[shortest.length-1],shortest):false;
    }
    function focus(id) {
      const place=canonical(id);
      if (!place || arrived===place || intent?.id===place) return;
      approach(place);
    }
    let groundNearby=null;
    function nearGround() {
      const pos=feet();
      let closest=null, limit=1.05;
      for (const [id,spot] of Object.entries(spots)) {
        if ((spot.floor || 1)!==currentFloor) continue;
        const nearest=spot.center?[spot.center.x,spot.center.z]:spot.stand;
        for (const stand of [nearest,...(spot.sides || [])]) {
          const d=distance(pos,stand);
          if (d<limit && clearLine(pos,stand,currentFloor)) { closest=id; limit=d; }
        }
      }
      return closest;
    }
    const isSeat=id=>id==='chair'||!!spots[id]?.seat;
    const isBed=id=>id==='bedroom'||!!spots[id]?.bed||id==='sofa'&&!isSeat(id);
    const restMotion=id=>isSeat(id)?'sitting':isBed(id)?'lying':id==='ginger'||id==='tux'?'petting':null;
    function finish() {
      const {id,tile}=intent;
      if(trip?.approaching){
        intent=null;destination.visible=false;
        characterWeight=gait=walkSpeed=0;
        homePose?.release(true);
        steps?.reset();
        trip.mount();
        return;
      }
      if (spots[id]?.to){
        const dest=spots[id].to;
        const heading=figure.rotation.y;
        setFloor(dest,spots[id].flight?otherLanding(dest):null);
        if(homes?.active)figure.rotation.y=facing=heading;
      }
      arrived=id; intent=null; destination.visible=false;
      canvas.dataset.motion=restMotion(id) || 'idle';
      canvas.dataset.target=id || 'ground';
      shadowDirty=true;
      if (Object.hasOwn(activitySeconds,id)) playActivity(id,undefined,tile);
      if(spots[id]?.gate){
        trip.clear();
        if(zoom<2){
          districtView=true;angle=wantedAngle=.12;tilt=0;frameCamera();
        }
      }
      if(spots[id]?.doll)cuddle(id);
      if (id) onArrive?.(id);
      else if (onNear) onNear(groundNearby=nearGround());
    }
    const gestures={
      sow:[.74,.22,.80,-.13,.17], water:[.30,.04,1.30,.16,.32],
      harvest:[.75,.24,.97,.78,.11], buy:[.06,0,1.50,.47,.31],
      collect:[.55,.22,.72,.80,.23], prep:[.32,.04,1.12,.69,.06], wash:[.28,.025,.94,.91,.08],
      serve:[.11,0,1.19,1.14,.13], table:[.21,0,1.15,.93,.09]
    };
    const actionClips={sow:'Sow',water:'Water',harvest:'Harvest',buy:'Buy',collect:'Collect',prep:'Stir',wash:'Wash',serve:'Serve',table:'SetTable'};
    function cancelPose(action) {
      if(gesture===action || activity?.id===action)stopGesture();
    }
    function playActivity(id,duration,tile) {
      if (disposed || intent || mount || activity || !Object.hasOwn(activitySeconds,id)) return false;
      if (id!==arrived && id!==nearGround()) return false;
      stopGesture();
      activity={id,time:0,duration:Number.isFinite(duration) && duration>0?duration:activitySeconds[id],
        startX:girl.position.x,startZ:girl.position.z};
      if (id==='ball') ballFlight={time:0,duration:activity.duration};
      facing=spots[id].yaw;
      if (id==='hopscotch') {
        const end=tiles[tile]||tiles[nearestTile(feet())];
        activity.end=end;
        const dx=end[0]-activity.startX,dz=end[1]-activity.startZ;
        if (Math.hypot(dx,dz)>.01) facing=Math.atan2(dx,dz);
      }
      showEquipment();
      canvas.dataset.pose=id; shadowDirty=true;
      return true;
    }
    // Each tap of a numbered square has exactly one takeoff and landing.
    function sampleActivity(dt,still) {
      const a=activity;
      a.time+=dt;
      const t=Math.min(1,a.time/a.duration);
      const lift=still?1:Math.sin(pi*t);
      let jump=0;
      switch (a.id) {
        case 'piano':
          notes.visible=true;
          notes.position.y=1.83+.53*lift;
          break;
        case 'telescope':
          scopeTube.rotation.z=-1.10+.31*lift;
          lensStar.visible=lift>.48;
          break;
        case 'orchard':
          fallingFruit.position.y=1.71-.99*lift*lift;
          break;
        case 'laundry':
          washLine.rotation.x=still?0:.31*Math.sin(2*tau*t)*lift;
          break;
        case 'well':
          bucket.position.y=.56+.57*lift;
          wellRope.scale.y=1-.57*lift/.70;
          break;
        case 'bath':
          suds.position.y=.68+.36*lift;
          break;
        case 'study':
          page.rotation.z=(pi-.18)*lift;
          break;
        case 'toys': {
          const angle=still?pi:tau*t;
          engine.position.x=.97*Math.cos(angle);
          engine.position.z=.485*Math.sin(angle);
          engine.rotation.y=Math.atan2(-2*Math.sin(angle),Math.cos(angle));
          break;
        }
        case 'hopscotch': {
          const progress=still?1:t*t*(3-2*t);
          girl.position.x=T.MathUtils.lerp(a.startX,a.end[0],progress);
          girl.position.z=T.MathUtils.lerp(a.startZ,a.end[1],progress);
          jump=still?0:.25*Math.sin(pi*t);
          figure.rotation.y=approachAngle(figure.rotation.y,facing,1-Math.exp(-dt*18));
          break;
        }
      }
      if (t===1) stopGesture();
      return jump;
    }
    function rollBall(dt) {
      if (!ballFlight) return;
      ballFlight.time+=dt;
      const t=T.MathUtils.clamp((ballFlight.time/ballFlight.duration-.12)/.88,0,1);
      const outward=t<.47, leg=outward?t/.47:(t-.47)/.53;
      // A quick kick into the net, then a slower roll back to the child.
      const travel=reduced()?(t>0&&t<1?1:0):(outward?1-(1-leg)**2:(1-leg)**2);
      ball.position.z=ballRest.z+(goalZ+.16-ballRest.z)*travel;
      ball.position.y=ballRest.y+(reduced()?0:(outward?.30:.10)*Math.sin(pi*leg));
      ball.rotation.x=(ball.position.z-ballRest.z)/.225;
      spots.ball.anchor[1]=pitch.position.y+ball.position.y;
      spots.ball.anchor[2]=pitch.position.z+ball.position.z;
      if (t===1) ballFlight=null;
    }
    function pose(action,duration) {
      if (Object.hasOwn(activitySeconds,action)) return playActivity(action,duration);
      const pickup=variant2D && action==='pickup' && arrived==='can' && held!=='can';
      if (disposed || intent || !pickup && !Object.hasOwn(props,action)) return false;
      stopGesture(); gesture=action; gestureTime=0;
      gestureDuration=duration>0?duration:1.25;
      showEquipment();
      if (props[action]) props[action].visible=true;
      canvas.dataset.pose=action; shadowDirty=true;
      return true;
    }
    // House props have independent pivots. Animate the original object and
    // restore its transform before changing rooms or saving an arrangement.
    // One reusable set of small props. The book sits in front of the
    // reader. Bubbles and falling water stay anchored to the target.
    function houseEffects(){
      const root=piece(world);
      root.visible=false;
      const book=piece(root),leaf=piece(book);
      box(book,0,-.048,0,.81,.084,.53,'#428b78',.022);
      for(const sign of [-1,1]){
        box(book,.19*sign,.011,0,.363,.069,.505,'#ffefc6',.013);
        for(let j=0;j<4;j++)box(book,.19*sign,.05,j*.083-.145,.26,.012,.019,'#bc8353');
      }
      box(leaf,.183,.063,0,.36,.016,.502,'#fff9de');
      flower(leaf,.183,.071,.014,.091,'#e56655');
      const waves=Array.from({length:10},(_,i)=>{
        const node=piece(root);
        oval(node,0,0,0,.082,.085,.082,i%3?'#82cdf4':'#bceeee');
        oval(node,.028,.041,.052,.024,.022,.021,'#ffffff');
        return node;
      });
      const crumbs=Array.from({length:7},()=>{
        const node=piece(root);oval(node,0,0,0,.045,.045,.045,'#c98b42');return node;
      });
      const gears=Array.from({length:2},(_,i)=>{
        const gear=piece(root);
        for(let j=0;j<5;j++)box(gear,0,0,0,.46,.094,.056,i?'#db7836':'#e4ad2d',.015).rotation.z=j*pi/5;
        cyl(gear,0,0,.04,.16,.16,.06,i?'#a64631':'#c67c27',14).rotation.x=pi/2;
        oval(gear,0,.102,.077,.026,.026,.017,'#fff8de');
        return gear;
      });
      bake(root);
      return (info,t)=>{
        const {kind,x,y,z,yaw}=info,read=kind==='read',cog=kind==='gear';
        const pour=['plant','herbs','barrel','jug'].includes(kind),fish=kind==='fish'||kind==='seed';
        root.visible=t>0&&t<1&&(read||pour||fish||cog||['sink','washer','fruit','toilet'].includes(kind));
        if(!root.visible)return;
        root.position.set(x,y,z);root.rotation.y=yaw;
        book.visible=read;
        if(read){
          root.rotation.y=facing;
          root.position.copy(girl.position);
          book.position.set(0,1.06,.53);book.rotation.x=-.48;
          leaf.rotation.z=pi*T.MathUtils.smoothstep(t,.15,.85);
          book.scale.setScalar(Math.min(1,t*5,(1-t)*5));
        }
        for(const [i,gear] of gears.entries()){
          gear.visible=cog;
          gear.position.set(i?.21:-.21,.32,.35);
          gear.rotation.z=(i?-1:1)*t*tau+i*.31;
        }
        for(const [i,m] of (fish?crumbs:waves).entries()){
          const u=(t*1.62+i*.37)%1,a=i*2.4;
          const size=Math.min(1,t*4,(1-t)*4)*Math.sin(pi*u);
          m.scale.set(size,pour?1.73*size:size,size);
          m.position.set(Math.sin(a)*(.13+.33*u),fish||pour?.79-u*.93:.11+u*.62,.13+Math.cos(a)*.16);
        }
        waves.forEach(m=>m.visible=!fish&&!cog&&!read);
        crumbs.forEach(m=>m.visible=fish);
      };
    }
    let using=null,renderEffects=null;
    function stopThing(){
      if(!using)return;
      const {node,origin,yaw}=using;
      node.position.copy(origin);node.rotation.y=yaw;
      renderEffects?.(using.info,0);
      using=null;delete canvas.dataset.homeAction;
    }
    function useThing(id){
      const info=spots[id]?.thing;
      if(!info||arrived!==id)return;
      stopThing();
      const {kind,node}=info;
      const clip=HomeActions.clips[kind]||'table';
      pose(clip,1.45);
      renderEffects??=houseEffects();
      using={info,kind,node,origin:node.position.clone(),yaw:node.rotation.y,age:0};
      canvas.dataset.homeAction=kind;
    }
    function animateThing(dt){
      if(!using)return;
      using.age+=dt;
      const {node,kind,origin,yaw,age}=using;
      const phase=Math.min(1,age/1.65);
      if(!reduced()){
        renderEffects(using.info,phase);
        if(kind==='orbit'||kind==='trinket')node.rotation.y=yaw+tau*phase*phase*(3-2*phase);
        if(kind==='rocket')node.position.y=origin.y+.72*Math.sin(phase*pi)**2;
        if(kind==='washer')node.position.x=origin.x+.023*Math.sin(phase*tau*13)*Math.sin(phase*pi);
        if(kind==='jug')node.position.y=origin.y+.49*Math.sin(phase*pi);
      }
      if(phase===1)stopThing();
    }
    function approachAngle(current,target,blend) {
      return current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*blend;
    }
    // Graph 0 is for pets. Even with the roof lifted the facade is solid
    // except for the front door. Use the envelope of the exterior and cutaway,
    // including the clock turret, instead of the old east-side shortcut.
    const petFloor=villa?0:1;
    function resetCatPaths(){
      floorBounds[0]=yardBounds;
      const walls=[
        [-12.50,-11.26,-.16,-9.65],[-12.50,-10.17,-11.59,3.22],
        [-1.17,-10.17,-.16,3.22],
        [-12.50,2.33,-6.50,3.28],[-6.18,2.33,-.16,3.28]
      ];
      if(homes.active){
        // The recessed interior and the street facade have different depths.
        // Keep a walkable porch between the two doorways.
        const sill=homes.active.key==='mint'?.77:-.18;
        walls.push([-12.50,sill,-6.806,2.42],[-5.751,sill,-.16,2.42]);
      }
      if(homes.active?.key==='peach')walls.push([-11.76,2.89,-7.68,4.87]);
      floorBlocks[0]=floorBlocks[1].map(([l,b,r,f])=>[l-.087,b-.087,r+.087,f+.087]).concat(walls);
      graphs[0]=null;
      for(const [i,cat] of houseCats.entries()){
        cat.path=[];cat.detours=0;
        const {x,z}=cat.root.position,rest=[mat[0]+(i?-.41:.49),mat[2]];
        // An edit can put a wall or a new cupboard over a resting cat.
        if(!walkableOn([x,z],0)||!findPath([x,z],rest,0)){
          cat.root.position.set(rest[0],mat[1]+.028,rest[1]);
          cat.spot.stand=rest.slice();
        }
        const room=!homes.active?(i?[-7.57,1.934]:[-7.883,1.765]):
          (i?[-6.05,-1.318]:[-6.23,-1.526]);
        const stop=navigation.nearby(room,0);
        cat.stops=i?[[.62,3.66],[2.19,.54],stop,[-6.34,2.02],rest]:
          [[.491,2.818],[3.91,.33],[-6.33,1.91],stop,rest];
        cat.nextStop%=cat.stops.length;
      }
    }
    // The shared graph contains furniture. If a person or cat occupies the next
    // segment, try the two sides of that body before giving up the outing.
    function passAround(cat,actor,clearance) {
      const start=[cat.root.position.x,cat.root.position.z], center=[actor.x,actor.z];
      const rejoin=cat.path.findIndex(point=>distance(point,center)>clearance);
      if (rejoin<0) return false;
      const end=cat.path[rejoin], corners=[];
      for (const dx of [-1,1]) for (const dz of [-1,1]) {
        const point=[actor.x+dx*(clearance+.04),actor.z+dz*(clearance+.04)];
        if (walkableOn(point,petFloor)) corners.push(point);
      }
      function passes(a,b) {
        const dx=b[0]-a[0], dz=b[1]-a[1];
        const t=Math.max(0,Math.min(1,((actor.x-a[0])*dx+(actor.z-a[1])*dz)/(dx*dx+dz*dz || 1)));
        return Math.hypot(a[0]+dx*t-actor.x,a[1]+dz*t-actor.z)>=clearance && clearLine(a,b,petFloor);
      }
      let best=null, length=Infinity;
      for (const a of corners) {
        if (!passes(start,a)) continue;
        for (const b of corners) {
          const cost=distance(start,a)+distance(a,b)+distance(b,end);
          if (cost>=length || !passes(b,end) || (a!==b && !passes(a,b))) continue;
          best=a===b?[a]:[a,b]; length=cost;
        }
      }
      if (best) cat.path.splice(0,rejoin,...best);
      return !!best;
    }
    function roamCat(cat,dt) {
      const pos=cat.root.position;
      if (!cat.path.length) {
        cat.wait-=dt;
        if (cat.wait>0) return 0;
        const [x,z]=cat.stops[cat.nextStop];
        cat.nextStop=(cat.nextStop+1)%cat.stops.length;
        const end=[x+(random()-.5)*.22,z+(random()-.5)*.22];
        const start=[pos.x,pos.z];
        cat.path=findPath(start,end,petFloor)||findPath(start,[x,z],petFloor)||[];
        cat.detours=0;
        cat.wait=2.5+random()*(cat===ginger?4:7);
        if (!cat.path.length) return 0;
      }
      const [x,z]=cat.path[0], dx=x-pos.x, dz=z-pos.z, length=Math.hypot(dx,dz);
      if (length<.0001) { cat.path.shift(); return 0; }
      const yaw=Math.atan2(dx,dz);
      cat.root.rotation.y=approachAngle(cat.root.rotation.y,yaw,1-Math.exp(-dt*8));
      const alignment=Math.max(0,Math.cos(yaw-cat.root.rotation.y));
      const step=Math.min(length,cat.speed*dt*alignment*(.55+.45*cat.gait));
      const nextX=pos.x+dx/length*step, nextZ=pos.z+dz/length*step;
      if(villa&&!clearLine([pos.x,pos.z],[nextX,nextZ],petFloor)){
        cat.path=[];cat.wait=.25;return 0;
      }
      // Bound local detours when two moving bodies meet in a narrow passage.
      const other=(cat===ginger?tux:ginger).root.position;
      for (const actor of currentFloor===1?[other,girl.position]:[other]) {
        const clearance=actor===other?.58:.39;
        const gap=Math.hypot(nextX-actor.x,nextZ-actor.z);
        if (gap<clearance && gap<Math.hypot(pos.x-actor.x,pos.z-actor.z)) {
          if (cat.detours>=2 || !passAround(cat,actor,clearance)) cat.path=[];
          else cat.detours++;
          return 0;
        }
      }
      pos.x=nextX; pos.z=nextZ;
      const onRug=Math.abs(pos.x-mat[0])<.72&&Math.abs(pos.z-mat[2])<.39;
      pos.y=onRug?mat[1]+.028:floorAt(nextX,nextZ);

      cat.spot.stand[0]=nextX; cat.spot.stand[1]=nextZ;
      if (step===length) cat.path.shift();
      return step;
    }
    const catHead=V(0,0,0);
    let catHintsDirty=false, nextCatHint=0;
    function animateCats(dt,time,still,pet,pulse) {
      for (const cat of houseCats) {
        const engaged=intent?.id===cat.id || mount===cat.id;
        const step=still || engaged?0:roamCat(cat,dt);
        cat.gait=still?0:cat.gait+((step>.0001?1:0)-cat.gait)*(1-Math.exp(-dt*12));
        cat.phase=(cat.phase+step*tau/.55)%tau;
        if(villa){
          const {x,z}=cat.root.position;
          cat.root.visible=currentFloor===1||x<-12.05||x>-.61||z>=2.649;
        }
        const {gait,phase,root,body}=cat;
        if (engaged && Math.hypot(girl.position.x-root.position.x,girl.position.z-root.position.z)<1.3) {
          const towardHand=cat.spot.yaw-pi;
          root.rotation.y=still?towardHand:approachAngle(root.rotation.y,towardHand,1-Math.exp(-dt*7));
        }
        for (let i=0;i<cat.paws.length;i++) {
          const beat=phase+i*pi;
          cat.paws[i].position.set(0,.047*gait*Math.max(0,Math.cos(beat)),.098*gait*Math.sin(beat));
        }
        body.rotation.x=.16*gait;
        body.rotation.z=mount===cat.id?.095*(.5+pulse)*pet:.022*gait*Math.sin(phase);
        body.position.y=gait*(-.06+.014*Math.cos(phase*2));
        cat.tail.rotation.z=still?0:.12*Math.sin(cat===ginger?time*1.7:time*1.21+.8);
        cat.tail.rotation.x=-.18*gait;
        body.localToWorld(catHead.set(0,.68,.113)).toArray(cat.spot.anchor);
        if (step>0) catHintsDirty=true;
      }
      if (catHintsDirty && time>=nextCatHint) {
        catHintsDirty=false; nextCatHint=time+.16;
        if (pointer) hoverDirty=true;
        if (!intent && !arrived && onNear) {
          const near=nearGround();
          if (near!==groundNearby) onNear(groundNearby=near);
          else if (near==='ginger' || near==='tux' || town?.residents.has(near)) projectionDirty=true;
        }
      }
    }
    const gripPoint=new T.Vector3(), foodCenter=new T.Vector3();
    const gripRotation=new T.Quaternion(), foodRotation=new T.Quaternion();
    const spritePosition=V(0,0,0), headPosition=V(0,0,0), canPosition=V(0,0,0);
    const spriteNames={idle:'Idle',walk:'Walk',stop:'Stop',carry:'CarryWalk',stopCan:'Stop',
      carryIdle:'CarryIdle',pick:'PickUpCan',pour:'Water',sit:'SitIdle',lie:'LieIdle',
      pet:'Pet',sow:'Sow',reach:'Reach'};
    function sampleSprite(dt,time,moved) {
      if (!sprite?.ready) return;
      if (canvas.dataset.character!=='sprite') {
        for (const part of [torso,...legs]) part.visible=false;
        for (const item of Object.keys(packetColors)) scene.add(equipment[item]);
        standingCan.traverse(part=>{
          if (part.isMesh) { part.material=canPickMaterial; part.castShadow=false; }
        });
        canvas.dataset.character='sprite';
        shadowDirty=true;
      }
      const scale=figure.scale.x, still=reduced();
      const yaw=figure.rotation.y, direction=[Math.sin(yaw),Math.cos(yaw)];
      const carrying=held==='can';
      const ground=activity?.id==='hopscotch'||dropPhase<1?floorAt(girl.position.x,girl.position.z):girl.position.y;
      standingCan.getWorldPosition(canPosition);
      sprite.placeCan(canPosition,standingCan.visible);
      let clip=carrying?'carryIdle':'idle', phase=0, target=null;
      spritePosition.copy(girl.position);
      if (moved>.00001) {
        settle=0;
        // Distance for a full left/right step cycle, matched to the art's stride.
        const cycle=carrying?1.30:1.50;
        spriteTravel=(spriteTravel+moved/(cycle*scale))%1;
        clip=carrying?'carry':'walk';
        phase=still?.33:spriteTravel;
      } else {
        settle=Math.min(1,settle+dt*5.5);
        if (gesture) {
          clip=gesture==='pickup'?'pick':gesture==='water'?'pour':
            ['sow','collect','harvest'].includes(gesture)?'sow':'reach';
          phase=Math.min(1,gestureTime/gestureDuration);
          if (gesture==='water' && spots[arrived]) {
            const spot=spots[arrived];
            target=[spot.anchor[0]*.60+girl.position.x*.40,.45,spot.anchor[2]*.65+girl.position.z*.35];
          }
        } else if (activity && !still) {
          const t=activity.time/activity.duration;
          clip=activity.id==='hopscotch' || activity.id==='ball'?'walk':'reach';
          phase=t;
        } else if (mount && weight>.50) {
          if (mount==='chair') {
            clip='sit';
            spritePosition.set(chair.position.x+.08,chair.position.y+.43,chair.position.z+.21);
          } else if (mount==='sofa' || mount==='bedroom') {
            clip='lie';
            const seat=mount==='sofa'?sofa:bed;
            spritePosition.set(seat.position.x+.15,seat.position.y+(mount==='sofa'?.93:.97),seat.position.z+.24);
          } else clip='pet';
        } else if (settle<1 && !still) {
          clip=carrying?'stopCan':'stop';
          phase=settle;
        }
      }
      const name=spriteNames[sprite.update({clip,phase,position:spritePosition,ground,
        scale,direction,dt,time,target,reduced:still})];
      if (held && held!=='can') placeSeedPacket(sprite.facing,clip,phase,scale);
      if (name!==characterName) { canvas.dataset.characterMotion=name; characterName=name; }
      if (canvas.dataset.characterFacing!==sprite.facing) canvas.dataset.characterFacing=sprite.facing;
    }
    function sampleCharacter(dt,time,moved,rotationBeforeMount) {
      if(!rigPlayer)return;
      homePose?.release();
      const toy=!held&&!gesture&&!activity&&(!mount||isSeat(mount))?dollMesh:null;
      const outdoors=gear?.selected&&!trip.riding&&!mount&&!activity&&!gesture&&!climate.sheltered(girl.position.x,girl.position.z);
      const withUmbrella=outdoors&&gear.selected==='umbrella'&&!held&&!toy&&!cleanup?.carried.visible;
      let name='Idle',phase=0,blend=1;
      if(gesture){
        name=actionClips[gesture];phase=gestureTime/gestureDuration;
      }else if(activity && !reduced()){
        const id=activity.id,t=activity.time/activity.duration;
        name=id==='hopscotch'||id==='ball'?'Walk':id==='bath'?'Wash':'SetTable';
        phase=t;
      }else if(mount){
        const leaving=!!dismount&&!!intent;
        if(isSeat(mount)){
          name=leaving?'StandUp':weight<1?'SitDown':'SitIdle';
        }else if(isBed(mount)){
          name=leaving?'GetUp':weight<1?'LieDown':'LieIdle';
        }else name='Pet';
        phase=leaving?1-weight:weight<1?weight:(time*.32)%1;
        if(name==='Pet'){
          phase=weight<1?.29*weight:reduced()?.29:.29+.44*(.5-.5*Math.cos(time*3.2));
        }
        figure.rotation.x=0;
        if(variantC && !spots[mount]?.seat && !spots[mount]?.bed && (isSeat(mount)||isBed(mount))){
          figure.rotation.y=mountHeading;
        }else if(isBed(mount)&&!spots[mount].bed){
          const reclineHeading=mount==='bedroom'?0:pi/2;
          figure.rotation.y=approachAngle(rotationBeforeMount,reclineHeading,Math.min(1,weight*1.75));
        }
      }else if(moved>0.00001||characterWeight>.025){
        name=held||withUmbrella?'CarryWalk':'Walk';
        walkPhase=(walkPhase+moved/(figure.scale.x*(held?.90:1.0)))%1;
        phase=reduced()?0:walkPhase;
        blend=characterWeight;
      }else if(held||withUmbrella){
        name='CarryIdle';phase=reduced()?0:(time*.32)%1;
      }
      if((name==='Walk'||name==='CarryWalk')&&!reduced())figure.position.y=0;
      carryBasket.visible=(!schoolTown||!!held)&&!(mount||['serve','table','wash','prep'].includes(gesture));
      rigPlayer.sample(name,phase,reduced()?0:(time*.35)%1,blend);
      const striding=steps&&!reduced()&&!activity&&(name==='Walk'||name==='CarryWalk');
      const action=striding&&!held&&!toy&&!withUmbrella?trip.action:'auto';
      let joy=striding ? .45+.14*Math.sin(3*time) : .14;
      if(action==='wave'||action==='skip')joy=.89;
      if(action==='plane')joy=.72;
      expression?.(time,['Pet','Harvest','Hello'].includes(name)?.66:joy,name==='LieIdle'?1:0);
      if(backpack)backpack.visible=window.XiaomanCharacter.design?.bag!==null&&!isSeat(mount)&&!isBed(mount);
      if(gesture==='serve'||gesture==='table'){
        const plate=props[gesture];
        figure.getWorldQuaternion(foodRotation);
        rightGrip.getWorldQuaternion(gripRotation);
        plate.quaternion.copy(gripRotation.invert().multiply(foodRotation));
        plate.position.set(0,0,0);
        if(gesture==='serve'){
          rightGrip.getWorldPosition(foodCenter);
          leftGrip.getWorldPosition(gripPoint);
          foodCenter.lerp(gripPoint,.5);
          plate.position.copy(rightGrip.worldToLocal(foodCenter));
        }
      }
      if(striding){
        steps.sample({moved,dt,time,run:trip.running,held:held||!!toy||withUmbrella,weight:blend,scale:figure.scale.x,style:trip.style,action});
        if(trip.running)name='Run';
        else if(action==='skip')name='Skip';
        else if(action==='wave')name='WaveWalk';
        else if(action==='plane')name='Plane';
      }else steps?.reset();
      homePose?.hug(toy,time,reduced());
      gear?.update(outdoors,withUmbrella);
      if(steps)window.XiaomanCharacter.tick(character,time,dt,
        isSeat(mount)?'seat':!striding?'idle':trip.running?'run':action==='auto'?'walk':action);
      // Keep the knot in the moving hand and the weight hanging down.
      if(cleanup?.carried.visible){
        leftGrip.getWorldPosition(gripPoint);
        figure.worldToLocal(gripPoint);
        cleanup.carried.position.copy(gripPoint);
        cleanup.carried.position.y-=.521;
        cleanup.carried.position.x+=Math.sign(gripPoint.x)*.041;
      }
      if(characterName!==name){canvas.dataset.characterMotion=name;characterName=name;}
    }
    function otherLanding(dest){
      return dest>currentFloor ? floorExits[dest].stand : spots[dest===1?'stairs':'attic'].stand;
    }
    function climbFlight(dt,spot){
      if(!intent.steps){
        const [x,z]=spot.stand,[u,v]=otherLanding(spot.to);
        canvas.dataset.traversal=currentFloor+'-'+spot.to;
        intent.steps=[[x,floorY[currentFloor],z],...spot.flight,[u,floorY[spot.to],v]];
        destination.visible=false;
      }
      const t=intent.crossing=Math.min(1,(intent.crossing||0)+dt/((intent.steps.length-1)*.202));
      const [x,y,z]=window.VillaStairs.sample(intent.steps,t);
      const [a,,b]=window.VillaStairs.sample(intent.steps,Math.min(1,t+.023));
      const dx=x-girl.position.x,dz=z-girl.position.z;
      const heading=t===1?Math.atan2(dx,dz):Math.atan2(a-x,b-z);
      figure.rotation.y=approachAngle(figure.rotation.y,heading,1-Math.exp(-dt*19));
      const moved=Math.hypot(dx,y-girl.position.y,dz);
      girl.position.set(x,y,z);
      return moved;
    }
    function crossStairs(dt) {
      const spot=spots[intent.id], upFlight=spot.to>currentFloor;
      const inner=upFlight?spot.to===3:currentFloor===3;
      const base=(inner?insideSteps:outsideSteps).position, dir=inner?1:-1;
      const top=floorY[inner?3:2], [x,z]=spot.stand;
      const t=intent.crossing=Math.min(1,(intent.crossing || 0)+dt/1.55);
      const entry=Math.min(1,t/.26), run=(t-.26)/.74;
      // The attic exit continues out of sight below the hatch.
      const progress=upFlight?Math.max(0,run):1-Math.max(0,run)*(inner?.48:1);
      const nextX=T.MathUtils.lerp(x,base.x+dir*2.64*progress,entry);
      const nextZ=T.MathUtils.lerp(z,base.z,entry);
      const dx=nextX-girl.position.x, dz=nextZ-girl.position.z;
      const climb=progress*12;
      const height=(Math.floor(climb)+T.MathUtils.smoothstep(climb%1,0,.68))/12;
      girl.position.set(nextX,T.MathUtils.lerp(base.y,top,height),nextZ);
      if (dx || dz) figure.rotation.y=approachAngle(figure.rotation.y,Math.atan2(dx,dz),1-Math.exp(-dt*16));
      return Math.hypot(dx,dz);
    }
    // Walking or riding through a doorway uses the same arrival as tapping
    // its facade. Only trigger inbound movement so leaving never reopens it.
    function enterGate(previousZ){
      const {x,z}=girl.position;
      if(!northBounds||z>=previousZ||z>northBounds[3])return false;
      for(const id of ['mallGate','parkGate']){
        const [u,v]=spots[id].stand;
        const threshold=v+(trip.riding?1.18:.47);
        if(Math.abs(x-u)<1.12&&previousZ>threshold&&z<=threshold){
          trip.clear();
          return approach(id);
        }
      }
      return false;
    }
    function walk(dt,time) {
      if(!intent)walkSpeed=0;
      if(trip?.riding){
        const previousZ=girl.position.z;
        trip.drive(dt);
        if(trip.riding&&enterGate(previousZ))return;
        stampPosition();
        school.track?.();
        const still=reduced();
        pasture?.step(dt,time,still);
        town?.step(dt,time,still,null,null);
        animateCats(dt,time,still,null,0);
        return;
      }
      const [mx,mz]=trip?.movement()||[0,0];
      if((mx||mz)&&!intent?.crossing){
        // Direct input uses the same collision segments and dismounts as tap-to-walk.
        const start=feet();
        if(!intent?.manual){
          begin(null,start,[start]);intent.manual=true;
          destination.visible=false;
        }
        let end=null;
        for(const step of [.64,.24,.09,.035]) {
          const point=[start[0]+mx*step,start[1]+mz*step];
          if(walkableOn(point,currentFloor)&&clearLine(start,point,currentFloor)){
            end=point;break;
          }
        }
        route=[end||start];
      }else if(intent?.manual)route=mount?[feet()]:[];

      const still=reduced();
      const oldZ=girl.position.z;
      let moved=0;
      if (mount && intent && route.length) {
        const duration=isSeat(mount)?(rigPlayer?.duration('StandUp')||1.0):
          isBed(mount)?(rigPlayer?.duration('GetUp')||1.6):.55;
        weight=Math.max(0,weight-dt*(rigPlayer&&!still?1/duration:3.8));
        if (weight===0) {mount=null;dismount=null;}
      }
      if (intent && (!mount || !route.length)) {
        let travel=(rigPlayer&&!still?(held?.90/1.20:1.0/(32/30))*figure.scale.x*1.26:3.65)*dt;
        if(trip){
          const speed=held&&!trip.running?Math.min(trip.speed,window.TownLife.paces.fast):trip.speed;
          const maxGroundSpeed=speed*pace*figure.scale.x*(held?.90:1);
          // Ease into a stride and shorten the last step at the goal, not at each corner.
          const remaining=route.reduce((sum,p,i)=>sum+distance(i?route[i-1]:feet(),p),0);
          const acceleration=trip.action==='start'?maxGroundSpeed/.56:trip.running?10:7;
          const desired=Math.min(maxGroundSpeed,Math.sqrt(2*acceleration*remaining));
          const brake=trip.action==='start'&&walkSpeed<=maxGroundSpeed?acceleration:12;
          walkSpeed+=T.MathUtils.clamp(desired-walkSpeed,-brake*dt,acceleration*dt);
          travel=Math.max(.10,walkSpeed)*dt;
        }
        if (sprite && !still) {
          const remaining=route.reduce((sum,p,i)=>sum+distance(i?route[i-1]:feet(),p),0);
          const maxSpeed=(held==='can'?2.15:2.55)*pace, acceleration=9.0;
          spriteSpeed=Math.min(maxSpeed,spriteSpeed+dt*acceleration,Math.sqrt(2*acceleration*remaining));
          travel=Math.max(.10,spriteSpeed)*dt;
        }
        while (route.length && travel>0) {
          const [x,z]=route[0], dx=x-girl.position.x, dz=z-girl.position.z;
          const len=Math.hypot(dx,dz), step=Math.min(travel,len);
          if (len>.00001) {
            const targetYaw=Math.atan2(dx,dz);
            if(trip){
              const turn=approachAngle(figure.rotation.y,targetYaw,1)-figure.rotation.y;
              figure.rotation.y+=T.MathUtils.clamp(turn*(1-Math.exp(-dt*18)),-dt*11,dt*11);
              if(!still&&Math.abs(turn)>1.65){
                walkSpeed=Math.min(walkSpeed,.65);break;
              }
            }else figure.rotation.y=approachAngle(figure.rotation.y,targetYaw,1-Math.exp(-dt*16));
            girl.position.x+=dx/len*step; girl.position.z+=dz/len*step;
          }
          if (len<=travel) { girl.position.x=x; girl.position.z=z; route.shift(); }
          moved+=step; travel-=step;
        }
        if (!route.length) {
          spriteSpeed=0;
          const id=intent.id;
          if (spots[id]?.to && !still) moved+=spots[id].flight?climbFlight(dt,spots[id]):crossStairs(dt);
          else if (id) figure.rotation.y=approachAngle(figure.rotation.y,facing,1-Math.exp(-dt*14));
          if (restMotion(id)) {
            if(variantC && rigPlayer && (isSeat(id)||isBed(id)) && mount!==id) mountHeading=facing;
            mount=id;
            const duration=isSeat(id)?(rigPlayer?.duration('SitDown')||1.2):
              isBed(id)?(rigPlayer?.duration('LieDown')||1.8):.85;
            weight=Math.min(1,weight+dt*(rigPlayer&&!still?1/duration:3.4));
          }
        }
      } else if ((arrived || activity) && activity?.id!=='hopscotch') {
        figure.rotation.y=approachAngle(figure.rotation.y,facing,1-Math.exp(-dt*14));
      }
      stride+=moved*8; gait+=((moved && !still?1:0)-gait)*(1-Math.exp(-dt*16));
      characterWeight+=((moved?1:0)-characterWeight)*(1-Math.exp(-dt*16));
      const rotationBeforeMount=figure.rotation.y;
      const w=weight*weight*(3-2*weight), sit=isSeat(mount)?w:0;
      const inBed=mount==='bedroom', lie=isBed(mount)?w:0;
      const pet=mount==='ginger'||mount==='tux'?w:0;
      const scale=figure.scale.x, breath=still?0:Math.sin(time*2)*.008;
      const jump=activity?sampleActivity(dt,still):0;
      if (!villa && !still && moved>0 && oldZ<=roomBounds[3] && girl.position.z>roomBounds[3]
          && girl.position.x>=roomBounds[0] && girl.position.x<=roomBounds[2]) {
        dropPhase=0;
      }
      dropPhase=still?1:Math.min(1,dropPhase+dt/.32);
      const dropLift=dropPhase<1?.12*Math.sin(pi*dropPhase):0;
      if (!intent?.crossing) girl.position.y=floorAt(girl.position.x,girl.position.z,currentFloor)+jump+dropLift;
      figure.position.set(0,Math.abs(Math.cos(stride))*gait*.037,0);
      figure.rotation.x=-1.40*lie;
      if(homePose&&(spots[mount]?.seat||spots[mount]?.bed)){
        homePose.align(figure,girl.position,spots[mount],weight);
      }else if (sit || lie) {
        const seat=sit?chair:inBed?bed:sofa, blend=sit || lie;
        const x=seat.position.x+(mount==='sofa'?(rigPlayer?.69:.89):0);
        const z=seat.position.z+(inBed?(rigPlayer?.10:.90):lie?.14:.035);
        const height=rigPlayer?(sit?.765:(inBed?.94:.88)+.11)-.76*scale:(sit?.66-.59*scale:(inBed?.94:.88)+.13*scale);
        if(variantC && rigPlayer){
          const extraHeight=sit ? .350*(1-scale) : .885*(1-scale);
          figure.position.set(0,extraHeight*blend,0);
        }else{
          figure.position.set((x-girl.position.x)*blend,height*blend+(variantC?0:.15*Math.sin(pi*blend)),
            (z-girl.position.z)*blend);
        }
        if (lie) figure.rotation.y=approachAngle(spots[mount].yaw,inBed?0:pi/2,lie);
      }
      // Bend at the hips. The selected cat leans into the reaching hand.
      let lean=.58*pet-.10*sit, crouch=.23*pet, reach=0, otherArm=0, spread=0;
      let pulse=still?.6:.5+.5*Math.sin(time*5);
      pasture?.step(dt,time,still);
      if (town?.step(dt,time,still,intent?.id || arrived,arrived)) catHintsDirty=true;
      animateCats(dt,time,still,pet,pulse);
      if (gesture) {
        gestureTime+=dt;
        const phase=Math.min(1,gestureTime/gestureDuration);
        if (gesture==='pickup') showEquipment();
        else {
          const envelope=Math.min(1,phase*8,(1-phase)*8);
          pulse=still?.65:.5-.5*Math.cos(phase*pi*4);
          const [bend,lower,left,right,open]=gestures[gesture];
          lean+=bend*envelope*(.65+.35*pulse); crouch+=lower*envelope;
          reach=left*envelope*(.70+.30*pulse); otherArm=right*envelope;
          spread=open*envelope; props[gesture].rotation.x=.3*pulse;
        }
        if (phase===1) stopGesture();
      }
      torso.rotation.x=lean;
      torso.position.set(0,.70*(1-Math.cos(lean))-crouch+breath,-.70*Math.sin(lean));
      for (let i=0;i<2;i++) {
        const swing=Math.sin(stride+i*pi)*gait;
        legs[i].position.y=.70-crouch;
        legs[i].rotation.x=swing*.43-1.45*sit-.12*lie-crouch*2.4;
        knees[i].rotation.x=1.46*sit+.13*lie+crouch*5;
        arms[i].rotation.x=-swing*.41-.30*sit-.19*lie-(i?(.65+.40*pulse)*pet+otherArm:reach);
        arms[i].rotation.z=(i?1:-1)*(.10*lie+spread);
      }
      if (activity?.id==='ball' && !still) {
        const kick=Math.sin(pi*Math.min(1,activity.time/activity.duration*2));
        legs[1].rotation.x-=.82*kick;
      }
      sampleCharacter(dt,time,moved,rotationBeforeMount);
      sampleSprite(dt,time,moved);
      stampPosition();
      if (zoom===1 && moved>0) revealVilla();
      if(intent&&!intent.id&&!trip?.approaching&&enterGate(oldZ))return;
      if (intent && !route.length && (!mount || weight===1) && (still || !intent.crossing || intent.crossing===1)) finish();
    }

    const plotKeys=bedCenters.map(()=>null);
    let weatherDay=null, pace=1, lastDesign;
    function update(state) {
      if (disposed) return;
      if(gear?.selected&&!state.life?.notebook?.items.includes(gear.selected))gear.select(null);
      if(trip&&state.life?.outfit){
        const outfit=state.life.outfit;
        if(character&&(lastDesign!==outfit.design||canvas.dataset.outfit!==outfit.look)){
          window.XiaomanCharacter.dress(character,outfit.look,outfit.design);
          lastDesign=outfit.design;
          shadowDirty=true;
        }
        trip.setOutfit(outfit);
        canvas.dataset.backpack=outfit.design?.bag===null?'hidden':'worn';
      }
      if(villa?.update(state))shadowDirty=hoverDirty=true;
      refreshHome(state);
      climate?.update(state);
      cleanup?.update(state,homes.active);
      const remaining=state.life?.fruit ?? 2;
      appleSets[0].visible=remaining>0;
      appleSets[1].visible=remaining>1;
      shirts.visible=!state.life?.line || state.life.line==='line'&&!state.life.indoor;
      if(homes?.active)for(const cloth of homes.active.linen)cloth.visible=shirts.visible;
      foldedStack.visible=!shirts.visible&&!state.life?.indoor;
      foldedStack.rotation.y=state.life?.line==='basket'?.11:0;
      updateWater?.(state.life);
      town?.update(state.life,state);
      pasture?.update(state);
      held=state.held ?? null;
      if(held&&carrying)cuddle(null);
      showEquipment();
      const day=state.day, rainy=state.time?state.time.kind==='rain':day%4===3;
      const minutes=state.life?.minute??450;
      const dusk=state.time?state.time.light!=='day':minutes>=1080;
      const evening=state.time?state.time.light==='night':minutes>=1170;
      const period=[day,dusk,evening,state.time?.season,state.time?.kind].join('/');
      pace=state.life && Math.min(state.life.full,state.life.water,state.life.energy)<12?.86:1;
      if (weatherDay!==period) {
        weatherDay=period;
        rain.visible=rainy;
        if (rainy) rainAt(0);
        light.color.setHex(evening?0xc6d6ff:rainy?0xe8f0f2:dusk?0xffe1cc:0xfff9ed);
        light.intensity=evening?1.28:rainy?1.90:1.86;
        sun.color.setHex(evening?0xffcfaa:dusk?0xffb678:rainy?0xe2eae9:0xfff1da);
        sun.intensity=evening?.74:rainy?1.10:1.90;
        if(!evening&&['cloud','fog','snow'].includes(state.time?.kind)){
          sun.intensity=state.time.kind==='cloud'?1.42:.98;
          light.color.setHex(0xe8f5ff);light.intensity=2.05;
        }
        sun.position.x=-16+(day%4)*2.70;
        scene.background.setHex(evening?0x8394b0:dusk?0xf4d5b8:rainy?0xc8d9d8:bg);
        groundMaterial.opacity=rainy?.12:.18;
      }
      figure.scale.setScalar(1+.0375*(state.age-6));
      duck.body.visible=state.animals.duck;
      hen.body.visible=state.animals.hen;
      const chickAge=state.animals.chickAge;
      chick.body.visible=chickAge!==null && chickAge<3;
      grownChick.body.visible=chickAge!==null && chickAge>=3;
      if (chick.body.visible) chick.body.scale.setScalar(.43+Math.max(0,chickAge)*.16);
      for (let i=0;i<bedCenters.length;i++) {
        const plot=state.plots[i], key=plot?plot.kind+'/'+plot.growth+(plot.composted?'/compost':''):'empty';
        if (key!==plotKeys[i]) { growPlants(i,plot,key); plotKeys[i]=key; }
        soilMaterials[i].color.set(rainy || (plot && plot.watered) ? C.wet : C.soil);
      }
      shadowDirty=true;
    }

    // Compact height bounds preserve the silhouette at every angle without
    // framing the tall tree as though it occupied all four corners of the base.
    const cells=new Map(), point=V(0,0,0);
    world.updateMatrixWorld(true);
    if(!rideOnly)world.traverse(o=>{
      if (!o.isMesh) return;
      const attr=o.geometry.attributes.position;
      for (let i=0;i<attr.count;i++) {
        point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
        const key=Math.floor(point.x*2)+','+Math.floor(point.z*2);
        let cell=cells.get(key);
        if (!cell) { cell=new T.Box3(); cells.set(key,cell); }
        cell.expandByPoint(point);
      }
    });
    const outline=[];
    for (const b of cells.values()) {
      for (const x of [b.min.x,b.max.x]) for (const y of [b.min.y,b.max.y]) {
        for (const z of [b.min.z,b.max.z]) outline.push([x,y,z]);
      }
    }
    const target=V(0,0,0);
    const homeAngle=variant2D?.32:.45;
    // Frame horizontal travel at the usual yard eye line, including on steps and during hops.
    const followHeight=.12+.8;
    let width=0,height=0,dpr=0,framedAngle=NaN,angle=homeAngle,wantedAngle=angle;
    let districtView=variant2D,tilt=0,zoom=1,framedTilt=NaN,fitWidth=0,fitHeight=0,midX=0,midY=0,fitHalf=0;
    let framedPlayerX=NaN,framedPlayerZ=NaN,spanH=0;
    let projectionDirty=true;
    function frameCamera() {
      if (!width || !height) return;
      if(editor?.active){editor.updateCamera(width,height);projectionDirty=true;return;}
      const aspect=width/height;
      const climbView=intent?.steps?Math.sin(Math.PI*intent.crossing)**2:0;
      const elevation=(aspect<1?.68:.59)+tilt+climbView*.21;
      const s=Math.sin(angle), c=Math.cos(angle), h=Math.sin(elevation), v=Math.cos(elevation);
      if (angle!==framedAngle || tilt!==framedTilt || width!==fitWidth || height!==fitHeight) {
        let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
        for (const [x,y,z] of outline) {
          const u=c*x-s*z, w=v*y-h*(s*x+c*z);
          left=Math.min(left,u); right=Math.max(right,u);
          bottom=Math.min(bottom,w); top=Math.max(top,w);
        }
        midX=(left+right)*.5; midY=(top+bottom)*.5;
        spanH=top-bottom;
        fitHalf=Math.max((top-bottom)*.5,(right-left)*.5/aspect)*(aspect<1?1.055:1.082);
        fitWidth=width; fitHeight=height; framedTilt=tilt;
      }
      if(districtView){
        const vertical=currentFloor===1?(schoolTown?4.45:5.9):4.25;
        const horizontal=aspect<1?(villa&&currentFloor>1?4.84:schoolTown?3.90:5.3):currentFloor===1?(schoolTown?6.55:8.9):7.4;
        zoom=T.MathUtils.clamp(fitHalf/Math.max(vertical,horizontal/aspect),1.95,16);
      }
      const campus=canvas.dataset.view==='campus',northView=canvas.dataset.view==='north';
      if(northView)zoom=fitHalf/Math.max(10.1,16.4/aspect);
      if(campus)zoom=fitHalf/Math.max(14.95,19.8/aspect);
      const fullHouse=canvas.dataset.view==='villa';
      const furnishingView=canvas.dataset.view==='furnishing';
      const parentView=canvas.dataset.view==='parents';
      if(fullHouse)zoom=fitHalf/Math.max(10.89,9.79/aspect);
      if(parentView)zoom=fitHalf/Math.max(7.23,6.62/aspect);
      // In a purchased home the stairs may be in the opposite wing from
      // the bedroom. Keep the entire floor in the initial portrait view.
      const roomHalf=Math.max(6.19,(aspect>=1?8.58:7.72)/aspect);
      if(villa&&districtView&&currentFloor>1&&(homes.active||currentFloor===2&&aspect>=1))zoom=fitHalf/roomHalf;
      if(furnishingView)zoom=fitHalf/(homes?.active||currentFloor===2?Math.max(6.75,8.36/aspect):Math.max(4.43,6.77/aspect));
      const follow=Math.min(1,(zoom-1)/.9);
      // Reserve the route row and a line for the signs on the panorama.
      // As the player zooms in, return that space to the following camera.
      const inset=northBounds&&aspect>=1&&zoom<1.9&&!canvas.dataset.view?
        (1-follow)*Math.min(124,height*.24):0;
      let halfH=Math.max(fitHalf,spanH*.5*height/(height-inset))/zoom;
      framedPlayerX=girl.position.x; framedPlayerZ=girl.position.z;
      const centerRoom=currentFloor>1&&districtView&&(aspect>=1||!!homes?.active);
      // In portrait, pan only at the edges. This keeps the telescope in
      // view on arrival and the stairs and villa's activities easy to tap.
      const portraitRoom=villa&&currentFloor>1&&districtView&&!centerRoom;
      const lookX=centerRoom?villaX:portraitRoom?T.MathUtils.clamp(framedPlayerX+1.17,-8.14,-4.74):framedPlayerX;
      const lookZ=homes?.active&&centerRoom?-4.11:portraitRoom&&(currentFloor===2||homes?.active)?T.MathUtils.clamp(framedPlayerZ,-7.7,-1):
        centerRoom||portraitRoom?(villa?currentFloor===2?-4.39:-7.72:villaZ):framedPlayerZ;
      const eyeLine=town?.campus?.upstairs?town.campus.height+.8:currentFloor===1?followHeight:floorY[currentFloor]+.8;
      let u=midX+follow*(c*lookX-s*lookZ-midX);
      let w=midY+follow*(v*eyeLine-h*(s*lookX+c*lookZ)-midY)+inset*.72*halfH/height;
      // Ease from the approach into a cutaway of the whole ground floor.
      // A camera centred on the threshold hides the kitchen under the toolbar.
      if(homes?.active&&currentFloor===1&&districtView&&!canvas.dataset.view){
        const edge=Math.min(5.65-Math.abs(framedPlayerX-villaX),framedPlayerZ+10.8);
        const blend=T.MathUtils.smoothstep(edge,0,1.35)*(1-T.MathUtils.smoothstep(framedPlayerZ,.7,3.82));
        const mix=T.MathUtils.lerp;
        u=mix(u,c*villaX+s*3.56,blend);
        w=mix(w,v*1.36-h*(s*villaX-c*3.56),blend);
        halfH=mix(halfH,roomHalf,blend);
      }
      if(campus||northView||fullHouse||parentView||furnishingView){
        const [x,y,z]=northView?[11,5.98,-18.5]:campus?[41,2.6,2.5]:fullHouse?[villaX,3.76,-.93]:parentView?[-22.87,2.47,-2.14]:
          homes?.active?[villaX,floorY[currentFloor]+1.14,-4.11]:currentFloor===1?[villaX,1.57,-.73]:[villaX,floorY[currentFloor]+1.14,currentFloor===2?-4.39:-7.74];
        u=c*x-s*z;w=v*y-h*(s*x+c*z);
      }
      if(intent?.steps){
        const t=intent.crossing,level=spots[intent.id].to;
        const ease=T.MathUtils.smoothstep(t,.70,1),centre=level>1&&districtView;
        const tx=centre?villaX:framedPlayerX,tz=centre?-4.11:framedPlayerZ;
        const ty=level===1?followHeight:floorY[level]+.8;
        const rh=level===1?Math.max(4.45,(aspect<1?3.90:6.55)/aspect):roomHalf;
        const blend=T.MathUtils.smoothstep(Math.min(t,1-t),0,.28);
        const mix=T.MathUtils.lerp;
        u=mix(mix(u,c*tx-s*tz,ease),c*framedPlayerX-s*framedPlayerZ,blend);
        w=mix(mix(w,v*ty-h*(s*tx+c*tz),ease),v*(girl.position.y+.9)-h*(s*framedPlayerX+c*framedPlayerZ),blend);
        halfH=mix(mix(halfH,districtView?rh:halfH,ease),Math.max(3.22,2.52/aspect),blend);
      }
      camera.left=-halfH*aspect; camera.right=halfH*aspect;
      camera.top=halfH; camera.bottom=-halfH;
      target.set(c*u-s*h*w,v*w,-s*u-c*h*w);
      const distance=schoolTown?66:extended?54:44;
      camera.position.set(target.x+distance*s*v,target.y+distance*h,target.z+distance*c*v);
      camera.lookAt(target);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      revealVilla();
      const showSide=s>-.27;
      if (sideWall.visible!==showSide) shadowDirty=true;
      sideWall.visible=showSide;
      framedAngle=angle; projectionDirty=true;
    }
    function orbit(dx,dy) {
      if (!width || !height) return;
      wantedAngle=angle-dx*tau/Math.max(width,450);
      angle=wantedAngle;
      tilt=T.MathUtils.clamp(tilt+dy*1.3/height,-.16,.55);
      frameCamera();
    }
    function magnify(factor) {
      if (!Number.isFinite(factor) || factor<=0) return;
      delete canvas.dataset.view;
      districtView=false;zoom=T.MathUtils.clamp(zoom*factor,1,Math.max(5,fitHalf/3.0));
      frameCamera();
    }
    function resetView() {
      delete canvas.dataset.view;
      angle=wantedAngle=homeAngle; districtView=false;tilt=0; zoom=1; frameCamera();
    }
    function showFurnishing(level){
      if(!villa||disposed||!(level===1?goDistrict('frontDoor'):setFloor(level)))return false;
      canvas.dataset.view='furnishing';
      districtView=false;angle=wantedAngle=.255;tilt=0;
      frameCamera();return true;
    }
    function editHome(opts){
      if(disposed||!furnishing||editor?.active)return;
      if(carrying)cuddle(null);
      goDistrict('frontDoor');pointerLeave();
      editorState=opts.read;
      if(!editor)editor=window.makeRoomEditor({
        T,canvas,camera,scene,floorY,furnishing,resize,
        showRoom(index){
          const floor=homeRooms()[index].floor;
          setFloor(floor);
          canvas.dataset.view='furnishing';
        },
        redraw(){
          frameCamera();shadowDirty=projectionDirty=true;
        },
        leave(index,id){
          lastLayout='';refreshHome(editorState());
          resize();
          const floor=homeRooms()[index].floor;
          if(id&&spots[id]){
            goDistrict(id);approach(id);
          }else if(index===1){
            const [x,z]=navigation.nearby([-6.37,-7.57],1);
            girl.position.set(x,low,z);stampPosition();
            delete canvas.dataset.view;districtView=true;angle=wantedAngle=.12;tilt=.21;frameCamera();
          }else showFurnishing(floor);
          shadowDirty=projectionDirty=true;
        }
      });
      editor.open(opts);
    }
    function showVilla(parents=false){
      if(!villa||disposed||!goDistrict(parents?'parentsGarden':'gardenEntry'))return false;
      canvas.dataset.view=parents?'parents':'villa';
      districtView=false;angle=wantedAngle=parents?-.308:.27;tilt=-.12;
      frameCamera();return true;
    }
    function showCampus(){
      if(!town?.campus||disposed)return false;
      setFloor(1);
      if(!goDistrict('camphor'))return false;
      canvas.dataset.view='campus';
      districtView=false;tilt=.075;
      frameCamera();return true;
    }
    function showNorth(){
      if(!northBounds||!goDistrict('north'))return false;
      canvas.dataset.view='north';
      districtView=false;angle=wantedAngle=.12;tilt=-.08;
      frameCamera();return true;
    }
    // Area shortcuts never trigger the action at the landing point.
    function goDistrict(id) {
      if(id==='homeEntry')id=homes?.active?'frontDoor':spots.table.floor>1?'frontDoor':'table';
      if (disposed || !Object.hasOwn(spots,id))return false;
      const spot=spots[id],level=spot.floor||1;
      const point=[spot.landing||spot.stand,...(spot.sides||[])].find(p=>walkableOn(p,level));
      if(!point)return false;
      stopTrip();
      setFloor(level);
      walkSpeed=characterWeight=gait=0;
      delete canvas.dataset.view;
      stopGesture();
      route=[];intent=null;arrived=null;mount=null;weight=0;dismount=null;
      spriteSpeed=0;dropPhase=1;groundNearby=null;
      destination.visible=false;hover.visible=false;
      figure.position.set(0,0,0);figure.rotation.set(0,.2,0);
      town?.campus?.setUpper(spot.upper);
      girl.position.set(point[0],floorAt(...point,level),point[1]);
      canvas.dataset.motion='idle';canvas.dataset.target='';stampPosition();
      angle=wantedAngle=point[0]>29?.12:homeAngle;tilt=0;districtView=true;
      shadowDirty=true;frameCamera();
      return true;
    }
    function resize() {
      if (disposed) return;
      const rect=canvas.getBoundingClientRect();
      const w=Math.round(rect.width), h=Math.round(rect.height);
      const ratio=Math.min(window.devicePixelRatio||1,w<=650?1.45:1.75,2048/Math.max(1,w,h));
      if (w===width && h===height && ratio===dpr) return;
      width=w; height=h; dpr=ratio;
      if (!w || !h) return;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w,h,false);
      tour?.invalidate();
      frameCamera();
    }
    function turn(direction) {
      if (disposed || !Number.isFinite(direction) || direction===0) return;
      wantedAngle+=Math.sign(direction)*pi/2;
      if (reduced()) { angle=wantedAngle; if (width && height) frameCamera(); }
    }
    const ray=new T.Raycaster(), mouse=new T.Vector2(), hits=[], candidates=[];
    const lawnPlane=new T.Plane(up,-.088), roomPlane=new T.Plane(up,-low);
    const upperPlane=new T.Plane(up,0);
    const surface=V(0,0,0), screenPoint=V(0,0,0);
    // Only selectable batches enter the object pass. The girl, marker, tree
    // crowns and rain can cover a target without swallowing its click.
    function addTargets(root, inherited) {
      if (!root.visible || currentFloor>1 && (root===annex || root===facade)) return;
      const id=root.userData.place || inherited;
      if (id && root.isMesh && spots[id] && ((spots[id].floor||1)===currentFloor || spots[id].gate)) {
        if (!root.geometry.boundingBox) root.geometry.computeBoundingBox();
        root.userData.pickId=id;
        candidates.push(root);
      }
      for (const child of root.children) {
        if (child!==girl) addTargets(child,id);
      }
    }
    function floorHit() {
      const r=ray.ray;
      if(town?.campus?.upstairs){
        upperPlane.constant=-town.campus.height;
        if(r.intersectPlane(upperPlane,surface)&&inside([surface.x,surface.z],[33,-10.55,51,-4.65]))return true;
      }
      if (currentFloor>1) {
        upperPlane.constant=-floorY[currentFloor];
        return !!r.intersectPlane(upperPlane,surface) && (homes?.active?inside([surface.x,surface.z],floorBounds[currentFloor]):villa?villa.surface(currentFloor,surface.x,surface.z):
          inside([surface.x,surface.z],annexBounds));
      }
      if (r.intersectPlane(roomPlane,surface) && raisedFloors.some(bounds=>inside([surface.x,surface.z],bounds))) return true;
      if(!r.intersectPlane(lawnPlane,surface))return false;
      const p=[surface.x,surface.z];
      return inside(p,lawnBounds)||!!northBounds&&inside(p,northBounds);
    }
    function pick(clientX,clientY,touch=false) {
      if (disposed || !width || !height) return null;
      const rect=canvas.getBoundingClientRect();
      const x=(clientX-rect.left)/rect.width, y=(clientY-rect.top)/rect.height;
      if (!(x>=0 && x<=1 && y>=0 && y<=1)) return null;
      mouse.set(x*2-1,1-y*2);
      ray.setFromCamera(mouse,camera);
      const hasFloor=floorHit();
      const well=homes?.active?.openings[currentFloor];
      const through=hasFloor&&well?.some(rect=>inside([surface.x,surface.z],rect));
      ray.far=hasFloor?ray.ray.origin.distanceTo(surface)+(through?2.4:.02):camera.far;
      hits.length=candidates.length=0;
      world.updateMatrixWorld(true);
      addTargets(world,null);
      ray.intersectObjects(candidates,false,hits);
      // A rail on the next flight can project in front of a landing. Resolve
      // taps near a stair end against its screen position first. Elsewhere
      // the actual treads are selectable from any camera angle.
      if(well&&homes.active.floors[currentFloor].visible){
        const obstructed=hits.length&&!spots[hits[0].object.userData.pickId]?.flight;
        let best=obstructed?(touch?13:9):(touch?23:17),chosen;
        const ends=currentFloor===1?['stairs']:currentFloor===2?['attic','downstairs']:['downstairs'];
        for(const id of ends){
          const pt=project(id);
          if(!pt)continue;
          const d=Math.hypot((pt.x-x)*rect.width,(pt.y-y)*rect.height);
          if(d<best){best=d;chosen=id;}
        }
        if(chosen)return {id:chosen,end:spots[chosen].stand};
      }
      // Use a small centre target for a chair tucked under the table or
      // a telescope behind an arch. Only visible meshes on this floor
      // participate. Rugs must never win over the furniture on top.
      if(villa&&zoom>1){
        let nearest=touch?13:8,choice=null;
        for(const [id,s] of Object.entries(spots)){
          if(!s.furniture||s.floor!==currentFloor||s.thing?.kind==='rug')continue;
          if(s.floor===1&&!(homes.active?.floors[1]||home).visible)continue;
          const pt=project(id);
          if(!pt)continue;
          const d=Math.hypot((pt.x-x)*rect.width,(pt.y-y)*rect.height);
          if(d<nearest){nearest=d;choice=id;}
        }
        if(choice)return {id:choice,end:spots[choice].stand};
      }
      if(hits[0]?.object.userData.portalShell){
        // The conservatory and dome are fallback targets. The actual
        // planters, telescope and their furniture remain usable inside.
        const object=hits.find(h=>!h.object.userData.portalShell);
        if(object)hits[0]=object;
      }
      if (hits.length) {
        const door=hits[0].object.userData.pickId;
        if(door==='parentsDoor'||door==='frontDoor')return {id:door,end:spots[door].stand};
        // As walls cut away during a turn, a rail can still overlap a chair.
        // Keep the foreground furniture selectable through this scenery.
        const solid=hits.find(({object})=>object.parent!==backWall && object.parent!==facade && object.parent!==roofCover &&
          object.parent!==sideWall && object.parent!==sill);
        // The western eaves project over the end of the path at low angles.
        // Only let scenery yield here. The trees, well and clothes remain solid.
        if (!solid && hasFloor && currentFloor===1 && Math.abs(surface.x+13.15)<.53 &&
            surface.z>=-10.65 && surface.z<=10) return {id:null,end:[surface.x,surface.z]};
        const hit=solid || hits[0],id=hit.object.userData.pickId;
        const tile=id==='hopscotch'?nearestTile([hit.point.x,hit.point.z]):null;
        return {id,tile,end:tile===null?spots[id].stand:tiles[tile]};
      }
      if (!hasFloor) return null;
      if(through&&homes.active.floors[currentFloor].visible){
        const id=currentFloor===3?'downstairs':currentFloor===1?'stairs':'attic';
        return {id,end:spots[id].stand};
      }
      // The flight descends below the plane. Treat the open space between
      // treads as a touch target after checking for foreground furniture.
      if (!homes?.active && currentFloor===3 && surface.x>=-4.69 && surface.x<=-1.18 &&
          surface.z>=-10.24 && surface.z<=-8.86) return {id:'downstairs',end:spots.downstairs.stand};
      if (touch && town) {
        const id=town.touch(project,x,y,rect);
        if (id) return {id,end:spots[id].stand};
      }
      const football=!ballFlight && project('ball');
      if(football && Math.hypot((football.x-x)*rect.width,(football.y-y)*rect.height)<(touch?17:11)) {
        return {id:'ball',end:spots.ball.stand};
      }
      const end=[surface.x,surface.z];
      return walkableOn(end,currentFloor)?{id:null,end}:null;
    }
    function project(id,skyline=false) {
      if (disposed || !width || !height) return null;
      if(villa&&currentFloor>1&&(/^(bed\d+|mallGate|parkGate|ginger|tux)$/.test(id)))return null;
      if (id==='girl') {
        if (sprite?.ready) {
          headPosition.copy(spritePosition);
          headPosition.y+=characterName==='LieIdle'?.35:characterName==='Pet'?1.00:1.66*figure.scale.x;
          screenPoint.copy(headPosition);
        } else figure.localToWorld(screenPoint.set(0,1.65,0));
      } else {
        const place=canonical(id);
        if (!place) return null;
        if (spots[place].floor && spots[place].floor!==currentFloor) return null;
        if (currentFloor>1 && (place==='stairs' || roomIds.includes(place)&&!spots[place].floor)) return null;
        screenPoint.set(...(skyline&&spots[place].skyline||spots[place].anchor));
      }
      screenPoint.project(camera);
      const x=(screenPoint.x+1)/2,y=(1-screenPoint.y)/2;
      return x>=0 && x<=1 && y>=0 && y<=1?{x,y}:null;
    }
    const originalCursor=canvas.style.cursor;
    const fingers=new Map();
    let pointer=null, hoverDirty=false, dragging=false, ignoreClick=false;
    function pointerDown(e) {
      if (e.button!==0) return;
      if (!fingers.size) { dragging=false; ignoreClick=false; }
      fingers.set(e.pointerId,{startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY});
      if (fingers.size>1) { dragging=true; ignoreClick=true; }
      canvas.setPointerCapture?.(e.pointerId);
    }
    function pointerMove(e) {
      const finger=fingers.get(e.pointerId);
      if (finger) {
        const dx=e.clientX-finger.x,dy=e.clientY-finger.y;
        const other=[...fingers.values()].find(p=>p!==finger);
        const oldSpan=other && Math.hypot(finger.x-other.x,finger.y-other.y);
        if (!dragging && Math.hypot(e.clientX-finger.startX,e.clientY-finger.startY)>6) dragging=true;
        if (dragging) {
          ignoreClick=true;
          pointer=null; hover.visible=false; delete canvas.dataset.hover;
          canvas.style.cursor='grabbing';
          if (other && oldSpan>4) magnify(Math.hypot(e.clientX-other.x,e.clientY-other.y)/oldSpan);
          else orbit(dx,dy);
        }
        finger.x=e.clientX; finger.y=e.clientY;
        if (dragging) return;
      }
      if (e.pointerType==='touch') return;
      pointer=[e.clientX,e.clientY]; hoverDirty=true;
    }
    function pointerLeave() {
      pointer=null; hover.visible=false; hoverDirty=false;
      canvas.style.cursor=originalCursor; delete canvas.dataset.hover;
    }
    function pointerUp(e) {
      fingers.delete(e.pointerId);
      if (!fingers.size) {
        dragging=false;
        canvas.style.cursor=originalCursor;
        if (e.pointerType==='mouse') { pointer=[e.clientX,e.clientY]; hoverDirty=true; }
      }
    }
    function pointerCancel(e) {
      if (!fingers.has(e.pointerId)) return;
      ignoreClick=true; pointerUp(e); pointerLeave();
    }
    function cameraKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key==='Home') resetView();
      else if (e.key==='+' || e.key==='=') magnify(1.2);
      else if (e.key==='-') magnify(1/1.2);
      else if (e.key==='ArrowLeft') orbit(15,0);
      else if (e.key==='ArrowRight') orbit(-15,0);
      else if (e.key==='ArrowUp') orbit(0,12);
      else if (e.key==='ArrowDown') orbit(0,-12);
      else return;
      e.preventDefault();
    }
    function showHover() {
      if(trip?.hit(...pointer)){
        hoverDirty=false;hover.visible=false;canvas.dataset.hover='bicycle';
        canvas.style.cursor='pointer';return;
      }
      hoverDirty=false;
      const hit=pick(...pointer);
      canvas.style.cursor=hit?(hit.id?'pointer':'crosshair'):'default';
      canvas.dataset.hover=hit?(hit.id || 'ground'):'';
      hover.visible=!!hit && (!hit.id || hit.id==='hopscotch');
      if (hover.visible) {
        hover.position.set(hit.end[0],floorAt(...hit.end,currentFloor)+.06,hit.end[1]);
      }
    }
    function click(e) {
      if (ignoreClick || e.button>0) return;
      const bike=trip?.hit(e.clientX,e.clientY);
      if(bike){trip.approach(bike);return;}
      const hit=pick(e.clientX,e.clientY,e.pointerType==='touch');
      if(trip?.riding){
        if(!hit?.id || hit.id==='bridge'){
          if(hit)trip.aim(hit.end);
          return;
        }
        trip.cancel();
      }
      if (hit?.id) {
        if(!approach(hit.id,hit.tile)&&spots[hit.id]?.furniture){
          const guide=document.getElementById('world-guide');
          if(guide)guide.textContent='这里有点挤，试试在「布置家」里挪开旁边的家具。';
        }
      }
      else if (hit) {
        if(town?.campus?.upstairs&&floorAt(...hit.end)<3)goDistrict('locker');
        begin(null,hit.end);
      }
    }
    function wearBag(bag){
      if(disposed||!schoolTown||!bag)return;
      bagStyle=bag;
      if(spine){
        steps.reset();
        backpack=window.BagModel.wear(T,spine,bag).parent;
        backpack.visible=window.XiaomanCharacter.design?.bag!==null;
        canvas.dataset.backpack=backpack.visible?'worn':'hidden';
        canvas.dataset.bag=bag.name;
        shadowDirty=true;
      }
      trip.wearBag(bag);
    }
    function stopTrip(){
      if(!trip||disposed)return;
      if(trip.approaching||intent?.manual){
        intent=null;route=[];destination.visible=false;
        canvas.dataset.motion='idle';canvas.dataset.target='ground';
        walkSpeed=characterWeight=gait=0;
        steps?.reset();
      }
      trip.clear();
      trip.cancel();
    }
    function parkBike(spot){
      if(!trip||disposed||!spot||![spot.x,spot.z,spot.theta].every(Number.isFinite))return false;
      stopTrip();
      setFloor(1);
      town?.campus?.setUpper(false);
      return trip.parkBike(spot);
    }
    const trip=schoolTown?window.makeTownTrip({
      T,scene,canvas,girl,camera,piece,group,part,box,cyl,oval,twig,bake,school,
      walkable,begin,feet,findPath,setFloor,goDistrict,floorAt,
      get floor(){return currentFloor},get upper(){return !!town?.campus?.upstairs},
      get angle(){return angle},
      get stopped(){return disposed},
      updateShadow(){shadowDirty=true},
      focusBike(){
        delete canvas.dataset.view;districtView=true;
        tilt=0;frameCamera();
      },
      parkAt(x,z,theta){
        girl.position.set(x,floorAt(x,z),z);
        figure.position.set(0,0,0);figure.rotation.set(0,pi/2-theta,0);
        mount=dismount=arrived=intent=null;route=[];weight=0;characterName='';
        groundNearby=null;walkSpeed=characterWeight=gait=0;dropPhase=1;
        steps?.reset();
        destination.visible=hover.visible=false;
        stopGesture();stampPosition();onNear?.(null);
      }
    }):null;
    // The delivery game owns its own camera, rider, input and animation loop.
    if(rideOnly){
      update({day:1,age:6,plots:bedCenters.map(()=>null),animals:{hen:true,duck:true,chickAge:null}});
      girl.visible=destination.visible=hover.visible=false;
      return {T,renderer,scene,world,camera,light,sun,ground,groundMaterial,girl,group,piece,part,
        box,cyl,oval,twig,flower,bake,walkable,floorAt,blocks,yardBounds,town,dispose,
        animate(dt,t){
          if(disposed)return;
          town.step(dt,t,false,null,null);pasture.step(dt,t,false);animateCats(dt,t,false,null,0);
          town.reveal();revealVilla();
        }};
    }
    // Borrow the canvas while the tour is open. It has a separate camera
    // and only reads the current house meshes, including moved furniture.
    function tourHome(options){
      if(!villa||!window.makeHouseTour||disposed||editor?.active||activeScene())return false;
      pointerLeave();trip?.clear();
      tour??=window.makeHouseTour({T,canvas,renderer,resize,floorY,villa,homes,
        floors:[[],[home,kitchen,annex,outsideSteps,stairFoot],[musicRoom,insideSteps,outsideSteps],[loft,insideSteps]],
        walls:{backWall,sideWall,annexBack,musicBack,loftBack},
        restore(){resize();shadowDirty=projectionDirty=hoverDirty=true;frameCamera();last=0;}
      });
      tour.open(options);return true;
    }
    const events={pointerdown:pointerDown,pointermove:pointerMove,pointerup:pointerUp,pointerleave:pointerLeave,
      pointercancel:pointerCancel,lostpointercapture:pointerCancel,keydown:cameraKey,click};
    for(const [event,handler] of Object.entries(events)){
      events[event]=e=>{if(!editor?.active&&!tour?.active)handler(e);};
      canvas.addEventListener(event,events[event]);
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if (observer) observer.observe(canvas);
    window.addEventListener('resize',resize);
    update({day:1,age:6,plots:bedCenters.map(()=>null),animals:{hen:true,duck:false,chickAge:null}});
    resize();
    renderer.shadowMap.autoUpdate=false;
    let raf=0,last=0,elapsed=0,lastShadow=-1,paused=false;
    function resetClock() { last=0; }
    document.addEventListener('visibilitychange',resetClock);
    function activeScene(){
      return tour?.active?tour:routine?.active?routine:lesson?.active?lesson:aid?.active?aid:park?.active?park:null;
    }
    function render(now) {
      if (disposed) return;
      raf=requestAnimationFrame(render);
      if (document.hidden || !width || !height) { last=0; return; }
      const controller=activeScene();
      if(controller){
        try{controller.frame(now)}catch(err){console.error(err);controller.dispose();}
        return;
      }
      const pause=trip&&(canvas.hidden||document.querySelector('dialog[open]'));
      if(pause){
        if(!paused){trip.clear();trip.layout();paused=true;}
        // A full-screen workshop renders its own scene. Keep the last town frame behind it.
        last=0;
        if(!shadowDirty&&!projectionDirty)return;
      }else paused=false;
      if (last && now-last<(trip?15:32)) return;
      const dt=last?Math.min(trip ? .15 : .5,(now-last)/1000):0;
      last=now; elapsed+=dt;
      if (Math.abs(wantedAngle-angle)<.001 || reduced()) angle=wantedAngle;
      else angle+=(wantedAngle-angle)*(1-Math.exp(-dt*7));
      if (framedAngle!==angle) frameCamera();
      if (editor?.active) {
        // Isolate the chosen room. Restore visibility before normal play or
        // another renderer uses the same scene.
        const rooms=[[home,kitchen],[annex],[musicRoom,insideSteps],[loft,insideSteps]];
        if(!editor.closeUp)rooms[2].push(outsideSteps);
        if(homes?.active)for(let i=0;i<=3;i++)rooms[i]=[homes.active.floors[Math.max(1,i)]];
        const shown=rooms[editor.room],hidden=[];
        function hide(node){if(node.visible){node.visible=false;hidden.push(node);}}
        for(const node of scene.children)if(node.isGroup&&node!==world&&node!==editor.marker)hide(node);
        for(const node of world.children)if(!shown.includes(node))hide(node);
        const walls=[backWall,annexBack,musicBack,loftBack];
        const revealed=(editor.front?shown.concat(walls):shown).filter(node=>!node.visible);
        for(const node of revealed)node.visible=true;
        for(const node of [girl,ground,villa.trees,sideWall,rain])hide(node);
        if(!editor.front)for(const node of walls)hide(node);
        renderer.shadowMap.needsUpdate=shadowDirty;
        shadowDirty=projectionDirty=false;
        renderer.render(scene,camera);
        for(const node of hidden)node.visible=true;
        for(const node of revealed)node.visible=false;
        return;
      }
      if (pointer && (hoverDirty || projectionDirty)) showHover();
      if(!pause){walk(dt,elapsed);animateThing(dt);}
      if (town?.reveal()) shadowDirty=true;
      rollBall(dt);
      if (zoom>1 && (framedPlayerX!==girl.position.x || framedPlayerZ!==girl.position.z)) frameCamera();
      trip?.layout();
      if (projectionDirty) {
        projectionDirty=false;
        onFrame?.(); // First notification is deferred until makeYard has returned.
      }
      const moving=trip?.riding || !!intent || !!gesture || !!activity || gait>.015 || ginger.gait>.015 || tux.gait>.015, still=reduced();
      if (!still) {
        for (const [i,b] of [hen,grownChick,duck,chick].entries()) {
          if (!b.body.visible) continue;
          const t=elapsed*(b.kind==='chick'?2.6:1.65)+i*2.1;
          const peck=Math.max(0,Math.sin(t))**5;
          b.neck.rotation.x=.53*peck;
          b.neck.position.y=.48-.049*peck;
          b.body.rotation.y=b.heading+Math.sin(t*.52)*.14;
        }
        villa?.animate(elapsed,currentFloor,girl.position,intent?.id||arrived,walkable);
        cleanup?.animate(elapsed);
        if (rain.visible) rainAt(elapsed);
      }
      climate?.draw(still?0:elapsed,currentFloor);
      if (shadowDirty || ((moving || !still) && elapsed-lastShadow>(moving?.10:.40))) {
        renderer.shadowMap.needsUpdate=true;
        shadowDirty=false; lastShadow=elapsed;
      }
      renderer.render(scene,camera);
    }
    raf=requestAnimationFrame(render);
    function dispose() {
      if (disposed) return;
      disposed=true;
      if(!rideOnly){
        tour?.dispose();park?.dispose();aid?.dispose();lesson?.dispose();routine?.dispose();trip?.dispose();cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange',resetClock);
        for (const [event,handler] of Object.entries(events)) canvas.removeEventListener(event,handler);
        pointerLeave();
        window.removeEventListener('resize',resize);
        observer?.disconnect();
      }
      if(rigPlayer){
        gear?.dispose();
        for(const item of [carryBasket,...Object.values(equipment),...Object.values(props)])figure.attach(item);
        character.removeFromParent();rigPlayer.dispose();
      }
      sprite?.dispose();
      climate?.dispose();
      town?.campus?.dispose();
      editor?.dispose();
      if(carrying)cuddle(null);
      furnishing?.dispose?.();
      canPickMaterial?.dispose();
      const buffers=new Set(geometries.values());
      for(const material of [opaque,...soilMaterials,rainMat,groundMaterial,destination.material,hover.material])buffers.add(material);
      scene.traverse(o=>{
        if(o.geometry)buffers.add(o.geometry);
        if(!cycling)return;
        if(o.skeleton)buffers.add(o.skeleton);
        if(o.material)for(const material of [].concat(o.material)){
          buffers.add(material);
          if(material.map)buffers.add(material.map);
        }
      });
      for(const resource of buffers)resource.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      scene.clear(); geometries.clear(); colors.clear();
    }
    return {update,focus,turn,editHome,goDistrict,showCampus,showNorth,showVilla,tourHome,showFurnishing,magnify,resetView,dispose,approach,project,pose,playActivity,cancelPose,isSprite:variant2D,
      performRoutine:schoolTown?data=>{
        const controller=data.id==='lesson'?lesson:data.id==='aid'?aid:data.id==='park'?park:routine;
        if(!controller||disposed||canvas.hidden||activeScene())return false;
        if(trip.riding||trip.approaching)stopTrip();
        controller.play(data);return true;
      }:null,
      floorOf:id=>spots[id]?.floor||1,
      useThing,homeItem:id=>spots[id]?.thing, isFurnishing:id=>!!spots[id]?.furniture,
      setGear:id=>{gear?.select(id);shadowDirty=true;},get gear(){return gear?.selected;},
      stopTrip,wearBag,parkBike,setFloor, get floor(){return currentFloor;}, get floorHeight(){return floorAt(girl.position.x,girl.position.z,currentFloor);}};
  };
}());
