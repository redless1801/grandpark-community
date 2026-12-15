'use strict';

const paths = {
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5M12 12v9"/>',
  building: '<path d="M4 21V9l8-5 8 5v12M2 21h20M9 21v-5h6v5M8 11h2m4 0h2"/>',
  book: '<path d="M12 7C8 4 4 5 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2 0-5-1-9 2v13"/>',
  desk: '<path d="M3 11h18M4 11v8m16-8v8M8 11V5h8v6M8 19h8"/>',
  inbox: '<path d="m3 13 3-8h12l3 8v6H3v-6Zm0 0h5l2 3h4l2-3h5"/>',
  archive: '<path d="M4 8v12h16V8M3 4h18v4H3zM9 12h6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  total: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h1m6 0h1m-8 4h1m6 0h1"/>',
  tag: '<path d="M20 13 13 20a2 2 0 0 1-3 0L3 13V4h9l8 6a2 2 0 0 1 0 3Z"/><circle cx="7.5" cy="8" r="1"/>',
  link: '<path d="m10 13 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 0 1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/>',
  external: '<path d="M13 5h6v6m0-6-8 8m6 0v6H5V7h6"/>',
  edit: '<path d="m14 6 4 4M5 15l-1 5 5-1L20 8l-4-4L5 15Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  upload: '<path d="M12 16V4M8 8l4-4 4 4M4 15v5h16v-5"/>',
  download: '<path d="M12 4v12m-4-4 4 4 4-4M4 17v3h16v-3"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1"/><path d="m4 18 5-5 3 3 4-5 4 5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 1 1 4.1 2.8c-1 .5-1.2 1.1-1.2 2.1m0 3h.01"/>',
};

const libraryItems = {
  mat: { label: '매트', count: 1, product: 'alzip-zero' },
  kidtable: { label: '유아용 테이블', count: 3, product: 'izip-kids' },
  floorchair: { label: '좌식의자', count: 6, product: 'plafarm-apple' },
  shoe: { label: '신발장', count: 1, product: 'ikea-bissa' },
  bean: { label: '빈백', count: 3, product: 'yogibo-lounger' },
  stool: { label: '기타', count: 3, product: 'ikea-mammut' },
};
const studyItems = {
  power: { label: '멀티탭 내장형', count: 2, product: 'desker-four' },
  partition: { label: '스터디카페형', count: 2, product: 'gaggum-rombus' },
};
const studyModes = { ...studyItems, mixed: { label: '두 형태 함께' } };
const matPlanLine = 'mat-installation-plan';
const modelDimensions = { width: 15, depth: 15, height: 10 };
const views = { library: '작은도서관', study: '스터디룸', pending: '확인 대기' };
const retailerSites = {
  'coupang.com': '쿠팡', 'ohou.se': '오늘의집', 'ikea.com': 'IKEA',
  'soriana.co.kr': '소리안나', 'alzipmat.com': '알집매트', 'izip.kr': '아이집가구',
  'plafarmmall.com': '플라팜', 'yogibo.kr': '요기보', 'gaggum.co.kr': '가꿈', 'bestuhlshop.com': '베스툴샵',
};
const categories = { ...libraryItems, ...studyItems, pending: { label: '품목 미지정' } };
const storageKey = 'grandparc-procurement-v1';
const koreanNumber = new Intl.NumberFormat('ko-KR');
const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const byId = (id) => document.getElementById(id);
const money = (value) => `${koreanNumber.format(value)}원`;
const today = () => dateFormat.format(new Date());
const productDialog = byId('product-dialog');

