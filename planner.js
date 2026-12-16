'use strict';

const selectedFurniture = { library: '', study: '' };
let furnitureDrag = null;
let photoRoom = 'library';
let roomGallery = 'library';
let roomPhotoIndex = 0;
let mobilePlanZoomed = false;
const roomMeasurements = {
  library: { active: false, points: [] },
  study: { active: false, points: [] },
};
const distanceFormat = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const furnitureNudges = {
  left: { x: -5, y: 0, symbol: '←', label: '왼쪽으로' },
  right: { x: 5, y: 0, symbol: '→', label: '오른쪽으로' },
  up: { x: 0, y: -5, symbol: '↑', label: '위로' },
  down: { x: 0, y: 5, symbol: '↓', label: '아래로' },
};
const matVendorId = 'soriana-20t';
const centimetres = (value) => `${value} cm`;
const areaText = (value) => `${(value / 10_000).toFixed(2)} m²`;

function useMatVendor(product) {
  const mat = state.planner.mat;
  Object.assign(mat, {
    price: product.price, extraCosts: mat.vendor === product.id ? mat.extraCosts : null, purchase: null,
    vendor: product.id, mode: 'cut',
  });
  if (product.matWidth && product.matDepth) {
    mat.width = product.matWidth;
    mat.depth = product.matDepth;
  }
}

const modelsByProduct = {
  'izip-kids': { color: '#dfbb90' },
  'izip-infant': { color: '#e5c09f', height: 28 },
  'plafarm-apple': { color: '#edbd30', shape: 'molded' },
  'ikea-bissa': { color: '#f0efeb', height: 93 },
  'yogibo-lounger': { color: '#c47991', height: 60 },
  'yogibo-zoola': { color: '#a5a52b', height: 60 },
  'desker-four': { color: '#e3ded3', height: 72, shape: 'power', frame: '#dedbd2' },
  'desker-oval': { color: '#e5e0d5', shape: 'oval', frame: '#dedbd2' },
  'bestuhl-pilo': { color: '#696458', shape: 'power' },
  'gaggum-rombus': { color: '#dfbc8e', height: 74, shape: 'booth', frame: '#e4ddd1' },
  'gaggum-light2': { color: '#a45f3c', shape: 'carrel' },
  'gaggum-light1': { color: '#a45f3c', shape: 'carrel' },
  'coupang-1': { w: 60, height: 62 },
  'coupang-lemon-tree': { shape: 'oval' },
  'coupang-h320': { height: 32 },
  'coupang-meraka': { height: 62 },
};

const otherFurnitureStyles = {
  ...standaloneFurniture,
  animal: { label: '동물형 스툴', material: 'fabric', color: '#af8c70', height: 32 },
  'child-chair': { label: '유아 등받이 의자', material: 'plastic', color: '#adc0cd', height: 50 },
  backed: { label: '등받이 스툴', color: '#cca678', height: 50 },
  pouf: { label: '쿠션형 스툴', material: 'fabric', color: '#c8b9ae', height: 32 },
  plastic: { label: '플라스틱 스툴', material: 'plastic', color: '#86c495', height: 31 },
  stool: { label: '보조 스툴', height: 34 },
};
const furnitureColorNames = [
  [/라이트\s*그린|연두(?:색)?|연녹색|\blight\s*green\b/i, '#86c495'],
  [/핑크|분홍(?:색)?|\bpink\b/i, '#e796b4'],
  [/화이트|흰색|백색|\bwhite\b/i, furnitureFinishes.white.color],
  [/아이보리|크림(?:색)?|베이지|\b(?:ivory|cream|beige)\b/i, furnitureFinishes.ivory.color],
  [/그레이|회색|\bgr[ae]y\b/i, furnitureFinishes.gray.color],
  [/블랙|검[정은]색|검정|\bblack\b/i, furnitureFinishes.black.color],
  [/월넛|월너트|호두나무|\bwalnut\b/i, furnitureFinishes.walnut.color],
  [/브라운|갈색|\bbrown\b/i, furnitureFinishes.brown.color],
  [/네이비|남색|\bnavy\b/i, '#394c6b'],
  [/스카이\s*블루|하늘색|\bsky\s*blue\b/i, '#8db4d2'],
  [/(?<!라이트)그린|초록(?:색)?|(?<!연)녹색|(?<!light )\bgreen\b/i, furnitureFinishes.green.color],
  [/(?<!스카이)(?<!스카이 )블루|파랑(?:색)?|파란색|(?<!sky )\bblue\b/i, furnitureFinishes.blue.color],
  [/레드|빨강(?:색)?|빨간색|\bred\b/i, furnitureFinishes.red.color],
  [/오렌지|주황(?:색)?|\borange\b/i, furnitureFinishes.orange.color],
  [/옐로[우]?|노랑(?:색)?|노란색|\byellow\b/i, furnitureFinishes.yellow.color],
];

function otherFurnitureShape(text) {
  if (/(?:스탠드|스탠딩|자립형|기둥형).{0,18}(?:옷걸이|행거)|(?:옷걸이|행거).{0,18}(?:스탠드|스탠딩|자립형|기둥형)|\bcoat\s*(?:stand|rack)\b/i.test(text)) return 'coat-stand';
  if (/동물형|동물\s*스툴|둥물\s*스툴|애니멀|\banimal\b/i.test(text)) return 'animal';
  if (/인형|봉제\s*완구|플러시|\b(?:doll|plush|teddy)\b/i.test(text)) return 'doll';
  if (/푸프|풋스툴|발받침|보조\s*쿠션|\b(?:pouf|ottoman)\b/i.test(text)) return 'pouf';
  if (/등받이\s*(?:없|무)|무등받이|\bbackless\b/i.test(text)) return 'stool';
  if (/유아\s*(?:책상\s*)?의자|어린이\s*(?:책상|독서)\s*의자|ACH100/i.test(text)) return 'child-chair';
  if (/등받이|\bbackrest\b/i.test(text)) return 'backed';
  if (/맘무트|\bmammut\b|플라스틱\s*스툴|\bplastic\s*stool\b/i.test(text)) return 'plastic';
  return '';
}

function notedFurnitureColor(text) {
  const selected = text.match(/(?:선택\s*(?:색상|컬러|옵션)?|색상|컬러|옵션)\s*[:=]\s*([^·;\n]+)/i)?.[1];
  const description = (selected || text).replace(/\s+/g, ' ').replace(/라이트 ?그린/g, '라이트그린').replace(/스카이 ?블루/g, '스카이블루');
  const matches = furnitureColorNames.filter(([pattern]) => pattern.test(description));
  return matches.length === 1 ? matches[0][1] : undefined;
}

const dimensionValue = '\\s*[:=]?\\s*(?:약\\s*)?(\\d+(?:\\.\\d+)?)\\s*(mm|cm|㎜|㎝)';
const seatHeightPattern = new RegExp(`(?:좌면|앉는\\s*부분|좌판)\\s*높이${dimensionValue}`, 'i');

function notedDimension(text, pattern, min, max) {
  const match = text.match(new RegExp(`${pattern}${dimensionValue}`, 'i'));
  if (!match) return undefined;
  return validInt(Math.round(Number(match[1]) / (/mm|㎜/i.test(match[2]) ? 10 : 1)), min, max, undefined);
}

function notedSeatOutline(text) {
  if (/사각(?:형)?|\b(?:square|rectangular)\b/i.test(text)) return 'rectangle';
  if (/원형|둥근\s*좌면|\bround\b/i.test(text)) return 'round';
  return undefined;
}

function inferOtherFurniture(product) {
  const name = product.name || '';
  const note = (product.note || '').split(/[\n·;,|]/).filter((part) =>
    !/배송\s*(?:비|예정|기간|소요일)|(?:무료|당일|익일)\s*배송|포장|박스|가격|판매처|(?:확인|미정|문의)\s*(?:필요)?\s*$/.test(part)).join(' · ');
  const namedShape = otherFurnitureShape(name);
  const notedShape = otherFurnitureShape(note);
  const describesExistingShape = namedShape === 'coat-stand' || (notedShape === 'backed' && namedShape === 'child-chair') ||
    (notedShape === 'stool' && ['animal', 'pouf', 'plastic'].includes(namedShape));
  const shape = (describesExistingShape ? namedShape : notedShape || namedShape) || 'stool';
  const style = otherFurnitureStyles[shape];
  const details = `${note} ${name}`;
  const dollEars = shape === 'doll' ? (/토끼|\b(?:rabbit|bunny)\b/i.test(details) ? 'long'
    : /곰돌이|곰\s*인형|테디|\b(?:bear|teddy)\b/i.test(details) ? 'round' : '') : undefined;
  const material = /양털|부클|뽀글이|테디|\b(?:fleece|boucl[eé])\b/i.test(details) ? 'fleece' :
    /패브릭|직물|\bfabric\b/i.test(details) ? 'fabric' :
      /원목|나무\s*결|월넛|\b(?:wood|oak|walnut)\b/i.test(details) ? 'wood' :
        /플라스틱|\bplastic\b/i.test(details) ? 'plastic' : style.material;
  const noteColor = notedFurnitureColor(note);
  const seedNote = initial?.products.find((entry) => entry.id === product.id)?.note;
  const small = /\bS\s*(?:사이즈|옵션|형)|(?:원목|등받이)\s*스툴\s*S\b|\bsmall\b|소형/i.test(details);
  const height = notedDimension(note.replace(seatHeightPattern, ''), '높이', 10, 200);
  const seatHeight = notedDimension(note, '(?:좌면|앉는\\s*부분|좌판)\\s*높이', 10, 200);
  const estimatedHeight = small ? Math.round(style.height * .86) : style.height;
  const backHeight = shape === 'child-chair' ? 18 : shape === 'backed' ? 13 : 0;
  const heightFromSeat = seatHeight && (backHeight ? Math.max(estimatedHeight, seatHeight + backHeight) : seatHeight);
  return {
    shape, material, height: height ?? heightFromSeat ?? estimatedHeight, seatHeight, dollEars,
    seatOutline: notedSeatOutline(note) || notedSeatOutline(name),
    color: noteColor || notedFurnitureColor(name) || (material === 'fleece' ? '#e9ddcc' : style.color),
    optionColor: !!noteColor && (seedNote !== product.note || /(?:선택|색상|컬러)\s*[:=]/.test(note)),
    w: notedDimension(note, '가로', 15, 300) ?? style.w ?? (small ? 31 : undefined),
    d: notedDimension(note, '(?:세로|깊이)', 15, 300) ?? style.d ?? (small ? 31 : undefined),
  };
}

function productKind(product) {
  return Object.hasOwn(studyItems, product.category) ? 'studytable' : product.category;
}

function furnitureProduct(item, data = state) {
  return data.products.find((product) => product.id === item.productId && productKind(product) === item.kind);
}

function furnitureLabel(item, product = furnitureProduct(item)) {
  return product?.name || standaloneFurniture[item.variant]?.label || furnitureTypes[item.kind].label;
}

