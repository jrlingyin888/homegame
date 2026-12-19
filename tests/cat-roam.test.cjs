const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const THREE = require('../vendor/three.min.js');
const source = fs.readFileSync(require.resolve('../scene.js'), 'utf8');

// Exercise the shipped meshes, camera, picking and navigation with a manual clock.
function yard() {
  let tick, now = 0, scene;
  const events = {}, arrivals = [], nearby = [], motion = {matches: false};
  const canvas = {dataset: {}, style: {}, getBoundingClientRect: () => ({left: 0, top: 0, width: 960, height: 640}),
    addEventListener: (name, fn) => events[name] = fn, removeEventListener() {}};
  class Renderer {
    constructor() { this.shadowMap = {}; }
    render(value) { scene = value; }
    setSize() {} setPixelRatio() {} dispose() {}
  }
  const document = {hidden: false, addEventListener() {}, removeEventListener() {}};
  const window = {THREE: {...THREE, WebGLRenderer: Renderer}, matchMedia: () => motion,
    addEventListener() {}, removeEventListener() {}};
  vm.runInNewContext(source, {document, window, requestAnimationFrame: fn => (tick = fn, 1), cancelAnimationFrame() {}});
  const api = window.makeYard(canvas, id => arrivals.push(id), {onNear: id => nearby.push(id)});
  function frame() { tick(now += 100); }
  frame();
  const cats = {};
  scene.traverse(node => {
    if (['ginger', 'tux'].includes(node.userData.place)) cats[node.userData.place] = node;
  });
  function until(check, message, frames = 450) {
    for (let i = 0; i < frames && !check(); i++) frame();
    assert.ok(check(), message);
  }
  function clickCat(id) {
    const {x, y} = api.project(id);
    events.click({button: 0, clientX: x * 960, clientY: y * 640});
    assert.equal(canvas.dataset.target, id, 'ray through projected head selects ' + id);
  }
  return {api, canvas, cats, arrivals, nearby, frame, until, clickCat, motion};
}

test('each cat rests and crosses between house and lawn on a grounded, obstacle-aware walk', () => {
  const y = yard();
  const tracks = Object.values(y.cats).map(cat => ({cat, previous: cat.position.clone(), outside: false,
    returned: false, started: false, rested: false, stillFrames: 0}));
  let independent = false;
  for (let i = 0; i < 1800; i++) {
    y.frame();
    const moving = tracks.map(track => {
      const {x, y: h, z} = track.cat.position;
      const step = track.cat.position.distanceTo(track.previous);
      assert.ok(step < .19, 'no teleport between waypoints');
      assert.ok(Math.abs(x+.86) > .10 || Math.abs(z+1.28) > .11, 'clear the measuring post at the open edge');
      if (x > 1.00 && x < 3.76 || x > 4.24 && x < 7.00) {
        assert.ok(z < 1.03 || z > 3.27, 'stay outside the raised vegetable beds');
      }
      if (x > .20) { track.outside = true; assert.ok(h > .07 && h < .17, 'feet on lawn'); }
      if (x < -1.10 && z < 2.4 && z > -3.5) {
        assert.ok(h >= .33 && h < .39, 'feet on the raised floor');
        if (track.outside) track.returned = true;
      }
      track.started ||= step > .001;
      track.stillFrames = step < .001 ? track.stillFrames + 1 : 0;
      track.rested ||= track.started && track.stillFrames >= 8;
      track.previous.copy(track.cat.position);
      return step > .001;
    });
    independent ||= moving[0] !== moving[1];
    if (tracks.every(t => t.returned && t.rested)) break;
  }
  for (const t of tracks) {
    assert.ok(t.outside && t.returned, t.cat.userData.place + ' explores the yard and returns inside');
    assert.ok(t.rested, 'pause between walks');
  }
  assert.ok(independent, 'cats keep individual schedules');
  y.api.dispose();
});

test('a roaming cat is pickable and waits through approach and petting, then resumes', () => {
  const y = yard();
  for (const [id, cat] of Object.entries(y.cats)) {
    const start = cat.position.clone();
    y.until(() => cat.position.distanceTo(start) > 1.2, id + ' leaves its starting spot');
    const held = cat.position.clone();
    y.clickCat(id);
    y.until(() => {
      assert.ok(cat.position.equals(held), 'wait throughout the approach');
      return y.canvas.dataset.motion === 'petting';
    }, 'arrive and pet');
    assert.equal(y.arrivals.at(-1), id);
    const [x, z] = y.canvas.dataset.position.split(',').map(Number);
    const reach = Math.hypot(x-held.x, z-held.z);
    assert.ok(reach > .40 && reach < .85, 'pet from beside the current cat');
    for (let i = 0; i < 80; i++) y.frame();
    assert.ok(cat.position.equals(held), 'wait throughout petting');
    assert.ok((Math.sin(cat.rotation.y)*(x-held.x) + Math.cos(cat.rotation.y)*(z-held.z))/reach > .95,
      'cat turns toward the petting hand');
    assert.equal(y.api.approach(id), true);
    y.until(() => y.canvas.dataset.motion === 'idle', 'step clear');
    assert.equal(y.nearby.at(-1), id, 'offer the nearby cat at its new location');
    y.until(() => cat.position.distanceTo(held) > 1.05, 'resume after the player steps away');
    y.until(() => y.nearby.at(-1) !== id, 'clear the nearby prompt when the cat walks out of reach');
  }
  y.api.dispose();
});

test('changing reduced motion while a cat is walking pauses travel and preserves petting', () => {
  const y = yard(), cat = y.cats.ginger, start = cat.position.clone();
  y.until(() => cat.position.distanceTo(start) > .5, 'ginger begins a walk');
  y.motion.matches = true;
  const held = cat.position.clone();
  for (let i = 0; i < 120; i++) y.frame();
  assert.ok(cat.position.equals(held));
  assert.equal(y.api.approach('cats'), true);
  y.until(() => y.canvas.dataset.motion === 'petting', 'reduced motion still permits interaction');
  assert.equal(y.arrivals.at(-1), 'ginger');
  const [x,z] = y.canvas.dataset.position.split(',').map(Number);
  assert.ok((Math.sin(cat.rotation.y)*(x-held.x) + Math.cos(cat.rotation.y)*(z-held.z)) > .54,
    'face the petting hand in reduced motion');
  assert.equal(y.api.approach('market'), true);
  y.motion.matches = false;
  y.until(() => cat.position.distanceTo(held) > .5, 'resume after redirection');
  y.api.dispose();
});