let state;
let initial;
let filter = 'all';
const catalogueSite = { library: 'all', study: 'all', pending: 'all' };
let quoteGrouping = 'category';
let editor;
let toastTimer;
let mobileQuoteExpanded = false;

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.tag}</svg>`;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (key) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[key]);
}

function webUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function purchaseSite(product) {
  const url = webUrl(product.url);
  if (!url) return { key: 'direct', label: '직접 견적' };
  const domain = new URL(url).hostname.replace(/^www\./, '');
  const key = Object.keys(retailerSites).find((site) => domain === site || domain.endsWith('.' + site)) || domain;
  return { key, label: retailerSites[key] || domain };
}

function groupByPurchaseSite(items, getProduct) {
  const groups = new Map();
  for (const item of items) {
    const site = purchaseSite(getProduct(item));
    if (!groups.has(site.key)) groups.set(site.key, { ...site, items: [] });
    groups.get(site.key).items.push(item);
  }
  return Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label, 'ko'));
}

function imageUrl(value) {
  return /^\/assets\/[a-z0-9-]+\.webp$/.test(value) ||
    /^data:image\/(?:jpeg|png|webp|avif);base64,[a-z0-9+/=]+$/i.test(value)
    ? value : webUrl(value);
}

function productKey(value) {
  const url = webUrl(value);
  if (!url) return '';
  const { hostname, pathname, searchParams } = new URL(url);
  if (hostname === 'link.coupang.com' && /^\/a\/[^/]+\/?$/.test(pathname)) {
    return `${hostname}${pathname.replace(/\/$/, '')}`;
  }
  if (hostname === 'gaggum.co.kr' || hostname === 'www.gaggum.co.kr') {
    const number = searchParams.get('product_no') || pathname.match(/^\/product\/[^/]+\/(\d+)\/?/)?.[1];
    if (number) return `gaggum.co.kr/product/${number}`;
  }
  return url;
}

function validCategory(category) {
  return Object.hasOwn(categories, category);
}

function quantity(value, fallback = 0) {
  const count = Number(value);
  return Number.isFinite(count) ? Math.max(0, Math.min(9999, Math.trunc(count))) : fallback;
}

function studyCategories(mode = state.studyMode) {
  return mode === 'mixed' ? Object.keys(studyItems) : [mode];
}

function quoteItems(category, data = state) {
  return data.quoteLines.flatMap((line) => {
    const product = data.products.find((entry) => entry.id === line.productId);
    return product?.category === category ? [{ ...line, product }] : [];
  });
}

function normalizeExtraCosts(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.flatMap((entry) => {
    const name = typeof entry?.name === 'string' ? entry.name.trim().slice(0, 60) : '';
    const amount = validInt(entry?.amount, 0, 1_000_000_000, null);
    return name && amount !== null ? [{ name, amount }] : [];
  });
}

function sumExtraCosts(entries) {
  return entries.reduce((total, { amount }) => total + amount, 0);
}

function legacyInstallationFee(value, vendor) {
  // The original catalogue automatically applied this fee to the Soriana mat.
  return vendor === matVendorId && value === 300_000 ? 0 : validInt(value, 0, 1_000_000_000, 0);
}

function productExtraCosts(product) {
  if (Array.isArray(product.extraCosts)) return normalizeExtraCosts(product.extraCosts);
  const shipping = validInt(product.shipping, 0, 1_000_000_000, 0);
  const installation = legacyInstallationFee(product.installation, product.id);
  return [
    ...(shipping ? [{ name: '배송비', amount: shipping }] : []),
    ...(installation ? [{ name: '시공비', amount: installation }] : []),
  ];
}

function matExtraCosts(mat, products = state.products) {
  return mat.extraCosts ?? products.find(({ id }) => id === mat.vendor)?.extraCosts ?? [];
}

function productsWithMatPrice(mat, products, date = '') {
  const vendor = products.find(({ id }) => id === mat.vendor);
  if (!vendor || vendor.price === mat.price) return products;
  return products.map((product) => product === vendor ?
    { ...product, price: mat.price, date: mat.price === null ? '' : date } : product);
}

function reconcileMatProductPrices(mat, products) {
  const vendor = products.find(({ id }) => id === mat.vendor);
  const defaultVendor = initial.products.find(({ id }) => id === mat.vendor);
  // Older saves could keep the original catalogue price in one place and a user edit in the other.
  if (vendor && mat.price === defaultVendor?.price) mat.price = vendor.price;
  return productsWithMatPrice(mat, products);
}

function quoteGroup(category) {
  const lines = quoteItems(category);
  const mat = state.planner.mat;
  if (category === 'mat' && mat.active) {
    const vendor = state.products.find((entry) => entry.id === mat.vendor);
    lines.push({
      productId: matPlanLine, count: purchaseQuantity(mat),
      product: {
        name: `${vendor ? vendor.name : '시공 매트'} · ${mat.width} × ${mat.depth} cm`,
        price: mat.price, extraCosts: matExtraCosts(mat), store: vendor?.store, url: vendor?.url, note: vendor?.note,
        date: vendor?.price === mat.price ? vendor?.date : '',
      },
    });
  }
  return lines;
}

function lineExtraCosts(line) {
  return line.count > 0 ? line.product.extraCosts ?? [] : [];
}

function linePrice(line) {
  return (line.product.price ?? 0) * line.count + sumExtraCosts(lineExtraCosts(line));
}

function quotePriceMissing(line) {
  return line.count > 0 && line.product.price == null;
}

function quoteSiteGroups(lines) {
  return groupByPurchaseSite(lines, (line) => line.product).map((group) => ({
    ...group,
    subtotal: group.items.reduce((total, line) => total + linePrice(line), 0),
    missing: group.items.filter(quotePriceMissing).length,
  }));
}

function summarizeQuote(keys) {
  const lines = keys.flatMap(quoteGroup);
  return {
    total: lines.reduce((sum, line) => sum + linePrice(line), 0),
    extraTotal: lines.reduce((sum, line) => sum + sumExtraCosts(lineExtraCosts(line)), 0),
    missing: lines.filter(quotePriceMissing).length,
    seats: lines.reduce((sum, line) => sum + line.count * (line.product.seats || 0), 0),
  };
}

function quoteCategories(view) {
  return view === 'library' ? Object.keys(libraryItems) : studyCategories();
}

function totalFor(view) {
  return summarizeQuote(quoteCategories(view)).total;
}

function pendingProducts() {
  return state.products.filter((p) => p.category === 'pending' || p.price === null || !p.image);
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(boardBaseRevision === null ? state :
      { ...state, [boardRevisionKey]: boardBaseRevision }));
    return true;
  } catch {
    notify('브라우저 저장 공간이 부족합니다. 견적 백업에서 파일로 저장하세요.');
    return false;
  }
}

function notify(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3600);
}

function applyCatalogUpdates(products, revision) {
  const previous = Number.isInteger(revision) ? revision : 0;
  for (const entry of initial.products.filter((product) => product.catalogUpdate > previous)) {
    const existing = products.find((product) => product.id === entry.id || productKey(product.url) === productKey(entry.url));
    if (!existing) {
      products.push({ ...entry });
      continue;
    }
    if (productKey(existing.url) === productKey(entry.url)) existing.url = entry.url;
    if (existing.category === 'pending') existing.category = entry.category;
    if (!existing.name || /^(쿠팡 공유 링크 \d+|link\.coupang\.com 상품 링크)$/.test(existing.name)) existing.name = entry.name;
    if (!existing.store || existing.store === 'link.coupang.com') existing.store = entry.store;
    if (!existing.note || existing.note.startsWith('쿠팡 상세 페이지 접근 제한')) existing.note = entry.note;
    if (existing.price === null && entry.price !== null) {
      existing.price = entry.price;
      existing.date = entry.date;
    }
    if (!existing.image) existing.image = entry.image;
  }
}

function normalizeProductModel(model) {
  const result = {};
  for (const [key, min] of Object.entries(modelDimensions)) {
    const value = model?.[key];
    if (Number.isFinite(value) && value >= min && value <= 300) result[key] = Math.round(value * 10) / 10;
  }
  if (/^#[0-9a-f]{6}$/i.test(model?.color)) result.color = model.color;
  return result;
}

function normalizeProduct(p) {
  const note = String(p.note || '').slice(0, 300);
  return {
    id: String(p.id).slice(0, 100), name: String(p.name || '').slice(0, 180),
    store: String(p.store || '').slice(0, 65), url: webUrl(p.url),
    price: Number.isInteger(p.price) && p.price >= 0 && p.price <= 1_000_000_000 ? p.price : null,
    extraCosts: productExtraCosts(p),
    category: validCategory(p.category) ? p.category : 'pending', image: imageUrl(p.image || ''),
    seats: Object.hasOwn(studyItems, p.category) ? Math.max(1, Math.min(99, quantity(p.seats, 4))) : 0,
    model: normalizeProductModel(p.model),
    note: p.id === matVendorId ? note.replace(/\s*·\s*시공비 300,000원 별도 \(제공 견적\)/, '') : note,
    date: /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : '',
    source: ['shared', 'research'].includes(p.source) ? p.source : 'added',
    ...(p.id === matVendorId ? {
      matWidth: validInt(p.matWidth, 20, 1180, initial.products.find((product) => product.id === matVendorId)?.matWidth),
      matDepth: validInt(p.matDepth, 20, 1180, initial.products.find((product) => product.id === matVendorId)?.matDepth),
    } : {}),
  };
}

function normalizeState(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.products) || data.products.length > 1000) {
    throw new Error('올바른 견적 백업 파일을 선택해 주세요.');
  }
  const result = structuredClone(initial);
  const seen = new Set();
  result.products = data.products.map((p) => {
    if (!p || !p.id || seen.has(String(p.id)) || !webUrl(p.url)) {
      throw new Error('백업 파일에 올바르지 않은 상품 정보가 있습니다.');
    }
    seen.add(String(p.id));
    return normalizeProduct(p);
  });
  applyCatalogUpdates(result.products, data.catalogRevision);
  if ((data.specRevision ?? 0) < initial.specRevision) applyCatalogueSpecs(result.products);
  if (Object.hasOwn(studyModes, data.studyMode)) result.studyMode = data.studyMode;
  if (Object.hasOwn(views, data.view)) result.view = data.view;
  result.panel = ['layout', 'scene'].includes(data.panel) ? data.panel : 'quote';
  result.planner = normalizePlanner(data.planner, result.products);
  result.products = reconcileMatProductPrices(result.planner.mat, result.products);
  const oldLines = Array.isArray(data.quoteLines) ? data.quoteLines : Object.entries({ ...libraryItems, ...studyItems })
    .filter(([key]) => key !== 'mat' || !result.planner.mat.active)
    .map(([key, item]) => ({
      productId: result.products.find((p) => p.id === data.selected?.[key] && p.category === key)?.id,
      count: data.quantities?.[key] ?? item.count,
    }));
  const quoted = new Set();
  result.quoteLines = [];
  for (const line of oldLines) {
    const id = line?.productId;
    if (!id || quoted.has(id) || id === matVendorId ||
        !result.products.some((p) => p.id === id && p.category !== 'pending')) continue;
    quoted.add(id);
    result.quoteLines.push({ productId: id, count: quantity(line.count) });
  }
  migrateFurnitureProducts(result);
  result.recommendations = normalizeRecommendations(data.recommendations, result.products);
  return result;
}

function metrics() {
  const library = summarizeQuote(quoteCategories('library'));
  const study = summarizeQuote(quoteCategories('study'));
  const extraTotal = library.extraTotal + study.extraTotal;
  const includedItems = Object.keys(libraryItems).filter((key) => quoteGroup(key).some((line) => line.count && line.product.price != null)).length;
  const rows = [
    ['book', '작은도서관 견적', library.total, `${includedItems}개 품목 가격 반영`],
    ['desk', '스터디룸 견적', study.total, studyModes[state.studyMode].label],
    ['total', '전체 예상 비용', library.total + study.total, extraTotal ? `기타 비용 ${money(extraTotal)} 포함` : '등록된 금액 기준'],
  ];
  byId('metrics').innerHTML = rows.map(([kind, label, value, caption]) =>
    `<article class="metric ${kind === 'total' ? 'metric-total' : ''}">
      <span class="metric-icon">${icon(kind)}</span><div>
      <p class="metric-label">${label}</p>
      <p class="metric-value">${koreanNumber.format(value)}<span>원</span></p>
      <p class="metric-caption">${caption}</p></div>
    </article>`).join('');
}

function productCard(product) {
  const id = esc(product.id);
  const category = categories[product.category].label;
  const chosen = product.id === matVendorId
    ? state.planner.mat.active && state.planner.mat.vendor === product.id
    : state.quoteLines.some((line) => line.productId === product.id);
  const photo = cataloguePhoto(product);
  const origin = webUrl(product.url);
  return `<article class="product ${chosen ? 'is-selected' : ''}" data-product-id="${id}">
    <a class="product-image" href="${esc(origin)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(product.name)} 판매처 열기">
      ${icon('image')}${photo ? `<img src="${esc(photo)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
    </a>
    <div class="product-content">
      <div class="product-meta"><span class="category">${category}</span><span>${esc(product.store)}</span>${product.source === 'shared' ? '<span>· 공유 링크</span>' : ''}</div>
      <a class="product-title" href="${esc(origin)}" target="_blank" rel="noopener noreferrer">${esc(product.name)}</a>
      <p class="product-note">${esc(product.note)}</p>
      <p class="product-spec">${esc(catalogueSpecLabel(product) || '판매처 규격 미확인')}
        ${catalogueSpec(product)?.source ? ` <a href="${esc(catalogueSpec(product).source)}" target="_blank" rel="noopener noreferrer">규격 출처</a>` : ''}</p>
    </div>
    <div class="product-footer">
      <strong class="product-price" title="${product.date ? `가격 확인 ${product.date}` : '단가 미확인'}">${product.price === null ? '가격 미확인' : money(product.price)}${product.price !== null && Object.hasOwn(studyItems, product.category) ? '<small> / 개</small>' : ''}</strong>
      <div class="product-actions">
        <button type="button" class="icon-button" data-edit="${id}" aria-label="${esc(product.name)} 정보 수정" title="상품 정보 수정">${icon('edit')}</button>
        <button type="button" class="select-item" data-choose="${id}" aria-pressed="${chosen}" aria-label="${esc(product.name)} 견적에 ${chosen ? '선택됨 · 다시 누르면 제외' : '선택'}">${icon(chosen ? 'check' : 'plus')}${chosen ? '선택됨' : '견적 선택'}</button>
      </div>
    </div>
    ${Object.hasOwn(studyItems, product.category) ? scenarioPrice(product) : ''}
  </article>`;
}

