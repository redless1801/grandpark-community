'use strict';

const sceneViewpoints = {
  study: [
    { id: 'overview', name: '전체 보기', theta: -.59, elevation: .61 },
    { id: 'front', name: '정면 보기', position: [.5, 1.45, .96], target: [.5, 1.45, .12] },
    { id: 'window', name: '창과 테이블', position: [.12, 1.62, .88], target: [.72, .92, .20] },
  ],
  library: [
    { id: 'overview', name: '전체 보기', theta: -2.70, elevation: .62 },
    { id: 'front', name: '정면 보기', position: [.50, 1.45, .18], target: [.50, 1.45, .93] },
    { id: 'entrance', name: '출입구에서 책장 쪽', position: [.64, 1.58, .15], target: [.14, .98, .72] },
    { id: 'bench', name: '고정 벤치 쪽', position: [.68, 1.54, .46], target: [.96, 1.05, .52] },
    { id: 'shelf-west', name: '왼쪽 고정 책장', position: [.15, 1.52, .46], target: [.10, 1.13, .97] },
    { id: 'shelf-east', name: '오른쪽 고정 책장', position: [.76, 1.52, .46], target: [.805, 1.13, .97] },
    { id: 'window', name: '창과 책장 쪽', position: [.35, 1.60, .38], target: [.04, 1.05, .77] },
  ],
};

const roomPhotoDescriptions = {
  study: '창가 롤 블라인드, 짙은 회색 바닥, 목재 테이블과 검은 의자',
  library: '밝은 목재 고정 책장, 크림색 벤치와 검은 펜던트 조명, 유리 양개문',
};

let currentRoomScene;
let sceneVisit = 0;
let engine;
const sceneCameras = {};
const clampValue = (n, min, max) => Math.min(max, Math.max(min, n));

function sceneMarkup(room) {
  const presets = sceneViewpoints[room];
  return `<div class="scene-editor">
    <div class="scene-toolbar">
      <label class="scene-view-label">시점
        <select id="scene-viewpoint" data-scene-action="viewpoint" aria-label="3D 시점">
          ${presets.map(({ id, name }) => `<option value="${id}">${name}</option>`).join('')}
        </select>
      </label>
      <div class="scene-camera-tools" aria-label="3D 카메라 조작">
        <button type="button" class="secondary scene-control" data-scene-action="left" aria-label="왼쪽으로 보기 회전" title="왼쪽 회전">↶</button>
        <button type="button" class="secondary scene-control" data-scene-action="right" aria-label="오른쪽으로 보기 회전" title="오른쪽 회전">↷</button>
        <button type="button" class="secondary scene-control" data-scene-action="zoom-in" aria-label="3D 확대" title="확대">${icon('plus')}</button>
        <button type="button" class="secondary scene-control" data-scene-action="zoom-out" aria-label="3D 축소" title="축소">${icon('minus')}</button>
        <button type="button" class="secondary" data-scene-action="reset" aria-label="3D 전체 보기 초기화">초기화</button>
      </div>
    </div>
    <div class="scene-surface" id="scene-surface" tabindex="0" role="region" aria-label="${views[room]} 3D 배치도" aria-describedby="scene-furniture-hint">
      <div class="scene-loading" id="scene-loading" role="status">3D 공간을 여는 중입니다…</div>
      <p class="scene-move-status" id="scene-move-status" role="status" hidden></p>
    </div>
    <div class="scene-bottom">
      <label class="scene-view-label">가구 선택 <select id="scene-furniture" data-scene-action="select" aria-label="3D에서 선택할 가구"></select></label>
      <span id="scene-furniture-hint">왼쪽 버튼으로 가구를 끌거나 빈 바닥에서 회전하세요. 오른쪽 버튼으로 끌거나 방향키를 누르면 화면이 이동합니다.</span>
    </div>
  </div>`;
}

function releaseRoomScene() {
  sceneVisit += 1;
  currentRoomScene?.dispose();
  currentRoomScene = null;
}

function loadRoomEngine() {
  return engine ??= Promise.all([import('/vendor/three.module.min.js'), import('/room-models.js?v=10')]).catch((error) => {
    engine = undefined;
    throw error;
  });
}

