'use strict';

const recommendationBudget = 5_000_000;
const recommendationTemplates = [
  { id: 'power', name: '공용 테이블형', tables: [['desker-four', 2]] },
  { id: 'partition', name: '개별 학습형', tables: [['gaggum-rombus', 2]] },
  { id: 'mixed', name: '공용·개별 혼합형', tables: [['desker-four', 1], ['gaggum-light2', 2]] },
];

function normalizeRecommendations(values, products) {
  if (!Array.isArray(values)) return [];
  const ids = new Set(products.map((product) => product.id));
  return values.slice(0, 12).flatMap((entry) => {
    if (!entry || !recommendationTemplates.some((template) => template.id === entry.id) ||
      !Array.isArray(entry.lines) || !entry.mat) return [];
    const name = String(entry.name || '').slice(0, 60);
    const lines = entry.lines.slice(0, 60).filter((line) => ids.has(line?.productId) && quantity(line.count))
      .map(({ productId, count }) => ({ productId, count: quantity(count) }));
    return [{ id: entry.id, name, lines, mat: normalizeMat(entry.mat, products) }];
  });
}

function recommendationTotal(entry) {
  const rows = entry.lines.map((line) => ({
    ...line, product: state.products.find(({ id }) => id === line.productId),
  }));
  const vendor = state.products.find(({ id }) => id === entry.mat.vendor);
  const mat = vendor ? { ...entry.mat, price: vendor.price } : entry.mat;
  if (rows.some(({ product }) => product?.price == null) || mat.price == null) return null;
  const sheets = purchaseQuantity(mat);
  const matExtras = sheets > 0 ? sumExtraCosts(matExtraCosts(mat)) : 0;
  const extraTotal = rows.reduce((value, line) => value + sumExtraCosts(lineExtraCosts(line)), matExtras);
  const total = rows.reduce((value, line) => value + linePrice(line), sheets * mat.price + matExtras);
  const seats = rows.reduce((value, { count, product }) => value + count * (product.seats || 0), 0);
  return { total, rows, sheets, extraTotal, seats, mat,
    unverified: rows.filter(({ product }) => catalogueDimensions(product).filter(Number.isFinite).length < 3).length };
}

function buildRecommendations() {
  const products = state.products.filter((product) => product.price != null);
  const ikeaTable = products.find((product) => catalogueSpec(product)?.image === '/assets/spec-mammut-table.webp');
  const ikeaChair = products.find((product) => catalogueSpec(product)?.image === '/assets/spec-mammut-chair.webp');
  const shoe = products.find((product) => product.id === 'ikea-bissa') ??
    products.find((product) => product.category === 'shoe' && state.quoteLines.some((line) => line.productId === product.id)) ??
    products.find((product) => product.category === 'shoe');
  const bean = products.find((product) => product.id === 'yogibo-lounger') ??
    products.find((product) => product.category === 'bean' && product.name.includes('모데즈')) ??
    products.find((product) => product.category === 'bean');
  const extras = products.filter((product) => product.category === 'stool' && (
    catalogueSpec(product)?.image === '/assets/spec-bondskaeret.webp' ||
    catalogueSpec(product)?.image === '/assets/spec-nipasen.webp' || product.name === '밴프 애니멀 스툴'));
  const other = products.find((product) => product.category === 'stool');
  const table = ikeaTable && ikeaChair ? ikeaTable : products.find((product) => product.id === 'izip-kids') ??
    products.find((product) => product.id === 'izip-infant');
  const chair = ikeaTable && ikeaChair ? ikeaChair : products.find((product) => product.id === 'plafarm-apple');
  const vendor = products.find((product) => product.id === matVendorId);
  if (!table || !chair || !shoe || !bean || !other || !vendor) return [];
  const common = [[table, 3], [chair, 6], [shoe, 1], [bean, 3],
    ...(extras.length === 3 ? extras.map((product) => [product, 1]) : [[other, 3]])];
  const mat = normalizeMat({
    ...state.planner.mat, active: true, vendor: vendor.id, width: vendor.matWidth ?? 100, depth: vendor.matDepth ?? 100,
    price: vendor.price, extraCosts: null, purchase: null, mode: 'cut',
  });
  return recommendationTemplates.flatMap(({ id, name, tables }) => {
    const choices = tables.map(([productId, count]) => [products.find((product) => product.id === productId), count]);
    if (choices.some(([product]) => !product)) return [];
    const lines = [...common, ...choices].map(([product, count]) => ({ productId: product.id, count }));
    const entry = { id, name, lines, mat };
    const summary = recommendationTotal(entry);
    return summary && summary.seats === 8 && summary.total <= recommendationBudget ? [entry] : [];
  });
}

function renderRecommendations() {
  byId('recommendations-list').innerHTML = state.recommendations.map((entry) => {
    const summary = recommendationTotal(entry);
    if (!summary) return '<p>' + esc(entry.name) + ' · 품목이나 단가를 다시 확인하세요.</p>';
    const lines = summary.rows.map(({ product, count }) => '<li>' + esc(product.name) + ' × ' + count + '</li>').join('');
    return '<section class="recommendation"><h3>' + esc(entry.name) + '</h3><strong>' + money(summary.total) +
      '</strong><p>스터디룸 ' + summary.seats + '석 · 매트 ' + summary.sheets + '장' +
      (summary.extraTotal ? ' · 기타 비용 ' + money(summary.extraTotal) : '') +
      (summary.unverified ? ' · 규격 추가 확인 ' + summary.unverified + '종' : '') +
      '</p><details><summary>구성 품목 보기</summary><ul>' + lines + '</ul></details><button type="button" class="secondary" data-load-recommendation="' +
      esc(entry.id) + '"' + (summary.total > recommendationBudget ? ' disabled' : '') + '>이 견적 적용</button></section>';
  }).join('');
}

function bindRecommendations() {
  const dialog = byId('recommendations-dialog');
  byId('workspace').addEventListener('click', (event) => {
    if (!event.target.closest('#recommendations-open')) return;
    renderRecommendations();
    dialog.showModal();
  });
  byId('recommendations-create').addEventListener('click', () => {
    const plans = buildRecommendations();
    if (!plans.length) {
      byId('recommendations-status').textContent = '등록된 가격으로 500만원 이내의 8석 추천안을 만들 수 없습니다.';
      return;
    }
    const previous = state.recommendations;
    state.recommendations = plans;
    if (!save()) {
      state.recommendations = previous;
      return;
    }
    renderRecommendations();
    byId('recommendations-status').textContent = plans.length + '개 추천안을 저장했습니다. 팀과 공유하려면 공동 작업에서 서버에 저장하세요.';
  });
  byId('recommendations-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-load-recommendation]');
    if (!button) return;
    const entry = state.recommendations.find(({ id }) => id === button.dataset.loadRecommendation);
    const summary = entry && recommendationTotal(entry);
    if (!summary || summary.total > recommendationBudget || !confirm('현재 구매 견적을 이 추천안의 상품과 수량으로 바꿀까요?')) return;
    const previous = { quoteLines: state.quoteLines, studyMode: state.studyMode, mat: state.planner.mat };
    state.quoteLines = structuredClone(entry.lines);
    state.studyMode = entry.id;
    state.planner.mat = { ...summary.mat, visible: previous.mat.visible };
    if (!save()) {
      state.quoteLines = previous.quoteLines;
      state.studyMode = previous.studyMode;
      state.planner.mat = previous.mat;
      return;
    }
    dialog.close();
    render();
    notify(entry.name + ' 추천 견적을 적용했습니다.');
  });
}