function scenarioPrice(product) {
  const seats = product.seats || 4;
  const needed = Math.ceil(8 / seats);
  const extra = sumExtraCosts(product.extraCosts ?? []);
  const price = product.price === null ? '가격 미확인' : money(product.price * needed + extra);
  return `<div class="scenario-price"><span>${seats}인용 × ${needed}개${extra ? ' · 기타 비용 포함' : ''}</span><strong>${price}</strong></div>`;
}

function catalogHead(heading, description, length) {
  return `<div class="section-head"><div><h2>${heading}</h2><p>${description}</p></div><span class="count-label">${length}개 후보</span></div>`;
}

function arrangeCatalogue(products, renderItems = renderCards) {
  const groups = groupByPurchaseSite(products, (product) => product);
  const mode = catalogueSite[state.view];
  const selected = groups.find((group) => group.key === mode);
  if (mode !== 'grouped' && !selected) catalogueSite[state.view] = 'all';
  const visibleItems = selected?.items ?? products;
  const control = `<label class="catalogue-site-filter">구매 사이트
    <select id="catalogue-site">
      <option value="all">전체 사이트</option>
      <option value="grouped" ${mode === 'grouped' ? 'selected' : ''}>사이트별 모아보기</option>
      ${groups.map(({ key, label, items }) => `<option value="${esc(key)}" ${key === mode ? 'selected' : ''}>${esc(label)} (${items.length})</option>`).join('')}
    </select>
  </label>`;
  const content = mode === 'grouped' && groups.length ? groups.map(({ label, items }) =>
    `<section class="catalogue-site-group"><h3>${esc(label)} <span>${items.length}개</span></h3>${renderItems(items)}</section>`).join('')
    : renderItems(visibleItems);
  return { control, content, count: visibleItems.length };
}

