import * as THREE from '/vendor/three.module.min.js';

const metres = (cm) => cm / 100;
const wallHeight = 2.55;

const solid = (color, roughness = .75) => new THREE.MeshStandardMaterial({ color, roughness });

function addBox(parent, material, x, y, z, width, height, depth) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addEllipsoid(parent, material, x, y, z, rx, ry, rz) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

function seededNoise(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function texture(width, height, paint) {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  paint(image.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function woodMaterial(base = '#bfae99') {
  const random = seededNoise(24);
  const map = texture(256, 512, (ctx, width, height) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 690; i++) {
      const x = random() * width;
      ctx.strokeStyle = i % 3 ? `rgba(101,68,41,${random() * .14})` : `rgba(255,239,211,${random() * .25})`;
      ctx.lineWidth = .35 + random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + random() * 9 - 4, height * .45, x + random() * 4 - 2, height);
      ctx.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({ map, color: '#fff6ea', roughness: .72 });
}

function floorMaterial(room, width, depth) {
  const random = seededNoise(25);
  const map = texture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = room === 'library' ? '#414043' : '#454649';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 630; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(218,210,193,.042)' : 'rgba(22,18,16,.09)';
      ctx.fillRect(random() * w, random() * h, i % 2 ? 16 + random() * 44 : .8, i % 2 ? .7 : 10 + random() * 28);
    }
    ctx.strokeStyle = '#323133';
    ctx.strokeRect(.5, .5, w - 1, h - 1);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(width / .6, depth / .6);
  return new THREE.MeshStandardMaterial({ map, roughness: .87 });
}

function materials(wood = undefined) {
  return {
    wood: woodMaterial(wood), edge: solid('#c6aa89'), darkWood: solid('#987459'),
    wall: solid('#edeae0'), base: solid('#3b3d3f'), marble: solid('#e7e9e5', .48),
    graphite: solid('#535655'), column: solid('#666968'), frame: solid('#30363a', .57),
    blinds: solid('#ded8c7'), sofa: solid('#f0e9cf'), sofaBack: solid('#e4dbbf'),
    frost: solid('#a4b2b4', .55),
    glass: new THREE.MeshStandardMaterial({ color: '#96aab9', transparent: true, opacity: .28, depthWrite: false, roughness: .43 }),
  };
}

function wallStrip(group, side, start, end, w, d, mat, height = wallHeight, y = height / 2, thickness = .095) {
  const horizontal = side === 'north' || side === 'south';
  const position = side === 'north' || side === 'west' ? -thickness / 2 : (horizontal ? d : w) + thickness / 2;
  const center = (start + end) / 2;
  return addBox(group, mat, horizontal ? center : position, y, horizontal ? position : center,
    horizontal ? end - start : thickness, height, horizontal ? thickness : end - start);
}

function windows(group, side, start, end, w, d, palette, withBlinds) {
  const horizontal = side === 'north' || side === 'south';
  const fixed = side === 'north' || side === 'west' ? .006 : (horizontal ? d : w) - .006;
  const panel = (center, y, length, height, thickness, material) =>
    addBox(group, material, horizontal ? center : fixed, y, horizontal ? fixed : center,
      horizontal ? length : thickness, height, horizontal ? thickness : length);
  const bay = (end - start) / 4;
  for (let i = 0; i < 4; i++) {
    const center = start + (i + .5) * bay;
    panel(center, 1.23, bay - .05, 2.32, .025, palette.glass);
    panel(center, withBlinds ? .51 : .48, bay - .052, withBlinds ? .86 : .90, .027, palette.frost);
    if (withBlinds) {
      panel(center, 1.79, bay - .066, 1.02, .035, palette.blinds);
      panel(center, 1.28, bay - .066, .031, .042, palette.edge);
    }
  }
  for (let i = 0; i <= 4; i++) panel(start + i * bay, 1.22, .043, 2.42, .082, palette.frame);
  for (const y of [.046, 1.02, 2.42]) panel((start + end) / 2, y, end - start, .049, .076, palette.frame);
}

function shelves(group, fixture, palette) {
  const x = metres(fixture.x);
  const z = metres(fixture.y);
  const w = metres(fixture.w);
  const d = metres(fixture.h);
  const height = 2.37;
  const bays = w > 3 ? 4 : 3;
  addBox(group, palette.wood, x + w / 2, height / 2, z + d - .018, w, height, .036);
  const levels = 5;
  for (let col = 0; col <= bays; col++) {
    const divider = x + .025 + col * (w - .05) / bays;
    addBox(group, palette.wood, divider, height / 2, z + d / 2, .05, height, d);
  }
  for (let row = 0; row <= levels; row++) {
    const y = .1 + row * (height - .13) / levels;
    addBox(group, palette.wood, x + w / 2, y, z + d / 2, w, .041, d);
    addBox(group, palette.edge, x + w / 2, y, z + .009, w, .031, .022);
  }
  addBox(group, palette.wood, x + w / 2, .06, z + d / 2, w, .12, d);
}

function bench(group, fixture, palette) {
  const x = metres(fixture.x);
  const z = metres(fixture.y);
  const w = metres(fixture.w);
  const d = metres(fixture.h);
  addBox(group, palette.wood, x + w / 2 + .025, .21, z + d / 2, w - .05, .42, d);
  addBox(group, palette.wood, x + w - .023, 1.65, z + d / 2, .047, 1.8, d);
  for (let i = 0; i < 4; i++) {
    const center = z + (i + .5) * d / 4;
    addBox(group, palette.sofa, x + w / 2, .465, center, w, .10, d / 4 - .012);
    addBox(group, palette.sofaBack, x + w - .056, .745, center, .10, .48, d / 4 - .012);
  }
  for (const offset of [d * .3, d * .72]) {
    const px = x + .12;
    const pz = z + offset;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(.048, .15, .31, 24), palette.frame);
    shade.position.set(px, 2.08, pz);
    group.add(shade);
    addBox(group, palette.frame, px, 2.37, pz, .015, .33, .015);
    addEllipsoid(group, solid('#f4c986'), px, 1.936, pz, .114, .016, .114);
  }
}

function doorFrame(group, side, doors, w, d, pallet, doorColor) {
  const z = side === 'north' ? .02 : d - .02;
  const low = metres(Math.min(...doors.map((door) => Math.min(door.x, door.x + door.dx * door.leaf))));
  const high = metres(Math.max(...doors.map((door) => Math.max(door.x, door.x + door.dx * door.leaf))));
  if (low > .01) wallStrip(group, side, 0, low, w, d, doorColor);
  if (high < w) wallStrip(group, side, high, w, w, d, doorColor);
  addBox(group, pallet.frame, (low + high) / 2, 2.27, z, high - low, .074, .09);
  addBox(group, doorColor, (low + high) / 2, 2.44, z, high - low, .226, .10);
  doors.forEach((door) => {
    const hinge = metres(door.x);
    const leaf = metres(door.leaf);
    const center = hinge + door.dx * leaf / 2;
    addBox(group, pallet.glass, center, 1.12, z, leaf - .045, 2.18, .033);
    addBox(group, pallet.frame, hinge, 1.12, z, .045, 2.21, .079);
    addBox(group, pallet.frame, hinge + door.dx * (leaf - .023), 1.12, z, .045, 2.21, .074);
    addBox(group, pallet.frame, center, .035, z, leaf, .053, .074);
    addBox(group, pallet.frost, center, 1.15, z, leaf - .06, .08, .043);
    addBox(group, pallet.frame, hinge + door.dx * (leaf - .11), .99, z + .041, .019, .28, .03);
  });
}

export function buildRoom(scene, room, floor, doors) {
  const w = metres(floor.width);
  const d = metres(floor.depth);
  const palette = materials();
  const root = new THREE.Group();
  const sides = Object.fromEntries(['north', 'south', 'west', 'east'].map((side) => [side, new THREE.Group()]));
  root.add(...Object.values(sides));
  scene.add(root);
  addBox(root, floorMaterial(room, w, d), w / 2, -.048, d / 2, w + .035, .094, d + .035);
  addBox(root, solid('#9b9e93'), w / 2, -.105, d / 2, w + .09, .035, d + .09);
  if (room === 'library') {
    doorFrame(sides.north, 'north', doors, w, d, palette, palette.marble);
    wallStrip(sides.south, 'south', 0, w, w, d, palette.wall);
    wallStrip(sides.east, 'east', 0, d, w, d, palette.wall);
    const start = metres(floor.window.y);
    const end = metres(floor.window.y + floor.window.h);
    wallStrip(sides.west, 'west', 0, start, w, d, palette.marble);
    wallStrip(sides.west, 'west', end, d, w, d, palette.marble);
    windows(sides.west, 'west', start, end, w, d, palette, false);
  } else {
    windows(sides.north, 'north', 0, 4.98, w, d, palette, true);
    wallStrip(sides.north, 'north', 4.98, w, w, d, palette.graphite);
    doorFrame(sides.south, 'south', doors, w, d, palette, palette.graphite);
    wallStrip(sides.east, 'east', 0, d, w, d, palette.graphite);
    wallStrip(sides.west, 'west', 0, d, w, d, palette.wall);
    const board = floor.board;
    const boardMaterial = solid('#edf1e8', .32);
    addBox(sides.south, palette.frame, metres(board.x + board.w / 2), 1.48, d - .055, metres(board.w), 1.10, .045);
    addBox(sides.south, boardMaterial, metres(board.x + board.w / 2), 1.48, d - .082, metres(board.w) - .045, 1.05, .015);
  }
  for (const fixture of floor.fixed) {
    const { x, y, w: width, h: depth, type } = fixture;
    if (type === 'shelf') {
      shelves(sides.south, fixture, palette);
    } else if (type === 'bench') {
      bench(sides.east, fixture, palette);
    } else if (room === 'library' && y === 480) {
      const center = metres(x + width / 2);
      addBox(sides.south, palette.wall, center, wallHeight / 2, metres(y + depth / 2), metres(width), wallHeight, metres(depth));
      for (let strip = x + 4; strip < x + width; strip += 7) {
        addBox(sides.south, palette.marble, metres(strip), 1.31, metres(y) - .009, .026, 2.44, .021);
      }
      addBox(sides.south, palette.base, center, .045, metres(y) - .014, metres(width), .09, .023);
    } else {
      const side = room === 'study' && y >= 250 ? 'east' : 'north';
      const height = room === 'library' ? wallHeight : 2.48;
      const shell = room === 'library' ? palette.wall : palette.column;
      addBox(sides[side], shell, metres(x + width / 2), height / 2, metres(y + depth / 2),
        metres(width), height, metres(depth));
      addBox(root, palette.column, metres(x + width / 2), .047, metres(y + depth / 2),
        metres(width), .094, metres(depth));
    }
  }
  // Keep footprint markers visible even when a near wall is cut away.
  for (const fixture of floor.fixed.filter((f) => ['bench', 'shelf'].includes(f.type) || f.y === 480)) {
    addBox(root, palette.edge, metres(fixture.x + fixture.w / 2), .026, metres(fixture.y + fixture.h / 2),
      metres(fixture.w), .054, metres(fixture.h));
  }
  // Some materials are room-specific. Reclaim those which weren't assigned to a mesh.
  const used = new Set();
  root.traverse((object) => { if (object.material) used.add(object.material); });
  for (const mat of Object.values(palette)) {
    if (!used.has(mat)) { mat.map?.dispose(); mat.dispose(); }
  }
  return { root, sides };
}

function drawDoor(ctx, door, tint = true) {
  const { x, y, dx, dy, r } = door;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dx, dy);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, 0, Math.PI / 2);
  ctx.closePath();
  if (tint) ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function overlayPlane(floor, mat, y, map) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(metres(floor.width), metres(floor.depth)), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(metres(floor.width / 2), y, metres(floor.depth / 2));
  plane.material.map = map;
  return plane;
}

