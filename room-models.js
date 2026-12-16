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

function shelves(group, fixture, palette, shelf) {
  const x = metres(fixture.x);
  const z = metres(fixture.y);
  const w = metres(fixture.w);
  const d = metres(fixture.h);
  const height = metres(shelf.height);
  const { bays } = fixture;
  const { levels } = shelf;
  const back = metres(shelf.back);
  const thickness = metres(shelf.divider);
  addBox(group, palette.wood, x + w / 2, height / 2, z + d - back / 2, w, height, back);
  for (let col = 0; col <= bays; col++) {
    const divider = x + thickness / 2 + col * (w - thickness) / bays;
    addBox(group, palette.wood, divider, height / 2, z + d / 2, thickness, height, d);
  }
  for (let row = 0; row <= levels; row++) {
    const y = metres(shelf.start + row * (shelf.height - shelf.topInset) / levels);
    addBox(group, palette.wood, x + w / 2, y, z + d / 2, w, metres(shelf.board), d);
    addBox(group, palette.edge, x + w / 2, y, z + .009, w, .031, .022);
  }
  addBox(group, palette.wood, x + w / 2, .06, z + d / 2, w, .12, d);
}

function bench(group, fixture, palette, dimensions) {
  const x = metres(fixture.x);
  const z = metres(fixture.y);
  const w = metres(fixture.w);
  const d = metres(fixture.h);
  addBox(group, palette.wood, x + w / 2 + .025, .21, z + d / 2, w - .05, .42, d);
  addBox(group, palette.wood, x + w - .023, 1.65, z + d / 2, .047, 1.8, d);
  for (let i = 0; i < 4; i++) {
    const center = z + (i + .5) * d / 4;
    addBox(group, palette.sofa, x + w / 2, metres(dimensions.seat - dimensions.cushion / 2), center,
      w, metres(dimensions.cushion), d / 4 - .012);
    addBox(group, palette.sofaBack, x + w - metres(dimensions.back - 5), .745, center, .10, .48, d / 4 - .012);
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

export function buildRoom(scene, room, floor, doors, fixedDimensions) {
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
      shelves(sides.south, fixture, palette, fixedDimensions.shelf);
    } else if (type === 'bench') {
      bench(sides.east, fixture, palette, fixedDimensions.bench);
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

function roundTop(parent, material, width, depth, height, y) {
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, height, 36), material);
  top.scale.set(width, 1, depth);
  top.position.y = y;
  parent.add(top);
  return top;
}

function partition(parent, w, d, height, model, rounded) {
  const booths = model.shape === 'booth';
  const glass = solid(booths ? '#e7dfcf' : (model.color || '#a45f3c'));
  const depthAt = (x) => rounded ? d * Math.sqrt(Math.max(0, 1 - (2 * x / w) ** 2)) : d;
  if (booths) {
    addBox(parent, glass, 0, height + .19, 0, w * (rounded ? .96 : 1), .38, .024);
    for (let i = 1; i < Math.ceil((model.seats || 4) / 2); i++) {
      const x = w * (i / Math.ceil((model.seats || 4) / 2) - .5);
      addBox(parent, glass, x, height + .19, 0, .024, .38, depthAt(x) * .9);
    }
  } else {
    const edge = rounded ? w * .36 : w / 2 - .012;
    const back = d * (rounded ? .29 : .47);
    const front = d * (rounded ? -.18 : -.195);
    addBox(parent, glass, 0, height + .115, back, 2 * edge + .022, .23, .022);
    for (const x of [-edge, edge]) addBox(parent, glass, x, height + .11, (back + front) / 2, .022, .22, back - front);
    const seats = Math.min(model.seats || 1, 8);
    for (let i = 1; i < seats; i++) {
      addBox(parent, glass, edge * (2 * i / seats - 1), height + .11, (back + front) / 2, .02, .22, back - front);
    }
  }
}

function table(parent, w, d, kind, palette, model, finish) {
  const study = kind === 'studytable';
  const height = model.height ? metres(model.height) : study ? .735 : .34;
  const thickness = Math.min(study ? .045 : .035, height / 4);
  const plastic = model.material === 'plastic';
  const needsDefaultTop = !model.tabletopColor || (plastic && !model.tableLegColor);
  const defaultTop = needsDefaultTop ? finish ||
    ((plastic || model.material === 'laminate') && model.color ? solid(model.color) : palette.wood) : null;
  const surface = model.tabletopColor ? solid(model.tabletopColor) : defaultTop;
  const frame = model.tableLegColor ? solid(model.tableLegColor) : (study || !plastic) &&
    (finish || (model.frame ? solid(model.frame) : study ? palette.frame : palette.edge));
  const legMaterial = plastic && !model.tableLegColor ? defaultTop : frame;
  const rounded = model.tableShape === 'round' || (!model.tableShape && model.shape === 'oval');
  const leg = Math.min(.047, w / 6, d / 6);
  const top = rounded ? roundTop(parent, surface, w, d, thickness, height - thickness / 2) :
    addBox(parent, surface, 0, height - thickness / 2, 0, w, thickness, d);
  top.name = 'tabletop';
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const insetX = rounded ? w * .28 : Math.max(leg / 2, w / 2 - .074);
    const insetZ = rounded ? d * .28 : Math.max(leg / 2, d / 2 - .065);
    const legWidth = plastic ? leg * 1.55 : leg;
    addBox(parent, legMaterial, x * insetX, (height - thickness) / 2, z * insetZ, legWidth, height - thickness, legWidth).name = 'table-leg';
  }
  if (study) addBox(parent, frame, 0, height - thickness - .026, 0, w * .78, .051, Math.min(d * .7, .074));
  if (model.power) {
    const outlet = Math.min(.14, w * .28);
    addBox(parent, palette.frame, 0, height + .004, 0, outlet, .009, Math.min(d * .25, .065));
    for (const x of [-.26, .26]) addBox(parent, palette.graphite, x * outlet, height + .01, 0, outlet * .32, .006, d * .045);
  }
  if (model.shape === 'booth' || model.shape === 'carrel') partition(parent, w, d, height, model, rounded);
}