function libraryCatalog() {
  const results = state.products.filter((p) => Object.hasOwn(libraryItems, p.category) && (filter === 'all' || p.category === filter));
  const catalogue = arrangeCatalogue(results);
  const options = [['all', { label: '전체' }], ...Object.entries(libraryItems)];
  return `<section class="catalog" aria-label="작은도서관 상품 후보">
    ${catalogHead('작은도서관', '한 품목에서 여러 상품을 선택하고 각각 수량을 조정할 수 있습니다.', catalogue.count)}
    <div class="filters" aria-label="품목 필터">${options.map(([key, item]) =>
    `<button type="button" class="pill" data-filter="${key}" aria-pressed="${filter === key}">${item.label}</button>`).join('')}</div>
    ${catalogue.control}${catalogue.content}
  </section>`;
}

function renderCards(results) {
  return results.length ? `<div class="products">${results.map(productCard).join('')}</div>`
    : '<p class="empty">이 품목에 등록된 상품이 없습니다. 상품 링크를 추가해 주세요.</p>';
}

function scenarioCaption(mode) {
  const { seats, total, missing } = summarizeQuote(studyCategories(mode));
  return `${seats}석 · ${money(total)}${missing ? ' + 미확인' : ''}`;
}

function studyCatalog() {
  const results = state.products.filter((p) => studyCategories().includes(p.category));
  const catalogue = arrangeCatalogue(results);
  return `<section class="catalog" aria-label="스터디룸 상품 후보">
    ${catalogHead('스터디룸', '기존 의자 활용 · 8석 기준으로 테이블을 조합하세요.', catalogue.count)}
    <div class="comparison" aria-label="스터디룸 형태">
      ${Object.entries(studyModes).map(([key, item]) =>
        `<button type="button" class="scenario" data-mode="${key}" aria-pressed="${state.studyMode === key}">
          <strong>${item.label}</strong><small id="scenario-${key}">${scenarioCaption(key)}</small>
        </button>`).join('')}
    </div>${catalogue.control}${catalogue.content}
  </section>`;
}

function pendingCards(results) {
  return results.length ? `<div class="pending-list">${results.map((p) =>
    `<article class="pending-row"><div><h3>${esc(p.name)}</h3><p>${esc(p.note || '추가 확인이 필요한 상품입니다.')}</p></div>
      <div class="pending-actions">
        <a class="icon-button" href="${esc(webUrl(p.url))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(p.name)} 원본 링크">${icon('external')}</a>
        <button type="button" class="secondary" data-edit="${esc(p.id)}">정보 입력</button>
      </div>
    </article>`).join('')}</div>` : '<p class="empty">확인 대기 상품이 없습니다.</p>';
}

function pendingCatalog() {
  const catalogue = arrangeCatalogue(pendingProducts(), pendingCards);
  return `<section class="catalog" aria-label="확인 대기 상품">
    ${catalogHead('확인 대기', '품목, 단가, 사진 정보가 빠진 링크를 확인하고 보완하세요.', catalogue.count)}
    ${catalogue.control}${catalogue.content}
  </section>`;
}

function quoteRow(line, categoryLabel = '') {
  const { productId, product, count } = line;
  const key = esc(productId);
  const name = esc(product.name);
  const detail = [categoryLabel, product.price == null ? '단가 미확인' : money(product.price),
    product.seats ? `${product.seats}인용` : ''].filter(Boolean).join(' · ');
  const costs = product.extraCosts ?? [];
  return `<div class="quote-row" data-line="${key}">
    <div><h4>${name}</h4><p>${esc(detail)}</p>
      ${costs.length ? `<ul class="quote-extra-costs" aria-label="기타 비용">${costs.map(({ name, amount }) =>
        `<li>${esc(name)} ${money(amount)}</li>`).join('')}</ul>` : ''}</div>
    <div class="stepper" role="group" aria-label="${name} 수량">
      <button type="button" data-step="${key}" data-delta="-1" aria-label="${name} 수량 줄이기">${icon('minus')}</button>
      <input aria-label="${name} 수량" type="number" min="0" max="9999" step="1" inputmode="numeric" value="${count}" data-quantity="${key}">
      <button type="button" data-step="${key}" data-delta="1" aria-label="${name} 수량 늘리기">${icon('plus')}</button>
    </div>
    <strong class="line-total" id="line-${key}">${quoteLinePrice(line)}</strong>
  </div>`;
}

function quoteGroupMarkup(key) {
  const lines = quoteGroup(key);
  return `<section class="quote-group"><h3>${categories[key].label}</h3>
    ${lines.length ? lines.map((line) => quoteRow(line)).join('') : '<p class="quote-empty">선택한 상품 없음</p>'}
  </section>`;
}

function quoteSitesFor(keys) {
  return quoteSiteGroups(keys.flatMap((key) => quoteGroup(key).map((line) => ({
    ...line, categoryLabel: categories[key].label,
  }))));
}

function quoteSiteSubtotal(group) {
  const missing = group.missing ? ` · 단가 미확인 ${group.missing}건` : '';
  return `소계 ${money(group.subtotal)}${missing}`;
}