export function buildFloorOverlay(floor, doors, cutout, plan, quantity) {
  const group = new THREE.Group();
  const width = 1380;
  const height = Math.round(width * floor.depth / floor.width);
  const draw = (painter) => texture(width, height, (ctx) => {
    ctx.scale(width / floor.width, height / floor.depth);
    painter(ctx);
  });
  const doorTexture = draw((ctx) => {
    if (cutout) {
      ctx.strokeStyle = '#e7d6bc';
      ctx.lineWidth = 1.75;
      ctx.strokeRect(cutout.x, cutout.y, cutout.w, cutout.h);
      ctx.setLineDash([5, 3]);
      ctx.lineWidth = 1.45;
      doors.forEach((door) => drawDoor(ctx, { ...door, r: door.leaf }, false));
      return;
    }
    ctx.fillStyle = 'rgba(204,115,100,.47)';
    ctx.strokeStyle = '#e7a390';
    ctx.lineWidth = 2.2;
    doors.forEach((door) => drawDoor(ctx, door));
  });
  const doorMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .85 });
  group.add(overlayPlane(floor, doorMat, .008, doorTexture));
  if (!plan) return group;
  const map = draw((ctx) => {
    plan.cells.forEach((cell, index) => {
      if (index >= quantity) return;
      const { x, y, w, h, whole } = cell;
      const alternate = (Math.round(x / w) + Math.round(y / h)) % 2;
      ctx.fillStyle = whole ? (alternate ? '#e5decd' : '#ddded9') : (alternate ? '#dcd4bd' : '#cfd4cd');
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(93,96,83,.48)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
    });
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    for (const f of floor.fixed) ctx.fillRect(f.x, f.y, f.w, f.h);
    if (cutout) ctx.fillRect(cutout.x, cutout.y, cutout.w, cutout.h);
  });
  const mat = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: .5, roughness: .95 });
  group.add(overlayPlane(floor, mat, .021, map));
  return group;
}

