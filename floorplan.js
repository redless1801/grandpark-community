'use strict';

// The floor-plan coordinates and furniture dimensions are in centimetres.
const floorPlans = {
  library: {
    width: 1180, depth: 520, size: '11.8 × 4.8 m · 책장 앞 기준',
    fixed: [
      { x: 0, y: 0, w: 49, h: 60, text: '기둥', type: 'column' },
      { x: 310, y: 0, w: 170, h: 80, text: '기둥', type: 'column' },
      { x: 0, y: 480, w: 235, h: 40, text: '고정 책장', type: 'shelf', surface: 'shelf-west', bays: 3 },
      { x: 235, y: 480, w: 535, h: 40, text: '기둥', type: 'column' },
      { x: 770, y: 480, w: 360, h: 40, text: '고정 책장', type: 'shelf', surface: 'shelf-east', bays: 4 },
      { x: 1130, y: 0, w: 50, h: 520, text: '고정 의자', type: 'bench', surface: 'bench', vertical: true },
    ],
    window: { x: 0, y: 63, w: 8, h: 415, text: '유리창', vertical: true },
    access: { x: 690, y: 100, w: 85, h: 315 },
  },
  study: {
    width: 560, depth: 410, size: '5.6 × 4.1 m',
    fixed: [
      { x: 500, y: 0, w: 60, h: 60, text: '기둥', type: 'column' },
      { x: 480, y: 250, w: 80, h: 160, text: '기둥', type: 'column' },
    ],
    window: { x: 0, y: 0, w: 498, h: 7, text: '유리창' },
    board: { x: 108, y: 405, w: 290, h: 5, text: '화이트보드 2.9 m' },
  },
};

const furnitureTypes = {
  kidtable: { label: '유아 테이블', short: '테이블', w: 95, h: 60, color: '#d6ae80' },
  floorchair: { label: '좌식의자', short: '의자', w: 37, h: 38, color: '#e8cbb1' },
  shoe: { label: '신발장', short: '신발장', w: 49, h: 28, color: '#afc1d5' },
  bean: { label: '빈백', short: '빈백', w: 65, h: 80, color: '#c9b4d3', round: true },
  stool: { label: '기타 가구', short: '기타', w: 35, h: 35, color: '#bad1a8', round: true },
  studytable: { label: '스터디 테이블', short: '테이블', w: 140, h: 80, color: '#d6ae80' },
  studychair: { label: '기존 의자', short: '의자', w: 43, h: 43, color: '#bacbdc' },
};

const standaloneFurniture = {
  'coat-stand': { label: '스탠드 옷걸이', material: 'metal', color: '#555961', height: 165, w: 44, d: 44 },
  doll: { label: '인형', material: 'fabric', color: '#d3ac86', height: 34, w: 28, d: 24 },
  'book-stack': { label: '책 더미', material: 'plastic', color: '#768e82', height: 12, w: 25, d: 19 },
  'storage-box': { label: '수납 바구니', material: 'wood', color: '#bf9a70', height: 21, w: 30, d: 25 },
};

const fixedFurnitureDimensions = {
  shelf: { height: 237, levels: 5, start: 10, topInset: 13, board: 4.1, divider: 5, back: 3.6 },
  bench: { seat: 51.5, cushion: 10, back: 10.6 },
};

function shelfBoardY(shelf, index) {
  return shelf.start + index * (shelf.height - shelf.topInset) / shelf.levels;
}

const roomSurfaces = Object.fromEntries(Object.entries(floorPlans).map(([room, floor]) => {
  const surfaces = floor.fixed.flatMap((fixture) => {
    const { x, y, w, h, surface, bays } = fixture;
    if (!surface) return [];
    if (fixture.type === 'bench') {
      const bench = fixedFurnitureDimensions.bench;
      return [{ id: surface, label: '고정 벤치 위', lift: bench.seat, maxHeight: 65, side: 'east', viewpoint: 'bench',
        regions: [{ x, y, w: Math.floor(w - bench.back), h }] }];
    }
    const shelf = fixedFurnitureDimensions.shelf;
    const bayWidth = (w - shelf.divider) / bays;
    const regions = Array.from({ length: bays }, (_, index) => {
      const left = Math.ceil(x + shelf.divider + index * bayWidth);
      const right = Math.floor(x + (index + 1) * bayWidth);
      return { x: left, y, w: right - left, h: Math.floor(h - shelf.back) };
    });
    return Array.from({ length: shelf.levels }, (_, index) => ({
      id: `${surface}-${index + 1}`, label: `${surface === 'shelf-west' ? '왼쪽' : '오른쪽'} 고정 책장 · 아래에서 ${index + 1}단`,
      lift: shelfBoardY(shelf, index) + shelf.board / 2,
      maxHeight: (shelf.height - shelf.topInset) / shelf.levels - shelf.board,
      regions, side: 'south', viewpoint: surface,
    }));
  });
  return [room, Object.fromEntries(surfaces.map((surface) => [surface.id, surface]))];
}));