function quoteSitesMarkup(keys) {
  const groups = quoteSitesFor(keys);
  if (!groups.length) return '<p class="quote-empty">선택한 상품 없음</p>';
  return groups.map((group) => `<section class="quote-group quote-site-group" data-quote-site="${esc(group.key)}">
    <h3><span>${esc(group.label)}</span><span class="quote-site-subtotal" aria-live="polite">${quoteSiteSubtotal(group)}</span></h3>
    ${group.items.map((line) => quoteRow(line, line.categoryLabel)).join('')}
  </section>`).join('');
}

function quoteLinePrice(line) {
  const total = linePrice(line);
  if (!quotePriceMissing(line)) return money(total);
  return total ? `${money(total)}+` : '미산정';
}

function scopeForQuote() {
  return state.view === 'study' ? 'study' : 'library';
}

function quoteDetails() {
  const scope = scopeForQuote();
  const { missing, seats, extraTotal } = summarizeQuote(quoteCategories(scope));
  const excluded = missing ? `단가 미확인 ${missing}개 상품 자재비 제외` : '';
  const extras = extraTotal ? `기타 비용 ${money(extraTotal)} 포함` : '';
  const details = scope === 'library'
    ? [excluded, extras]
    : [`현재 ${seats}석 / 목표 8석`, excluded, extras];
  return { text: details.filter(Boolean).join(' · '), attention: Boolean(missing || (scope === 'study' && seats !== 8)) };
}

function quotePanel() {
  const scope = scopeForQuote();
  const rows = quoteCategories(scope);
  const details = quoteDetails();
  return `<aside class="quote ${mobileQuoteExpanded ? 'quote-expanded' : ''}" aria-label="${views[scope]} 견적 계산">
    <button type="button" class="mobile-quote-toggle" id="mobile-quote-toggle" aria-expanded="${mobileQuoteExpanded}" aria-controls="quote-body">
      <span>${views[scope]} 예상 견적</span><strong id="mobile-quote-total">${money(totalFor(scope))}</strong>
      <span class="mobile-quote-action">${mobileQuoteExpanded ? '접기' : '수량 조정'}</span>${icon('chevron')}
    </button>
    <div id="quote-body">
    <div class="quote-head"><span class="metric-icon">${icon('total')}</span><div>
    <h2>${views[scope]} 견적</h2><p>상품가 · 기타 비용</p></div>
    <div class="quote-actions">
      <button type="button" class="secondary quote-export-button" id="recommendations-open">추천 견적</button>
      <button type="button" class="secondary quote-export-button" id="quote-export-open">${icon('download')} 견적 내보내기</button>
    </div></div>
    <label class="catalogue-site-filter quote-grouping">견적 보기
      <select id="quote-grouping">
        <option value="category"${quoteGrouping === 'category' ? ' selected' : ''}>품목별 보기</option>
        <option value="site"${quoteGrouping === 'site' ? ' selected' : ''}>구매 사이트별 모아보기</option>
      </select>
    </label>
    <div>${quoteGrouping === 'site' ? quoteSitesMarkup(rows) : rows.map(quoteGroupMarkup).join('')}</div>
    <div class="quote-total"><span>예상 합계</span><strong id="quote-total" aria-live="polite">${money(totalFor(scope))}</strong></div>
    <p id="quote-caption" class="quote-summary ${details.attention ? 'attention' : ''}">${details.text}</p>
    </div>
  </aside>`;
}