async function beginRoomScene(room) {
  const holder = byId('scene-surface');
  if (!holder) return;
  const visit = sceneVisit;
  try {
    const [three, models] = await loadRoomEngine();
    if (visit !== sceneVisit || !holder.isConnected) return;
    currentRoomScene = new RoomScene(three, models, room, holder);
    byId('scene-loading').hidden = true;
    currentRoomScene.refresh();
  } catch {
    if (visit !== sceneVisit || !holder.isConnected) return;
    currentRoomScene?.dispose();
    currentRoomScene = null;
    byId('scene-loading').textContent = '이 브라우저에서 3D를 열 수 없습니다. 평면도·배치에서 가구를 편집할 수 있습니다.';
    byId('scene-loading').hidden = false;
  }
}

function sceneCaptureCanvas(scene) {
  const { canvas } = scene;
  const capture = document.createElement('canvas');
  capture.width = canvas.width;
  capture.height = canvas.height;
  const context = capture.getContext('2d');
  const background = context.createRadialGradient(capture.width * .43, capture.height * .28, 0,
    capture.width * .43, capture.height * .28, Math.max(capture.width, capture.height) * .7);
  background.addColorStop(0, '#f8faf4');
  background.addColorStop(.6, '#e7ede5');
  background.addColorStop(1, '#dce6df');
  context.fillStyle = background;
  context.fillRect(0, 0, capture.width, capture.height);
  scene.draw();
  context.drawImage(canvas, 0, 0);
  if (scene.measurementLayer && !scene.measurementLayer.hidden) context.drawImage(scene.measurementLayer, 0, 0);
  return capture;
}

async function roomSceneCapture(room, data, items) {
  const [three, models] = await loadRoomEngine();
  const scene = new RoomScene(three, models, room);
  try {
    scene.refresh(data, items);
    return sceneCaptureCanvas(scene);
  } finally {
    scene.dispose();
  }
}

function refreshRoomScene() {
  currentRoomScene?.refresh();
}

const photoColors = new Map();

function readPhotoColor(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 40;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, 40, 40);
        const { data } = ctx.getImageData(0, 0, 40, 40);
        const bins = new Map();
        for (let y = 6; y < 34; y++) for (let x = 6; x < 34; x++) {
          const i = (y * 40 + x) * 4;
          const [r, g, b, alpha] = data.subarray(i, i + 4);
          const bright = Math.max(r, g, b);
          const dark = Math.min(r, g, b);
          if (alpha < 180 || (dark > 219 && bright - dark < 27)) continue;
          const key = [r, g, b].map((value) => Math.floor(value / 24)).join(',');
          const bin = bins.get(key) || { weight: 0, channels: [0, 0, 0] };
          const weight = (1 + (bright - dark) / 90) * (1 - (Math.abs(x - 20) + Math.abs(y - 20)) / 65);
          bin.weight += weight;
          [r, g, b].forEach((value, k) => { bin.channels[k] += value * weight; });
          bins.set(key, bin);
        }
        const best = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
        resolve(best && best.weight >= 12 ? '#' + best.channels.map((value) =>
          Math.round(value / best.weight).toString(16).padStart(2, '0')).join('') : '');
      } catch {
        resolve('');
      }
    };
    image.onerror = () => resolve('');
    image.src = src;
  });
}

function placedFurnitureOptions(room) {
  const items = plannerItems();
  const counts = {};
  const selected = selectedFurniture[room];
  return '<option value="">가구 선택</option>' + items.map((item) => {
    const key = item.productId || item.variant || item.kind;
    counts[key] = (counts[key] ?? 0) + 1;
    const label = furnitureLabel(item);
    const location = furnitureSurfaceName(room, item);
    return `<option value="${esc(item.id)}" ${selected === item.id ? 'selected' : ''}>${esc(label)} ${counts[key]}${location ? ` · ${esc(location)}` : ''}</option>`;
  }).join('');
}