function chair(parent, w, d, kind, palette, model, finish) {
  const high = kind === 'studychair';
  const seatY = high ? .46 : .059;
  const backHeight = model.height ? Math.max(.06, metres(model.height) - seatY) : high ? .40 : .28;
  const upholstery = finish || (model.color ? solid(model.color) : high ? palette.frame : solid('#c7aa96'));
  if (model.shape === 'mammut-chair') {
    const seat = metres(model.seatHeight);
    const height = metres(model.height);
    const back = (height - seat) * .42;
    addBox(parent, upholstery, 0, seat - .018, 0, w * .83, .036, d * .80).name = 'mammut-seat';
    stoolLegs(parent, w, d, seat - .035, upholstery, true);
    addBox(parent, upholstery, 0, height - back / 2, d * .35, w * .92, back, .032).name = 'mammut-back';
    for (const x of [-.24, 0, .24]) {
      addBox(parent, upholstery, w * x, (height - back + seat) / 2, d * .35, .024, height - back - seat, .023);
    }
    return;
  }
  if (model.shape === 'child-chair') {
    const height = metres(model.height);
    childChair(parent, w, d, height, height * .50, upholstery, true);
    return;
  }
  if (model.shape === 'backed') {
    const height = metres(model.height);
    backedStool(parent, w, d, height, height * .55, upholstery, palette.wood, model.seatOutline);
    return;
  }
  if (model.shape === 'apple-chair') {
    addBox(parent, upholstery, 0, .015, 0, w, .03, d);
    const upright = addBox(parent, upholstery, 0, metres(model.height) / 2, d * .41, w * .94, metres(model.height), .025);
    upright.rotation.x = .10;
    return;
  }
  if (model.shape === 'round-stool') {
    const height = metres(model.height || 30);
    roundTop(parent, upholstery, w * .86, d * .86, .044, height - .022);
    stoolLegs(parent, w, d, height - .044, upholstery, true);
    return;
  }
  const molded = model.shape === 'molded';
  if (molded) {
    addBox(parent, upholstery, 0, .044, 0, w * .91, .057, d * .93);
    for (const x of [-1, 1]) addBox(parent, upholstery, x * w * .38, .12, d * .16, .028, .19, d * .48);
  } else {
    addEllipsoid(parent, upholstery, 0, seatY, 0, w / 2, high ? .037 : .058, d * .47);
  }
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

function shoeCabinet(parent, w, d, palette, model, finish) {
  const height = metres(model.height ?? 93);
  const tiers = model.tiers ?? 3;
  const board = Math.min(.024, height / (tiers * 4), w / 4);
  const back = Math.min(.018, d / 4);
  const innerWidth = w - 2 * board;
  const body = finish || (model.color ? solid(model.color) : palette.wood);
  for (const x of [-1, 1]) {
    addBox(parent, body, x * (w - board) / 2, height / 2, 0, board, height, d);
  }
  addBox(parent, body, 0, height / 2, (d - back) / 2, innerWidth, height, back).name = 'cabinet-back';
  for (let i = 0; i <= tiers; i++) {
    addBox(parent, body, 0, board / 2 + i * (height - board) / tiers, -back / 2,
      innerWidth, board, d - back).name = 'cabinet-shelf';
  }
}

function upholsteryMaterial(color, fleece) {
  const noise = seededNoise(51);
  const map = texture(128, 128, (ctx, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 1600; i++) {
      const x = noise() * width;
      const y = noise() * height;
      ctx.fillStyle = i % 2 ? 'rgba(255,248,238,.22)' : 'rgba(60,40,32,.13)';
      if (fleece) {
        ctx.beginPath();
        ctx.arc(x, y, .65 + noise() * 1.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, i % 3 ? .6 : 2.8, i % 3 ? 2.8 : .6);
      }
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: .96 });
}

function stoolLegs(parent, w, d, height, material, rounded, count = 4) {
  for (let i = 0; i < count; i++) {
    const angle = 2 * Math.PI * (i / count + .125);
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const top = new THREE.Vector3(x * w * .35, height, z * d * .35);
    const base = new THREE.Vector3(x * w * .44, 0, z * d * .44);
    const direction = top.clone().sub(base);
    const radius = Math.min(w, d) * (rounded ? .098 : .055);
    const leg = rounded
      ? new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * .72, direction.length(), 16), material)
      : new THREE.Mesh(new THREE.BoxGeometry(radius * 2, direction.length(), radius * 2), material);
    leg.position.copy(top).lerp(base, .5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    leg.name = 'stool-leg';
    parent.add(leg);
  }
}

