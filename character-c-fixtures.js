(function (window) {
  'use strict';

  // Rest-model coordinates: floor at 0, +Z forward, +X toward the left hand.
  const layout = {
    chair: { top: 0.350, z: -0.375, depth: 0.46 },
    bed: { top: 0.885, x: -0.66, z: -0.19, width: 0.88, length: 1.96 },
    field: { top: 0.307, x: -0.31, z: 0.56, width: 0.76, depth: 0.52 },
    counter: { top: 0.81, z: 0.57, bowlX: 0.022, bowlZ: 0.385 }
  };
  const stages = new Map([
    ['SitDown', 'chair'], ['SitIdle', 'chair'], ['StandUp', 'chair'],
    ['LieDown', 'bed'], ['LieIdle', 'bed'], ['GetUp', 'bed'],
    ['Sow', 'field'], ['Water', 'field'], ['Harvest', 'field'],
    ['Wash', 'counter'], ['Stir', 'counter'], ['Serve', 'counter'], ['SetTable', 'counter']
  ]);

  function create(T, character, model) {
    const root = new T.Group();
    root.name = 'Xiaoman C fixtures';
    character.worldToLocal(model.getWorldPosition(root.position));
    character.add(root);

    const geometries = new Set();
    const materials = new Set();
    const wood = material(0xbb8351);
    const trim = material(0x996943);
    const lightWood = material(0xd5a16c);
    const cream = material(0xf5e8cf);
    const sage = material(0xa4ad87);
    const jade = material(0x638778);
    const soil = material(0x765139);
    const furrow = material(0x5f4332);
    const leaf = material(0x789754);
    const tomato = material(0xca684e);
    const paper = material(0xd3ab72);
    const batter = material(0xe7bc77);
    const water = material(0x8eabb1, { roughness: 0.34 });
    const streamMaterial = material(0x92becd, { transparent: true, opacity: 0.66, depthWrite: false });

    const cube = new T.BoxGeometry(1, 1, 1);
    const sphere = new T.SphereGeometry(1, 12, 8);
    const cylinder = new T.CylinderGeometry(1, 1, 1, 12);

    function material(color, options) {
      const result = new T.MeshStandardMaterial({ color, roughness: 0.83, ...options });
      materials.add(result);
      return result;
    }

    function group(name, parent) {
      const result = new T.Group();
      result.name = name;
      if (parent) parent.add(result);
      return result;
    }

    function mesh(parent, geometry, finish, x, y, z) {
      const result = new T.Mesh(geometry, finish);
      result.position.set(x, y, z);
      result.castShadow = !finish.transparent;
      result.receiveShadow = true;
      parent.add(result);
      geometries.add(geometry);
      return result;
    }

    function box(parent, finish, x, y, z, width, height, depth) {
      const result = mesh(parent, cube, finish, x, y, z);
      result.scale.set(width, height, depth);
      return result;
    }

    function softBox(parent, finish, x, y, z, width, height, depth, edge) {
      const shape = new T.Shape();
      const halfWidth = width / 2 - edge;
      const halfHeight = height / 2 - edge;
      shape.moveTo(-halfWidth, -halfHeight);
      shape.lineTo(halfWidth, -halfHeight);
      shape.lineTo(halfWidth, halfHeight);
      shape.lineTo(-halfWidth, halfHeight);
      shape.closePath();
      const geometry = new T.ExtrudeGeometry(shape, {
        depth: depth - edge * 2, bevelThickness: edge, bevelSize: edge, bevelSegments: 2
      });
      geometry.translate(0, 0, edge - depth / 2);
      return mesh(parent, geometry, finish, x, y, z);
    }

    function oval(parent, finish, x, y, z, width, height, depth) {
      const result = mesh(parent, sphere, finish, x, y, z);
      result.scale.set(width, height, depth);
      return result;
    }

    function round(parent, finish, x, y, z, radius, height) {
      const result = mesh(parent, cylinder, finish, x, y, z);
      result.scale.set(radius, height, radius);
      return result;
    }

    function buildChair() {
      const chair = group('Chair');
      const { top, z, depth } = layout.chair;
      const front = z + depth / 2 - 0.036;
      const back = z - depth / 2 + 0.036;
      const backHeight = top + 0.56;
      softBox(chair, lightWood, 0, top - 0.028, z, 0.60, 0.056, depth, 0.013).name = 'Seat';
      for (const x of [-0.25, 0.25]) {
        box(chair, wood, x, top / 2, front, 0.062, top, 0.062);
        box(chair, wood, x, backHeight / 2, back, 0.066, backHeight, 0.066);
        box(chair, trim, x, 0.16, z, 0.044, 0.043, depth - 0.065);
      }
      for (const y of [backHeight - 0.26, backHeight - 0.071]) {
        softBox(chair, wood, 0, y, back, 0.55, 0.12, 0.057, 0.012);
      }
      return chair;
    }

    function buildBed() {
      const bed = group('Bed');
      const { top, x, z, width, length } = layout.bed;
      const head = z - length / 2;
      const foot = z + length / 2;
      const frameY = top - 0.22;
      for (const side of [x - width / 2 + 0.028, x + width / 2 - 0.028]) {
        box(bed, wood, side, frameY, z, 0.056, 0.145, length);
        box(bed, wood, side, (top + 0.30) / 2, head, 0.066, top + 0.30, 0.066);
        box(bed, wood, side, (top - 0.12) / 2, foot, 0.066, top - 0.12, 0.066);
      }
      box(bed, trim, x, frameY, foot, width, 0.145, 0.055);
      softBox(bed, wood, x, top + 0.13, head, width, 0.27, 0.066, 0.016);
      softBox(bed, cream, x, top - 0.085, z, width, 0.17, length - 0.035, 0.042).name = 'Mattress';
      softBox(bed, sage, x, top - 0.073, z + length * 0.18, width + 0.008, 0.158, length * 0.59, 0.023);
      softBox(bed, cream, x, top + 0.028, head + 0.23, width * 0.76, 0.084, 0.32, 0.039).name = 'Pillow';
      return bed;
    }

    function buildField() {
      const field = group('Garden bed');
      const { top, x, z, width, depth } = layout.field;
      box(field, soil, x, top / 2, z, width, top, depth).name = 'Soil';
      const boardY = (top + 0.014) / 2;
      for (const side of [-1, 1]) {
        box(field, wood, x + side * width / 2, boardY, z, 0.045, top + 0.014, depth + 0.045);
        box(field, wood, x, boardY, z + side * depth / 2, width, top + 0.014, 0.045);
      }
      for (const rowX of [-0.49, -0.195, -0.035]) {
        oval(field, furrow, rowX, top - 0.004, z, 0.060, 0.009, depth * 0.42);
      }
      return field;
    }

    function sprout(parent, x, z, size) {
      const y = layout.field.top;
      round(parent, leaf, x, y + size * 0.37, z, 0.009, size * 0.75);
      for (const side of [-1, 1]) {
        const blade = oval(parent, leaf, x + side * size * 0.22, y + size * 0.64, z,
          size * 0.32, size * 0.09, size * 0.16);
        blade.rotation.z = side * 0.53;
      }
    }

    function buildCounter() {
      const counter = group('Prep counter');
      const { top, z } = layout.counter;
      softBox(counter, lightWood, 0, top - 0.037, z, 1.06, 0.074, 0.50, 0.014).name = 'Worktop';
      for (const x of [-0.45, 0.45]) {
        for (const legZ of [z - 0.18, z + 0.18]) box(counter, wood, x, top / 2, legZ, 0.064, top, 0.064);
        box(counter, trim, x, 0.25, z, 0.049, 0.052, 0.38);
      }
      box(counter, wood, 0, top - 0.105, z + 0.18, 0.91, 0.072, 0.055);
      return counter;
    }

    function bowl(parent, contents) {
      const { top, bowlX, bowlZ } = layout.counter;
      const profile = [[0, 0], [0.095, 0], [0.12, 0.025], [0.16, 0.080], [0.173, 0.133],
        [0.157, 0.133], [0.145, 0.085], [0.110, 0.036], [0, 0.036]];
      const wall = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 24);
      mesh(parent, wall, cream, bowlX, top, bowlZ).name = 'Bowl';
      const rim = new T.TorusGeometry(0.165, 0.007, 6, 24);
      mesh(parent, rim, jade, bowlX, top + 0.126, bowlZ).rotation.x = Math.PI / 2;
      round(parent, contents, bowlX, top + 0.087, bowlZ, 0.146, 0.008);
    }

    const sets = { chair: buildChair(), bed: buildBed(), field: buildField(), counter: buildCounter() };
    const sow = group('Sowing props');
    const packet = group('Seed packet', sow);
    softBox(packet, paper, 0, 0.036, 0, 0.11, 0.142, 0.045, 0.008);
    box(packet, cream, 0, 0.037, 0.023, 0.072, 0.053, 0.004);
    oval(packet, leaf, 0, 0.037, 0.027, 0.018, 0.008, 0.004).rotation.z = -0.5;
    const seeds = [-0.021, 0, 0.022].map(x => oval(sow, batter,
      layout.field.x + x, layout.field.top, layout.field.z, 0.009, 0.007, 0.009));

    const watering = group('Watering props');
    const can = group('Watering can', watering);
    oval(can, jade, 0, -0.105, 0.01, 0.083, 0.072, 0.101);
    const handle = new T.TorusGeometry(0.054, 0.011, 6, 16);
    mesh(can, handle, jade, 0, -0.050, -0.035).rotation.y = Math.PI / 2;
    const spout = new T.Vector3(0, -0.054, 0.251);
    const spoutTube = round(can, jade, 0, -0.078, 0.162, 0.018, 0.177);
    spoutTube.rotation.x = 1.28;
    round(can, jade, spout.x, spout.y, spout.z, 0.032, 0.020).rotation.x = 1.28;
    const stream = round(watering, streamMaterial, layout.field.x, layout.field.top, layout.field.z, 0.011, 0);
    stream.name = 'Water stream';

    const harvest = group('Harvest props');
    const cropX = -0.255;
    const cropZ = 0.527;
    const cropY = layout.field.top + 0.105;
    for (const [x, z, size] of [[cropX, cropZ, 0.17], [-0.49, 0.68, 0.15], [-0.06, 0.72, 0.18]]) {
      sprout(harvest, x, z, size);
    }
    const fruit = oval(harvest, tomato, cropX, cropY, cropZ, 0.044, 0.041, 0.044);

    const stir = group('Stirring props');
    bowl(stir, batter);
    const spoon = group('Stirring spoon', stir);
    round(spoon, trim, 0, -0.036, 0, 0.009, 0.175);
    oval(spoon, wood, 0, -0.143, 0, 0.029, 0.039, 0.012);

    const wash = group('Washing props');
    bowl(wash, water);
    const serve = group('Serving props');
    const plateY = layout.counter.top + 0.014;
    oval(serve, cream, 0, plateY, 0.47, 0.181, 0.019, 0.139);
    for (const x of [-0.060, 0, 0.060]) oval(serve, tomato, x, plateY + 0.025, 0.47, 0.034, 0.016, 0.033);
    const settings = group('Table setting props');
    bowl(settings, cream);
    for (const x of [0.200, 0.227]) box(settings, trim, x, plateY, 0.43, 0.009, 0.009, 0.23);
    const props = new Map([
      ['Sow', sow], ['Water', watering], ['Harvest', harvest], ['Stir', stir],
      ['Wash', wash], ['Serve', serve], ['SetTable', settings]
    ]);

    const hands = {};
    model.traverse(object => {
      if (!object.isBone) return;
      const name = object.userData.name || object.name;
      if (name === 'hand.L' || name === 'handL') hands.left = object;
      if (name === 'hand.R' || name === 'handR') hands.right = object;
    });
    const up = new T.Vector3(0, 1, 0);
    const down = new T.Vector3(0, -1, 0);
    const grip = new T.Vector3();
    const start = new T.Vector3();
    const end = new T.Vector3();
    const direction = new T.Vector3();
    const clamp = T.MathUtils.clamp;
    const ease = T.MathUtils.smoothstep;
    let clip, activeSet, activeProps;
    let disposed = false;
    root.visible = false;

    function select(name) {
      if (disposed || clip === name) return;
      activeProps?.removeFromParent();
      activeSet?.removeFromParent();
      clip = name;
      activeSet = sets[stages.get(name)];
      activeProps = props.get(name);
      root.visible = Boolean(activeSet);
      if (activeSet) root.add(activeSet);
      if (activeProps) activeSet.add(activeProps);
    }

    function handPosition(output, hand, parent) {
      output.set(0, 0.046, 0);
      return parent.worldToLocal(hand.localToWorld(output));
    }

    function hold(object, hand) {
      object.visible = Boolean(hand);
      if (hand) handPosition(object.position, hand, object.parent);
      return object.visible;
    }

    function sample(phase) {
      if (!activeProps || disposed) return;
      const t = Number.isFinite(phase) ? clamp(phase, 0, 1) : 0;
      const field = layout.field;
      const counter = layout.counter;

      if (clip === 'Sow') {
        hold(packet, hands.left);
        packet.rotation.set(-0.18 * ease(t, 0.12, 0.35), -0.28, 0.23);
        seedFall(t);
      } else if (clip === 'Water') {
        const tilt = ease(t, 9 / 56, 18 / 56) * (1 - ease(t, 43 / 56, 49 / 56));
        const held = hold(can, hands.right);
        can.rotation.set(0.12 + 0.58 * tilt, -0.14 + 0.19 * ease(t, 0.37, 0.75), 0);
        stream.visible = held && t >= 18 / 56 && t <= 43 / 56;
        if (stream.visible) {
          can.updateMatrix();
          start.copy(spout).applyMatrix4(can.matrix);
          soilPoint(end, start.x + 0.035, field.top + 0.004, start.z + 0.055);
          direction.subVectors(end, start);
          stream.scale.y = direction.length();
          stream.position.lerpVectors(start, end, 0.5);
          stream.quaternion.setFromUnitVectors(up, direction.normalize());
        } else {
          stream.position.set(field.x, field.top, field.z);
          stream.scale.y = 0;
        }
      } else if (clip === 'Harvest') {
        const picked = t >= 23 / 46 && t < 40 / 46 && hands.right;
        if (picked) handPosition(fruit.position, hands.right, harvest);
        else fruit.position.set(cropX, cropY, cropZ);
        fruit.visible = Boolean(picked || t < 23 / 46);
      } else if (clip === 'Stir' && hold(spoon, hands.right)) {
        const engaged = ease(t, 8 / 66, 14 / 66) * (1 - ease(t, 52 / 66, 61 / 66));
        const dx = (spoon.position.x - counter.bowlX) * 0.58;
        const dz = (spoon.position.z - counter.bowlZ) * 0.58;
        end.set(counter.bowlX + clamp(dx, -0.075, 0.075), counter.top + 0.085,
          counter.bowlZ + clamp(dz, -0.075, 0.075));
        direction.subVectors(end, spoon.position).normalize();
        direction.lerp(down, 1 - engaged).normalize();
        spoon.quaternion.setFromUnitVectors(down, direction);
      }
    }

    function soilPoint(output, x, y, z) {
      const field = layout.field;
      const insetX = field.width / 2 - 0.053;
      const insetZ = field.depth / 2 - 0.033;
      output.set(clamp(x, field.x - insetX, field.x + insetX), y,
        clamp(z, field.z - insetZ, field.z + insetZ));
    }

    function seedFall(phase) {
      const surface = layout.field.top + 0.007;
      for (const [index, seed] of seeds.entries()) {
        const elapsed = (phase - 28 / 48 - index * 0.020) / 0.095;
        seed.visible = Boolean(hands.right) && elapsed >= 0 && elapsed <= 1;
        if (seed.visible) {
          handPosition(grip, hands.right, sow);
          const y = T.MathUtils.lerp(Math.max(surface, grip.y - 0.014), surface, elapsed * elapsed);
          soilPoint(seed.position, grip.x + (index - 1) * 0.025, y, grip.z + 0.022 + index * 0.015);
        }
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      root.clear();
      for (const geometry of geometries) geometry.dispose();
      for (const finish of materials) finish.dispose();
    }

    return { root, select, sample, dispose };
  }

  window.XiaomanCFixtures = { create };
})(window);
