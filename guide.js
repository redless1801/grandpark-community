'use strict';

const guideSteps = [
  { view: 'library', panel: 'quote', target: '#nav', title: '공간 선택',
    description: '작은도서관, 스터디룸, 확인 대기 목록을 이 메뉴에서 오갈 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '.filters', title: '품목별 상품 비교',
    description: '품목별 후보를 보고 견적에 넣을 상품을 여러 개 선택할 수 있습니다. 새 판매처는 상품 링크 추가에서 등록할 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '#catalogue-site', title: '구매 사이트별 상품 목록',
    description: '구매 사이트에서 원하는 판매처만 보거나 사이트별 모아보기를 고를 수 있습니다. 확인 대기 목록에도 이 필터가 있습니다.' },
  { view: 'pending', panel: 'quote', target: '.pending-actions', fallback: '#add', title: '상품 정보와 사진 수정',
    description: '확인 대기에서 정보 입력을 눌러 단가, 옵션·배송 메모, 상품 사진을 보완하세요. 복사한 사진은 상품 정보 창에서 Ctrl+V 또는 Command+V로 붙여 넣을 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '#quote-grouping', expandQuote: true, title: '견적 보기와 수량 조정',
    description: '견적 보기에서 품목별 또는 구매 사이트별로 묶을 수 있습니다. 수량을 바꾸면 소계와 예상 합계가 다시 계산됩니다. 휴대폰에서는 수량 조정을 눌러 펼치세요.' },
  { view: 'library', panel: 'quote', target: '#quote-export-open', expandQuote: true, title: '견적 내보내기',
    description: '공간과 구매 사이트를 골라 PDF, PNG, 엑셀 또는 HTML로 저장하세요. 구매 링크, 사양, 옵션·배송 메모, 가격 확인일은 상세 정보 포함을 선택하면 들어갑니다.' },
  { view: 'library', panel: 'quote', target: '#recommendations-open', expandQuote: true, title: '500만원 이내 추천 견적',
    description: '추천 견적에서 스터디룸 8석을 포함한 구성과 합계를 비교합니다. 원하는 안을 적용하면 현재 견적의 상품과 수량이 바뀝니다.' },
  { view: 'study', panel: 'quote', target: '.comparison', title: '스터디룸 테이블 비교',
    description: '멀티탭 내장형과 스터디카페형을 비교하거나 두 형태를 함께 골라 8석을 구성하세요.' },
  { view: 'library', panel: 'layout', target: '.mat-card > .plan-fields', title: '평면도와 매트 계산',
    description: '매트 크기, 장당 가격, 시공비를 입력하면 문 앞을 제외한 면적과 비용이 표시됩니다. 평면도에서 가구 위치도 조정할 수 있습니다.' },
  { view: 'library', panel: 'layout', target: '[data-plan-action="measure"]', title: '평면도·3D 거리 재기',
    description: '거리 재기를 켜고 두 지점을 선택하면 바닥 기준 직선거리가 표시됩니다. 평면도와 3D를 오가며 같은 결과를 볼 수 있습니다.' },
  { view: 'library', panel: 'scene', target: '.scene-toolbar', title: '3D 가구 이동과 시점 조작',
    description: '왼쪽 버튼으로 가구를 끌거나 빈 바닥에서 시점을 회전하세요. 오른쪽 버튼으로 끌거나 3D 화면을 선택한 뒤 방향키를 누르면 화면이 이동합니다.' },
  { view: 'library', panel: 'scene', target: '#furniture-inspector', select: 'kidtable', title: '가구 모양·색상·치수',
    description: '가구를 선택하면 배치 상품, 테이블의 원형·사각형, 색상·원목 마감, 치수를 변경할 수 있습니다. 색상은 팔레트나 HEX 코드로 세부 조정하세요. 치수를 키우면 자리가 있는 쪽으로 주변 가구가 밀립니다.' },
  { view: 'library', panel: 'scene', target: '#furniture-inspector', select: 'shoe', title: '신발장 설정과 견적 반영',
    description: '신발장을 고르면 높이와 선반 단수를 조절할 수 있습니다. 견적 반영을 누르면 견적 수량에 맞춰 가구를 추가하거나 제거합니다.' },
  { view: 'library', panel: 'scene', target: '#add-furniture-kind', select: 'stool', title: '책장·벤치에 소품 놓기',
    description: '가구 추가에서 인형, 책 더미 또는 수납 바구니를 고르세요. 소품을 선택한 뒤 배치 위치에서 벤치 위나 책장 단을 지정할 수 있습니다.' },
  { view: 'library', panel: 'layout', target: '[data-plan-action="capture"]', title: '평면도·3D 화면 캡처',
    description: '두 배치 화면의 캡처 저장으로 PNG를 내려받으세요. 평면도는 도면 전체를, 3D는 현재 시점을 저장합니다. 전체화면으로 확대하고, 닫기 버튼이나 Esc로 돌아옵니다.' },
  { view: 'library', panel: 'layout', target: '[data-plan-action="designs"]', title: '배치안 저장·불러오기',
    description: '가구 배치와 해당 공간의 견적을 함께 저장하고 불러옵니다. 저장된 배치안의 이름은 목록에서 수정할 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '#backup', title: '견적과 배치안 백업',
    description: '견적 백업에서 상품, 견적, 배치안을 파일로 내려받거나 다른 브라우저에서 복원할 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '#shared-open', fallback: '#backup', title: '서버에서 공동 작업하기',
    description: '운영 사이트에서 공동 작업을 열고 접속 코드로 연결하세요. 기존 서버 내용이 있으면 먼저 불러온 뒤 수정하고, 서버에 저장을 눌러 팀과 공유합니다. 다른 참여자는 서버에서 불러오기로 최신본을 볼 수 있습니다.' },
];