function animalStool(parent, w, d, height, coat, legs, fleece) {
  const bodyBottom = height * (fleece ? .28 : .34);
  const bodyHeight = height * (fleece ? .60 : .55);
  stoolLegs(parent, w, d * .72, bodyBottom + .028, legs, true);
  addEllipsoid(parent, coat, 0, bodyBottom + bodyHeight / 2, d * .08,
    w * .48, bodyHeight / 2, d * .38).name = 'animal-body';
  const headY = height * (fleece ? .76 : .72);
  addEllipsoid(parent, coat, 0, headY, -d * .30, w * .23, height * .22, d * .19).name = 'animal-head';
  const eyes = solid('#353237');
  for (const side of [-1, 1]) {
    const ear = addEllipsoid(parent, coat, side * w * .22, headY + height * .13, -d * .31,
      w * .082, height * (fleece ? .085 : .112), d * .063);
    ear.rotation.z = side * (fleece ? .8 : .32);
    addEllipsoid(parent, eyes, side * w * .097, headY + height * .025, -d * .46, w * .022, height * .023, d * .011);
  }
}

function childChair(parent, w, d, height, seat, material, plastic) {
  const thickness = Math.min(.026, seat * .16);
  addBox(parent, material, 0, seat - thickness / 2, 0, w * .85, thickness, d * .84).name = 'chair-seat';
  stoolLegs(parent, w, d, seat - thickness, material, plastic);
  const backHeight = height - seat;
  const width = w * .79;
  const silhouette = new THREE.Shape();
  silhouette.moveTo(-width * .44, 0);
  silhouette.lineTo(width * .44, 0);
  silhouette.quadraticCurveTo(width * .53, backHeight * .72, width / 2, backHeight * .82);
  silhouette.quadraticCurveTo(width * .40, backHeight, 0, backHeight);
  silhouette.quadraticCurveTo(-width * .40, backHeight, -width / 2, backHeight * .82);
  silhouette.quadraticCurveTo(-width * .53, backHeight * .72, -width * .44, 0);
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(silhouette, { depth: thickness * .74, bevelEnabled: false }), material);
  back.name = 'arched-chair-back';
  back.position.set(0, seat, d * .31);
  back.rotation.x = .11;
  parent.add(back);
}

