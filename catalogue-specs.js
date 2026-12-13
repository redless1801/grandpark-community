'use strict';

// Measurements are in centimetres and match the listed retailer option.
const verifiedProducts = {
  'ikea.com/kr/ko/p/mammut-childrens-table-in-outdoor-light-blue-80581995': {
    model: { width: 85, depth: 85, height: 48, shape: 'oval', color: '#83b6d2', material: 'plastic' },
    option: '원형 Ø85 cm · 라이트블루', image: '/assets/spec-mammut-table.webp',
  },
  'ikea.com/kr/ko/p/mammut-childrens-chair-in-outdoor-light-blue-60581982': {
    model: { width: 39, depth: 36, height: 67, seatHeight: 30, shape: 'mammut-chair', color: '#83b6d2', material: 'plastic' },
    option: '라이트블루 · 좌면 높이 30 cm', image: '/assets/spec-mammut-chair.webp',
  },
  'ikea.com/kr/ko/p/mammut-childrens-stool-in-outdoor-light-green-00586609': {
    model: { width: 35, depth: 35, height: 30, shape: 'round-stool', color: '#a4bd91', material: 'plastic' },
    option: '라이트그린 · 좌면 지름 30 cm',
  },
  'ikea.com/kr/ko/p/mammut-childrens-stool-in-outdoor-pink-90581985': {
    model: { width: 35, depth: 35, height: 30, shape: 'round-stool', color: '#df9dae', material: 'plastic' },
    option: '핑크 · 좌면 지름 30 cm',
  },
  'ikea.com/kr/ko/p/bissa-shoe-cabinet-with-2-compartments-white-50530257': {
    model: { width: 49, depth: 28, height: 93, tiers: 2 },
    option: '화이트 · 제품은 2칸형, 배치 모델은 전면 개방형',
  },
  'ikea.com/kr/ko/p/bondskaeret-hat-and-coat-stand-yellow-40560443': {
    model: { width: 60, depth: 60, height: 175, shape: 'coat-stand', color: '#e6b438', material: 'metal' },
    option: '옐로', image: '/assets/spec-bondskaeret.webp',
  },
  'ikea.com/kr/ko/p/nipasen-umbrella-stand-black-70586149': {
    model: { width: 25, depth: 25, height: 76, shape: 'umbrella', color: '#2e3032', material: 'metal' },
    option: '블랙 · 지름 25 cm', image: '/assets/spec-nipasen.webp',
  },
  'dodot.kr/product/814': {
    model: { width: 200, depth: 100, height: 74, color: '#e3e0d7', frame: '#e3e0d7', material: 'laminate' },
    option: '2000 × 1000 mm 옵션 · 에어화이트 대표 이미지', image: '/assets/spec-dodot-quattro.webp',
  },
  'store.ohou.se/goods/422551': {
    model: { width: 140, depth: 80, height: 72, material: 'laminate', color: '#e4e0d5' },
    option: 'DSBD814A · 상판 높이 72 cm',
  },
  'store.ohou.se/goods/1068533': {
    model: { width: 160, depth: 80, material: 'laminate', color: '#e5e0d5', shape: 'oval' },
    option: 'DSTAC1608R · 판매처 상품정보에 높이 미표기',
  },
  'gaggum.co.kr/product/detail.html?product_no=943': {
    model: { width: 180, depth: 120, height: 74 },
    option: '4인 1800 × 1200 × 740 mm 옵션 · 상판 높이',
  },
  'gaggum.co.kr/product/detail.html?product_no=1160': {
    model: { width: 140, depth: 50, height: 72 },
    option: '2인 1400 × 500 × 720 mm · 상판 높이',
  },
  'gaggum.co.kr/product/detail.html?product_no=1164': {
    model: { width: 70, depth: 50, height: 72 },
    option: '1인 700 × 500 × 720 mm · 상판 높이',
  },
  'bestuhlshop.com/product/detail.html?product_no=969': {
    model: { width: 160, depth: 100, height: 72 },
    option: '1600 mm 옵션(기본 모델) · 2000/2400 mm 옵션 별도',
  },
  'plafarmmall.com/shop/shopdetail.html?branduid=1926522': {
    model: { width: 28, depth: 28.5, height: 29.5, shape: 'apple-chair', color: '#eee9da', material: 'plastic' },
    option: '판매처 애플좌식의자 SPEC 도면 · 아이보리 대표색',
  },
  'izip.kr/product/detail.html?product_no=1391': {
    model: { width: 100, depth: 50, height: 31 },
    option: '유아 사각 옵션 · 반달 옵션 높이 30 cm',
  },
  'izip.kr/product/detail.html?product_no=1390': {
    model: { width: 100, depth: 50, height: 22 },
    option: '영아 사각 옵션 · 반달 옵션 별도',
  },
  'yogibo.kr/product/detail.html?product_no=464': {
    model: { width: 65, depth: 80, height: 60, color: '#849b78' },
    option: '라운저 스탠다드 · 제품 안내 도면',
  },
  'yogibo.kr/product/detail.html?product_no=529': {
    model: { width: 75, depth: 80, height: 80, color: '#adb9b8' },
    option: '줄라 라운저 · 제품 안내 도면',
  },
  'alzipmat.com/product/detail.html?product_no=393': {
    dimensions: [200, 120],
    option: '첫 규격 200 × 120 cm · 140 cm 폭 및 다른 길이 옵션 별도',
  },
  'alzipmat.com/product/detail.html?product_no=459': {
    dimensions: [200, 240],
    option: '첫 규격 200 × 240 cm · 280 cm 깊이 및 다른 길이 옵션 별도',
  },
  'soriana.co.kr/product/278': {
    dimensions: [100, 100, 2],
    option: '등록된 시공 견적 기준 · 20T',
  },
  'link.coupang.com/a/jrDBxo6S5s': {
    model: { width: 29, depth: 28.8, height: 41.6, shape: 'child-chair', material: 'plastic', color: '#e6dac5' },
    option: 'ACH100 베이지 · SSG·키드키즈 모델 일치',
    source: 'https://www.ssg.com/item/itemView.ssg?itemId=1000795674474',
  },
  'coupang.com/vp/products/8491753369?itemId=10141599454': {
    model: { width: 30, depth: 30, height: 35, shape: 'backed', material: 'fabric', color: '#799589' },
    option: '세뇨르킴 비비드 S · 다나와 상품 규격',
    source: 'https://prod.danawa.com/info/?pcode=20463563',
  },
  'link.coupang.com/a/jrDZiZJ5Km': {
    model: { width: 55, depth: 50, height: 50, color: '#d6c8b4' },
    option: '코멧 5단 1인용 · 사용형 크기, 펼침 치수 별도',
    source: 'https://prod.danawa.com/info/?pcode=21583502',
  },
};