const guideSeenKey = 'grandparc-guide-seen-v1';
let guideProgress = null;
let guideLayoutFrame = 0;

function guideTarget(step) {
  const target = document.querySelector(step.target);
  return target?.getClientRects().length ? target : document.querySelector(step.fallback || '#guide-open');
}

function hideGuideWelcome() {
  byId('guide-welcome').hidden = true;
  try { localStorage.setItem(guideSeenKey, '1'); } catch { /* The guide works with storage disabled. */ }
}

function positionGuide() {
  if (!guideProgress) return;
  const step = guideSteps[guideProgress.index];
  const card = byId('guide-card');
  const target = guideTarget(step);
  const bounds = target?.getBoundingClientRect();
  if (!bounds) return;
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const margin = 12;
  const left = Math.max(2, bounds.left - 4);
  const top = Math.max(2, bounds.top - 4);
  const right = Math.min(width - 2, bounds.right + 4);
  const bottom = Math.min(height - 2, bounds.bottom + 4);
  Object.assign(byId('guide-highlight').style, {
    left: `${left}px`, top: `${top}px`, width: `${Math.max(0, right - left)}px`,
    height: `${Math.max(0, bottom - top)}px`,
  });
  const small = width <= 690;
  const cardWidth = card.offsetWidth;
  const cardHeight = card.offsetHeight;
  const below = bottom + margin;
  const above = top - cardHeight - margin;
  let y = below + cardHeight <= height - margin ? below : above;
  if (y < margin) y = height - cardHeight - margin;
  if (small && bottom < height * .72) {
    y = height - cardHeight - margin - 6;
  }
  card.style.left = `${small ? (width - cardWidth) / 2 : Math.max(margin, Math.min(left, width - cardWidth - margin))}px`;
  card.style.top = `${Math.max(margin, y)}px`;
}

function scheduleGuidePosition() {
  if (!guideProgress || guideLayoutFrame) return;
  guideLayoutFrame = requestAnimationFrame(() => {
    guideLayoutFrame = 0;
    positionGuide();
  });
}