function backedStool(parent, w, d, height, seat, surface, legs, outline) {
  const thickness = Math.min(.033, seat * .16);
  const seatY = seat - thickness / 2;
  const cushion = outline === 'round' ? roundTop(parent, surface, w, d, thickness, seatY)
    : addBox(parent, surface, 0, seatY, 0, w * .97, thickness, d * .95);
  cushion.name = 'stool-seat';
  stoolLegs(parent, w, d, seat - thickness, legs, false);
  const backHeight = height - seat;
  const post = Math.min(.028, w * .09);
  for (const x of [-w * .34, w * .34]) {
    addBox(parent, legs, x, seat + backHeight / 2, d * .36, post, backHeight, post);
  }
  addBox(parent, surface, 0, height - backHeight * .15, d * .36, w * .88, backHeight * .30, post).name = 'stool-back-rail';
}

function coatStand(parent, w, d, height, material) {
  const baseHeight = Math.min(.045, height * .07);
  const poleWidth = Math.min(.045, w * .16, d * .16);
  const hookRadius = poleWidth * .21;
  roundTop(parent, material, w * .96, d * .96, baseHeight, baseHeight / 2).name = 'coat-stand-base';
  roundTop(parent, material, poleWidth, poleWidth, height, height / 2).name = 'coat-stand-pole';

  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const reach = i % 2 ? .33 : .44;
    const x = Math.cos(angle) * w * reach;
    const z = Math.sin(angle) * d * reach;
    const y = height * (i % 2 ? .74 : .86);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, y, 0),
      new THREE.Vector3(x * .72, y + height * .032, z * .72),
      new THREE.Vector3(x, y + height * .061, z),
      new THREE.Vector3(x, y + height * .084, z),
    ]);
    const hook = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, hookRadius, 8, false), material);
    hook.name = 'coat-stand-hook';
    parent.add(hook);
    addEllipsoid(parent, material, x, y + height * .084, z, hookRadius * 1.32, hookRadius * 1.32, hookRadius * 1.32);
  }
}