const furnitureFinishes = {
  white: { label: '흰색', color: '#f4f2ed' },
  ivory: { label: '아이보리', color: '#e5d9bd' },
  gray: { label: '회색', color: '#8c9195' },
  black: { label: '검정', color: '#292d32' },
  brown: { label: '갈색', color: '#805e49' },
  red: { label: '빨강', color: '#ee6e7d' },
  orange: { label: '주황', color: '#de863d' },
  yellow: { label: '노랑', color: '#ffdc68' },
  green: { label: '초록', color: '#a6b93b' },
  blue: { label: '파랑', color: '#35b6d8' },
  pink: { label: '분홍', color: '#e394ac' },
  natural: { label: '밝은 원목', color: '#d0a779', wood: true },
  walnut: { label: '월넛 원목', color: '#835a40', wood: true },
};
const tableShapes = { round: '원형', rectangle: '사각형' };
const shoeHeight = { min: 20, max: 250 };
const maxShoeTiers = 10;

function isTable(kind) {
  return kind === 'kidtable' || kind === 'studytable';
}

const studySizes = {
  'gaggum-rombus': [180, 120], 'desker-four': [140, 80], 'desker-oval': [160, 80],
  'gaggum-light2': [140, 50], 'gaggum-light1': [70, 50], 'bestuhl-pilo': [160, 80],
};
const libraryDoorCenter = 734;

function createPlanner() {
  return {
    mat: { width: 50, depth: 50, door: 105, buffer: 5, mode: 'cut', price: null,
      extraCosts: null, purchase: null, active: false, visible: true, vendor: '' },
    rooms: { library: null, study: null }, photos: { library: '', study: '' },
    designs: { library: [], study: [] },
    roomPhotos: { library: [], study: [] },
  };
}

