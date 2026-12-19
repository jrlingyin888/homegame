(function () {
  'use strict';

  const canvas = document.getElementById('clip-stage');
  const status = document.getElementById('preview-status');
  const title = document.getElementById('clip-title');
  const clipId = document.getElementById('clip-id');
  const timeLabel = document.getElementById('clip-time');
  const timeline = document.getElementById('clip-timeline');
  const play = document.getElementById('clip-play');
  const repeatButton = document.getElementById('clip-repeat');
  const speedSelect = document.getElementById('clip-speed');
  const clipButtons = [...document.querySelectorAll('[data-clip]')];
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const closeup = document.getElementById('clip-closeup');
  const isC = document.body.dataset.variant === 'c';
  const front = isC ? -0.49 : 0.23;
  const orbitStep = Math.PI / 6;
  const T = window.THREE;

  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function disposeModel(model) {
    const resources = new Set();
    model.traverse(object => {
      if (!object.isMesh) return;
      resources.add(object.geometry);
      if (object.isSkinnedMesh) resources.add(object.skeleton);
      for (const material of [].concat(object.material)) {
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value?.isTexture) resources.add(value);
        }
      }
    });
    for (const resource of resources) resource.dispose();
  }

  async function start() {
    if (!T || typeof window.XiaomanCharacter?.load !== 'function') {
      showStatus('无法加载角色预览所需的文件。');
      return;
    }

    showStatus('正在加载小满…');
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (error) {
      showStatus('此浏览器暂时无法开启 3D 预览。');
      console.error(error);
      return;
    }

    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;

    const stage = new T.Scene();
    const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 60);
    const character = new T.Group();
    stage.add(character);

    const key = new T.DirectionalLight(0xffe8cd, 2.3);
    key.position.set(-3.1, 7.5, 3.6);
    key.target.position.y = 1.1;
    key.castShadow = true;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 16 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.015;
    const fill = new T.DirectionalLight(0xeaf1ff, 0.95);
    fill.position.set(4, 2, 4);
    const rim = new T.DirectionalLight(0xffe8ba, 1.65);
    rim.position.set(2, 4, -4);
    stage.add(key, key.target, fill, rim, new T.HemisphereLight(0xfffaf0, 0xc3ad9e, 1.55));

    const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: 0x695139, opacity: 0.145 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    stage.add(floor);

    const events = new AbortController();
    const listenerOptions = { signal: events.signal };
    const clipFrames = new Map();
    const viewport = { width: 0, height: 0, pixelRatio: 0 };
    const viewCenter = new T.Vector3();
    let model, mixer, clip, action, frame, selectedButton, fixtures, head;
    let detailView = false;
    let animationFrame = null;
    let lastFrameTime = null;
    let time = 0;
    let speed = Number(speedSelect.value);
    let repeat = true;
    let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let yaw = front;
    let drag = null;
    let suspended = false;
    let contextLost = false;
    let disposed = false;

    function playingNow() {
      return playing && clip.duration > 0 && (repeat || time < clip.duration);
    }

    function requestFrame() {
      if (animationFrame === null && clip && !disposed && !suspended && !contextLost && !document.hidden) {
        animationFrame = window.requestAnimationFrame(paint);
      }
    }

    function stopFrame() {
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
      lastFrameTime = null;
    }

    // Manual sampling keeps scrubbing, looping and the exact final pose on the same clock.
    function sample(seconds) {
      action.time = seconds;
      mixer.update(0);
      fixtures?.sample(clip.duration ? seconds / clip.duration : 0);
    }

    function advanceClock(now) {
      const frameTime = Math.max(now, lastFrameTime ?? now);
      if (lastFrameTime !== null && playingNow()) {
        const elapsed = (frameTime - lastFrameTime) / 1000;
        time += elapsed * speed;
        time = repeat ? time % clip.duration : Math.min(time, clip.duration);
      }
      lastFrameTime = playingNow() ? frameTime : null;
    }

    function updatePlayback() {
      play.textContent = playingNow() ? '暂停' : time >= clip.duration ? '重新播放' : '播放';
      repeatButton.setAttribute('aria-pressed', String(repeat));
    }

    function updateTimeline() {
      const timeText = `${time.toFixed(2)} / ${clip.duration.toFixed(2)} 秒`;
      timeline.value = time;
      if (timeLabel.textContent !== timeText) {
        timeLabel.textContent = timeText;
        timeline.setAttribute('aria-valuetext', timeText);
      }
    }

    function frameClip() {
      if (clipFrames.has(clip)) return clipFrames.get(clip);

      // Fit the whole movement once so the framing stays still as joints move.
      const bounds = new T.Box3();
      const poseBounds = new T.Box3();
      for (let pose = 0; pose <= 6; pose++) {
        sample(clip.duration * pose / 6);
        character.updateMatrixWorld(true);
        bounds.union(poseBounds.setFromObject(character, true));
      }
      const size = bounds.getSize(new T.Vector3());
      const restingOnBack = clip.name === 'LieIdle' || (isC && ['LieDown', 'GetUp'].includes(clip.name));
      const fit = {
        center: bounds.getCenter(new T.Vector3()),
        height: size.y,
        diameter: Math.hypot(size.x, size.z),
        floorY: isC ? -.018 : bounds.min.y < 0.18 ? Math.min(0, bounds.min.y) - 0.025 : null,
        tilt: restingOnBack ? 0.57 : 0.22,
        yawOffset: restingOnBack ? (isC ? -0.74 : 0.85) : 0
      };
      clipFrames.set(clip, fit);
      return fit;
    }

    function updateCamera() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return false;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
      if (width !== viewport.width || height !== viewport.height || pixelRatio !== viewport.pixelRatio) {
        Object.assign(viewport, { width, height, pixelRatio });
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
      }

      const aspect = width / height;
      const verticalSpan = frame.height * Math.cos(frame.tilt) + frame.diameter * Math.sin(frame.tilt);
      const tilt = detailView ? 0.11 : frame.tilt;
      const halfHeight = detailView ? Math.max(.51, .43 / aspect)
        : Math.max(1.05, verticalSpan * 0.63, frame.diameter * 0.63 / aspect);
      const halfWidth = halfHeight * aspect;
      Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
      camera.updateProjectionMatrix();
      viewCenter.copy(frame.center);
      if (detailView && head) {
        head.getWorldPosition(viewCenter);
        viewCenter.y += .16;
      }
      const reach = 8 * Math.cos(tilt);
      const angle = yaw + (detailView ? 0 : frame.yawOffset);
      camera.position.set(viewCenter.x + reach * Math.sin(angle), viewCenter.y + 8 * Math.sin(tilt),
        viewCenter.z + reach * Math.cos(angle));
      camera.lookAt(viewCenter);
      return true;
    }

    function setDetail(value) {
      detailView = value;
      closeup.setAttribute('aria-pressed', String(value));
      closeup.textContent = value ? '看全身' : '近看';
    }

    function paint(now) {
      animationFrame = null;
      const wasPlaying = playingNow();
      advanceClock(now);
      sample(time);
      const hasViewport = updateCamera();
      updateTimeline();
      if (wasPlaying !== playingNow()) updatePlayback();
      if (hasViewport) {
        renderer.render(stage, camera);
        if (playingNow()) requestFrame();
      } else {
        lastFrameTime = null;
      }
    }

    function selectClip(button, selected) {
      if (selectedButton) selectedButton.setAttribute('aria-pressed', 'false');
      selectedButton = button;
      selectedButton.setAttribute('aria-pressed', 'true');
      setDetail(false);
      mixer.stopAllAction();
      clip = selected;
      action = mixer.clipAction(clip).reset().play();
      fixtures?.select(clip.name);
      frame = frameClip();
      floor.visible = frame.floorY !== null;
      floor.position.y = frame.floorY ?? 0;
      time = 0;
      lastFrameTime = null;
      timeline.max = clip.duration;
      timeline.disabled = clip.duration === 0;
      play.disabled = clip.duration === 0;
      title.textContent = button.querySelector('span').textContent;
      clipId.textContent = clip.name;
      updatePlayback();
      updateTimeline();
      requestFrame();
    }

    function rotate(delta) {
      yaw = (yaw + delta) % (2 * Math.PI);
      requestFrame();
    }

    function finalizeDrag(event) {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      delete canvas.dataset.dragging;
    }

    const observer = new ResizeObserver(requestFrame);

    function dispose() {
      disposed = true;
      stopFrame();
      events.abort();
      observer.disconnect();
      if (mixer) {
        mixer.stopAllAction();
        mixer.uncacheRoot(model);
      }
      fixtures?.dispose();
      if (model) disposeModel(model);
      floor.geometry.dispose();
      floor.material.dispose();
      key.shadow.dispose();
      renderer.dispose();
    }

    window.addEventListener('pagehide', event => {
      suspended = true;
      stopFrame();
      if (!event.persisted) dispose();
    }, listenerOptions);
    window.addEventListener('pageshow', () => {
      suspended = false;
      requestFrame();
    }, listenerOptions);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopFrame();
      else requestFrame();
    }, listenerOptions);
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      contextLost = true;
      stopFrame();
      showStatus('正在恢复 3D 预览…');
    }, listenerOptions);
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      showStatus(clip ? '' : '正在加载小满…');
      requestFrame();
    }, listenerOptions);

    try {
      const loaded = await window.XiaomanCharacter.load();
      if (disposed) {
        disposeModel(loaded.scene);
        return;
      }
      model = loaded.scene;
      const clips = new Map(loaded.animations.map(animation => [animation.name, animation]));
      const available = clipButtons.filter(button => clips.has(button.dataset.clip));
      if (!available.length) throw new Error('角色文件缺少可预览的动作');

      model.updateMatrixWorld(true);
      const rest = new T.Box3().setFromObject(model, true);
      const restHeight = rest.max.y - rest.min.y;
      if (!Number.isFinite(restHeight) || restHeight <= 0) throw new Error('角色模型尺寸无效');
      const scale = 2.5 / restHeight;
      const center = rest.getCenter(new T.Vector3());
      character.scale.setScalar(scale);
      character.position.set(-center.x * scale, -rest.min.y * scale, -center.z * scale);
      character.add(model);
      model.traverse(object => {
        if (object.isMesh) object.castShadow = true;
        if (object.isSkinnedMesh) object.frustumCulled = false;
        if (object.isBone && (object.name === 'head' || object.userData.name === 'head')) head = object;
      });
      mixer = new T.AnimationMixer(model);
      fixtures = window.XiaomanCFixtures?.create(T, character, model);

      for (const button of available) {
        button.disabled = false;
        button.addEventListener('click', event => {
          selectClip(button, clips.get(button.dataset.clip));
          const view = canvas.getBoundingClientRect();
          if (event.detail && view.top < -view.height / 3) canvas.scrollIntoView({ block: 'start' });
        }, listenerOptions);
      }
      const first = available.find(button => button.dataset.clip === 'Idle') || available[0];
      selectClip(first, clips.get(first.dataset.clip));

      play.addEventListener('click', () => {
        const wasPlaying = playingNow();
        if (wasPlaying) advanceClock(performance.now());
        playing = !wasPlaying;
        if (playing && time >= clip.duration) time = 0;
        lastFrameTime = null;
        updatePlayback();
        updateTimeline();
        requestFrame();
      }, listenerOptions);
      repeatButton.addEventListener('click', () => {
        advanceClock(performance.now());
        repeat = !repeat;
        if (repeat && playing && time >= clip.duration) time = 0;
        updatePlayback();
        requestFrame();
      }, listenerOptions);
      speedSelect.addEventListener('change', () => {
        advanceClock(performance.now());
        speed = Number(speedSelect.value);
        updatePlayback();
        requestFrame();
      }, listenerOptions);
      timeline.addEventListener('input', () => {
        playing = false;
        time = timeline.valueAsNumber;
        lastFrameTime = null;
        updatePlayback();
        requestFrame();
      }, listenerOptions);

      for (const button of viewButtons) {
        button.addEventListener('click', () => {
          if (button.dataset.view === 'closeup') {
            setDetail(!detailView);
            requestFrame();
          } else if (button.dataset.view === 'reset') {
            yaw = front;
            setDetail(false);
            requestFrame();
          } else {
            rotate(button.dataset.view === 'left' ? -orbitStep : orbitStep);
          }
        }, listenerOptions);
      }
      closeup.hidden = !isC || !head;
      canvas.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        rotate(event.key === 'ArrowLeft' ? -orbitStep : orbitStep);
      }, listenerOptions);
      canvas.addEventListener('pointerdown', event => {
        if (drag || !event.isPrimary || event.button !== 0) return;
        drag = { id: event.pointerId, x: event.clientX };
        canvas.dataset.dragging = '';
        canvas.setPointerCapture(event.pointerId);
      }, listenerOptions);
      canvas.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        rotate((drag.x - event.clientX) / Math.max(120, canvas.clientWidth) * Math.PI);
        drag.x = event.clientX;
      }, listenerOptions);
      canvas.addEventListener('pointerup', finalizeDrag, listenerOptions);
      canvas.addEventListener('pointercancel', finalizeDrag, listenerOptions);
      canvas.addEventListener('lostpointercapture', finalizeDrag, listenerOptions);

      for (const button of [repeatButton, speedSelect, ...viewButtons]) button.disabled = false;
      canvas.tabIndex = 0;
      canvas.dataset.ready = '';
      observer.observe(canvas);
      window.addEventListener('resize', requestFrame, listenerOptions);
      if (!contextLost) showStatus('');
    } catch (error) {
      if (disposed) return;
      for (const control of [...clipButtons, ...viewButtons, play, repeatButton, speedSelect, timeline]) control.disabled = true;
      showStatus('小满的角色文件未能加载，请重新打开预览。');
      console.error(error);
      dispose();
    }
  }

  start();
}());