class RoomScene {
  constructor(three, models, room, holder) {
    this.three = three;
    this.models = models;
    this.room = room;
    this.pendingPhotoColors = new Set();
    this.holder = holder;
    this.floor = floorPlans[room];
    this.abort = new AbortController();
    this.renderer = new three.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(holder ? Math.min(window.devicePixelRatio, 1.8) : 1);
    this.renderer.outputColorSpace = three.SRGBColorSpace;
    this.renderer.toneMapping = three.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.23;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.dataset.room = room;
    holder?.prepend(this.canvas);

    this.scene = new three.Scene();
    this.camera = new three.PerspectiveCamera(43, 1, .035, 120);
    this.pointer = new three.Vector2();
    this.ray = new three.Raycaster();
    this.floorPlane = new three.Plane(new three.Vector3(0, 1, 0), -.02);
    this.scene.add(new three.HemisphereLight('#f0f4f3', '#776a58', 2.15));
    const sunlight = new three.DirectionalLight('#fff3dc', 2.3);
    sunlight.position.set(-3, 9, -4);
    this.scene.add(sunlight);
    const fill = new three.DirectionalLight('#dce9fd', .87);
    fill.position.set(4, 5, 10);
    this.scene.add(fill);
    this.itemsGroup = new three.Group();
    this.scene.add(this.itemsGroup);
    this.meshes = new Map();

    if (!holder) {
      this.resize(1440, 900);
      this.setViewpoint('overview');
      return;
    }
    const { signal } = this.abort;
    this.canvas.addEventListener('pointerdown', (event) => this.pointerDown(event), { signal });
    this.canvas.addEventListener('pointermove', (event) => this.pointerMove(event), { signal });
    this.canvas.addEventListener('pointerup', (event) => this.pointerUp(event), { signal });
    this.canvas.addEventListener('pointercancel', (event) => this.pointerUp(event), { signal });
    this.canvas.addEventListener('lostpointercapture', (event) => this.pointerUp(event), { signal });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    this.canvas.addEventListener('wheel', (event) => {
      if (this.gesture?.item) return;
      event.preventDefault();
      this.zoom(Math.exp(clampValue(event.deltaY, -400, 400) * -.0015));
    }, { signal, passive: false });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(holder);
    this.resize();
    const saved = sceneCameras[room];
    if (saved) {
      this.cameraSettings = { ...saved };
      byId('scene-viewpoint').value = saved.preset;
      this.updateCamera();
    } else {
      this.setViewpoint('overview');
    }
  }