function productModel(product, kind) {
  const type = furnitureTypes[kind];
  const size = studySizes[product?.id];
  const known = modelsByProduct[product?.id] || {};
  const verified = catalogueSpec(product)?.model || {};
  const other = kind === 'stool' && product ? inferOtherFurniture(product) : {};
  const name = product?.name || '';
  const shape = verified.shape ?? other.shape ?? known.shape ?? (
    kind === 'studytable' && product?.category === 'partition' ? 'carrel' :
      /타원|oval/i.test(name) ? 'oval' : kind === 'studytable' && product ? 'power' : '');
  return {
    w: product?.model?.width ?? known.w ?? other.w ?? size?.[0] ?? (kind === 'studytable' && product?.seats <= 2 ? 100 : type.w),
    h: product?.model?.depth ?? other.d ?? size?.[1] ?? (kind === 'studytable' && product?.seats <= 2 ? 55 : type.h),
    height: product?.model?.height ?? known.height ?? other.height,
    color: product?.model?.color || verified.color || known.color || other.color,
    material: verified.material || other.material, optionColor: other.optionColor,
    seatHeight: verified.seatHeight ?? other.seatHeight, seatOutline: other.seatOutline, dollEars: other.dollEars,
    frame: verified.frame ?? known.frame, shape, tiers: verified.tiers,
    power: product?.category === 'power', seats: product?.seats,
  };
}

function placedModel(item, model) {
  const variant = !model.shape && standaloneFurniture[item.variant];
  if (variant) model = { ...model, material: variant.material, color: variant.color, height: variant.height, shape: item.variant };
  const preset = furnitureFinishes[item.finish];
  const customColor = item.finishColor;
  const finish = preset && customColor ? { ...preset, color: customColor } : preset;
  const sideOn = item.rotation % 180 !== 0;
  const modelWidth = sideOn ? item.h : item.w;
  const modelDepth = sideOn ? item.w : item.h;
  return {
    ...model, color: customColor || model.color, customColor, finish, tableShape: item.tableShape,
    tabletopColor: item.tabletopColor, tableLegColor: item.tableLegColor,
    exactWidth: Math.ceil(model.w) === modelWidth ? model.w : modelWidth,
    exactDepth: Math.ceil(model.h) === modelDepth ? model.h : modelDepth,
    ...(item.kind === 'shoe' ? {
      height: item.cabinetHeight ?? Math.max(shoeHeight.min, Math.min(shoeHeight.max, model.height ?? 93)),
      tiers: item.cabinetTiers ?? model.tiers ?? 3,
    } : {}),
  };
}

function furnitureHeight(item) {
  return placedModel(item, productModel(furnitureProduct(item), item.kind)).height ?? 31;
}

function furnitureSurfaceName(room, item) {
  return roomSurfaces[room][item.surface]?.label || '';
}

function positionOnSurface(room, item, surfaceId) {
  const mat = state.planner.mat;
  const items = plannerItems();
  const draft = { ...item };
  if (!surfaceId) {
    delete draft.surface;
    return bestPosition(room, draft, items, mat, [item.x + item.w / 2, item.y + item.h / 2], false);
  }
  const surface = roomSurfaces[room][surfaceId];
  if (!surface || item.kind !== 'stool' || furnitureHeight(item) > surface.maxHeight) return null;
  draft.surface = surfaceId;
  for (const region of surface.regions) {
    const next = bestPosition(room, draft, items, mat, [region.x + region.w / 2, region.y + region.h / 2], false, region);
    if (next) return next;
  }
  return null;
}

function furnitureDraft(kind, product) {
  const { w, h, shape, seats } = productModel(product, kind);
  return { kind, productId: product?.id || '', w: Math.ceil(w), h: Math.ceil(h), shape, seats };
}

function matchFurniture(room, data = state) {
  const keys = room === 'library' ? Object.keys(libraryItems).filter((key) => key !== 'mat') : studyCategories(data.studyMode);
  const rows = keys.flatMap((key) => quoteItems(key, data).map(({ product, count }) =>
    ({ ...furnitureDraft(productKind(product), product), count })));
  if (room === 'study') rows.push({ ...furnitureDraft('studychair'), count: 8 });
  return rows;
}

function attachLegacyProducts(items, rows) {
  const amounts = new Map(rows.filter(({ productId }) => productId).map(({ productId, count }) => [productId, count]));
  for (const item of items) {
    const count = amounts.get(item.productId);
    if (!count) continue;
    amounts.set(item.productId, count - 1);
  }
  for (const item of items) {
    if (item.productId !== undefined) continue;
    const row = rows.find(({ kind, productId }) => kind === item.kind && amounts.get(productId) > 0);
    if (row) amounts.set(row.productId, amounts.get(row.productId) - 1);
    item.productId = row?.productId || '';
  }
}

function migrateFurnitureProducts(data) {
  for (const room of Object.keys(floorPlans)) {
    const rows = matchFurniture(room, data);
    const items = data.planner.rooms[room];
    if (items) attachLegacyProducts(items, rows);
    for (const design of data.planner.designs[room]) attachLegacyProducts(design.items, rows);
  }
}

function syncQuoteFurniture(room, items, selectedRows, mat) {
  const rows = selectedRows.filter(({ productId }) => productId);
  const kinds = new Map(rows.map(({ productId, kind }) => [productId, kind]));
  const remaining = new Map(rows.map(({ productId, count }) => [productId, count]));
  const retained = new Map();
  const surplus = [];
  for (const item of items) {
    const count = kinds.get(item.productId) === item.kind ? remaining.get(item.productId) : 0;
    if (!item.productId || count > 0) {
      retained.set(item.id, item);
      if (count > 0) remaining.set(item.productId, count - 1);
    } else {
      surplus.push(item);
    }
  }
  let replaced = 0;
  for (const item of surplus) {
    const row = rows.find(({ kind, productId }) => kind === item.kind && remaining.get(productId) > 0);
    if (!row) continue;
    retained.set(item.id, { ...item, productId: row.productId });
    remaining.set(row.productId, remaining.get(row.productId) - 1);
    replaced += 1;
  }
  const existing = items.flatMap(({ id }) => retained.has(id) ? [retained.get(id)] : []);
  const requested = rows.map((row) => ({ ...row, count: remaining.get(row.productId) }));
  const result = generateFurniture(room, requested, mat, { existing, limit: 120 });
  return {
    ...result, replaced, removed: items.length - existing.length, added: result.items.length - existing.length,
  };
}

function furnitureOptions(room) {
  const kinds = room === 'library' ? ['kidtable', 'floorchair', 'shoe', 'bean', 'stool'] : ['studytable', 'studychair'];
  const options = matchFurniture(room).filter(({ productId, count }) => productId && count);
  options.push(...kinds.map((kind) => furnitureDraft(kind)));
  options.push(...Object.entries(standaloneFurniture).map(([variant, { w, d }]) =>
    ({ kind: 'stool', productId: '', variant, w, h: d })));
  return options;
}

function plannerItems() {
  const room = state.view;
  return state.planner.rooms[room] ??= roomLayoutItems(room, state);
}

function roomLayoutItems(room, data) {
  return data.planner.rooms[room] ?? generateFurniture(room, matchFurniture(room, data), data.planner.mat).items;
}

function svgLabel(text, x, y, size, css = '') {
  return `<text x="${x}" y="${y}" class="${css}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${esc(text)}</text>`;
}

function measuredDistance(points) {
  const [start, end] = points;
  const centimetres = Math.round(Math.hypot(end.x - start.x, end.y - start.y));
  return centimetres < 100 ? `${centimetres} cm` : `${distanceFormat.format(centimetres / 100)} m`;
}

function measurementMessage({ active, points }) {
  if (points.length === 2) {
    return `바닥 기준 직선거리 ${measuredDistance(points)}${active ? ' · 새 지점을 찍어 다시 재세요.' : ''}`;
  }
  if (!active) return '';
  return points.length ? '끝점을 선택하세요.' : '바닥 기준으로 잴 시작점을 선택하세요.';
}

function measurementSvg(room) {
  const points = roomMeasurements[room].points;
  if (!points.length) return '';
  const size = room === 'library' ? 24 : 14;
  const [start, end] = points;
  const line = end ? `<line class="distance-line" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}"/>
    ${svgLabel(measuredDistance(points), (start.x + end.x) / 2, Math.max(size, (start.y + end.y) / 2 - size),
    size, 'distance-label')}` : '';
  return line + points.map(({ x, y }) =>
    `<circle class="distance-point" cx="${x}" cy="${y}" r="${size * .24}"/>`).join('');
}

function updateMeasurement() {
  const measurement = roomMeasurements[state.view];
  const status = byId('distance-status');
  const panel = byId('distance-panel');
  panel.hidden = !measurement.active && !measurement.points.length;
  status.textContent = measurementMessage(measurement);
  panel.querySelector('button').disabled = !measurement.points.length;
  document.querySelector('[data-plan-action="measure"]').setAttribute('aria-pressed', measurement.active);
  document.querySelector('.drawing-card').classList.toggle('measuring-distance', measurement.active);
  const layer = byId('floor-measurement');
  if (layer) layer.innerHTML = measurementSvg(state.view);
  else currentRoomScene?.drawMeasurement();
}

function pickMeasurementPoint(room, point) {
  const floor = floorPlans[room];
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
      point.x < 0 || point.x > floor.width || point.y < 0 || point.y > floor.depth) {
    byId('distance-status').textContent = '실내 바닥 범위에서 지점을 선택하세요.';
    return;
  }
  const measurement = roomMeasurements[room];
  if (measurement.points.length === 2) measurement.points = [];
  measurement.points.push({ x: point.x, y: point.y });
  updateMeasurement();
}

function doorPath(door, radius = door.r) {
  const { x, y, dx, dy } = door;
  return `M ${x} ${y} L ${x + radius * dx} ${y} A ${radius} ${radius} 0 0 ${dx === dy ? 1 : 0} ${x} ${y + radius * dy} Z`;
}

