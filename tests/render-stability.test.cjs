const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const THREE = require('../vendor/three.min.js');
const source = fs.readFileSync(require.resolve('../scene.js'), 'utf8');

function courtyard() {
  let tick, time = 0, scene, camera;
  const canvas = {dataset:{}, style:{}, addEventListener(){}, removeEventListener(){},
    getBoundingClientRect:() => ({width:1080, height:650})};
  class Renderer {
    constructor() { this.shadowMap = {}; }
    setSize() {} setPixelRatio() {} dispose() {}
    render(s, c) { scene = s; camera = c; }
  }
  const window = {THREE:{...THREE, WebGLRenderer:Renderer}, addEventListener(){}, removeEventListener(){}};
  const document = {addEventListener(){}, removeEventListener(){}};
  vm.runInNewContext(source, {window, document, requestAnimationFrame:fn => (tick = fn, 1), cancelAnimationFrame(){}});
  const api = window.makeYard(canvas);
  const frame = () => tick(time += 40);
  frame();
  return {api, canvas, scene, camera, frame};
}

test('crossing paths have a single frontmost paving surface', () => {
  const {api, scene} = courtyard();
  try {
    scene.updateMatrixWorld(true);
    const down = new THREE.Vector3(0, -1, 0);
    // Crossings by the coop, the east market walk and the flower garden.
    for (const [x,z] of [[1.985,-.205], [8.32,-.57], [.24,4.25]]) {
      const ray = new THREE.Raycaster(new THREE.Vector3(x, .24, z), down);
      const hits = ray.intersectObject(scene, true);
      assert.ok(hits.length > 1, 'expected paving over the lawn');
      assert.ok(hits[1].distance - hits[0].distance > .002, `ambiguous surface at ${x}, ${z}`);
      assert.ok(hits[0].point.y < .136, 'paving clips the painted contact shadow');
    }
  } finally { api.dispose(); }
});

test('full zoom follows ground travel from the house to the lawn and during a hop', () => {
  const {api, canvas, camera, frame} = courtyard();
  try {
    api.magnify(3);
    function groundPixel() {
      const [x,z] = canvas.dataset.position.split(',').map(Number);
      const point = new THREE.Vector3(x, 0, z).project(camera);
      return [(point.x + 1) * 540, (1 - point.y) * 325];
    }
    const start = groundPixel();
    const check = () => {
      frame();
      const [x,y] = groundPixel();
      assert.ok(Math.hypot(x-start[0], y-start[1]) < .15, 'camera picked up a change in foot height');
    };
    assert.ok(api.approach('hopscotch'));
    for (let i=0; i<500 && canvas.dataset.motion==='walking'; i++) check();
    assert.equal(canvas.dataset.target, 'hopscotch');
    assert.equal(canvas.dataset.motion, 'idle');
    if (!canvas.dataset.pose) assert.ok(api.playActivity('hopscotch'));
    assert.equal(canvas.dataset.pose, 'hopscotch');
    for (let i=0; i<125 && canvas.dataset.pose; i++) check();
    assert.equal(canvas.dataset.pose, undefined);
  } finally { api.dispose(); }
});