  resize(width = this.holder.clientWidth, height = this.holder.clientHeight) {
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.cameraSettings) this.updateCamera();
  }

  setViewpoint(id) {
    const THREE = this.three;
    const presets = sceneViewpoints[this.room];
    const preset = presets.find((entry) => entry.id === id) ?? presets[0];
    const w = this.floor.width / 100;
    const d = this.floor.depth / 100;
    const target = preset.target
      ? new THREE.Vector3(preset.target[0] * w, preset.target[1], preset.target[2] * d)
      : new THREE.Vector3(w / 2, .48, d / 2);
    if (preset.position) {
      const offset = new THREE.Vector3(preset.position[0] * w, preset.position[1], preset.position[2] * d).sub(target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      this.cameraSettings = { preset: preset.id, target, theta: spherical.theta,
        elevation: Math.PI / 2 - spherical.phi, radius: spherical.radius, zoom: 1 };
    } else {
      this.cameraSettings = { preset: preset.id, target, theta: preset.theta, elevation: preset.elevation, radius: null, zoom: 1 };
    }
    if (this.holder) byId('scene-viewpoint').value = preset.id;
    this.updateCamera();
  }

  updateCamera() {
    const { theta, elevation, zoom, radius, target } = this.cameraSettings;
    const maxDimension = Math.max(this.floor.width, this.floor.depth) / 100;
    const fit = Math.max(.80, 1.73 / this.camera.aspect) * maxDimension * (this.room === 'library' ? 1.11 : 1.29);
    const distance = (radius ?? fit) / zoom;
    this.camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, theta).add(target);
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
    if (this.holder) sceneCameras[this.room] = { ...this.cameraSettings };
    this.draw();
  }

  draw() {
    if (this.architecture) {
      this.models.setCutaway(this.architecture, this.camera, this.floor);
      for (const node of [...this.itemsGroup.children, this.marker].filter(Boolean)) {
        const side = node.userData.surfaceSide;
        node.visible = !side || this.architecture.sides[side].visible;
      }
    }
    this.renderer.render(this.scene, this.camera);
    if (this.holder) this.drawMeasurement();
  }

  drawMeasurement() {
    const { points } = roomMeasurements[this.room];
    if (!points.length) {
      if (this.measurementLayer) this.measurementLayer.hidden = true;
      return;
    }
    if (!this.measurementLayer) {
      this.measurementLayer = document.createElement('canvas');
      this.measurementLayer.className = 'scene-measurement';
      this.measurementLayer.setAttribute('aria-hidden', 'true');
      this.holder.append(this.measurementLayer);
    }
    const layer = this.measurementLayer;
    layer.hidden = false;
    if (layer.width !== this.canvas.width) layer.width = this.canvas.width;
    if (layer.height !== this.canvas.height) layer.height = this.canvas.height;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const ctx = layer.getContext('2d');
    ctx.setTransform(layer.width / width, 0, 0, layer.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const projected = points.map(({ x, y }) => {
      const point = new this.three.Vector3(x / 100, .02, y / 100).project(this.camera);
      return Math.abs(point.z) < 1 ? { x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2 } : null;
    });
    const [start, end] = projected;
    if (start && end) {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#fffdf5';
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#086558';
      ctx.stroke();
      const label = measuredDistance(points);
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const padding = 7;
      const half = ctx.measureText(label).width / 2 + padding;
      const x = (start.x + end.x) / 2;
      const y = (start.y + end.y) / 2 - 16;
      ctx.fillStyle = '#086558';
      ctx.beginPath();
      ctx.roundRect(x - half, y - 11, half * 2, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#fffdf5';
      ctx.fillText(label, x, y);
    }
    for (const point of projected.filter(Boolean)) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#086558';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fffdf5';
      ctx.stroke();
    }
  }

  orbit(dx, dy) {
    const camera = this.cameraSettings;
    camera.theta -= dx;
    camera.elevation = clampValue(camera.elevation + dy, -.16, 1.44);
    this.updateCamera();
  }

  zoom(factor) {
    const camera = this.cameraSettings;
    camera.zoom = clampValue(camera.zoom * factor, .47, 2.8);
    this.updateCamera();
  }

  pan(horizontal, vertical, step) {
    const target = this.cameraSettings.target.clone();
    const screenAxis = new this.three.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    target.addScaledVector(screenAxis, horizontal * step);
    screenAxis.setFromMatrixColumn(this.camera.matrixWorld, 1);
    target.addScaledVector(screenAxis, vertical * step);
    target.x = clampValue(target.x, -1, this.floor.width / 100 + 1);
    target.y = clampValue(target.y, -1, 3.2);
    target.z = clampValue(target.z, -1, this.floor.depth / 100 + 1);
    this.cameraSettings.target = target;
    this.updateCamera();
  }

  furnitureAppearance(item, product) {
    const model = placedModel(item, productModel(product, item.kind));
    const image = cataloguePhoto(product);
    const seedImage = initial.products.find((entry) => entry.id === product?.id)?.image;
    if (model.finish || model.customColor || !image || product?.model?.color || model.optionColor || (model.color && image === seedImage)) return model;
    let cached = photoColors.get(image);
    if (!this.holder) return cached?.color ? { ...model, color: cached.color } : model;
    if (!cached) {
      cached = { promise: readPhotoColor(image).then((color) => { cached.color = color; }) };
      if (photoColors.size >= 120) photoColors.delete(photoColors.keys().next().value);
      photoColors.set(image, cached);
    }
    if (cached.color === undefined && !this.pendingPhotoColors.has(image)) {
      this.pendingPhotoColors.add(image);
      cached.promise.then(() => {
        this.pendingPhotoColors.delete(image);
        if (currentRoomScene === this) this.refresh();
      });
    }
    return cached.color ? { ...model, color: cached.color } : model;
  }

  refresh(data = state, items = plannerItems()) {
    const mat = data.planner.mat;
    const doors = roomDoors(this.room, mat);
    this.matCutout = doorMatCutout(this.room, doors);
    const key = JSON.stringify(doors);
    if (this.architectureKey !== key) {
      if (this.architecture) this.models.disposeSceneObject(this.architecture.root);
      this.architecture = this.models.buildRoom(this.scene, this.room, this.floor, doors, fixedFurnitureDimensions);
      this.architectureKey = key;
    }
    const plan = this.room === 'library' && mat.visible ? matPlan(mat) : null;
    const count = plan ? purchaseQuantity(mat) : 0;
    if (this.overlayKey !== key || this.overlayPlan !== plan || this.overlayCount !== count) {
      if (this.overlay) this.models.disposeSceneObject(this.overlay);
      this.overlay = this.models.buildFloorOverlay(this.floor, doors, this.matCutout, plan, count);
      this.scene.add(this.overlay);
      this.overlayKey = key;
      this.overlayPlan = plan;
      this.overlayCount = count;
    }
    const ids = new Set(items.map(({ id }) => id));
    for (const [id, { node }] of this.meshes) {
      if (ids.has(id)) continue;
      this.models.disposeSceneObject(node);
      this.meshes.delete(id);
    }
    for (const item of items) {
      const product = furnitureProduct(item, data);
      const model = this.furnitureAppearance(item, product);
      const shape = JSON.stringify([item.kind, item.productId, item.w, item.h, item.rotation, model]);
      let entry = this.meshes.get(item.id);
      if (entry?.shape !== shape) {
        if (entry) this.models.disposeSceneObject(entry.node);
        const node = this.models.buildFurniture(item, furnitureTypes[item.kind], model);
        this.itemsGroup.add(node);
        entry = { shape, node };
        this.meshes.set(item.id, entry);
      }
      this.positionItem(entry.node, item);
    }
    if (this.holder) {
      const selected = items.find((item) => item.id === selectedFurniture[this.room]);
      this.highlight(selected, selected && !furnitureFits(this.room, selected, items, mat));
      byId('scene-furniture').innerHTML = placedFurnitureOptions(this.room);
    }
    this.draw();
  }

  positionItem(node, item) {
    const x = item.x + item.w / 2;
    const y = item.y + item.h / 2;
    const cutout = this.matCutout;
    const bare = cutout && x >= cutout.x && x < cutout.x + cutout.w && y >= cutout.y && y < cutout.y + cutout.h;
    const onMat = !bare && this.overlayPlan?.cells.some((cell, index) => index < this.overlayCount &&
      x >= cell.x && x < cell.x + cell.w && y >= cell.y && y < cell.y + cell.h);
    const surface = roomSurfaces[this.room][item.surface];
    node.userData.surfaceSide = surface?.side;
    node.position.set(x / 100, surface ? surface.lift / 100 + .002 : onMat ? .021 : .001, y / 100);
  }

  highlight(item, blocked = false) {
    if (!item) {
      if (this.marker) this.models.disposeSceneObject(this.marker);
      this.marker = null;
      return;
    }
    const rounded = isTable(item.kind) && (item.tableShape === 'round' ||
      (!item.tableShape && productModel(furnitureProduct(item), item.kind).shape === 'oval'));
    const key = `${item.w}/${item.h}/${blocked}/${rounded}`;
    if (!this.marker || key !== this.markerKey) {
      if (this.marker) this.models.disposeSceneObject(this.marker);
      this.marker = this.models.outlineFurniture(item, blocked ? '#e87861' : '#76b98b', rounded);
      this.markerKey = key;
      this.scene.add(this.marker);
    }
    this.positionItem(this.marker, item);
    this.marker.position.y += .007;
  }

  aimRay(event) {
    const bounds = this.canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    this.pointer.set(x * 2 - 1, 1 - y * 2);
    this.ray.setFromCamera(this.pointer, this.camera);
  }

  groundPoint() {
    return this.ray.ray.intersectPlane(this.floorPlane, new this.three.Vector3());
  }

  pointerDown(event) {
    if (this.gesture || !event.isPrimary || ![0, 2].includes(event.button)) return;
    this.holder.focus({ preventScroll: true });
    this.canvas.setPointerCapture(event.pointerId);
    const gesture = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    if (event.button === 2) {
      this.gesture = { ...gesture, pan: true };
      this.canvas.classList.add('scene-is-moving');
      return;
    }
    if (roomMeasurements[this.room].active) {
      this.gesture = { ...gesture, measure: true };
      return;
    }
    this.aimRay(event);
    const hits = event.shiftKey ? [] : this.ray.intersectObjects(this.itemsGroup.children.filter((node) => node.visible), true)
      .filter((hit) => !hit.object.userData.contactShadow);
    let object = hits[0]?.object;
    while (object && !object.userData.furnitureId) object = object.parent;
    const item = plannerItems().find((entry) => entry.id === object?.userData.furnitureId);
    const surface = roomSurfaces[this.room][item?.surface];
    this.floorPlane.constant = surface ? -surface.lift / 100 : -.02;
    const ground = item && this.groundPoint();
    this.gesture = {
      ...gesture, item: ground ? item : null,
      ground, original: item ? { ...item } : null,
    };
    this.canvas.classList.add('scene-is-moving');
    if (item) {
      selectedFurniture[this.room] = item.id;
      redrawFloor();
    }
  }

  pointerMove(event) {
    const action = this.gesture;
    if (!action || action.pointer !== event.pointerId) return;
    const dx = event.clientX - action.x;
    const dy = event.clientY - action.y;
    if (action.measure) {
      if (Math.hypot(dx, dy) > 6) action.moved = true;
      return;
    }
    if (!dx && !dy) return;
    action.x = event.clientX;
    action.y = event.clientY;
    if (action.pan) {
      const distance = this.camera.position.distanceTo(this.cameraSettings.target);
      const step = 2 * distance * Math.tan(this.camera.fov * Math.PI / 360) / this.canvas.clientHeight;
      this.pan(-dx, dy, step);
      return;
    }
    if (!action.item) {
      this.orbit(dx * .007, dy * .006);
      return;
    }
    this.aimRay(event);
    const ground = this.groundPoint();
    if (!ground) return;
    const next = { ...action.original,
      x: Math.round(action.original.x + 100 * (ground.x - action.ground.x)),
      y: Math.round(action.original.y + 100 * (ground.z - action.ground.z)),
    };
    action.next = next;
    const blocked = !furnitureFits(this.room, next, plannerItems(), state.planner.mat);
    this.positionItem(this.meshes.get(next.id).node, next);
    this.highlight(next, blocked);
    const status = byId('scene-move-status');
    status.hidden = !blocked;
    if (blocked && !status.textContent) status.textContent = '벽, 문 개폐 범위 또는 가구와 겹칩니다.';
    this.draw();
  }

  pointerUp(event) {
    const action = this.gesture;
    if (!action || action.pointer !== event.pointerId) return;
    this.gesture = null;
    this.canvas.classList.remove('scene-is-moving');
    if (action.measure) {
      if (!action.moved && event.type === 'pointerup' && roomMeasurements[this.room].active) {
        this.aimRay(event);
        this.floorPlane.constant = -.02;
        const point = this.groundPoint();
        pickMeasurementPoint(this.room, point && { x: point.x * 100, y: point.z * 100 });
      }
      return;
    }
    byId('scene-move-status').hidden = true;
    if (action.next && event.type === 'pointerup' && replaceFurniture(action.item, action.next)) return;
    if (action.item) this.refresh();
  }

  dispose() {
    this.abort.abort();
    this.observer?.disconnect();
    this.models.disposeSceneObject(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.measurementLayer?.remove();
  }
}

function bindRoomScene() {
  byId('workspace').addEventListener('click', (event) => {
    const button = event.target.closest('[data-scene-action]');
    if (!button || !currentRoomScene) return;
    const scene = currentRoomScene;
    switch (button.dataset.sceneAction) {
      case 'left': scene.orbit(.24, 0); break;
      case 'right': scene.orbit(-.24, 0); break;
      case 'zoom-in': scene.zoom(1.16); break;
      case 'zoom-out': scene.zoom(1 / 1.16); break;
      case 'reset': scene.setViewpoint('overview'); break;
    }
  });
  byId('workspace').addEventListener('change', (event) => {
    if (!currentRoomScene) return;
    switch (event.target.dataset.sceneAction) {
      case 'viewpoint':
        currentRoomScene.setViewpoint(event.target.value);
        break;
      case 'select':
        selectedFurniture[state.view] = event.target.value;
        redrawFloor();
        const surface = roomSurfaces[state.view][selectedItem()?.surface];
        if (surface && !currentRoomScene.architecture.sides[surface.side].visible) currentRoomScene.setViewpoint(surface.viewpoint);
        break;
    }
  });
  byId('workspace').addEventListener('keydown', (event) => {
    if (!currentRoomScene || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target.id === 'scene-surface') {
      const direction = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
      if (!direction || currentRoomScene.gesture) return;
      event.preventDefault();
      currentRoomScene.pan(...direction, event.shiftKey ? .60 : .22);
      return;
    }
    if (event.target.id !== 'scene-furniture' || !event.shiftKey) return;
    const delta = { ArrowUp: [0, -5], ArrowDown: [0, 5], ArrowLeft: [-5, 0], ArrowRight: [5, 0] }[event.key];
    const item = selectedItem();
    if (!delta || !item) return;
    event.preventDefault();
    replaceFurniture(item, { ...item, x: item.x + delta[0], y: item.y + delta[1] });
  });
}
