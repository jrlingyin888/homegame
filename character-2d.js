/* Painted character layer for the courtyard trial. Positions remain in world space. */
(function () {
  'use strict';

  const headings = ['front', 'front-right', 'right', 'back-right', 'back', 'back-left', 'left', 'front-left'];
  const views = ['front', 'frontDiagonal', 'side', 'backDiagonal', 'back', 'backDiagonal', 'side', 'frontDiagonal'];
  const motionClips = new Set(['walk', 'carry', 'idle', 'carryIdle', 'stop', 'stopCan']);
  const octant = Math.PI / 4;

  function stepHeading(angle, previous) {
    if (previous !== null) {
      const change = angle - previous * octant;
      const distance = Math.abs(Math.atan2(Math.sin(change), Math.cos(change)));
      if (distance <= octant * .61) return previous;
    }
    return (Math.round(angle / octant) + 8) % 8;
  }

  window.Xiaoman2D = {
    create(T, scene, camera) {
      const art = JSON.parse(document.getElementById('xiaoman-sprite').textContent);
      let ready = false, disposed = false, heading = null, gestureSide = 1, displayedHeading = 'right';
      const atlas = new T.TextureLoader().load(art.image, () => {
        if (disposed) return;
        propAtlas.needsUpdate = true;
        ready = true;
      });
      atlas.colorSpace = T.SRGBColorSpace;
      atlas.generateMipmaps = false;
      atlas.minFilter = atlas.magFilter = T.LinearFilter;

      // Keep the art vertical in world space rather than tilting its head back
      // over the feet with the camera. The depth buffer then compares each
      // part of the drawing at its actual height against nearby furniture.
      const portrait = new T.PlaneGeometry(1, 1).translate(.5 - art.origin[0], .5 - art.origin[1], 0);
      const material = new T.MeshBasicMaterial({
        map: atlas, transparent: true, alphaTest: .07, depthWrite: false, toneMapped: false
      });
      const actor = new T.Mesh(portrait, material);
      actor.name = 'Painted Xiaoman';
      actor.visible = false;
      actor.renderOrder = 2;
      scene.add(actor);

      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = shadowCanvas.height = 48;
      const context = shadowCanvas.getContext('2d');
      const gradient = context.createRadialGradient(24, 24, 0, 24, 24, 23);
      gradient.addColorStop(0, 'rgba(57,43,29,0.46)');
      gradient.addColorStop(1, 'rgba(57,43,29,0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 48, 48);
      const shadowTexture = new T.CanvasTexture(shadowCanvas);
      const shadow = new T.Mesh(new T.PlaneGeometry(1.05, .64),
        new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.visible = false;
      scene.add(shadow);

      const count = 27;
      const dropletCoordinates = new T.BufferAttribute(new Float32Array(count * 3), 3)
        .setUsage(T.DynamicDrawUsage);
      const dropletGeometry = new T.BufferGeometry();
      dropletGeometry.setAttribute('position', dropletCoordinates);
      const waterMaterial = new T.PointsMaterial({
        color: '#a5e7eb', size: 3, sizeAttenuation: false, transparent: true, opacity: .86, depthWrite: false
      });
      const drops = new T.Points(dropletGeometry, waterMaterial);
      drops.visible = false;
      drops.frustumCulled = false;
      drops.renderOrder = 3;
      scene.add(drops);

      const cameraRight = new T.Vector3(), cameraUp = new T.Vector3(), cameraDepth = new T.Vector3();
      const spout = new T.Vector3(), landing = new T.Vector3();
      const bound = n => Math.max(0, Math.min(1, n));
      const tileWidth = 1 / art.cols, tileHeight = 1 / art.rows;
      const propAtlas = atlas.clone();
      const [canTile] = art.clips.can;
      propAtlas.repeat.set(tileWidth, tileHeight);
      propAtlas.offset.set(canTile % art.cols * tileWidth, 1 - (Math.floor(canTile / art.cols) + 1) * tileHeight);
      const groundCan = new T.Sprite(new T.SpriteMaterial({
        map: propAtlas, alphaTest: .07, depthWrite: false, toneMapped: false
      }));
      groundCan.center.set(...art.origin);
      groundCan.scale.copy(new T.Vector3(2.30 * 188 / 205, 2.30, 1));
      groundCan.visible = false;
      groundCan.renderOrder = 1;
      scene.add(groundCan);
      let priorFrame = -1, pour = 0;
      const updateTile = ([start, length], phase) => {
        const index = start + Math.min(length - 1, Math.floor(bound(phase) * length));
        if (index === priorFrame) return;
        const column = index % art.cols, row = Math.floor(index / art.cols);
        atlas.repeat.set(tileWidth, tileHeight);
        atlas.offset.set(column * tileWidth, 1 - (row + 1) * tileHeight);
        priorFrame = index;
      };

      function update({ clip, phase, position, ground, scale, direction, dt, time, target, reduced }) {
        if (!ready) return clip;
        cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
        cameraUp.setFromMatrixColumn(camera.matrixWorld, 1);
        cameraDepth.setFromMatrixColumn(camera.matrixWorld, 2);
        const side = cameraRight.x * direction[0] + cameraRight.z * direction[1];
        const forward = (cameraDepth.x * direction[0] + cameraDepth.z * direction[1])
          / Math.hypot(cameraDepth.x, cameraDepth.z);
        heading = stepHeading(Math.atan2(side, forward), heading);
        if (Math.abs(side) > .13) gestureSide = Math.sign(side);
        const pouring = clip === 'pour';
        const carrying = clip === 'carryIdle';
        if (pouring || carrying && pour > 0) {
          pour = reduced ? (pouring ? 1 : 0) : bound(pour + dt * (pouring ? 4.7 : -3.8));
          if (pour > 0) { clip = 'pour'; phase = pour; }
        } else {
          pour = 0;
        }

        const directional = motionClips.has(clip);
        const frames = directional ? art.directions?.[views[heading]]?.[clip] : null;
        const facing = directional && (frames || views[heading] === 'side')
          ? (heading > 4 ? -1 : 1) : gestureSide;
        displayedHeading = directional && (frames || views[heading] === 'side')
          ? headings[heading] : (facing < 0 ? 'left' : 'right');
        const screenHeight = 2.30 * scale;
        const height = screenHeight / cameraUp.y;
        const width = screenHeight * 188 / 205;
        actor.scale.set(facing * width, height, 1);
        actor.rotation.y = Math.atan2(cameraDepth.x, cameraDepth.z);
        actor.position.copy(position);
        actor.visible = true;
        updateTile(frames || art.clips[clip], phase);
        shadow.visible = !['sit', 'lie'].includes(clip);
        shadow.position.set(position.x, ground + .016, position.z);
        shadow.scale.set(scale, scale, 1);

        drops.visible = Boolean(pouring && pour > .80 && target);
        if (drops.visible) {
          spout.copy(actor.position)
            .addScaledVector(cameraRight, facing * (art.nozzle[0] - art.origin[0]) * width);
          spout.y += (art.nozzle[1] - art.origin[1]) * height;
          landing.set(target[0], target[1] + .025, target[2]);
          for (let i = 0; i < count; i++) {
            const t = ((reduced ? 0 : time * 2.55) + i * .107) % 1;
            const spread = (i % 5 - 2) * .033 * t;
            const rise = .23 * t * (1 - t);
            dropletCoordinates.setXYZ(i,
              T.MathUtils.lerp(spout.x, landing.x, t) + spread,
              T.MathUtils.lerp(spout.y, landing.y, t) + rise,
              T.MathUtils.lerp(spout.z, landing.z, t) - spread);
          }
          dropletCoordinates.needsUpdate = true;
        }
        return clip;
      }

      function dispose() {
        disposed = true;
        for (const object of [actor, shadow, drops, groundCan]) {
          object.removeFromParent();
          object.material.dispose();
        }
        shadow.geometry.dispose();
        drops.geometry.dispose();
        portrait.dispose();
        shadowTexture.dispose();
        propAtlas.dispose();
        atlas.dispose();
      }

      function placeCan(anchor, visible) {
        groundCan.position.copy(anchor);
        groundCan.visible = ready && visible;
      }

      return { get ready() { return ready; }, get facing() { return displayedHeading; }, update, placeCan, dispose };
    }
  };
}());