function showGuideStep() {
  const step = guideSteps[guideProgress.index];
  state.view = step.view;
  state.panel = step.panel;
  filter = 'all';
  if (step.expandQuote) mobileQuoteExpanded = true;
  if (step.select) {
    const candidates = plannerItems();
    const item = candidates.find((entry) => entry.kind === step.select);
    selectedFurniture[step.view] = item?.id || '';
  }
  render();
  byId('guide-title').textContent = step.title;
  byId('guide-description').textContent = step.description;
  byId('guide-progress').textContent = `사용 안내 ${guideProgress.index + 1} / ${guideSteps.length}`;
  byId('guide-previous').disabled = guideProgress.index === 0;
  byId('guide-next').textContent = guideProgress.index === guideSteps.length - 1 ? '완료' : '다음';
  const target = guideTarget(step);
  if (target && getComputedStyle(target).position !== 'fixed') {
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  }
  byId('guide-title').focus({ preventScroll: true });
  positionGuide();
  scheduleGuidePosition();
}

function openGuide() {
  if (guideProgress) return;
  guideProgress = { index: 0, view: state.view, panel: state.panel, filter, mobileQuoteExpanded,
    selectedFurniture: { ...selectedFurniture }, scroll: scrollY };
  hideGuideWelcome();
  byId('guide-overlay').hidden = false;
  document.querySelector('.shell').inert = true;
  document.body.classList.add('guide-active');
  showGuideStep();
}

function closeGuide() {
  if (!guideProgress) return;
  const previous = guideProgress;
  guideProgress = null;
  state.view = previous.view;
  state.panel = previous.panel;
  filter = previous.filter;
  mobileQuoteExpanded = previous.mobileQuoteExpanded;
  Object.assign(selectedFurniture, previous.selectedFurniture);
  byId('guide-overlay').hidden = true;
  document.querySelector('.shell').inert = false;
  document.body.classList.remove('guide-active');
  render();
  window.scrollTo({ top: previous.scroll, behavior: 'instant' });
  byId('guide-open').focus({ preventScroll: true });
}

function moveGuide(delta, finish = false) {
  if (!guideProgress) return;
  const next = guideProgress.index + delta;
  if (next === guideSteps.length && finish) {
    closeGuide();
  } else if (next >= 0 && next < guideSteps.length) {
    guideProgress.index = next;
    showGuideStep();
  }
}

function bindGuide() {
  try { byId('guide-welcome').hidden = Boolean(localStorage.getItem(guideSeenKey)); } catch { /* Leave the banner hidden. */ }
  byId('guide-open').addEventListener('click', openGuide);
  const videoDialog = byId('guide-video-dialog');
  byId('guide-video-open').addEventListener('click', () => videoDialog.showModal());
  videoDialog.addEventListener('close', () => byId('guide-video').pause());
  byId('guide-welcome-open').addEventListener('click', openGuide);
  byId('guide-welcome-dismiss').addEventListener('click', () => {
    hideGuideWelcome();
    byId('guide-open').focus({ preventScroll: true });
  });
  byId('guide-close').addEventListener('click', closeGuide);
  byId('guide-next').addEventListener('click', () => moveGuide(1, true));
  byId('guide-previous').addEventListener('click', () => moveGuide(-1));
  byId('guide-overlay').addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeGuide();
    } else if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(event.key) &&
      !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      moveGuide(event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1);
    } else if (event.key === 'Tab') {
      const controls = [...byId('guide-card').querySelectorAll('button:not([disabled])')];
      const index = controls.indexOf(document.activeElement);
      if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === controls.length - 1)) {
        event.preventDefault();
        controls[event.shiftKey ? controls.length - 1 : 0].focus();
      }
    }
  });
  window.addEventListener('resize', scheduleGuidePosition, { passive: true });
  window.addEventListener('scroll', scheduleGuidePosition, { passive: true });
}
