const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const bytesAt = filename => fs.readFileSync(path.join(root, filename));

test('the C design has its own ponytail rig and playable actions', () => {
  const model = bytesAt('assets/xiaoman-c.glb');
  assert.equal(model.toString('ascii', 0, 4), 'glTF');
  const json = JSON.parse(model.toString('utf8', 20, 20 + model.readUInt32LE(12)));
  assert.match(json.asset.generator, /Blender/);
  assert.ok(json.skins.some(skin => skin.joints.some(index => /ponytail/i.test(json.nodes[index].name))));
  assert.equal(json.animations.length, 20);
  for (const name of ['Walk', 'Sow', 'Stir', 'SitDown', 'SitIdle', 'StandUp', 'LieDown', 'LieIdle', 'GetUp']) {
    const clip = json.animations.find(item => item.name === name);
    assert.ok(clip?.channels.length >= 6, name);
  }
  const walk = json.animations.find(item => item.name === 'Walk');
  assert.equal(walk.channels.filter(channel =>
    channel.target.path === 'rotation' && /ponytail/.test(json.nodes[channel.target.node].name)).length, 2);
  const materials = new Map(json.meshes.flatMap(mesh => mesh.primitives)
    .map(primitive => [json.materials[primitive.material].name, primitive.attributes]));
  assert.ok('COLOR_0' in materials.get('Xiaoman C / Skin'));
  for (const cloth of ['Denim', 'Cotton']) {
    const accessor = json.accessors[materials.get('Xiaoman C / ' + cloth).COLOR_0];
    if (accessor) {
      const view = json.bufferViews[accessor.bufferView];
      const offset = 28 + model.readUInt32LE(12) + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      assert.equal(accessor.componentType, 5126);
      assert.equal(model.readFloatLE(offset), 1, cloth + ' must keep its own color');
      assert.equal(model.readFloatLE(offset + 8), 1, cloth + ' must keep its own color');
    }
  }
  assert.notDeepEqual(model, bytesAt('assets/xiaoman.glb'));
});

test('C preview and gameplay both embed the same model and have distinct filenames', () => {
  const model = bytesAt('assets/xiaoman-c.glb').toString('base64');
  for (const filename of ['小满 C 版动作预览.html', '小满 C 版试玩.html']) {
    const html = bytesAt('release/' + filename).toString('utf8');
    assert.ok(html.includes('data-variant="c"'));
    assert.ok(html.includes(model));
  }
});