function table(parent, w, d, kind, palette) {
  const height = kind === 'studytable' ? .735 : .34;
  const thickness = kind === 'studytable' ? .045 : .035;
  const edgeMaterial = kind === 'studytable' ? palette.darkWood : palette.edge;
  const leg = Math.min(.047, w / 6, d / 6);
  addBox(parent, edgeMaterial, 0, height - thickness / 2, 0, w, thickness, d);
  addBox(parent, palette.wood, 0, height + .002, 0, w - .008, .009, d - .008);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const insetX = Math.max(leg / 2, w / 2 - .074);
    const insetZ = Math.max(leg / 2, d / 2 - .065);
    addBox(parent, kind === 'studytable' ? palette.frame : palette.edge, x * insetX,
      (height - thickness) / 2, z * insetZ, leg, height - thickness, leg);
  }
  addBox(parent, kind === 'studytable' ? palette.frame : edgeMaterial, 0,
    height - thickness - .027, 0, w * .88, .055, Math.min(d * .7, .074));
}

function chair(parent, w, d, kind, palette) {
  const high = kind === 'studychair';
  const seatY = high ? .46 : .059;
  const backHeight = high ? .40 : .28;
  const upholstery = high ? palette.frame : solid('#c7aa96');
  addEllipsoid(parent, upholstery, 0, seatY, 0, w / 2, high ? .037 : .058, d * .47);
  const rear = addBox(parent, upholstery, 0, seatY + backHeight / 2, d * .42, w * .85, backHeight, Math.min(.065, d / 4));
  rear.rotation.x = .10;
  if (high) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const leg = addBox(parent, palette.column, x * w * .33, seatY / 2, z * d * .32, .025, seatY, .025);
      leg.rotation.z = x * .10;
      addEllipsoid(parent, palette.frame, x * w * .39, .027, z * d * .32, .027, .027, .027);
    }
  }
}