function catalogueSpec(product) {
  const rawUrl = webUrl(product?.url);
  if (!rawUrl) return null;
  const url = new URL(rawUrl);
  const domain = url.hostname.replace(/^www\./, '');
  let path = url.pathname.replace(/\/$/, '');
  const itemNo = path.match(/^\/product\/[^/]+\/(\d+)(?:\/|$)/)?.[1];
  if (['dodot.kr', 'soriana.co.kr'].includes(domain) && itemNo) path = '/product/' + itemNo;
  const query = new URLSearchParams();
  for (const key of ['product_no', 'branduid', 'itemId']) {
    if (url.searchParams.has(key)) query.set(key, url.searchParams.get(key));
  }
  if (domain === 'gaggum.co.kr' && itemNo) {
    path = '/product/detail.html';
    query.set('product_no', itemNo);
  }
  const key = domain + path + (query.size ? '?' + query.toString() : '');
  return verifiedProducts[key] || null;
}

function catalogueDimensions(product) {
  const spec = catalogueSpec(product);
  const model = spec?.model;
  return spec?.dimensions || (model ? [model.width, model.depth, model.height] : []);
}

function catalogueSpecLabel(product) {
  const sizes = catalogueDimensions(product).filter((dimension) => dimension != null);
  if (!sizes.length) return '';
  const spec = catalogueSpec(product);
  const status = new URL(product.url).hostname.replace(/^www\./, '') === 'soriana.co.kr' ? '견적 규격' : '판매처 규격';
  return [status + ' ' + sizes.join(' × ') + ' cm', spec.option].filter(Boolean).join(' · ');
}

function cataloguePhoto(product) {
  return imageUrl(product?.image || '') || catalogueSpec(product)?.image || '';
}

function applyCatalogueSpecs(products) {
  for (const product of products) {
    const { model, image } = catalogueSpec(product) || {};
    if (model) product.model = normalizeProductModel({ ...product.model, ...model });
    if (!product.image && image) product.image = image;
  }
}