function tileSvg(mat) {
  if (!mat.visible) return '';
  const { cells } = matPlan(mat);
  const purchased = purchaseQuantity(mat);
  return cells.map(({ x, y, w, h, whole }, index) =>
    `<rect class="floor-tile ${index >= purchased ? 'tile-missing' : whole ? 'tile-whole' : 'tile-cut'}"
       x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('');
}

function fixtureSvg(fixture, factor) {
  const { x, y, w, h, text, type, vertical } = fixture;
  const cx = x + w / 2 + (type === 'window' && vertical ? 17 : 0);
  const cy = y + h / 2 + (type === 'window' && !vertical ? 11 : type === 'board' ? -11 : 0);
  return `<rect class="fixture ${type}" x="${x}" y="${y}" width="${w}" height="${h}" />
    <g ${vertical ? `transform="rotate(-90 ${cx} ${cy})"` : ''}>
      ${svgLabel(text, cx, cy, 21 * factor, 'fixture-label')}
    </g>`;
}

function dimensionsSvg(room) {
  const { width, depth } = floorPlans[room];
  const factor = room === 'library' ? 1 : .62;
  const gap = 21 * factor;
  const lower = depth + gap + 5 * factor;
  const usable = room === 'library' ? 480 : 410;
  return `<path class="measure" d="M 0 ${lower - 7} v 14 M 0 ${lower} H ${width} M ${width} ${lower - 7} v 14
                                     M -${gap + 4} 0 h 8 M -${gap} 0 V ${usable} M -${gap + 4} ${usable} h 8"/>
    <g>${svgLabel(`${width / 100} m`, width / 2, lower + gap, 23 * factor, 'measure-label')}</g>
    <g transform="rotate(-90 ${-gap * 2} ${usable / 2})">${svgLabel(`${usable / 100} m`, -gap * 2, usable / 2, 22 * factor, 'measure-label')}</g>`;
}

function furnitureSvg(item, room, allItems, mat, data, selection) {
  const type = furnitureTypes[item.kind];
  const product = furnitureProduct(item, data);
  const model = placedModel(item, productModel(product, item.kind));
  const selected = selection === item.id;
  const invalid = !furnitureFits(room, item, allItems, mat);
  const font = room === 'library' ? 15 : 11;
  const width = Math.min(item.w, item.h);
  const color = model.tabletopColor || model.finish?.color || model.customColor || type.color;
  const luminance = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  const dark = .213 * luminance[0] + .715 * luminance[1] + .072 * luminance[2] < 125;
  const ellipse = isTable(item.kind) && (model.tableShape === 'round' || (!model.tableShape && model.shape === 'oval'));
  const shape = ellipse ? `<ellipse cx="${item.w / 2}" cy="${item.h / 2}" rx="${item.w / 2}" ry="${item.h / 2}"`
    : `<rect width="${item.w}" height="${item.h}" rx="${type.round ? width * .35 : isTable(item.kind) && model.tableShape === 'rectangle' ? 0 : 5}"`;
  const surface = furnitureSurfaceName(room, item);
  const accessible = esc([`${furnitureLabel(item, product ?? null)}, ${centimetres(item.w)} × ${centimetres(item.h)}, 왼쪽 ${item.x} cm, 위쪽 ${item.y} cm`, surface].filter(Boolean).join(', '));
  const short = model.shape === 'coat-stand' ? '옷걸이' : model.shape === 'doll' ? '인형' : standaloneFurniture[item.variant]?.label || type.short;
  return `<g class="placed-item ${selected ? 'is-current' : ''} ${invalid ? 'collision' : ''}"
    data-furniture="${esc(item.id)}" ${surface ? `data-elevated="${esc(item.surface)}"` : ''} transform="translate(${item.x} ${item.y})"
    tabindex="0" role="button" aria-pressed="${selected}" aria-label="${accessible}">
    <title>${accessible}</title>
    ${shape} class="furniture-footprint" fill="${color}"/>
    ${item.kind === 'shoe' || item.variant || model.shape === 'doll' || (item.w >= 31 && item.h >= 30) ? svgLabel(short, item.w / 2, item.h / 2, Math.min(font, item.w / (short.length + .18)), dark && !invalid ? 'light-furniture-label' : '') : ''}
    </g>`;
}

function floorSvg(room, { data = state, items = plannerItems(), includeEditor = true } = {}) {
  const floor = floorPlans[room];
  const mat = data.planner.mat;
  const selected = includeEditor ? selectedFurniture[room] : '';
  const elevation = (item) => item.id === selected && item.surface ? 300 : roomSurfaces[room][item.surface]?.lift || 0;
  const ordered = [...items].sort((a, b) => elevation(a) - elevation(b));
  const factor = room === 'library' ? 1 : .62;
  const margin = 70 * factor;
  const doors = roomDoors(room, mat);
  const cutout = doorMatCutout(room, doors);
  const cutoutRect = cutout ? `x="${cutout.x}" y="${cutout.y}" width="${cutout.w}" height="${cutout.h}"` : '';
  const hinge = doors[0];
  const opening = room === 'library'
    ? `M ${hinge.x} 0 H ${doors[1].x}` : `M ${hinge.x} ${floor.depth} h ${hinge.leaf}`;
  const isLibrary = room === 'library';
  return `<svg id="floor-svg" class="floor-svg" viewBox="${-margin} ${-margin * .46} ${floor.width + margin * 1.4} ${floor.depth + margin * 1.43}"
      aria-label="${views[room]} 평면도" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="floor-grid-pattern" width="${isLibrary ? 50 : 25}" height="${isLibrary ? 50 : 25}" patternUnits="userSpaceOnUse">
          <path d="M 0 0 H ${isLibrary ? 50 : 25} M 0 0 V ${isLibrary ? 50 : 25}" fill="none" stroke="#e1e6da" stroke-width="1"/>
        </pattern>
        <pattern id="swing-hatch" width="${isLibrary ? 11 : 7}" height="${isLibrary ? 11 : 7}" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
          <rect width="100%" height="100%" fill="#faece9"/>
          <path d="M0 0 V12" stroke="#ebc0b7" stroke-width="2"/>
        </pattern>
        <mask id="tile-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${floor.width}" height="${floor.depth}">
          <rect width="${floor.width}" height="${floor.depth}" fill="white"/>
          ${floor.fixed.map((f) => `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="black"/>`).join('')}
          ${cutout ? `<rect ${cutoutRect} fill="black" data-door-mat-cutout/>` : ''}
        </mask>
      </defs>
      <rect class="floor-background" width="${floor.width}" height="${floor.depth}"/>
      <rect fill="url(#floor-grid-pattern)" width="${floor.width}" height="${floor.depth}"/>
      <g id="mat-tiles" mask="url(#tile-mask)">${isLibrary ? tileSvg(mat) : ''}</g>
      ${cutout ? `<rect id="shoe-zone" class="bare-entry-floor" ${cutoutRect}/>` : ''}
      <g id="floor-doors">
        ${cutout ? '' : doors.map((door) => `<path class="swing-limit" d="${doorPath(door)}"/>`).join('')}
        ${doors.map((door) => `<path class="door-line" d="${doorPath(door, door.leaf)}"/>`).join('')}
      </g>
      ${cutout ? svgLabel('신발 벗는 곳', cutout.x + cutout.w / 2, cutout.y + cutout.h * .74,
    Math.min(18, cutout.w / 10), 'shoe-zone-label') : ''}
      ${floor.fixed.map((fixture) => fixtureSvg(fixture, factor)).join('')}
      <rect class="room-walls" width="${floor.width}" height="${floor.depth}"/>
      <path class="door-opening" d="${opening}"/>
      ${fixtureSvg({ ...floor.window, type: 'window' }, factor).replace('fixture-label', 'window-label')}
      ${floor.board ? fixtureSvg({ ...floor.board, type: 'board' }, factor).replace('fixture-label', 'board-label') : ''}
      ${svgLabel(isLibrary ? '양개문' : '출입문', isLibrary ? libraryDoorCenter : hinge.x + hinge.leaf / 2, isLibrary ? -15 : floor.depth - 12, 21 * factor, 'door-label')}
      ${dimensionsSvg(room)}
      <g id="furniture-layer">${ordered.map((item) => furnitureSvg(item, room, items, mat, data, selected)).join('')}</g>
      <g id="floor-measurement" class="floor-measurement" aria-hidden="true">${includeEditor ? measurementSvg(room) : ''}</g>
    </svg>`;
}

function numberField(id, label, value, min, max, unit, placeholder = '') {
  return `<label class="plan-field" for="${id}"><span>${label}</span><div>
    <input id="${id}" type="number" min="${min}" max="${max}" step="1" inputmode="numeric" value="${value ?? ''}" placeholder="${esc(placeholder)}"${id.startsWith('furniture-') ? ' required' : ''}>
    <small aria-hidden="true">${unit}</small></div></label>`;
}

function matSummary(mat) {
  const plan = matPlan(mat);
  const buy = purchaseQuantity(mat);
  const material = mat.price === null ? '단가 입력' : money(mat.price * buy);
  const costs = buy > 0 ? matExtraCosts(mat) : [];
  const fees = sumExtraCosts(costs);
  const sum = mat.price === null
    ? fees ? `${money(fees)}+ (자재비 미산정)` : '자재비 미산정'
    : money(buy * mat.price + fees);
  let coverage = `${plan.full}장 온장 · ${plan.count - plan.full}장 재단`;
  if (mat.mode === 'whole') coverage = `온장 면적 ${areaText(plan.covered)} · 남는 바닥 ${areaText(plan.area - plan.covered)}`;
  return `<div class="mat-stats">
    <div><span>시공 대상 면적</span><strong>${areaText(plan.area)}</strong></div>
    <div><span>${mat.mode === 'cut' ? '계산 수량' : '온장 배치 수량'}</span><strong id="mat-count">${plan.count}장</strong></div>
  </div><p class="plan-note">${coverage} · ${plan.w} × ${plan.h} cm 방향
  ${buy < plan.count ? `<span class="plan-warning"> · ${plan.count - buy}장 부족</span>` : ''}</p>
  <dl class="mat-cost"><div><dt>매트 자재비</dt><dd>${material}</dd></div>
    ${costs.map(({ name, amount }) => `<div><dt>${esc(name)}</dt><dd>${money(amount)}</dd></div>`).join('')}
    <div><dt>매트 총 견적</dt><dd id="mat-total">${sum}</dd></div></dl>`;
}

function matControls() {
  const mat = state.planner.mat;
  const vendor = state.products.find((product) => product.id === matVendorId);
  return `<section class="plan-card mat-card" aria-labelledby="mat-title">
    <div class="plan-card-title"><div><h3 id="mat-title">매트 수량·비용</h3><p>양개문 앞 사각형과 고정 시설을 빼고 계산합니다.</p></div></div>
    ${vendor ? `<button type="button" class="secondary plan-vendor" data-plan-action="vendor">${icon('tag')}소리안나 견적 조건 불러오기</button>
      ${mat.vendor === vendor.id ? `<p class="plan-note"><a href="${esc(webUrl(vendor.url))}" target="_blank" rel="noopener noreferrer">소리안나 20T 판매 페이지 ↗</a></p>` : ''}` : ''}
    <div class="plan-fields">
      ${numberField('mat-width', '매트 가로', mat.width, 10, 3000, 'cm')}
      ${numberField('mat-depth', '매트 세로', mat.depth, 10, 3000, 'cm')}
      <label class="plan-field plan-full">시공 방식
        <select id="mat-mode"><option value="cut" ${mat.mode === 'cut' ? 'selected' : ''}>재단 시공 · 바닥 전체</option>
        <option value="whole" ${mat.mode === 'whole' ? 'selected' : ''}>온장 배치 · 잘라 쓰지 않음</option></select>
      </label>
      ${numberField('mat-price', '장당 가격', mat.price, 0, 1_000_000_000, '원')}
      ${numberField('mat-purchase', '구매 장수', mat.purchase, 0, 9999, '장', '자동 산정')}
      <button type="button" class="secondary plan-reset" data-plan-action="auto-quantity">자동 장수 적용</button>
    </div>
    <details class="door-settings"><summary>기타 비용 수정</summary>
      <form id="mat-extra-cost-form" class="mat-extra-cost-form">
        ${extraCostControls(matExtraCosts(mat))}
        <button type="submit" class="primary">기타 비용 저장</button>
      </form>
    </details>
    <details class="door-settings"><summary>문 폭·여유 폭 수정</summary><div class="plan-fields">
      ${numberField('mat-door', '문 한 짝 폭', mat.door, 40, 150, 'cm')}
      ${numberField('mat-buffer', '문 여유', mat.buffer, 0, 30, 'cm')}
      </div></details>
    <div id="mat-summary" aria-live="polite">${matSummary(mat)}</div>
    <div class="mat-actions"><button class="${mat.active ? 'secondary' : 'primary'}" type="button" data-plan-action="apply-quote">${mat.active ? '시공 매트 견적 제외' : '구매 견적에 반영'}</button>
      <span id="mat-quote-state">${mat.active ? '구매 견적에 반영 중' : ''}</span></div>
    <p class="plan-note">재단 시 격자 한 칸당 한 장을 계산합니다. 자투리 재사용과 추가 예비분은 계산에서 제외합니다.</p>
  </section>`;
}

function furnitureHsv(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const value = Math.max(red, green, blue);
  const delta = value - Math.min(red, green, blue);
  const hue = !delta ? 0 : value === red ? ((green - blue) / delta + 6) % 6 :
    value === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return { hue: hue * 60, saturation: value ? delta / value : 0, value };
}

function furnitureHsvHex({ hue, saturation, value }) {
  const sector = (hue % 360) / 60;
  const chroma = value * saturation;
  const x = chroma * (1 - Math.abs(sector % 2 - 1));
  const channels = [[chroma, x, 0], [x, chroma, 0], [0, chroma, x],
    [0, x, chroma], [x, 0, chroma], [chroma, 0, x]][Math.floor(sector)];
  return '#' + channels.map((channel) => Math.round((channel + value - chroma) * 255).toString(16).padStart(2, '0')).join('');
}

function colorPlaneStyle({ hue, saturation, value }) {
  return `--hue:${hue};--color-x:${saturation * 100}%;--color-y:${(1 - value) * 100}%`;
}

function furnitureColorControls(color) {
  const { hue, saturation, value } = furnitureHsv(color);
  return `<details id="furniture-color-details" class="furniture-color-details">
    <summary>색상 세부 조정</summary>
    <form id="furniture-color-form" class="furniture-color-form">
      <div id="furniture-color-plane" class="furniture-color-plane" tabindex="0" role="group"
        aria-label="색상 팔레트 · 채도와 밝기" aria-describedby="furniture-color-help"
        data-saturation="${saturation}" data-value="${value}" style="${colorPlaneStyle({ hue, saturation, value })}">
        <span aria-hidden="true"></span>
      </div>
      <p id="furniture-color-help" class="visually-hidden">끌거나 화살표 키로 채도와 밝기를 조정하세요.</p>
      <label class="plan-field">색조
        <input id="furniture-color-hue" type="range" min="0" max="360" step="0.1" value="${hue}">
      </label>
      <label class="plan-field">HEX 색상 코드
        <div class="finish-picker">
          <i id="furniture-color-preview" aria-hidden="true" style="--swatch:${color}"></i>
          <input id="furniture-color-hex" type="text" value="${color}" maxlength="12" autocomplete="off" spellcheck="false" required>
        </div>
      </label>
      <div class="furniture-actions">
        <button id="apply-furniture-color" class="secondary" type="submit">색상 적용</button>
        <button class="text-button" type="submit" value="reset" formnovalidate>색상 초기화</button>
      </div>
    </form>
  </details>`;
}

function paintFurnitureColor(hsv, color) {
  const plane = byId('furniture-color-plane');
  plane.dataset.saturation = hsv.saturation;
  plane.dataset.value = hsv.value;
  plane.style.cssText = colorPlaneStyle(hsv);
  byId('furniture-color-preview').style.setProperty('--swatch', color);
}

function updateFurniturePalette(saturation, value) {
  const hsv = { hue: Number(byId('furniture-color-hue').value), saturation, value };
  const hex = byId('furniture-color-hex');
  hex.value = furnitureHsvHex(hsv);
  hex.setCustomValidity('');
  paintFurnitureColor(hsv, hex.value);
}

function choosePalettePoint(event, plane) {
  const bounds = plane.getBoundingClientRect();
  const clamp = (value) => Math.max(0, Math.min(1, value));
  updateFurniturePalette(clamp((event.clientX - bounds.left) / bounds.width),
    clamp(1 - (event.clientY - bounds.top) / bounds.height));
}

function tableColorControls(item, appearance) {
  const study = item.kind === 'studytable';
  const top = appearance.finish?.color || furnitureHex(appearance.color) || (study ? '#9c795f' : '#bfae99');
  const legs = appearance.finish?.color || (appearance.material === 'plastic' ? top :
    furnitureHex(appearance.frame) || (study ? '#30363a' : '#c6aa89'));
  const fields = [
    { key: 'tabletopColor', id: 'tabletop', label: '상판 색상', fallback: top },
    { key: 'tableLegColor', id: 'table-legs', label: '다리 색상', fallback: legs },
  ];
  return `<div class="table-colors" role="group" aria-label="테이블 부분별 색상">
    ${fields.map(({ key, id, label, fallback }) => {
      const color = item[key] || fallback;
      return `<form class="table-color-form" data-table-color="${key}" aria-labelledby="${id}-color-label">
        <label class="plan-field" id="${id}-color-label" for="${id}-hex">${label}</label>
        <div class="table-color-row">
          <input id="${id}-picker" name="picker" type="color" value="${color}" aria-label="${label} 팔레트">
          <input id="${id}-hex" name="hex" type="text" value="${color}" maxlength="7" autocomplete="off" spellcheck="false"
            aria-label="${label} HEX" pattern="#?(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})" required>
          <button id="${id}-apply" class="secondary" type="submit" aria-label="${label} 적용">적용</button>
          <button class="text-button" type="submit" value="reset" formnovalidate aria-label="${label} 기본값" ${item[key] ? '' : 'disabled'}>기본값</button>
        </div>
      </form>`;
    }).join('')}
  </div>`;
}

function saveTableColor(form, color, focusId) {
  const item = selectedItem();
  const key = form.dataset.tableColor;
  if (!item || !isTable(item.kind) || !['tabletopColor', 'tableLegColor'].includes(key)) return;
  const next = { ...item };
  if (color) next[key] = color;
  else delete next[key];
  if (replaceFurniture(item, next)) byId(focusId)?.focus({ preventScroll: true });
}

function furnitureInspector(room) {
  const item = plannerItems().find((furniture) => furniture.id === selectedFurniture[room]);
  if (!item) return '<p class="plan-note">배치 화면에서 가구를 선택하면 모양, 색상, 치수를 조정할 수 있습니다.</p>';
  const { label } = furnitureTypes[item.kind];
  const product = furnitureProduct(item);
  const photo = cataloguePhoto(product);
  const model = placedModel(item, productModel(product, item.kind));
  const appearance = state.panel === 'scene' && currentRoomScene ? currentRoomScene.furnitureAppearance(item, product) : model;
  const color = appearance.finish?.color || appearance.color || furnitureTypes[item.kind].color;
  const round = item.tableShape === 'round';
  const cabinet = item.kind === 'shoe';
  const surfaces = Object.values(roomSurfaces[room]);
  const canUseSurface = item.kind === 'stool' && (item.surface || surfaces.some((surface) => furnitureHeight(item) <= surface.maxHeight));
  const options = state.products.filter((candidate) => productKind(candidate) === item.kind);
  const conflict = furnitureFits(room, item, plannerItems(), state.planner.mat) ? '' : '<p class="plan-warning plan-note">이 가구가 문 또는 다른 가구와 간섭합니다. 위치를 조정하세요.</p>';
  return `<div class="furniture-inspector">
    <div class="inspector-title"><strong>${esc(furnitureLabel(item, product))}</strong><span>왼쪽 ${item.x} cm · 위쪽 ${item.y} cm</span></div>
    ${canUseSurface ? `<label class="plan-field">배치 위치
      <select id="furniture-surface"><option value="">바닥</option>
        ${surfaces.map((surface) => `<option value="${surface.id}" ${item.surface === surface.id ? 'selected' : ''}
          ${item.surface !== surface.id && furnitureHeight(item) > surface.maxHeight ? 'disabled' : ''}>${surface.label}</option>`).join('')}
      </select></label>` : ''}
    ${options.length ? `<label class="plan-field">배치 상품
      <select id="furniture-product"><option value="">기본 ${label} 모델</option>
        ${options.map((option) => `<option value="${esc(option.id)}" ${product?.id === option.id ? 'selected' : ''}>${esc(option.name)}</option>`).join('')}
      </select></label>` : ''}
    ${product && photo ? `<a class="furniture-photo" href="${esc(webUrl(product.url))}" target="_blank" rel="noopener noreferrer"><img src="${esc(photo)}" alt="" referrerpolicy="no-referrer">상품 사진 · 판매처 ${icon('external')}</a>` : ''}
    ${item.kind === 'stool' && product && otherFurnitureStyles[model.shape] ? `<p class="plan-note">3D 형태 · ${otherFurnitureStyles[model.shape].label}${model.material === 'fleece' ? ' · 양털 질감' : model.material === 'wood' ? ' · 원목' : ''}</p>` : ''}
    ${catalogueSpecLabel(product) ? `<p class="plan-note">${esc(catalogueSpecLabel(product))}</p>` : ''}
    <div class="furniture-appearance">
      ${isTable(item.kind) ? `<label class="plan-field">테이블 모양
        <select id="furniture-shape"><option value="">기본 모양</option>
          ${Object.entries(tableShapes).map(([key, text]) => `<option value="${key}" ${item.tableShape === key ? 'selected' : ''}>${text}</option>`).join('')}
        </select></label>` : ''}
      <label class="plan-field">색상·마감
        <div class="finish-picker"><i aria-hidden="true" style="--swatch:${color}"></i>
          <select id="furniture-finish"><option value="">기본 색상·마감</option>
            ${Object.entries(furnitureFinishes).map(([key, finish]) => `<option value="${key}" ${item.finish === key ? 'selected' : ''}>${finish.label}</option>`).join('')}
          </select>
        </div>
      </label>
    </div>
    ${isTable(item.kind) ? tableColorControls(item, appearance) : ''}
    ${furnitureColorControls(color)}
    ${cabinet ? '<p class="plan-note">뒤판이 있고 앞이 열린 신발장</p>' : ''}
    <form id="furniture-size" class="inspector-form">
      ${numberField('furniture-width', round ? '지름' : '가로', item.w, 15, 300, 'cm')}
      ${round ? '' : numberField('furniture-depth', '세로', item.h, 15, 300, 'cm')}
      ${cabinet ? `${numberField('furniture-height', '높이', model.height, shoeHeight.min, shoeHeight.max, 'cm')}
        <label class="plan-field">선반 단수
          <select id="furniture-tiers">${Array.from({ length: maxShoeTiers }, (_, index) => index + 1).map((count) =>
    `<option value="${count}" ${model.tiers === count ? 'selected' : ''}>${count}단</option>`).join('')}</select>
        </label>` : ''}
      <button type="submit" class="secondary plan-reset">치수 적용</button>
    </form>
    <div class="furniture-actions">
      ${catalogueSpec(product)?.model ? '<button class="secondary" type="button" data-plan-action="apply-product-size">제품 치수 적용</button>' : ''}
      <button class="secondary" type="button" data-plan-action="rotate">90° 회전</button>
      <button class="text-button danger" type="button" data-plan-action="remove-furniture">가구 제거</button>
    </div>
    <div class="mobile-furniture-move" role="group" aria-label="가구 위치 5cm 조정">
      ${Object.entries(furnitureNudges).map(([key, move]) => `<button class="secondary" type="button" data-furniture-nudge="${key}" aria-label="${move.label} 5cm 이동">${move.symbol}</button>`).join('')}
    </div>${conflict}</div>`;
}

function furnitureCount(room) {
  const items = plannerItems();
  const rows = matchFurniture(room).filter(({ productId }) => productId);
  const expected = rows.reduce((sum, { count }) => sum + count, 0);
  const applied = rows.reduce((sum, { productId, kind, count }) =>
    sum + Math.min(count, items.filter((item) => item.productId === productId && item.kind === kind).length), 0);
  return `${items.length}개 배치됨 · 견적 가구 ${applied}/${expected}개 반영`;
}

function layoutPanel(scene = false) {
  const room = state.view;
  const measurement = roomMeasurements[room];
  const plan = floorPlans[room];
  const isLibrary = room === 'library';
  const options = furnitureOptions(room);
  const photo = state.planner.photos[room];
  const title = scene ? '3D 가구 배치' : '평면도와 가구 배치';
  return `<section class="plan-page ${scene ? 'plan-page-3d' : ''}" aria-label="${views[room]} ${title}">
    <div class="plan-heading"><div><h2>${views[room]} ${title}</h2>
      <p>${plan.size}${isLibrary ? ' · 고정 책장 깊이 0.4 m' : ' · 기존 의자 8석 활용'}</p></div>
      <div class="plan-heading-actions">
        ${scene ? `<button class="secondary" type="button" data-plan-action="room-photos">${icon('image')}현장 사진</button>`
    : `<button class="secondary" type="button" data-plan-action="photo">${icon('image')}${photo ? '원본 사진 보기' : '원본 사진 첨부'}</button>`}
        <button class="primary" type="button" data-plan-action="designs">${icon('archive')}배치안 저장·불러오기</button>
      </div></div>
    <div class="plan-columns ${isLibrary ? '' : 'plan-study'}">
      <div class="plan-left">
        <section class="plan-card drawing-card${measurement.active ? ' measuring-distance' : ''}" aria-label="${scene ? '3D 가구 배치도' : '가구를 움직일 수 있는 평면도'}">
          <div class="drawing-top"><div><h3>${scene ? '3D 편집' : '배치도'}</h3><p>${scene
    ? '오른쪽 버튼을 누른 채 끌거나 방향키로 화면을 이동하세요.' : '가구를 끌어서 이동하세요. 방향키로도 이동할 수 있습니다.'}</p></div>
            <div class="drawing-actions">
              ${scene ? '' : `<button type="button" class="secondary mobile-plan-zoom" data-plan-action="mobile-plan-zoom" aria-pressed="${mobilePlanZoomed}" aria-controls="drawing-surface">${mobilePlanZoomed ? '맞춤 보기' : '도면 확대'}</button>`}
              <button type="button" class="secondary" data-plan-action="measure" aria-pressed="${measurement.active}" aria-controls="distance-panel">거리 재기</button>
              <button type="button" class="secondary" data-plan-action="capture">${icon('image')}캡처 저장</button>
              <button type="button" class="secondary" data-plan-action="fullscreen" aria-pressed="false">전체화면</button>
              <button type="button" class="primary" data-plan-action="auto-furniture">${icon('desk')}자동 배치</button>
            </div></div>
          <div class="distance-panel" id="distance-panel"${measurement.active || measurement.points.length ? '' : ' hidden'}>
            <p id="distance-status" role="status" aria-atomic="true">${measurementMessage(measurement)}</p>
            <button type="button" class="secondary" data-plan-action="clear-measurement"${measurement.points.length ? '' : ' disabled'}>측정 지우기</button>
          </div>
          ${scene ? sceneMarkup(room) : `<div class="drawing-surface ${mobilePlanZoomed ? 'mobile-plan-zoomed' : ''}" id="drawing-surface">${floorSvg(room)}</div>
          <label class="scene-view-label plan-furniture-picker">가구 선택 <select id="plan-furniture">${placedFurnitureOptions(room)}</select></label>`}
          <div class="plan-legend">
            ${isLibrary ? '<span><i class="legend-bare-entry"></i>신발 벗는 곳 · 매트 없음</span>' : '<span><i class="legend-door"></i>문 간섭 구역</span>'}<span><i class="legend-fixed"></i>고정 시설</span>
            ${isLibrary ? '<span><i class="legend-mat"></i>매트</span><span><i class="legend-cut"></i>재단</span><label class="mat-visibility"><input type="checkbox" id="mat-visible" ' +
            (state.planner.mat.visible ? 'checked' : '') + '>매트 표시</label>' : ''}
          </div>
          ${isLibrary ? '<p class="plan-note">양개문 앞 사각형 맨바닥에서 신발을 벗고, 옆 신발장에 넣은 뒤 매트 구역으로 들어갑니다.</p>' : ''}
          <p class="plan-note drawing-note">${scene
    ? '가구의 형태와 색상은 상품 정보를 참고한 근사치입니다. 가구를 선택하면 등록된 사진도 볼 수 있습니다.'
    : '표기된 방 치수에서 축척을 잡았습니다. 표기 없는 기둥 폭·문 위치 및 일부 가구 치수는 추정값입니다.'}</p>
        </section>
        <section class="plan-card furniture-card" aria-label="가구 배치 도구">
          <div class="plan-card-title"><div><h3>가구</h3><p id="furniture-count">${furnitureCount(room)}</p></div></div>
          <div class="furniture-tools">
            <select id="add-furniture-kind" aria-label="추가할 가구">${options.map((option, index) =>
    `<option value="${index}">${esc(furnitureLabel(option))}</option>`).join('')}</select>
            <button class="secondary" type="button" data-plan-action="add-furniture">${icon('plus')}가구 추가</button>
          </div>
          <div class="furniture-actions">
            <button class="secondary" type="button" data-plan-action="match-products">견적 반영</button>
            <button class="secondary" type="button" data-plan-action="apply-all-product-sizes">확인된 치수 적용</button>
            ${isLibrary ? `<button class="secondary" type="button" data-plan-action="shoe-entry">${icon('desk')}신발장 입구로 이동</button>` : ''}
          </div>
          <p class="plan-note">견적에 맞춰 가구를 추가·제거합니다. 유지되는 가구의 위치와 설정은 그대로 두고, 기본 모델과 기존 의자도 유지합니다.</p>
          <div id="furniture-inspector">${furnitureInspector(room)}</div>
        </section>
      </div>
      ${isLibrary ? matControls() : ''}
    </div>
  </section>`;
}

function redrawFloor({ inspector = true } = {}) {
  const room = state.view;
  const drawing = byId('drawing-surface');
  if (drawing) drawing.innerHTML = floorSvg(room);
  else refreshRoomScene();
  const picker = byId('plan-furniture');
  if (picker) picker.innerHTML = placedFurnitureOptions(room);
  if (inspector && byId('furniture-inspector')) byId('furniture-inspector').innerHTML = furnitureInspector(room);
  if (byId('furniture-count')) byId('furniture-count').textContent = furnitureCount(room);
}

function saveMatField(input) {
  const mat = state.planner.mat;
  const key = input.id.slice(4);
  if (!Object.hasOwn(mat, key)) return;
  const previousValue = mat[key];
  const previousProducts = state.products;
  if (input.type === 'checkbox') mat[key] = input.checked;
  else if (input.tagName === 'SELECT') mat[key] = input.value;
  else if (input.value === '' && ['price', 'purchase'].includes(key)) mat[key] = null;
  else {
    if (input.value === '' || !input.validity.valid) return;
    mat[key] = Number(input.value);
  }
  if (key === 'price') state.products = productsWithMatPrice(mat, state.products, today());
  if (!save()) {
    mat[key] = previousValue;
    state.products = previousProducts;
    if (input.type === 'checkbox') input.checked = previousValue;
    else input.value = previousValue ?? '';
    return;
  }
  byId('mat-summary').innerHTML = matSummary(mat);
  if (key !== 'price') redrawFloor();
  metrics();
}

function saveMatExtraCosts(event) {
  event.preventDefault();
  const costs = readExtraCosts(event.target);
  if (!costs) return;
  const mat = state.planner.mat;
  const before = { costs: mat.extraCosts, products: state.products };
  const vendor = state.products.find(({ id }) => id === mat.vendor);
  if (vendor) state.products = state.products.map((product) => product === vendor ? { ...product, extraCosts: costs } : product);
  mat.extraCosts = vendor ? null : costs;
  if (!save()) {
    state.products = before.products;
    mat.extraCosts = before.costs;
    return;
  }
  byId('mat-summary').innerHTML = matSummary(mat);
  metrics();
  notify('매트 기타 비용을 저장했습니다.');
}

function selectedItem() {
  return plannerItems().find((item) => item.id === selectedFurniture[state.view]);
}

function verifiedFurnitureSize(item) {
  const model = catalogueSpec(furnitureProduct(item))?.model;
  if (!model) return item;
  let w = Math.ceil(model.width);
  let h = Math.ceil(model.depth);
  if (item.tableShape === 'round') w = h = Math.min(w, h);
  if (item.rotation % 180 !== 0) [w, h] = [h, w];
  return { ...item, w, h, ...(item.kind === 'shoe' && model.height ? { cabinetHeight: Math.ceil(model.height) } : {}) };
}

function applyVerifiedFurnitureSizes(room) {
  const original = plannerItems();
  const ids = original.filter((item) => catalogueSpec(furnitureProduct(item))?.model).map(({ id }) => id);
  let draft = original;
  let changed = 0;
  let blocked = 0;
  for (const id of ids) {
    const item = draft.find((entry) => entry.id === id);
    const next = verifiedFurnitureSize(item);
    if (next.w === item.w && next.h === item.h && next.cabinetHeight === item.cabinetHeight) continue;
    const resized = resizeFurniture(room, next, draft, state.planner.mat);
    if (resized) {
      draft = resized;
      changed += 1;
    } else {
      blocked += 1;
    }
  }
  if (changed) {
    state.planner.rooms[room] = draft;
    if (!save()) {
      state.planner.rooms[room] = original;
      return;
    }
    redrawFloor();
  }
  notify(ids.length ? `제품 치수 ${changed}개 적용${blocked ? ` · 공간 부족 ${blocked}개` : ''}` : '판매처에서 확인한 치수가 있는 가구가 없습니다.');
}

function replaceFurniture(item, next, refocus = false, pushNeighbors = false) {
  const items = plannerItems();
  const room = state.view;
  const moved = ['x', 'y', 'w', 'h', 'surface'].some((key) => item[key] !== next[key]);
  if (next.surface && furnitureHeight(next) > roomSurfaces[room][next.surface].maxHeight) {
    notify('이 소품은 선택한 위치의 높이를 넘습니다.');
    return false;
  }
  if (!items.includes(item)) return false;
  const updated = moved && pushNeighbors
    ? resizeFurniture(room, next, items, state.planner.mat)
    : items.map((entry) => entry === item ? next : entry);
  if (!updated || (moved && !furnitureFits(room, next, updated, state.planner.mat))) {
    notify('벽, 문 개폐 범위, 고정 시설 또는 다른 가구와 겹칩니다.');
    return false;
  }
  state.planner.rooms[room] = updated;
  if (!save()) {
    state.planner.rooms[room] = items;
    return false;
  }
  redrawFloor();
  const pushed = updated.filter((entry, index) => entry !== next && entry !== items[index]).length;
  if (pushed) notify(`주변 가구 ${pushed}개를 옆으로 옮겼습니다.`);
  if (refocus) furnitureNode(item.id)?.focus({ preventScroll: true });
  return true;
}

function furnitureNode(id) {
  return byId('furniture-layer')?.querySelector(`[data-furniture="${CSS.escape(id)}"]`);
}

function floorCoordinates(event, svg) {
  const point = new DOMPoint(event.clientX, event.clientY);
  return point.matrixTransform(svg.getScreenCTM().inverse());
}

function startFurnitureDrag(event) {
  const node = event.target.closest('[data-furniture]');
  if (!node || event.button !== 0 || furnitureDrag || roomMeasurements[state.view]?.active) return;
  const room = state.view;
  const items = plannerItems();
  const item = items.find((candidate) => candidate.id === node.dataset.furniture);
  if (!item) return;
  const svg = node.ownerSVGElement;
  const point = floorCoordinates(event, svg);
  selectedFurniture[room] = item.id;
  svg.querySelector('.placed-item.is-current')?.classList.remove('is-current');
  svg.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  node.classList.add('is-current');
  node.setAttribute('aria-pressed', 'true');
  byId('furniture-inspector').innerHTML = furnitureInspector(room);
  byId('plan-furniture').value = item.id;
  svg.setPointerCapture(event.pointerId);
  furnitureDrag = { room, item, node, svg, pointer: event.pointerId, relX: point.x - item.x, relY: point.y - item.y };
}

function moveFurnitureDrag(event) {
  const drag = furnitureDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  const { room, item, node, svg, relX, relY } = drag;
  const { x, y } = floorCoordinates(event, svg);
  const next = { ...item, x: Math.round(x - relX), y: Math.round(y - relY) };
  drag.next = next;
  node.setAttribute('transform', `translate(${next.x} ${next.y})`);
  node.classList.toggle('collision', !furnitureFits(room, next, plannerItems(), state.planner.mat));
}

function stopFurnitureDrag(event) {
  const drag = furnitureDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  furnitureDrag = null;
  if (event.type !== 'pointercancel' && drag.next && replaceFurniture(drag.item, drag.next)) return;
  redrawFloor();
}

function showPlanPhoto() {
  photoRoom = state.view;
  const data = state.planner.photos[photoRoom];
  const preview = byId('plan-photo-preview');
  if (data) preview.src = data;
  else preview.removeAttribute('src');
  preview.hidden = !data;
  byId('plan-photo-title').textContent = `${views[photoRoom]} 원본 평면도`;
  byId('plan-photo-caption').textContent = data ?
    '배치도와 비교할 수 있는 첨부 사진입니다.' : '도면 파일을 첨부하면 이 공간의 원본 사진으로 저장됩니다.';
  byId('plan-photo-dialog').showModal();
}

async function roomPhotoData(file, maxSize, quality, maxEncodedSize) {
  if (file.size > 25_000_000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error();
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL('image/webp', quality);
    if (photo.length > maxEncodedSize) throw new Error();
    return photo;
  } finally {
    bitmap.close();
  }
}

async function attachPlanPhoto(event) {
  const file = event.target.files[0];
  const room = photoRoom;
  if (!file) return;
  try {
    const photo = await roomPhotoData(file, 1800, .85, 1_500_000);
    state.planner.photos[room] = photo;
    save();
    if (room === photoRoom && byId('plan-photo-dialog').open) {
      byId('plan-photo-preview').src = photo;
      byId('plan-photo-preview').hidden = false;
      byId('plan-photo-caption').textContent = '배치도와 비교할 수 있는 첨부 사진입니다.';
    }
    render();
    notify('평면도 사진을 저장했습니다.');
  } catch {
    notify('25MB 이하의 JPG, PNG 또는 WebP 사진을 선택해 주세요.');
  } finally {
    event.target.value = '';
  }
}

function renderRoomPhotos() {
  const photos = state.planner.roomPhotos[roomGallery];
  const gallery = byId('room-photo-gallery');
  roomPhotoIndex = Math.max(0, Math.min(roomPhotoIndex, photos.length - 1));
  const photo = photos[roomPhotoIndex];
  if (!photo) {
    gallery.innerHTML = '<p class="empty">사진 파일을 첨부하거나 복사한 사진을 Ctrl+V 또는 ⌘+V로 붙여넣으세요.</p>';
    return;
  }
  gallery.innerHTML = `<figure class="room-photo-main">
    <img src="${esc(photo.image)}" alt="${esc(photo.name)}">
    <figcaption><span>${esc(photo.name)}</span><button type="button" class="text-button danger" data-photo-delete>사진 삭제</button></figcaption>
    </figure><div class="room-photo-thumbs" aria-label="첨부한 현장 사진">
    ${photos.map((entry, index) => `<button type="button" data-photo-index="${index}" aria-label="${esc(entry.name)} 보기" aria-pressed="${index === roomPhotoIndex}">
      <img src="${esc(entry.image)}" alt=""></button>`).join('')}</div>`;
}

function showRoomPhotos() {
  roomGallery = state.view;
  roomPhotoIndex = 0;
  byId('room-photos-title').textContent = `${views[roomGallery]} 현장 사진`;
  byId('room-photo-reference').textContent = `3D 모델 반영 요소 · ${roomPhotoDescriptions[roomGallery]}`;
  byId('room-photo-status').hidden = true;
  renderRoomPhotos();
  byId('room-photos-dialog').showModal();
}

function setRoomPhotos(room, photos) {
  const previous = state.planner.roomPhotos[room];
  state.planner.roomPhotos[room] = photos;
  if (save()) return true;
  state.planner.roomPhotos[room] = previous;
  return false;
}

async function attachRoomPhotos(files) {
  const room = roomGallery;
  if (!files.length) return;
  const status = byId('room-photo-status');
  status.textContent = '사진 처리 중…';
  status.hidden = false;
  const results = await Promise.allSettled(files.map(async (file) => ({
    name: file.name.slice(0, 160),
    image: await roomPhotoData(file, 1400, .79, 750_000),
  })));
  const additions = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
  const previous = state.planner.roomPhotos[room];
  const saved = additions.length > 0 && setRoomPhotos(room, [...previous, ...additions]);
  if (room === roomGallery && byId('room-photos-dialog').open) {
    if (saved) {
      roomPhotoIndex = previous.length;
      renderRoomPhotos();
    }
    status.textContent = !additions.length ? '25MB 이하의 JPG, PNG 또는 WebP 파일을 선택해 주세요.'
      : saved ? `사진 ${additions.length}장을 저장했습니다.${additions.length < files.length ? ' 일부 파일은 열 수 없었습니다.' : ''}`
        : '브라우저 저장 공간이 부족합니다.';
  }
}

async function floorCaptureCanvas(floor) {
  const capture = document.createElement('canvas');
  const svg = floor.cloneNode(true);
  const { width, height } = floor.viewBox.baseVal;
  capture.width = 1800;
  capture.height = Math.round(capture.width * height / width);
  svg.setAttribute('width', capture.width);
  svg.setAttribute('height', capture.height);
  const css = Array.from(document.styleSheets).find((sheet) => sheet.href && new URL(sheet.href).pathname === '/planner.css');
  const style = document.createElementNS(svg.namespaceURI, 'style');
  style.textContent = Array.from(css.cssRules).filter((rule) =>
    rule.selectorText && svg.querySelector(rule.selectorText)).map((rule) => rule.cssText).join('\n');
  svg.style.fontFamily = getComputedStyle(floor.isConnected ? floor : document.body).fontFamily;
  svg.prepend(style);
  const source = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(source);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const context = capture.getContext('2d');
    context.fillStyle = '#f4f6ef';
    context.fillRect(0, 0, capture.width, capture.height);
    context.drawImage(picture, 0, 0);
    return capture;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function capturePlan(room) {
  const scene = state.panel === 'scene';
  if (scene && !currentRoomScene) {
    notify('3D 화면이 열린 뒤 캡처할 수 있습니다.');
    return;
  }
  try {
    const capture = scene ? sceneCaptureCanvas(currentRoomScene) : await floorCaptureCanvas(byId('floor-svg'));
    const png = await new Promise((resolve) => capture.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('PNG');
    downloadFile(png, `롯데캐슬그랑파르크-${views[room]}-${scene ? '3D배치' : '평면도'}-${today()}.png`);
  } catch {
    notify('이미지를 저장하지 못했습니다. 배치 화면에서 다시 시도하세요.');
  }
}

function updatePlannerFullscreen() {
  const card = document.querySelector('.drawing-card');
  if (!card) return;
  const full = document.fullscreenElement === card || card.classList.contains('is-fullscreen-fallback');
  const button = card.querySelector('[data-plan-action="fullscreen"]');
  button.setAttribute('aria-pressed', full);
  button.textContent = full ? '전체화면 닫기' : '전체화면';
}

async function togglePlannerFullscreen() {
  const card = document.querySelector('.drawing-card');
  if (!card) return;
  if (document.fullscreenElement === card) {
    await document.exitFullscreen();
  } else if (card.classList.contains('is-fullscreen-fallback')) {
    card.classList.remove('is-fullscreen-fallback');
  } else {
    try {
      if (!card.requestFullscreen) throw new Error('Fullscreen');
      await card.requestFullscreen();
    } catch {
      card.classList.add('is-fullscreen-fallback');
    }
  }
  updatePlannerFullscreen();
}

function runPlanAction(action) {
  const room = state.view;
  const mat = state.planner.mat;
  const items = plannerItems();
  switch (action) {
    case 'measure': {
      const measurement = roomMeasurements[room];
      measurement.active = !measurement.active;
      if (!measurement.active && measurement.points.length === 1) measurement.points = [];
      updateMeasurement();
      break;
    }
    case 'clear-measurement':
      roomMeasurements[room].points = [];
      updateMeasurement();
      document.querySelector('[data-plan-action="measure"]').focus({ preventScroll: true });
      break;
    case 'capture':
      capturePlan(room);
      break;
    case 'fullscreen':
      togglePlannerFullscreen();
      break;
    case 'designs':
      openDesigns(room);
      break;
    case 'mobile-plan-zoom': {
      mobilePlanZoomed = !mobilePlanZoomed;
      byId('drawing-surface').classList.toggle('mobile-plan-zoomed', mobilePlanZoomed);
      const button = document.querySelector('[data-plan-action="mobile-plan-zoom"]');
      button.setAttribute('aria-pressed', mobilePlanZoomed);
      button.textContent = mobilePlanZoomed ? '맞춤 보기' : '도면 확대';
      break;
    }
    case 'photo':
      showPlanPhoto();
      break;
    case 'room-photos':
      showRoomPhotos();
      break;
    case 'auto-furniture': {
      const result = generateFurniture(room, matchFurniture(room), mat, { existing: items.filter((item) => item.surface) });
      if (!result.items.length && !result.unplaced && !items.length) return;
      if (items.length && !confirm('바닥 가구를 구매 견적 수량에 맞춰 다시 배치할까요?')) return;
      state.planner.rooms[room] = result.items;
      selectedFurniture[room] = '';
      save();
      redrawFloor();
      notify(result.unplaced ? `${result.items.length}개 배치 · ${result.unplaced}개 배치 공간 부족` : '가구를 자동 배치했습니다.');
      break;
    }
    case 'match-products': {
      const result = syncQuoteFurniture(room, items, matchFurniture(room), mat);
      if (result.added || result.removed || result.replaced) {
        state.planner.rooms[room] = result.items;
        if (!save()) {
          state.planner.rooms[room] = items;
          break;
        }
        if (!result.items.some((item) => item.id === selectedFurniture[room])) selectedFurniture[room] = '';
      }
      redrawFloor();
      const status = [
        result.added ? `${result.added}개 추가` : '',
        result.removed ? `${result.removed}개 제거` : '',
        result.replaced ? `${result.replaced}개 상품 변경` : '',
        result.unplaced ? `${result.unplaced}개 배치 공간 부족` : '',
      ].filter(Boolean).join(' · ');
      notify(status || '이미 견적 수량에 맞게 배치되어 있습니다.');
      break;
    }
    case 'add-furniture': {
      const option = furnitureOptions(room)[Number(byId('add-furniture-kind').value)];
      if (!option) return;
      const { kind, productId, w, h, variant } = option;
      const { width, depth } = floorPlans[room];
      const draft = { id: crypto.randomUUID(), kind, productId, w, h, rotation: 0, ...(variant ? { variant } : {}) };
      const next = room === 'library' && kind === 'shoe' ? libraryShoePosition(draft, items, mat)
        : bestPosition(room, draft, items, mat, [width / 2, depth / 2], false);
      if (!next || items.length >= 120) {
        notify('이 가구가 들어갈 빈 공간이 없습니다.');
        return;
      }
      items.push(next);
      selectedFurniture[room] = next.id;
      save();
      redrawFloor();
      break;
    }
    case 'shoe-entry': {
      const selected = selectedItem();
      const cabinet = selected?.kind === 'shoe' ? selected : items.find((item) => item.kind === 'shoe');
      if (!cabinet) {
        notify('배치도에 신발장을 먼저 추가하세요.');
        break;
      }
      const next = libraryShoePosition(cabinet, items, mat);
      if (!next) {
        notify('입구에 이 신발장을 둘 공간이 부족합니다.');
        break;
      }
      selectedFurniture[room] = cabinet.id;
      if (replaceFurniture(cabinet, next)) notify('신발장을 입구 쪽으로 옮겼습니다.');
      break;
    }
    case 'rotate': {
      const item = selectedItem();
      if (item) replaceFurniture(item, { ...item, x: Math.round(item.x + (item.w - item.h) / 2),
        y: Math.round(item.y + (item.h - item.w) / 2), w: item.h, h: item.w, rotation: ((item.rotation ?? 0) + 90) % 360 });
      break;
    }
    case 'apply-product-size': {
      const item = selectedItem();
      if (item && replaceFurniture(item, verifiedFurnitureSize(item), false, true)) notify('확인한 제품 치수를 적용했습니다.');
      break;
    }
    case 'apply-all-product-sizes':
      applyVerifiedFurnitureSizes(room);
      break;
    case 'remove-furniture': {
      const item = selectedItem();
      if (!item) return;
      state.planner.rooms[room] = items.filter((furniture) => furniture.id !== item.id);
      selectedFurniture[room] = '';
      save();
      redrawFloor();
      break;
    }
    case 'vendor': {
      const product = state.products.find((candidate) => candidate.id === matVendorId);
      if (!product) return;
      useMatVendor(product);
      save();
      render();
      notify('소리안나 판매가와 규격을 불러왔습니다.');
      break;
    }
    case 'auto-quantity':
      byId('mat-purchase').value = '';
      saveMatField(byId('mat-purchase'));
      break;
    case 'apply-quote':
      mat.active = !mat.active;
      save();
      render();
      notify(mat.active ? '매트 비용을 구매 견적에 반영했습니다.' : '시공 매트 비용을 구매 견적에서 제외했습니다.');
      break;
  }
}

const designDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' });

function designStatus(message = '', error = false) {
  const status = byId('design-status');
  status.textContent = message;
  status.hidden = !message;
  status.classList.toggle('error', error);
}

function renderDesigns(room) {
  const designs = state.planner.designs[room];
  byId('design-list').innerHTML = designs.length ? designs.map((design) => {
    const id = esc(design.id);
    const name = esc(design.name);
    const timestamp = design.savedAt ? designDate.format(new Date(design.savedAt)) : '';
    const specifications = design.mat ? ` · 매트 ${design.mat.width} × ${design.mat.depth} cm` : '';
    const quote = design.quote ? ' · 견적 포함' : ' · 상품 견적 기록 없음';
    return `<article class="saved-design"><div><strong>${name}</strong>
      <p>작성자 ${esc(design.author || '기록 없음')} · 가구 ${design.items.length}개${specifications}${quote}${timestamp ? ` · ${esc(timestamp)}` : ' · 날짜 기록 없음'}</p></div>
      <div class="saved-design-actions">
        <button type="button" class="secondary" data-design-load="${id}" aria-label="${name} 불러오기">불러오기</button>
        <button type="button" class="secondary" data-design-rename aria-expanded="false" aria-controls="design-rename-${id}" aria-label="${name} 이름 수정">이름 수정</button>
        <button type="button" class="text-button danger" data-design-delete="${id}" aria-label="${name} 삭제">삭제</button>
      </div>
      <form class="design-rename-form" id="design-rename-${id}" data-design-edit="${id}" hidden>
        <label for="design-rename-name-${id}">새 배치안 이름</label>
        <div class="design-form-row">
          <input id="design-rename-name-${id}" name="name" value="${name}" required maxlength="60">
          <button type="submit" class="primary">이름 저장</button>
          <button type="button" class="secondary" data-design-cancel>취소</button>
        </div>
      </form>
      </article>`;
  }).join('') : '<p class="subtle">이 공간에 저장된 배치안이 없습니다.</p>';
}

function openDesigns(room) {
  byId('design-caption').textContent = room === 'library'
    ? '가구 배치, 매트 설정, 작은도서관 견적을 함께 저장하고 불러옵니다.'
    : '가구 배치, 테이블 형태, 스터디룸 견적을 함께 저장하고 불러옵니다.';
  byId('design-form').reset();
  designStatus();
  renderDesigns(room);
  byId('design-dialog').showModal();
  byId('design-name').focus();
}

function normalizeDesignQuote(room, quote) {
  if (!Array.isArray(quote?.lines) || !Array.isArray(quote.products) ||
      quote.lines.length > 1000 || quote.products.length > 1000) return null;
  const categories = room === 'library' ? libraryItems : studyItems;
  const products = new Map();
  for (const product of quote.products) {
    const id = product?.id;
    const category = id === matVendorId ? 'mat' : product?.category;
    if (typeof id !== 'string' || !id || id.length > 100 || products.has(id) ||
        !Object.hasOwn(categories, category) || !webUrl(product.url)) return null;
    const normalized = normalizeProduct({ ...product, category });
    if (normalized.image.startsWith('data:')) normalized.image = '';
    products.set(id, normalized);
  }
  const seen = new Set();
  const lines = [];
  for (const line of quote.lines) {
    const id = line?.productId;
    if (!products.has(id) || seen.has(id) || id === matVendorId) return null;
    lines.push({ productId: id, count: quantity(line.count) });
    seen.add(id);
  }
  return {
    lines, products: [...products.values()],
    ...(room === 'library' ? { matActive: quote.matActive === true } :
      { studyMode: Object.hasOwn(studyModes, quote.studyMode) ? quote.studyMode : 'power' }),
  };
}

function captureDesign(room) {
  const lines = (room === 'library' ? Object.keys(libraryItems) : Object.keys(studyItems)).flatMap((category) =>
    quoteItems(category).map(({ productId, count }) => ({ productId, count })));
  const mat = state.planner.mat;
  const ids = new Set(lines.map(({ productId }) => productId));
  if (room === 'library' && mat.active && mat.vendor) ids.add(mat.vendor);
  const products = [...ids].map((id) => state.products.find((product) => product.id === id)).filter(Boolean);
  return {
    items: structuredClone(plannerItems()),
    ...(room === 'library' ? { mat: designMatSettings(mat) } : {}),
    quote: normalizeDesignQuote(room, { lines, products, matActive: mat.active, studyMode: state.studyMode }),
  };
}

function updateDesignList(room, designs) {
  const previous = state.planner.designs[room];
  state.planner.designs[room] = designs;
  if (!save()) {
    state.planner.designs[room] = previous;
    designStatus('브라우저 저장 공간이 부족합니다.', true);
    return false;
  }
  renderDesigns(room);
  return true;
}

function saveDesign(event) {
  event.preventDefault();
  const room = state.view;
  const input = byId('design-name');
  const name = input.value.trim();
  if (!name) {
    designStatus('배치안 이름을 입력해 주세요.', true);
    input.focus();
    return;
  }
  const designs = state.planner.designs[room];
  const snapshot = captureDesign(room);
  if (!snapshot.quote) {
    designStatus('현재 견적에 저장할 수 없는 상품 정보가 있습니다.', true);
    return;
  }
  const entry = { id: crypto.randomUUID(), name, author: boardUser, savedAt: new Date().toISOString(), ...snapshot };
  if (updateDesignList(room, [entry, ...designs])) {
    designStatus(`‘${name}’ 배치안과 견적을 함께 저장했습니다.`);
    input.value = '';
  }
}

function setDesignRename(form, open) {
  const button = form.closest('.saved-design').querySelector('[data-design-rename]');
  const input = form.elements.namedItem('name');
  form.reset();
  input.setCustomValidity('');
  form.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  if (open) {
    input.focus();
    input.select();
  } else {
    button.focus();
  }
}

function renameDesign(event) {
  const form = event.target.closest('[data-design-edit]');
  if (!form) return;
  event.preventDefault();
  const room = state.view;
  const designs = state.planner.designs[room];
  const design = designs.find(({ id }) => id === form.dataset.designEdit);
  if (!design) return;
  const input = form.elements.namedItem('name');
  const name = input.value.trim();
  if (!name) {
    input.setCustomValidity('배치안 이름을 입력해 주세요.');
    input.reportValidity();
    return;
  }
  if (name === design.name) {
    setDesignRename(form, false);
    return;
  }
  if (updateDesignList(room, designs.map((entry) => entry === design ? { ...entry, name } : entry))) {
    designStatus(`배치안 이름을 ‘${name}’으로 바꿨습니다.`);
    byId(`design-rename-${design.id}`).closest('.saved-design').querySelector('[data-design-rename]').focus();
  }
}

function sameDesign(a, b) {
  return a.items.length === b.items.length &&
    a.items.every((item, i) => [...Object.keys(item), ...Object.keys(b.items[i])].every((key) => item[key] === b.items[i][key])) &&
    Object.keys(a.mat ?? {}).every((key) => key === 'extraCosts'
      ? JSON.stringify(a.mat.extraCosts) === JSON.stringify(b.mat?.extraCosts) : a.mat[key] === b.mat?.[key]);
}

function restoreDesignQuote(room, quote, items) {
  const categories = room === 'library' ? libraryItems : studyItems;
  const products = new Map(state.products.map((product) => [product.id, product]));
  const quoteLines = state.quoteLines.filter(({ productId }) =>
    !Object.hasOwn(categories, products.get(productId)?.category));
  const reserved = new Set(quote.products.map(({ id }) => id));
  const restoredIds = new Map();
  for (const product of quote.products) {
    const existing = products.get(product.id);
    const sameRoom = existing && (Object.hasOwn(categories, existing.category) || existing.category === 'pending');
    const match = (sameRoom || product.id === matVendorId) ? existing : state.products.find((candidate) =>
      !reserved.has(candidate.id) && Object.hasOwn(categories, candidate.category) &&
      productKey(candidate.url) === productKey(product.url));
    const id = match?.id ?? (existing ? crypto.randomUUID() : product.id);
    products.set(id, { ...structuredClone(product), id, image: product.image || match?.image || '' });
    restoredIds.set(product.id, id);
    reserved.add(id);
  }
  for (const line of quote.lines) quoteLines.push({ ...line, productId: restoredIds.get(line.productId) });
  for (const item of items) {
    if (restoredIds.has(item.productId)) item.productId = restoredIds.get(item.productId);
  }
  return {
    products: [...products.values()], quoteLines,
    ...(room === 'study' ? { studyMode: quote.studyMode } : {}),
  };
}

function loadDesign(room, design) {
  const current = captureDesign(room);
  const designs = state.planner.designs[room];
  const unsavedLayout = !sameDesign(current, design) && !designs.some((entry) => sameDesign(current, entry));
  const currentQuote = JSON.stringify(current.quote);
  const unsavedQuote = design.quote && currentQuote !== JSON.stringify(design.quote) &&
    !designs.some((entry) => currentQuote === JSON.stringify(entry.quote));
  if ((unsavedLayout || unsavedQuote) &&
      !confirm(design.quote ? '저장한 배치와 견적으로 현재 공간의 작업을 바꿀까요?' : '저장한 배치안으로 현재 공간의 배치를 바꿀까요?')) return;
  const before = state;
  const items = structuredClone(design.items);
  const quote = design.quote ? restoreDesignQuote(room, design.quote, items) : {};
  if (quote.products?.length > 1000) {
    designStatus('상품 목록이 1,000개를 초과해 배치안과 견적을 불러오지 못했습니다.', true);
    return;
  }
  const mat = design.mat ? { ...design.mat, active: design.quote?.matActive ?? state.planner.mat.active } : state.planner.mat;
  state = { ...state, ...quote, planner: { ...state.planner, rooms: { ...state.planner.rooms, [room]: items }, mat } };
  if (design.mat) state.products = productsWithMatPrice(mat, state.products);
  if (!save()) {
    state = before;
    designStatus('브라우저 저장 공간이 부족해 배치안을 불러오지 못했습니다.', true);
    return;
  }
  selectedFurniture[room] = '';
  byId('design-dialog').close();
  render();
  byId('workspace').querySelector('[data-plan-action="designs"]')?.focus({ preventScroll: true });
  notify(design.quote ? `‘${design.name}’ 배치안과 견적을 불러왔습니다.` :
    `‘${design.name}’ 배치안을 불러왔습니다. 연결된 상품 견적 기록이 없습니다.`);
}

function bindPlanner() {
  const workspace = byId('workspace');
  document.addEventListener('fullscreenchange', updatePlannerFullscreen);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const overlay = document.querySelector('.drawing-card.is-fullscreen-fallback');
    if (!overlay) return;
    overlay.classList.remove('is-fullscreen-fallback');
    updatePlannerFullscreen();
  });
  workspace.addEventListener('click', (event) => {
    const floor = event.target.closest('#floor-svg');
    if (floor && roomMeasurements[state.view]?.active && event.detail > 0) {
      pickMeasurementPoint(state.view, floorCoordinates(event, floor));
      return;
    }
    const nudge = event.target.closest('[data-furniture-nudge]');
    if (nudge) {
      const move = furnitureNudges[nudge.dataset.furnitureNudge];
      const item = selectedItem();
      if (item && move && replaceFurniture(item, { ...item, x: item.x + move.x, y: item.y + move.y })) {
        workspace.querySelector(`[data-furniture-nudge="${nudge.dataset.furnitureNudge}"]`)?.focus({ preventScroll: true });
      }
      return;
    }
    const action = event.target.closest('[data-plan-action]')?.dataset.planAction;
    if (action) runPlanAction(action);
  });
  workspace.addEventListener('pointerdown', startFurnitureDrag);
  workspace.addEventListener('pointermove', moveFurnitureDrag);
  workspace.addEventListener('pointerup', stopFurnitureDrag);
  workspace.addEventListener('pointercancel', stopFurnitureDrag);
  workspace.addEventListener('pointerdown', (event) => {
    const plane = event.target.closest('#furniture-color-plane');
    if (!plane || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    plane.focus({ preventScroll: true });
    plane.setPointerCapture(event.pointerId);
    choosePalettePoint(event, plane);
  });
  workspace.addEventListener('pointermove', (event) => {
    const plane = event.target.closest('#furniture-color-plane');
    if (plane?.hasPointerCapture(event.pointerId)) choosePalettePoint(event, plane);
  });
  workspace.addEventListener('input', (event) => {
    const input = event.target;
    if (input.form?.matches('.table-color-form')) {
      if (input.name === 'picker') input.form.elements.hex.value = input.value;
      const color = furnitureHex(input.value);
      if (input.name === 'hex' && color) input.form.elements.picker.value = color;
      return;
    }
    if (input.id.startsWith('mat-')) saveMatField(input);
    if (input.id === 'furniture-color-hue') {
      const { saturation, value } = byId('furniture-color-plane').dataset;
      updateFurniturePalette(Number(saturation), Number(value));
    }
    if (input.id === 'furniture-color-hex') {
      const color = furnitureHex(input.value);
      input.setCustomValidity(color ? '' : 'HEX 색상 코드를 입력하세요. 예: #ffdc68');
      if (color) {
        const hsv = furnitureHsv(color);
        byId('furniture-color-hue').value = hsv.hue;
        paintFurnitureColor(hsv, color);
      }
    }
  });
  workspace.addEventListener('change', (event) => {
    const input = event.target;
    if (input.name === 'picker' && input.form?.matches('.table-color-form')) {
      const color = furnitureHex(input.value);
      if (color) saveTableColor(input.form, color, input.id);
      return;
    }
    if (input.id === 'plan-furniture') {
      selectedFurniture[state.view] = input.value;
      redrawFloor();
      return;
    }
    if (input.id === 'furniture-surface') {
      const item = selectedItem();
      if (!item) return;
      const next = positionOnSurface(state.view, item, input.value);
      if (!next) notify('이 소품을 올려둘 공간이 부족합니다.');
      if (!next || !replaceFurniture(item, next)) {
        input.value = item.surface || '';
      } else if (next.surface && currentRoomScene) {
        currentRoomScene.setViewpoint(roomSurfaces[state.view][next.surface].viewpoint);
      }
      byId('furniture-surface')?.focus({ preventScroll: true });
      return;
    }
    if (['furniture-product', 'furniture-shape', 'furniture-finish'].includes(input.id)) {
      const item = selectedItem();
      if (item) {
        const openColors = byId('furniture-color-details').open;
        const next = { ...item };
        if (input.id === 'furniture-product') next.productId = input.value;
        if (input.id === 'furniture-finish') {
          next.finish = input.value || undefined;
          delete next.finishColor;
        }
        if (input.id === 'furniture-shape') {
          next.tableShape = input.value || undefined;
          if (next.tableShape === 'round') {
            const diameter = Math.min(item.w, item.h);
            next.x += Math.round((item.w - diameter) / 2);
            next.y += Math.round((item.h - diameter) / 2);
            next.w = next.h = diameter;
          }
        }
        if (!replaceFurniture(item, next)) redrawFloor();
        byId('furniture-color-details').open = openColors;
        byId(input.id)?.focus({ preventScroll: true });
      }
      return;
    }
    if (!input.id.startsWith('mat-') || input.type !== 'number') return;
    const mat = state.planner.mat;
    const key = input.id.slice(4);
    if (Object.hasOwn(mat, key)) input.value = mat[key] ?? '';
  });
  workspace.addEventListener('submit', (event) => {
    if (event.target.matches('.table-color-form')) {
      event.preventDefault();
      const { hex } = event.target.elements;
      const color = furnitureHex(hex.value);
      if (event.submitter?.value === 'reset' || color) {
        saveTableColor(event.target, event.submitter?.value === 'reset' ? '' : color, hex.id);
      }
      return;
    }
    if (event.target.id === 'mat-extra-cost-form') {
      saveMatExtraCosts(event);
      return;
    }
    if (event.target.id === 'furniture-color-form') {
      event.preventDefault();
      const item = selectedItem();
      if (!item) return;
      const next = { ...item };
      if (event.submitter?.value === 'reset') {
        delete next.finishColor;
      } else {
        const color = furnitureHex(byId('furniture-color-hex').value);
        if (!color) return;
        next.finishColor = color;
      }
      if (replaceFurniture(item, next)) {
        byId('furniture-color-details').open = true;
        byId('apply-furniture-color').focus({ preventScroll: true });
      }
      return;
    }
    if (event.target.id !== 'furniture-size') return;
    event.preventDefault();
    const item = selectedItem();
    if (!item) return;
    const w = validInt(Number(byId('furniture-width').value), 15, 300, null);
    const h = item.tableShape === 'round' ? w : validInt(Number(byId('furniture-depth').value), 15, 300, null);
    if (w === null || h === null) {
      notify('가구의 바닥 치수를 15~300 cm 사이로 입력하세요.');
      return;
    }
    const next = { ...item, w, h };
    if (item.kind === 'shoe') {
      next.cabinetHeight = validInt(Number(byId('furniture-height').value), shoeHeight.min, shoeHeight.max, null);
      if (next.cabinetHeight === null) {
        notify(`신발장 높이를 ${shoeHeight.min}~${shoeHeight.max} cm 사이로 입력하세요.`);
        return;
      }
      next.cabinetTiers = Number(byId('furniture-tiers').value);
    }
    if (replaceFurniture(item, next, false, true)) byId('furniture-size')?.querySelector('button[type="submit"]')?.focus({ preventScroll: true });
  });
  workspace.addEventListener('keydown', (event) => {
    if (event.target.id === 'furniture-color-plane') {
      const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] }[event.key];
      if (!movement) return;
      event.preventDefault();
      const step = event.shiftKey ? .1 : .01;
      const { saturation, value } = event.target.dataset;
      updateFurniturePalette(Math.max(0, Math.min(1, Number(saturation) + movement[0] * step)),
        Math.max(0, Math.min(1, Number(value) + movement[1] * step)));
      return;
    }
    const node = event.target.closest('[data-furniture]');
    if (!node) return;
    const item = plannerItems().find((candidate) => candidate.id === node.dataset.furniture);
    if (!item) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectedFurniture[state.view] = item.id;
      redrawFloor();
      furnitureNode(item.id)?.focus({ preventScroll: true });
    }
    const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!movement) return;
    event.preventDefault();
    const step = event.shiftKey ? 20 : 5;
    selectedFurniture[state.view] = item.id;
    replaceFurniture(item, { ...item, x: item.x + movement[0] * step, y: item.y + movement[1] * step }, true);
  });
  byId('plan-photo-input').addEventListener('change', attachPlanPhoto);
  byId('room-photos-input').addEventListener('change', (event) => {
    attachRoomPhotos(Array.from(event.target.files));
    event.target.value = '';
  });
  byId('room-photos-dialog').addEventListener('paste', (event) => {
    const images = clipboardImages(event.clipboardData);
    if (!images.length) return;
    event.preventDefault();
    attachRoomPhotos(images);
  });
  byId('room-photo-gallery').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.photoIndex !== undefined) {
      roomPhotoIndex = Number(button.dataset.photoIndex);
      renderRoomPhotos();
      byId('room-photo-gallery').querySelector(`[data-photo-index="${roomPhotoIndex}"]`)?.focus();
    } else if (button.hasAttribute('data-photo-delete') && confirm('이 공간에서 선택한 사진을 삭제할까요?')) {
      const photos = state.planner.roomPhotos[roomGallery].filter((_, index) => index !== roomPhotoIndex);
      if (setRoomPhotos(roomGallery, photos)) {
        renderRoomPhotos();
        byId('room-photo-status').hidden = true;
      }
    }
  });
  byId('design-form').addEventListener('submit', saveDesign);
  const designList = byId('design-list');
  designList.addEventListener('submit', renameDesign);
  designList.addEventListener('input', (event) => {
    if (event.target.matches('[data-design-edit] input')) event.target.setCustomValidity('');
  });
  designList.addEventListener('keydown', (event) => {
    const form = event.target.closest('[data-design-edit]');
    if (event.key === 'Escape' && form) {
      event.preventDefault();
      setDesignRename(form, false);
    }
  });
  designList.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-design-rename') || button.hasAttribute('data-design-cancel')) {
      const form = button.closest('.saved-design').querySelector('[data-design-edit]');
      const editing = designList.querySelector('[data-design-edit]:not([hidden])');
      if (editing && editing !== form) setDesignRename(editing, false);
      setDesignRename(form, form.hidden);
      return;
    }
    const room = state.view;
    const designs = state.planner.designs[room];
    const design = designs.find((entry) => entry.id === (button.dataset.designLoad ?? button.dataset.designDelete));
    if (!design) return;
    if (button.dataset.designLoad) loadDesign(room, design);
    if (button.dataset.designDelete && confirm(`‘${design.name}’ 배치안을 삭제할까요?`) &&
      updateDesignList(room, designs.filter((entry) => entry !== design))) {
      designStatus(`‘${design.name}’ 배치안을 삭제했습니다.`);
      byId('design-name').focus();
    }
  });
}