function render() {
  releaseRoomScene();
  byId('breadcrumb').textContent = views[state.view];
  byId('nav').querySelectorAll('[data-view]').forEach((button) => {
    if (button.dataset.view === state.view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  byId('pending-count').textContent = pendingProducts().length;
  metrics();
  const scene = state.panel === 'scene';
  const layout = (scene || state.panel === 'layout') && state.view !== 'pending';
  document.body.classList.toggle('layout-view', layout);
  document.body.classList.toggle('scene-view', scene && layout);
  byId('room-tabs').hidden = state.view === 'pending';
  byId('room-tabs').innerHTML = [
    ['quote', '구매 견적', 'total'], ['layout', '평면도·배치', 'desk'], ['scene', '3D 배치', 'cube'],
  ].map(([key, label, kind]) => `<button type="button" data-panel="${key}" aria-pressed="${state.panel === key}">
    ${icon(kind)}${label}</button>`).join('');
  if (layout) {
    byId('workspace').innerHTML = layoutPanel(scene);
    if (scene) beginRoomScene(state.view);
    return;
  }
  const catalog = state.view === 'library' ? libraryCatalog() : state.view === 'study' ? studyCatalog() : pendingCatalog();
  byId('workspace').innerHTML = catalog + quotePanel();
}

function quoteQuantity(id) {
  return id === matPlanLine ? purchaseQuantity(state.planner.mat) :
    state.quoteLines.find((line) => line.productId === id)?.count ?? 0;
}

function updateQuantity(id, value) {
  const product = state.products.find((entry) => entry.id === id);
  if (id === matPlanLine) state.planner.mat.purchase = value;
  else if (product) state.quoteLines.find((line) => line.productId === id).count = value;
  else return;
  save();
  const line = quoteGroup(product?.category || 'mat').find((entry) => entry.productId === id);
  const lineTotal = byId(`line-${id}`);
  lineTotal.textContent = quoteLinePrice(line);
  const scope = scopeForQuote();
  const siteGroup = lineTotal.closest('[data-quote-site]');
  if (siteGroup) {
    const group = quoteSitesFor(quoteCategories(scope)).find(({ key }) => key === siteGroup.dataset.quoteSite);
    siteGroup.querySelector('.quote-site-subtotal').textContent = quoteSiteSubtotal(group);
  }
  const total = money(totalFor(scope));
  byId('quote-total').textContent = total;
  byId('mobile-quote-total').textContent = total;
  const details = quoteDetails();
  byId('quote-caption').textContent = details.text;
  byId('quote-caption').classList.toggle('attention', details.attention);
  for (const key of Object.keys(studyModes)) {
    const caption = byId(`scenario-${key}`);
    if (caption) caption.textContent = scenarioCaption(key);
  }
  metrics();
}

function choose(id) {
  const product = state.products.find((p) => p.id === id);
  if (!product || product.category === 'pending') return;
  const selected = state.quoteLines.find((line) => line.productId === id);
  let added = !selected;
  if (id === matVendorId) {
    const mat = state.planner.mat;
    added = !mat.active || mat.vendor !== id;
    if (added && mat.vendor !== id) useMatVendor(product);
    mat.active = added;
  } else if (selected) {
    state.quoteLines = state.quoteLines.filter((line) => line !== selected);
  } else {
    const category = product.category;
    const count = quoteGroup(category).length ? 1 :
      Object.hasOwn(studyItems, category) ? Math.ceil(8 / product.seats) : libraryItems[category].count;
    state.quoteLines.push({ productId: id, count });
  }
  save();
  render();
  byId('workspace').querySelector(`[data-choose="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  notify(added ? '상품을 견적에 추가했습니다.' : '상품을 견적에서 제외했습니다.');
}

function setFetchStatus(message, error = false) {
  const element = byId('fetch-status');
  element.textContent = message;
  element.hidden = !message;
  element.classList.toggle('error', error);
}

function seatsVisibility() {
  const needed = Object.hasOwn(studyItems, byId('product-category').value);
  byId('seats-field').hidden = !needed;
  byId('product-seats').required = needed;
  const modelFields = byId('model-fields');
  modelFields.hidden = ['mat', 'pending'].includes(byId('product-category').value);
  modelFields.querySelectorAll('input').forEach((input) => { input.disabled = modelFields.hidden; });
}

function extraCostRow({ name = '', amount = '' } = {}) {
  return `<div class="extra-cost-row" data-cost-row>
    <input type="text" class="extra-cost-name" aria-label="비용 항목 이름" placeholder="예: 배송비, 시공비" value="${esc(name)}" maxlength="60" required>
    <input type="number" aria-label="금액 (원)" placeholder="금액 (원)" value="${amount}" min="0" max="1000000000" step="1" required>
    <button type="button" class="icon-button" data-cost-action="remove" aria-label="비용 항목 삭제">${icon('close')}</button>
  </div>`;
}

function extraCostControls(costs) {
  return `<div data-cost-editor>
    <div class="extra-cost-rows" data-cost-rows>${costs.map(extraCostRow).join('')}</div>
    <button type="button" class="secondary" data-cost-action="add">${icon('plus')}비용 추가</button>
  </div>`;
}

function readExtraCosts(form) {
  const costs = [];
  for (const row of form.querySelectorAll('[data-cost-row]')) {
    const [nameInput, amountInput] = row.querySelectorAll('input');
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.setCustomValidity('비용 항목 이름을 입력하세요.');
      nameInput.reportValidity();
      return null;
    }
    costs.push({ name, amount: amountInput.valueAsNumber });
  }
  return costs;
}

function bindExtraCostEditor() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cost-action]');
    if (!button) return;
    const editor = button.closest('[data-cost-editor]');
    const rows = editor.querySelector('[data-cost-rows]');
    if (button.dataset.costAction === 'add') {
      rows.insertAdjacentHTML('beforeend', extraCostRow());
      rows.lastElementChild.querySelector('input').focus();
    } else {
      const row = button.closest('[data-cost-row]');
      const focus = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector('input') ??
        editor.querySelector('[data-cost-action="add"]');
      row.remove();
      focus.focus();
    }
  });
  document.addEventListener('input', (event) => {
    if (event.target.matches('.extra-cost-name')) event.target.setCustomValidity('');
  });
}

function openEditor(product) {
  const category = product?.category || (state.view === 'study' ? studyCategories()[0] : state.view === 'library' && filter !== 'all' ? filter : 'pending');
  editor = { id: product?.id, image: imageUrl(product?.image || ''), request: null, fetching: false, uploading: false, imageVersion: 0 };
  byId('product-form').reset();
  byId('dialog-title').textContent = product ? '상품 정보 수정' : '상품 링크 추가';
  byId('product-url').value = product?.url || '';
  byId('product-name').value = product?.name || '';
  byId('product-store').value = product?.store || '';
  byId('product-price').value = product?.price ?? '';
  const mat = state.planner.mat;
  const costs = product && product.id === mat.vendor ? matExtraCosts(mat) : product?.extraCosts ?? [];
  byId('product-extra-costs').innerHTML = extraCostControls(costs);
  byId('product-category').value = category;
  byId('product-seats').value = product?.seats || 4;
  byId('product-note').value = product?.note || '';
  byId('model-fields').open = false;
  for (const key of Object.keys(modelDimensions)) byId(`model-${key}`).value = product?.model?.[key] ?? '';
  byId('model-color').value = product?.model?.color || '';
  byId('product-image').value = webUrl(editor.image);
  showProductImage(editor.image);
  byId('remove-product').hidden = !product;
  syncProductEditor();
  setFetchStatus('');
  seatsVisibility();
  productDialog.showModal();
}

function showProductImage(image, status = '') {
  const preview = byId('product-image-preview');
  if (image) preview.src = image;
  else preview.removeAttribute('src');
  preview.hidden = !image;
  byId('image-status').textContent = status;
  byId('image-status').hidden = !status;
}

function syncProductEditor() {
  byId('fetch-product').disabled = editor.fetching;
  byId('save-product').disabled = editor.fetching || editor.uploading;
}

async function fetchProduct() {
  const input = byId('product-url');
  if (!input.reportValidity() || !webUrl(input.value)) {
    setFetchStatus('http 또는 https 상품 링크를 입력해 주세요.', true);
    return;
  }
  const current = editor;
  const imageVersion = current.imageVersion;
  const request = new AbortController();
  current.request?.abort();
  current.request = request;
  current.fetching = true;
  syncProductEditor();
  setFetchStatus('판매처에서 상품 정보를 가져오는 중입니다…');
  const url = input.value.trim();
  const timer = setTimeout(() => request.abort(), 24_000);
  try {
    const response = await fetch('/api/product', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...boardHeaders() },
      body: JSON.stringify({ url }), signal: request.signal,
    });
    const result = await response.json();
    if (editor !== current || !productDialog.open) return;
    if (url !== input.value.trim()) {
      setFetchStatus('상품 링크가 바뀌었습니다. 새 링크를 다시 조회해 주세요.', true);
      return;
    }
    if (!result.product) {
      setFetchStatus(result.message || '상품 정보를 불러오지 못했습니다.', true);
      return;
    }
    const fields = result.product;
    if (fields.name) byId('product-name').value = fields.name;
    if (fields.store) byId('product-store').value = fields.store;
    if (fields.price !== null) byId('product-price').value = fields.price;
    if (imageVersion === current.imageVersion && !current.uploading && webUrl(fields.image)) {
      byId('product-image').value = webUrl(fields.image);
      current.image = fields.image;
      showProductImage(current.image);
    }
    if (fields.note && !byId('product-note').value) byId('product-note').value = fields.note;
    setFetchStatus(fields.price === null ? '공개된 상품 정보를 불러왔어요. 단가를 확인해 입력할 수 있습니다.' :
      '상품 정보를 불러왔어요. 품목과 옵션을 확인한 뒤 저장하세요.');
  } catch {
    if (editor === current && productDialog.open) {
      setFetchStatus('자동 조회가 완료되지 않았어요. 직접 입력하거나 링크를 저장할 수 있습니다.', true);
    }
  } finally {
    clearTimeout(timer);
    if (editor === current && current.request === request) {
      current.fetching = false;
      syncProductEditor();
    }
  }
}

function addProduct(event) {
  event.preventDefault();
  if (editor.fetching || editor.uploading) return;
  const url = webUrl(byId('product-url').value.trim());
  const previous = state.products.find((p) => p.id === editor.id);
  const key = productKey(url);
  const duplicate = key !== productKey(previous?.url) && state.products.some((p) => productKey(p.url) === key);
  if (!url || duplicate) {
    setFetchStatus(duplicate ? '이미 저장한 상품 링크입니다.' : '공개 상품 링크를 입력해 주세요.', true);
    return;
  }
  const category = byId('product-category').value;
  const priceValue = byId('product-price').value;
  const price = priceValue === '' ? null : Number(priceValue);
  const extraCosts = readExtraCosts(event.currentTarget);
  if (!extraCosts) return;
  const seats = Object.hasOwn(studyItems, category) ? Number(byId('product-seats').value) : 0;
  const name = byId('product-name').value.trim() || `${new URL(url).hostname} 상품 링크`;
  const model = Object.fromEntries(Object.keys(modelDimensions).map((key) => [key, Number(byId(`model-${key}`).value)]));
  model.color = byId('model-color').value;
  const product = {
    model: normalizeProductModel(model),
    id: previous?.id || crypto.randomUUID(), url, category, seats, name,
    store: byId('product-store').value.trim() || new URL(url).hostname,
    image: imageUrl(byId('product-image').value.trim() || editor.image),
    note: byId('product-note').value.trim(),
    price, extraCosts, date: price === null ? '' : price === previous?.price && previous.date ? previous.date : today(),
    source: previous?.source || 'added',
    ...(previous?.id === matVendorId ? {
      matWidth: previous.matWidth, matDepth: previous.matDepth,
    } : {}),
  };
  const before = {
    products: [...state.products], quoteLines: [...state.quoteLines],
    view: state.view, panel: state.panel, studyMode: state.studyMode,
  };
  const mat = state.planner.mat;
  const previousMatCosts = mat.extraCosts;
  const previousMatPrice = mat.price;
  if (previous) {
    const index = state.products.indexOf(previous);
    state.products[index] = product;
    if (category === 'pending') state.quoteLines = state.quoteLines.filter((line) => line.productId !== product.id);
  } else {
    state.products.unshift(product);
  }
  if (product.id === mat.vendor) {
    mat.extraCosts = null;
    mat.price = product.price;
  }
  state.view = category === 'pending' ? 'pending' : Object.hasOwn(studyItems, category) ? 'study' : 'library';
  state.panel = 'quote';
  if (state.view === 'study' && state.studyMode !== 'mixed') state.studyMode = category;
  if (!save()) {
    Object.assign(state, before);
    mat.extraCosts = previousMatCosts;
    mat.price = previousMatPrice;
    setFetchStatus('브라우저 저장 공간이 부족해 상품을 저장하지 못했습니다.', true);
    return;
  }
  if (state.view === 'library') filter = category;
  productDialog.close();
  render();
  notify('상품을 저장했습니다.');
}

async function attachProductImage(file, fromClipboard = false) {
  if (!file || !editor) return;
  const current = editor;
  const version = ++current.imageVersion;
  const isLatest = () => editor === current && productDialog.open && current.imageVersion === version;
  current.uploading = true;
  syncProductEditor();
  showProductImage(imageUrl(byId('product-image').value.trim() || current.image), '사진 처리 중…');
  try {
    if (file.size > 20_000_000 || !/^image\/(?:jpeg|png|webp|avif)$/.test(file.type)) {
      throw new Error('JPEG, PNG, WebP 또는 AVIF 사진 (20MB 이하)을 선택하세요.');
    }
    const bitmap = await createImageBitmap(file);
    try {
      if (!isLatest()) return;
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 650 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      current.image = canvas.toDataURL('image/webp', .82);
      byId('product-image').value = '';
      showProductImage(current.image, fromClipboard ? '클립보드 사진이 첨부되었습니다.' : `${file.name} 첨부됨`);
    } finally {
      bitmap.close();
    }
  } catch (error) {
    if (isLatest()) {
      showProductImage(imageUrl(byId('product-image').value.trim() || current.image), error.message || '이미지를 열 수 없습니다.');
    }
  } finally {
    if (isLatest()) {
      current.uploading = false;
      syncProductEditor();
    }
  }
}

function clipboardImages(clipboard) {
  const images = Array.from(clipboard?.files ?? []).filter((file) => file.type.startsWith('image/'));
  if (images.length) return images;
  return Array.from(clipboard?.items ?? [])
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item) => item.getAsFile()).filter(Boolean);
}

function pasteProductContent(event) {
  if (!editor) return;
  const clipboard = event.clipboardData;
  const [file] = clipboardImages(clipboard);
  if (file) {
    event.preventDefault();
    attachProductImage(file, true);
  } else if (event.target.id === 'product-url' && clipboard?.getData('text/plain')) {
    const current = editor;
    setTimeout(() => {
      if (productDialog.open && editor === current && !current.fetching && webUrl(byId('product-url').value.trim())) fetchProduct();
    }, 0);
  }
}

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function downloadBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  downloadFile(blob, `롯데캐슬그랑파르크-견적-${today()}.json`);
}

async function restoreBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const status = byId('backup-status');
  try {
    const restored = normalizeState(JSON.parse(await file.text()));
    if (confirm('이 브라우저의 상품 목록과 수량을 백업 파일의 내용으로 바꿀까요?')) {
      state = restored;
      filter = 'all';
      save();
      render();
      byId('backup-dialog').close();
      notify('백업에서 견적을 복원했습니다.');
    }
  } catch (error) {
    status.textContent = error.message;
    status.hidden = false;
    status.classList.add('error');
  }
  event.target.value = '';
}

function bindEvents() {
  byId('room-tabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-panel]');
    if (!button) return;
    state.panel = button.dataset.panel;
    render();
    save();
    byId('room-tabs').querySelector(`[data-panel="${state.panel}"]`).focus({ preventScroll: true });
  });
  byId('nav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    state.view = button.dataset.view;
    save();
    render();
  });
  byId('workspace').addEventListener('click', (event) => {
    if (event.target.closest('#quote-export-open')) {
      openQuoteExport();
      return;
    }
    const quoteToggle = event.target.closest('#mobile-quote-toggle');
    if (quoteToggle) {
      mobileQuoteExpanded = !mobileQuoteExpanded;
      quoteToggle.closest('.quote').classList.toggle('quote-expanded', mobileQuoteExpanded);
      quoteToggle.setAttribute('aria-expanded', mobileQuoteExpanded);
      quoteToggle.querySelector('.mobile-quote-action').textContent = mobileQuoteExpanded ? '접기' : '수량 조정';
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    const { edit, step, delta, choose: chosen, filter: category, mode } = button.dataset;
    if (edit) openEditor(state.products.find((p) => p.id === edit));
    if (chosen) choose(chosen);
    if (category) {
      filter = category;
      render();
      byId('workspace').querySelector(`[data-filter="${filter}"]`)?.focus({ preventScroll: true });
    }
    if (mode) {
      state.studyMode = mode;
      save();
      render();
      byId('workspace').querySelector(`[data-mode="${mode}"]`)?.focus({ preventScroll: true });
    }
    if (step) {
      const value = quantity(quoteQuantity(step) + Number(delta));
      byId('workspace').querySelector(`[data-quantity="${CSS.escape(step)}"]`).value = value;
      updateQuantity(step, value);
    }
  });
  byId('workspace').addEventListener('input', (event) => {
    const key = event.target.dataset.quantity;
    if (key && event.target.value !== '') updateQuantity(key, quantity(event.target.value));
  });
  byId('workspace').addEventListener('change', (event) => {
    if (event.target.id === 'quote-grouping') {
      quoteGrouping = event.target.value;
      byId('workspace').querySelector('.quote').outerHTML = quotePanel();
      byId('quote-grouping').focus({ preventScroll: true });
      return;
    }
    if (event.target.id === 'catalogue-site') {
      catalogueSite[state.view] = event.target.value;
      render();
      byId('catalogue-site')?.focus({ preventScroll: true });
      return;
    }
    const key = event.target.dataset.quantity;
    if (key) event.target.value = quoteQuantity(key);
  });
  byId('workspace').addEventListener('error', (event) => {
    if (event.target instanceof HTMLImageElement) event.target.remove();
  }, true);
  byId('add').addEventListener('click', () => openEditor());
  productDialog.addEventListener('paste', pasteProductContent);
  byId('product-image-preview').addEventListener('error', (event) => { event.target.hidden = true; });
  byId('fetch-product').addEventListener('click', fetchProduct);
  byId('product-category').addEventListener('change', seatsVisibility);
  byId('product-file').addEventListener('change', (event) => {
    attachProductImage(event.target.files[0]);
    event.target.value = '';
  });
  byId('product-form').addEventListener('submit', addProduct);
  byId('remove-product').addEventListener('click', () => {
    const product = state.products.find((p) => p.id === editor.id);
    if (!product || !confirm(`${product.name}을(를) 목록에서 삭제할까요?`)) return;
    state.products = state.products.filter((p) => p !== product);
    state.quoteLines = state.quoteLines.filter((line) => line.productId !== product.id);
    save();
    productDialog.close();
    render();
    notify('상품을 삭제했습니다.');
  });
  productDialog.addEventListener('close', () => {
    editor?.request?.abort();
    editor = null;
  });
  document.querySelectorAll('[data-close]').forEach((button) =>
    button.addEventListener('click', () => byId(button.dataset.close).close()));
  byId('backup').addEventListener('click', () => {
    byId('backup-status').hidden = true;
    byId('backup-dialog').showModal();
  });
  byId('download-backup').addEventListener('click', downloadBackup);
  byId('restore-file').addEventListener('change', restoreBackup);
}

async function start() {
  const response = await fetch('/seed.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('상품 목록을 불러올 수 없습니다.');
  const entries = Object.entries({ ...libraryItems, ...studyItems });
  initial = { version: 1, catalogRevision: 3, specRevision: 1, view: 'library', panel: 'quote', studyMode: 'power',
    planner: createPlanner(), products: await response.json(),
    quoteLines: entries.map(([, item]) => ({ productId: item.product, count: item.count })), recommendations: [] };
  applyCatalogueSpecs(initial.products);
  state = structuredClone(initial);
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const previous = JSON.parse(saved);
      state = normalizeState(previous);
      if (Number.isSafeInteger(previous[boardRevisionKey]) && previous[boardRevisionKey] >= 0) {
        boardBaseRevision = previous[boardRevisionKey];
      }
      if (!Array.isArray(previous.quoteLines) || (previous.catalogRevision ?? 0) < initial.catalogRevision ||
        (previous.specRevision ?? 0) < initial.specRevision) save();
    }
  } catch {
    notify('브라우저 저장본을 읽을 수 없어 초기 조사 목록을 표시합니다.');
  }
  const link = new URLSearchParams(location.search);
  if (['library', 'study'].includes(link.get('room'))) state.view = link.get('room');
  if (link.get('view') === 'layout') state.panel = 'layout';
  if (link.get('view') === '3d') state.panel = 'scene';
  document.querySelectorAll('[data-icon]').forEach((item) => { item.innerHTML = icon(item.dataset.icon); });
  byId('product-category').innerHTML = `<option value="pending">나중에 분류</option>
    <optgroup label="작은도서관">${Object.entries(libraryItems).map(([key, item]) =>
    `<option value="${key}">${item.label}</option>`).join('')}</optgroup>
    <optgroup label="스터디룸">${Object.entries(studyItems).map(([key, item]) =>
    `<option value="${key}">${item.label}</option>`).join('')}</optgroup>`;
  bindEvents();
  bindExtraCostEditor();
  bindPlanner();
  bindRoomScene();
  bindGuide();
  bindQuoteExport();
  bindRecommendations();
  render();
  setupSharedBoard();
}

start().catch((error) => {
  byId('workspace').textContent = error.message;
});