function shoeCabinet(parent, w, d, palette) {
  addBox(parent, palette.wall, 0, .465, 0, w, .93, d);
  for (const y of [.255, .69]) {
    addBox(parent, palette.blinds, 0, y, -d / 2 - .004, w * .93, .405, .017);
    addBox(parent, palette.frame, 0, y + .12, -d / 2 - .019, w * .23, .013, .025);
  }
}

function contactShadow(item) {
  const map = texture(64, 64, (ctx, width, height) => {
    const gradient = ctx.createRadialGradient(width / 2, height / 2, 2, width / 2, height / 2, width / 2);
    gradient.addColorStop(0, 'rgba(27,22,19,.45)');
    gradient.addColorStop(.55, 'rgba(27,22,19,.26)');
    gradient.addColorStop(1, 'rgba(27,22,19,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  });
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: .8 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(metres(item.w) * 1.22, metres(item.h) * 1.25), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .003;
  mesh.userData.contactShadow = true;
  return mesh;
}

export function buildFurniture(item, type) {
  const group = new THREE.Group();
  const turn = (item.rotation || 0) / 90;
  const w = metres(turn % 2 ? item.h : item.w);
  const d = metres(turn % 2 ? item.w : item.h);
  const palette = materials(item.kind === 'studytable' ? '#9c795f' : undefined);
  const local = new THREE.Group();
  local.rotation.y = -turn * Math.PI / 2;
  group.add(local);
  group.add(contactShadow(item));
  if (['kidtable', 'studytable'].includes(item.kind)) table(local, w, d, item.kind, palette);
  if (['floorchair', 'studychair'].includes(item.kind)) chair(local, w, d, item.kind, palette);
  if (item.kind === 'shoe') shoeCabinet(local, w, d, palette);
  if (item.kind === 'bean') {
    const cushion = solid(type.color);
    addEllipsoid(local, cushion, 0, .235, -d * .04, w * .49, .235, d * .44);
    const back = addEllipsoid(local, cushion, 0, .36, d * .18, w * .40, .30, d * .30);
    back.rotation.x = .27;
  }
  if (item.kind === 'stool') {
    addEllipsoid(local, solid(type.color), 0, .267, 0, w / 2, .05, d / 2);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI * 2 * i / 3;
      const leg = addBox(local, palette.edge, Math.cos(a) * w * .31, .124, Math.sin(a) * d * .31, .037, .248, .037);
      leg.rotation.z = -Math.cos(a) * .12;
      leg.rotation.x = Math.sin(a) * .12;
    }
  }
  const used = new Set();
  local.traverse((object) => { if (object.material) used.add(object.material); });
  for (const mat of Object.values(palette)) {
    if (!used.has(mat)) { mat.map?.dispose(); mat.dispose(); }
  }
  group.userData.furnitureId = item.id;
  return group;
}

export function outlineFurniture(item, color, fillOpacity = .20) {
  const width = metres(item.w) + .055;
  const depth = metres(item.h) + .055;
  const group = new THREE.Group();
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ color, opacity: fillOpacity, transparent: true, depthWrite: false }));
  plane.rotation.x = -Math.PI / 2;
  group.add(plane);
  const vertices = [[-width / 2, -depth / 2], [width / 2, -depth / 2], [width / 2, depth / 2], [-width / 2, depth / 2]];
  const geometry = new THREE.BufferGeometry().setFromPoints(vertices.map(([x, z]) => new THREE.Vector3(x, .002, z)));
  group.add(new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({ color })));
  return group;
}

export function setCutaway(room, camera, floor) {
  const w = metres(floor.width);
  const d = metres(floor.depth);
  const { x, z } = camera.position;
  const margin = .04;
  room.sides.west.visible = x > -margin;
  room.sides.east.visible = x < w + margin;
  room.sides.north.visible = z > -margin;
  room.sides.south.visible = z < d + margin;
}

export function disposeSceneObject(object) {
  const geometries = new Set();
  const materials = new Set();
  object.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.material) for (const mat of [node.material].flat()) materials.add(mat);
  });
  const textures = new Set();
  for (const mat of materials) {
    if (mat.map) textures.add(mat.map);
    mat.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const map of textures) map.dispose();
  object.removeFromParent();
}
