const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const THREE = require('../vendor/three.min.js');
const metadata = require('../assets/xiaoman-2d.json');
const source = fs.readFileSync(require.resolve('../character-2d.js'), 'utf8');
const headingNames = ['front', 'front-right', 'right', 'back-right', 'back', 'back-left', 'left', 'front-left'];

async function portrait(angle) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, .1, 40);
  camera.position.set(8 * Math.sin(angle), 5, 8 * Math.cos(angle));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  class TextureLoader {
    load(_image, ready) {
      queueMicrotask(ready);
      return new THREE.Texture();
    }
  }
  const document = {
    getElementById: () => ({ textContent: JSON.stringify({ ...metadata, image: '' }) }),
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
      }),
    }),
  };
  const window = {};
  vm.runInNewContext(source, { window, document });
  const layer = window.Xiaoman2D.create({ ...THREE, TextureLoader }, scene, camera);
  await Promise.resolve();
  const mesh = scene.getObjectByName('Painted Xiaoman');
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const outward = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).setY(0).normalize();
  function draw(clip, bearing, phase = 0) {
    const direction = outward.clone().multiplyScalar(Math.cos(bearing)).addScaledVector(right, Math.sin(bearing));
    layer.update({ clip, phase, position: new THREE.Vector3(), ground: 0, scale: 1,
      direction: [direction.x, direction.z], dt: .04, time: 1, reduced: false });
    scene.updateMatrixWorld(true);
    const texture = mesh.material.map;
    const col = Math.round(texture.offset.x * metadata.cols);
    const row = Math.round((1 - texture.offset.y) * metadata.rows) - 1;
    return { facing: layer.facing, index: row * metadata.cols + col, mirror: Math.sign(mesh.scale.x) };
  }
  return { layer, mesh, camera, scene, draw, right };
}

test('storybook walks and carries in eight directions relative to the current camera', async () => {
  const viewKeys = ['front', 'frontDiagonal', null, 'backDiagonal', 'back', 'backDiagonal', null, 'frontDiagonal'];
  for (const angle of [.45, .45 + Math.PI / 2]) {
    const { draw, layer } = await portrait(angle);
    for (const clip of ['walk', 'carry', 'idle', 'carryIdle']) {
      for (const [index, facing] of headingNames.entries()) {
        const view = viewKeys[index];
        const frames = view ? metadata.directions[view][clip] : metadata.clips[clip];
        const drawn = draw(clip, index * Math.PI / 4);
        assert.deepEqual(drawn, { facing, index: frames[0], mirror: index > 4 ? -1 : 1 });
        if (clip === 'walk' || clip === 'carry') {
          assert.notEqual(draw(clip, index * Math.PI / 4, .5).index, drawn.index);
        }
      }
    }
    draw('idle', 0);
    assert.equal(draw('walk', Math.PI * .14).facing, 'front', 'hold facing across small steering changes');
    assert.equal(draw('walk', Math.PI * .195).facing, 'front-right');
    layer.dispose();
  }
});

test('an upright portrait clears furniture behind its head while preserving foreground occlusion', async () => {
  const { scene, camera, mesh, right, draw, layer } = await portrait(.45);
  draw('idle', 0);
  const cameraUp = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  const flat = cameraUp.clone().multiplyScalar(1.55).addScaledVector(right, .08);
  const ndc = flat.clone().project(camera);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(ndc, camera);
  const footDepthAtHead = raycaster.ray.origin.distanceTo(flat);
  const head = raycaster.intersectObject(mesh)[0];
  assert.ok(head.distance < footDepthAtHead - .6);
  const furniture = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), new THREE.MeshBasicMaterial());
  raycaster.ray.at((footDepthAtHead + head.distance) / 2, furniture.position);
  scene.add(furniture);
  scene.updateMatrixWorld(true);
  assert.equal(raycaster.intersectObjects([mesh, furniture])[0].object, mesh);
  raycaster.ray.at(head.distance - .6, furniture.position);
  scene.updateMatrixWorld(true);
  assert.equal(raycaster.intersectObjects([mesh, furniture])[0].object, furniture);
  furniture.geometry.dispose();
  furniture.material.dispose();
  layer.dispose();
});