function validInt(value, min, max, fallback) {
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

function furnitureHex(value) {
  const match = typeof value === 'string' && value.trim().match(/^#?([a-f\d]{3}|[a-f\d]{6})$/i);
  if (!match) return '';
  const digits = match[1].toLowerCase();
  return '#' + (digits.length === 3 ? Array.from(digits, (digit) => digit + digit).join('') : digits);
}

function normalizeMatCosts(old, products) {
  if (Object.hasOwn(old, 'extraCosts')) {
    return Array.isArray(old.extraCosts) ? normalizeExtraCosts(old.extraCosts) : null;
  }
  const shipping = validInt(old.shipping, 0, 1_000_000_000, null);
  const installation = legacyInstallationFee(old.installation, old.vendor);
  const inherited = products.find(({ id }) => id === old.vendor)?.extraCosts ?? [];
  const overridesInstallation = installation > 0 || (validInt(old.installation, 0, 1_000_000_000, null) !== null &&
    inherited.some(({ name }) => name === '시공비'));
  if (shipping === null && !overridesInstallation) return null;
  return [
    ...inherited.filter(({ name }) => !(shipping !== null && name === '배송비') && !(overridesInstallation && name === '시공비')),
    ...(shipping ? [{ name: '배송비', amount: shipping }] : []),
    ...(installation ? [{ name: '시공비', amount: installation }] : []),
  ];
}

function normalizeMat(old = {}, products = []) {
  return {
    width: validInt(old.width, 10, 3000, 50), depth: validInt(old.depth, 10, 3000, 50),
    door: validInt(old.door, 40, 150, 105), buffer: validInt(old.buffer, 0, 30, 5),
    mode: old.mode === 'whole' ? 'whole' : 'cut',
    price: validInt(old.price, 0, 1_000_000_000, null), purchase: validInt(old.purchase, 0, 9999, null),
    extraCosts: normalizeMatCosts(old, products),
    vendor: old.vendor === 'soriana-20t' ? old.vendor : '',
    active: old.active === true, visible: old.visible !== false,
  };
}

function designMatSettings(mat) {
  const { active, ...settings } = mat;
  return settings;
}

function normalizeFurniture(room, items) {
  const { width, depth } = floorPlans[room];
  const seen = new Set();
  const furniture = [];
  for (const item of items.slice(0, 120)) {
    if (!item || !Object.hasOwn(furnitureTypes, item.kind) || !/^[-a-z0-9]{1,60}$/i.test(item.id) || seen.has(item.id)) continue;
    const type = furnitureTypes[item.kind];
    let w = validInt(item.w, 15, 300, type.w);
    let h = validInt(item.h, 15, 300, type.h);
    const tableShape = isTable(item.kind) && Object.hasOwn(tableShapes, item.tableShape) ? item.tableShape : '';
    if (tableShape === 'round') w = h = Math.min(w, h);
    const x = validInt(item.x, 0, width - w, null);
    const y = validInt(item.y, 0, depth - h, null);
    if (x === null || y === null) continue;
    seen.add(item.id);
    const rotation = [0, 90, 180, 270].includes(item.rotation) ? item.rotation : 0;
    const normalized = { id: item.id, kind: item.kind, x, y, w, h, rotation };
    if (typeof item.productId === 'string') normalized.productId = item.productId.slice(0, 100);
    if (item.kind === 'stool' && Object.hasOwn(standaloneFurniture, item.variant)) normalized.variant = item.variant;
    if (item.kind === 'stool' && Object.hasOwn(roomSurfaces[room], item.surface)) normalized.surface = item.surface;
    if (Object.hasOwn(furnitureFinishes, item.finish)) normalized.finish = item.finish;
    const finishColor = furnitureHex(item.finishColor);
    if (finishColor) normalized.finishColor = finishColor;
    if (tableShape) normalized.tableShape = tableShape;
    if (isTable(item.kind)) {
      const tabletopColor = furnitureHex(item.tabletopColor);
      const tableLegColor = furnitureHex(item.tableLegColor);
      if (tabletopColor) normalized.tabletopColor = tabletopColor;
      if (tableLegColor) normalized.tableLegColor = tableLegColor;
    }
    if (item.kind === 'shoe') {
      const height = validInt(item.cabinetHeight, shoeHeight.min, shoeHeight.max, null);
      const tiers = validInt(item.cabinetTiers, 1, maxShoeTiers, null);
      if (height !== null) normalized.cabinetHeight = height;
      if (tiers !== null) normalized.cabinetTiers = tiers;
    }
    furniture.push(normalized);
  }
  return furniture;
}

function normalizePlanner(saved, products) {
  const plan = createPlanner();
  plan.mat = normalizeMat(saved?.mat ?? {}, products);
  for (const room of Object.keys(floorPlans)) {
    const oldItems = saved?.rooms?.[room];
    if (Array.isArray(oldItems)) plan.rooms[room] = normalizeFurniture(room, oldItems);
    const image = saved?.photos?.[room];
    if (typeof image === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(image) && image.length <= 1_500_000) {
      plan.photos[room] = image;
    }
    const roomPhotos = saved?.roomPhotos?.[room];
    if (Array.isArray(roomPhotos)) {
      plan.roomPhotos[room] = roomPhotos.filter((photo) => typeof photo?.image === 'string' &&
        /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(photo.image) && photo.image.length <= 750_000)
        .map((photo) => ({ image: photo.image, name: String(photo.name || '현장 사진').slice(0, 160) }));
    }
    const designs = saved?.designs?.[room];
    if (!Array.isArray(designs)) continue;
    const seen = new Set();
    for (const design of designs) {
      const name = typeof design?.name === 'string' ? design.name.trim().slice(0, 60) : '';
      if (!name || !/^[a-z0-9-]{1,60}$/i.test(design.id) || seen.has(design.id) || !Array.isArray(design.items)) continue;
      seen.add(design.id);
      const quote = normalizeDesignQuote(room, design.quote);
      const mat = room === 'library' ? designMatSettings(normalizeMat(design.mat ?? {}, quote?.products ?? products)) : null;
      if (mat && quote) quote.products = reconcileMatProductPrices(mat, quote.products);
      plan.designs[room].push({
        id: design.id, name, items: normalizeFurniture(room, design.items),
        savedAt: typeof design.savedAt === 'string' && Number.isFinite(Date.parse(design.savedAt)) ? design.savedAt : '',
        author: typeof design.author === 'string' ? design.author.trim().slice(0, 40) : '',
        ...(mat ? { mat } : {}),
        ...(quote ? { quote } : {}),
      });
    }
  }
  return plan;
}

function roomDoors(room, mat) {
  if (room === 'library') {
    const radius = mat.door + mat.buffer;
    return [
      { x: libraryDoorCenter - mat.door, y: 0, r: radius, leaf: mat.door, dx: 1, dy: 1, clip: libraryDoorCenter },
      { x: libraryDoorCenter + mat.door, y: 0, r: radius, leaf: mat.door, dx: -1, dy: 1, clip: libraryDoorCenter },
    ];
  }
  return [{ x: 7, y: 410, r: 102, leaf: 97, dx: 1, dy: -1 }];
}

function doorMatCutout(room, doors) {
  if (room !== 'library') return null;
  const [left, right] = doors;
  return { x: left.x, y: left.y, w: right.x - left.x, h: Math.max(left.r, right.r) };
}

function rectangleIntersection(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

function removeRectangle(rect, fixed) {
  const hit = rectangleIntersection(rect, fixed);
  if (!hit) return [rect];
  return [
    { x: rect.x, y: rect.y, w: rect.w, h: hit.y - rect.y },
    { x: rect.x, y: hit.y + hit.h, w: rect.w, h: rect.y + rect.h - hit.y - hit.h },
    { x: rect.x, y: hit.y, w: hit.x - rect.x, h: hit.h },
    { x: hit.x + hit.w, y: hit.y, w: rect.x + rect.w - hit.x - hit.w, h: hit.h },
  ].filter(({ w, h }) => w > 0 && h > 0);
}

// Integrate the quarter-disc intersection rather than subtracting a bounding box.
function swingArea(rect, door) {
  const { x, y, dx, dy, r, clip } = door;
  let from = dx === 1 ? rect.x - x : x - rect.x - rect.w;
  let to = from + rect.w;
  const bottom = dy === 1 ? rect.y - y : y - rect.y - rect.h;
  const low = Math.max(0, bottom);
  const high = Math.min(r, bottom + rect.h);
  from = Math.max(0, from);
  to = Math.min(r, to, clip === undefined ? r : Math.abs(clip - x));
  if (from >= to || low >= high) return 0;
  const xAt = (height) => Math.sqrt(Math.max(0, r * r - height * height));
  const flatEnd = Math.min(to, xAt(high));
  const slopeStart = Math.max(from, flatEnd);
  const slopeEnd = Math.min(to, xAt(low));
  const integral = (n) => (n * Math.sqrt(Math.max(0, r * r - n * n)) + r * r * Math.asin(n / r)) / 2;
  const flat = Math.max(0, flatEnd - from) * (high - low);
  return flat + (slopeStart < slopeEnd ? integral(slopeEnd) - integral(slopeStart) - low * (slopeEnd - slopeStart) : 0);
}

function openFloor(room, mat) {
  const { width, depth, fixed } = floorPlans[room];
  const doors = roomDoors(room, mat);
  const cutout = doorMatCutout(room, doors);
  const exclusions = cutout ? [...fixed, cutout] : fixed;
  const arcs = cutout ? [] : doors;
  const pieces = exclusions.reduce(
    (rectangles, fixture) => rectangles.flatMap((rect) => removeRectangle(rect, fixture)),
    [{ x: 0, y: 0, w: width, h: depth }],
  );
  function area(rect) {
    return pieces.reduce((sum, piece) => {
      const hit = rectangleIntersection(rect, piece);
      if (!hit) return sum;
      return sum + Math.max(0, hit.w * hit.h - arcs.reduce((removed, door) => removed + swingArea(hit, door), 0));
    }, 0);
  }
  return { area, total: area({ x: 0, y: 0, w: width, h: depth }) };
}

let cachedMatKey;
let cachedMatPlan;

function matPlan(mat) {
  const key = [mat.width, mat.depth, mat.door, mat.buffer, mat.mode].join('/');
  if (key === cachedMatKey) return cachedMatPlan;
  const room = floorPlans.library;
  const floor = openFloor('library', mat);
  let best;
  for (const [w, h] of [[mat.width, mat.depth], [mat.depth, mat.width]]) {
    for (const startX of [0, room.width % w - w]) {
      for (const startY of [0, room.depth % h - h]) {
        const cells = [];
        let full = 0;
        for (let y = startY; y < room.depth; y += h) {
          for (let x = startX; x < room.width; x += w) {
            const rect = { x, y, w, h };
            const area = floor.area(rect);
            if (area <= .0001) continue;
            const whole = w * h - area < .0001;
            if (whole) full += 1;
            if (whole || mat.mode === 'cut') cells.push({ ...rect, whole });
          }
        }
        const score = mat.mode === 'cut' ? -cells.length : full;
        if (!best || score > best.score || (score === best.score && full > best.full)) {
          best = { cells, w, h, score, full, count: cells.length, area: floor.total,
            covered: mat.mode === 'cut' ? floor.total : full * w * h };
        }
      }
    }
  }
  // Use intact sheets first when visualising a purchase below the calculated count.
  best.cells.sort((a, b) => Number(b.whole) - Number(a.whole));
  cachedMatKey = key;
  cachedMatPlan = best;
  return best;
}

function purchaseQuantity(mat) {
  return mat.purchase ?? matPlan(mat).count;
}

function furnitureFitsSurface(room, item, mat, keepAccess = false) {
  if (item.surface) {
    const surface = roomSurfaces[room][item.surface];
    if (!surface || item.kind !== 'stool') return false;
    return surface.regions.some((region) => item.x >= region.x && item.y >= region.y &&
      item.x + item.w <= region.x + region.w && item.y + item.h <= region.y + region.h);
  }
  const floor = floorPlans[room];
  if (item.x < 0 || item.y < 0 || item.x + item.w > floor.width || item.y + item.h > floor.depth) return false;
  if (floor.fixed.some((fixture) => rectangleIntersection(item, fixture))) return false;
  const doors = roomDoors(room, mat);
  const cutout = doorMatCutout(room, doors);
  if (cutout ? rectangleIntersection(item, cutout) : doors.some((door) => swingArea(item, door) > .0001)) return false;
  if (keepAccess && floor.access && rectangleIntersection(item, floor.access)) return false;
  return true;
}

function furnitureOverlaps(a, b) {
  return a.id !== b.id && (a.surface || '') === (b.surface || '') && rectangleIntersection(a, b);
}

function furnitureFits(room, item, items, mat, keepAccess = false) {
  return furnitureFitsSurface(room, item, mat, keepAccess) && !items.some((other) => furnitureOverlaps(other, item));
}

function resizeFurniture(room, next, items, mat) {
  if (!furnitureFitsSurface(room, next, mat)) return null;
  let draft = items.map((item) => item.id === next.id ? next : item);
  const directions = [
    { pos: 'x', size: 'w', sign: 1 }, { pos: 'x', size: 'w', sign: -1 },
    { pos: 'y', size: 'h', sign: 1 }, { pos: 'y', size: 'h', sign: -1 },
  ];
  const outside = (item, obstacle, { pos, size, sign }) => sign > 0
    ? obstacle[pos] + obstacle[size] : obstacle[pos] - item[size];
  function push(trial, blocker, item, direction, protectedIds) {
    if (protectedIds.has(item.id)) return false;
    const { pos } = direction;
    const moved = { ...item, [pos]: outside(item, blocker, direction) };
    if (!furnitureFitsSurface(room, moved, mat)) return false;
    trial.set(item.id, moved);
    protectedIds.add(item.id);
    const { sign } = direction;
    const collisions = [...trial.values()].filter((other) => furnitureOverlaps(other, moved))
      .sort((a, b) => sign * (a[pos] - b[pos]));
    for (const other of collisions) {
      const current = trial.get(other.id);
      if (furnitureOverlaps(current, moved) && !push(trial, moved, current, direction, protectedIds)) return false;
    }
    protectedIds.delete(item.id);
    return true;
  }
  for (const original of items) {
    const item = draft.find(({ id }) => id === original.id);
    if (!furnitureOverlaps(item, next)) continue;
    const ordered = [...directions].sort((a, b) => Math.abs(outside(item, next, a) - item[a.pos]) -
      Math.abs(outside(item, next, b) - item[b.pos]));
    let moved = null;
    for (const direction of ordered) {
      const trial = new Map(draft.map((entry) => [entry.id, entry]));
      if (push(trial, next, item, direction, new Set([next.id]))) {
        moved = [...trial.values()];
        break;
      }
    }
    if (!moved) return null;
    draft = moved;
  }
  return draft;
}

function bestPosition(room, item, items, mat, preferred, avoidAccess, region = null) {
  const { width, depth } = floorPlans[room];
  const { x: left, y: top, w, h } = region ?? { x: 0, y: 0, w: width, h: depth };
  const right = left + w;
  const bottom = top + h;
  let best = null;
  let score = Infinity;
  const consider = (cx, cy) => {
    const x = Math.round(cx - item.w / 2);
    const y = Math.round(cy - item.h / 2);
    if (x < left || y < top || x + item.w > right || y + item.h > bottom) return;
    const distance = (cx - preferred[0]) ** 2 + (cy - preferred[1]) ** 2;
    const candidate = { ...item, x, y };
    if (distance < score && furnitureFits(room, candidate, items, mat, avoidAccess)) {
      best = candidate;
      score = distance;
    }
  };
  consider(...preferred);
  if (best) return best;
  for (let y = top; y + item.h <= bottom; y += 10) {
    for (let x = left; x + item.w <= right; x += 10) consider(x + item.w / 2, y + item.h / 2);
  }
  return best;
}

function libraryShoePosition(item, items, mat) {
  const rightDoor = roomDoors('library', mat)[1];
  const region = { x: rightDoor.x, y: 0, w: 125, h: Math.max(115, rightDoor.r + 20) };
  const rotation = item.rotation ?? 0;
  const sideOn = rotation % 180 !== 0;
  const cabinet = { ...item, rotation: 180, w: sideOn ? item.h : item.w, h: sideOn ? item.w : item.h };
  return bestPosition('library', cabinet, items, mat,
    [region.x + region.w - Math.max(45, cabinet.w / 2), cabinet.h / 2 + 10], true, region);
}

function preferredLibraryPosition(kind, index, width, depth) {
  const centers = {
    kidtable: [[178, 245], [380, 245], [580, 245]],
    floorchair: [[178, 190], [178, 300], [380, 190], [380, 300], [580, 190], [580, 300]],
    bean: [[930, 207], [1035, 207], [980, 315]],
    stool: [[168, 393], [275, 393], [380, 393]],
  };
  return centers[kind]?.[index] ?? [width / 2, depth / 2];
}

function studyChairTargets(tables, specifications) {
  return tables.flatMap((table) => {
    const specification = specifications.get(table.productId);
    const seats = Math.min(specification?.seats || 4, 8);
    const frontOnly = specification?.shape === 'carrel' || seats <= 2;
    const front = frontOnly ? seats : Math.ceil(seats / 2);
    return Array.from({ length: seats }, (_, index) => {
      const south = index < front;
      const at = south ? index : index - front;
      const across = south ? front : seats - front;
      return {
        center: [table.x + table.w * (at + .5) / across, south ? table.y - 28 : table.y + table.h + 28],
        rotation: south ? 180 : 0,
      };
    });
  });
}

function generateFurniture(room, requested, mat, { existing = null, limit = 60 } = {}) {
  const { width, depth } = floorPlans[room];
  const items = existing ? [...existing] : [];
  let unplaced = 0;
  const indices = {};
  for (const item of items) indices[item.kind] = (indices[item.kind] ?? 0) + 1;
  const specifications = new Map(requested.map((row) => [row.productId, row]));
  let chairTargets;
  for (const { kind, productId, count, w, h } of requested) {
    const take = Math.max(0, Math.min(limit - items.length, count));
    unplaced += count - take;
    for (let n = 0; n < take; n += 1) {
      const index = indices[kind] ?? 0;
      indices[kind] = index + 1;
      if (kind === 'studychair' && !chairTargets) {
        chairTargets = studyChairTargets(items.filter((item) => item.kind === 'studytable'), specifications);
      }
      const target = chairTargets?.[index];
      const rotation = kind === 'studychair' ? target?.rotation ?? 0 : kind === 'floorchair' && index % 2 === 0 ? 180 : 0;
      const draft = { id: existing ? crypto.randomUUID() : `${kind}-${index + 1}`, kind, productId, w, h, rotation };
      const preferred = room === 'library' ? preferredLibraryPosition(kind, index, width, depth)
        : kind === 'studychair' ? target?.center || [280, 275]
          : [[158, 190], [380, 190], [158, 330], [380, 330]][index] || [280, 230];
      const nearEntry = room === 'library' && kind === 'shoe';
      const position = nearEntry
        ? libraryShoePosition(draft, items, mat) ||
          bestPosition(room, { ...draft, rotation: 180 }, items, mat, [libraryDoorCenter + 215, 60], true)
        : bestPosition(room, draft, items, mat, preferred, true);
      if (position) items.push(position);
      else unplaced += 1;
    }
  }
  return { items, unplaced };
}