function doll(parent, w, d, height, material, ears) {
  const headY = height * (ears === 'long' ? .68 : .79);
  const headRadius = height * (ears === 'long' ? .15 : .18);
  const face = solid('#503d38');
  addEllipsoid(parent, material, 0, height * .38, 0, w * .29, height * .25, d * .33).name = 'doll-body';
  addEllipsoid(parent, material, 0, headY, -d * .055, w * .33, headRadius, d * .35).name = 'doll-head';
  for (const side of [-1, 1]) {
    const arm = addEllipsoid(parent, material, side * w * .32, height * .39, 0, w * .125, height * .155, d * .18);
    arm.rotation.z = side * .38;
    arm.name = 'doll-arm';
    addEllipsoid(parent, material, side * w * .21, height * .106, -d * .15, w * .16, height * .106, d * .30).name = 'doll-leg';
    if (ears) {
      const long = ears === 'long';
      const ear = addEllipsoid(parent, material, side * w * (long ? .17 : .25),
        headY + height * (long ? .18 : .125), -d * .04, w * .095, height * (long ? .135 : .065), d * .095);
      ear.rotation.z = -side * .17;
      ear.name = 'doll-ear';
    }
    addEllipsoid(parent, face, side * w * .13, headY + headRadius * .13, -d * .375, w * .034, height * .021, d * .033).name = 'doll-eye';
  }
  addEllipsoid(parent, face, 0, headY - headRadius * .28, -d * .407, w * .044, height * .026, d * .039).name = 'doll-nose';
}

function stool(parent, w, d, type, palette, model, finish) {
  const color = model.color || type.color;
  const upholstered = ['fleece', 'fabric'].includes(model.material);
  const plastic = model.material === 'plastic';
  const surface = finish || (upholstered ? upholsteryMaterial(color, model.material === 'fleece')
    : model.material === 'wood' ? woodMaterial(color) : solid(color, model.material === 'metal' ? .38 : plastic ? .57 : .75));
  const legs = finish || (upholstered || !model.material ? palette.edge : surface);
  const height = metres(model.height || 31);
  const seat = Math.min(height * .92, metres(model.seatHeight ?? (model.height || 31) * .56));
  switch (model.shape) {
    case 'coat-stand':
      coatStand(parent, w, d, height, surface);
      break;
    case 'doll':
      doll(parent, w, d, height, surface, model.dollEars);
      break;
    case 'book-stack': {
      const pages = solid('#ded6bf');
      for (let index = 0; index < 3; index++) {
        const center = height * (index + .5) / 3;
        addBox(parent, surface, 0, center, 0, w * (1 - index * .06), height / 3, d * (1 - index * .08));
        addBox(parent, pages, 0, center, -d * (.485 - index * .04), w * (.92 - index * .06), height * .23, d * .035);
      }
      break;
    }
    case 'storage-box': {
      const edge = Math.min(w, d, height) * .09;
      addBox(parent, surface, 0, edge / 2, 0, w, edge, d);
      for (const side of [-1, 1]) {
        addBox(parent, surface, side * (w - edge) / 2, height / 2, 0, edge, height, d);
        addBox(parent, surface, 0, height / 2, side * (d - edge) / 2, w - 2 * edge, height, edge);
      }
      break;
    }
    case 'umbrella': {
      const width = Math.min(w, d);
      roundTop(parent, surface, w, d, .026, .013).name = 'umbrella-base';
      roundTop(parent, surface, .016, .016, height * .88, .02 + height * .44).name = 'umbrella-pole';
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(width * .47, .008, 10, 40), surface);
      hoop.rotation.x = -Math.PI / 2;
      hoop.scale.set(w / width, d / width, 1);
      hoop.position.y = height * .58;
      parent.add(hoop);
      const hook = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, height * .89, 0), new THREE.Vector3(0, height * .96, 0),
        new THREE.Vector3(width * .11, height - .007, 0), new THREE.Vector3(width * .21, height * .96, 0),
        new THREE.Vector3(width * .22, height * .90, 0),
      ]);
      parent.add(new THREE.Mesh(new THREE.TubeGeometry(hook, 18, .008, 8, false), surface));
      break;
    }
    case 'animal':
      animalStool(parent, w, d, height, surface, legs, model.material === 'fleece');
      break;
    case 'child-chair':
      childChair(parent, w, d, height, seat, surface, plastic);
      break;
    case 'backed':
      backedStool(parent, w, d, height, seat, surface, legs, model.seatOutline);
      break;
    case 'pouf':
      if (model.seatOutline === 'rectangle') {
        addBox(parent, surface, 0, height / 2, 0, w, height, d);
      } else {
        roundTop(parent, surface, w, d, height * .85, height * .425);
        addEllipsoid(parent, surface, 0, height * .83, 0, w * .498, height * .17, d * .498);
      }
      break;
    default: {
      const thickness = height * (plastic ? .16 : upholstered ? .28 : .18);
      const seatY = height - thickness / 2;
      const cushion = model.seatOutline === 'rectangle' ? addBox(parent, surface, 0, seatY, 0, w, thickness, d)
        : roundTop(parent, surface, w, d, thickness, seatY);
      cushion.name = 'stool-seat';
      stoolLegs(parent, w, d, height - thickness, legs, plastic, model.shape ? 4 : 3);
    }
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

export function buildFurniture(item, type, model = {}) {
  const group = new THREE.Group();
  const turn = (item.rotation || 0) / 90;
  const w = metres(model.exactWidth ?? (turn % 2 ? item.h : item.w));
  const d = metres(model.exactDepth ?? (turn % 2 ? item.w : item.h));
  const palette = materials(model.color || (item.kind === 'studytable' ? '#9c795f' : undefined));
  const finish = model.finish && (model.finish.wood ? woodMaterial(model.finish.color) : solid(model.finish.color));
  const local = new THREE.Group();
  local.rotation.y = -turn * Math.PI / 2;
  group.add(local);
  group.add(contactShadow(item));
  if (['kidtable', 'studytable'].includes(item.kind)) table(local, w, d, item.kind, palette, model, finish);
  if (['floorchair', 'studychair'].includes(item.kind)) chair(local, w, d, item.kind, palette, model, finish);
  if (item.kind === 'shoe') shoeCabinet(local, w, d, palette, model, finish);
  if (item.kind === 'bean') {
    const height = metres(model.height || 66);
    const cushion = finish || solid(model.color || type.color);
    addEllipsoid(local, cushion, 0, height * .32, -d * .04, w * .49, height * .32, d * .44);
    const back = addEllipsoid(local, cushion, 0, height * .55, d * .18, w * .40, height * .45, d * .30);
    back.rotation.x = .27;
  }
  if (item.kind === 'stool') stool(local, w, d, type, palette, model, finish);
  const used = new Set();
  local.traverse((object) => { if (object.material) used.add(object.material); });
  for (const mat of Object.values(palette)) {
    if (!used.has(mat)) { mat.map?.dispose(); mat.dispose(); }
  }
  if (finish && !used.has(finish)) { finish.map?.dispose(); finish.dispose(); }
  group.userData.furnitureId = item.id;
  group.userData.productId = item.productId || '';
  return group;
}

export function outlineFurniture(item, color, rounded = false) {
  const width = metres(item.w) + .055;
  const depth = metres(item.h) + .055;
  const group = new THREE.Group();
  const shape = rounded ? new THREE.CircleGeometry(1, 36) : new THREE.PlaneGeometry(width, depth);
  const plane = new THREE.Mesh(shape,
    new THREE.MeshBasicMaterial({ color, opacity: .20, transparent: true, depthWrite: false }));
  if (rounded) plane.scale.set(width / 2, depth / 2, 1);
  plane.rotation.x = -Math.PI / 2;
  group.add(plane);
  const vertices = rounded ? Array.from({ length: 36 }, (_, i) => {
    const angle = i * Math.PI / 18;
    return [width * Math.cos(angle) / 2, depth * Math.sin(angle) / 2];
  }) : [[-width / 2, -depth / 2], [width / 2, -depth / 2], [width / 2, depth / 2], [-width / 2, depth / 2]];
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
