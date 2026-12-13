'use strict';

const guideSteps = [
  { view: 'library', panel: 'quote', target: '#nav', title: '공간 선택',
    description: '작은도서관, 스터디룸, 확인 대기 목록을 이 메뉴에서 오갈 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '.filters', title: '품목별 상품 비교',
    description: '품목별 후보를 보고 견적에 넣을 상품을 여러 개 선택할 수 있습니다. 새 판매처는 상품 링크 추가에서 등록할 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '.quote-row', title: '견적 수량 조정',
    description: '선택한 상품마다 수량을 바꾸면 소계와 예상 합계가 다시 계산됩니다. 휴대폰에서는 수량 조정을 눌러 펼칠 수 있습니다.' },
  { view: 'study', panel: 'quote', target: '.comparison', title: '스터디룸 테이블 비교',
    description: '멀티탭 내장형과 스터디카페형을 비교하거나 두 형태를 함께 골라 8석을 구성하세요.' },
  { view: 'library', panel: 'layout', target: '.mat-card > .plan-fields', title: '평면도와 매트 계산',
    description: '매트 크기, 장당 가격, 시공비를 입력하면 문 앞을 제외한 면적과 비용이 표시됩니다. 평면도에서 가구 위치도 조정할 수 있습니다.' },
  { view: 'library', panel: 'scene', target: '.scene-toolbar', title: '3D 가구 배치',
    description: '가구를 선택해 모양과 색상을 바꿀 수 있습니다. 아래의 견적 반영을 누르면 현재 견적 수량에 맞춰 가구를 추가하거나 제거합니다.' },
  { view: 'library', panel: 'layout', target: '[data-plan-action="designs"]', title: '배치안 저장·불러오기',
    description: '가구 배치와 매트 설정을 이름별로 저장해 여러 배치안을 나중에 비교할 수 있습니다.' },
  { view: 'library', panel: 'quote', target: '#backup', title: '견적과 배치안 백업',
    description: '견적 백업에서 상품, 견적, 배치안을 파일로 내려받거나 다른 브라우저에서 복원할 수 있습니다.' },
];

const guideSeenKey = 'grandparc-guide-seen-v1';
let guideProgress = null;
let guideLayoutFrame = 0;

function hideGuideWelcome() {
  byId('guide-welcome').hidden = true;
  try { localStorage.setItem(guideSeenKey, '1'); } catch { /* The guide works with storage disabled. */ }
}

function positionGuide() {
  if (!guideProgress) return;
  const step = guideSteps[guideProgress.index];
  const card = byId('guide-card');
  const target = document.querySelector(step.target);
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
  if (step.target === '.quote-row') mobileQuoteExpanded = true;
  render();
  byId('guide-title').textContent = step.title;
  byId('guide-description').textContent = step.description;
  byId('guide-progress').textContent = `사용 안내 ${guideProgress.index + 1} / ${guideSteps.length}`;
  byId('guide-previous').disabled = guideProgress.index === 0;
  byId('guide-next').textContent = guideProgress.index === guideSteps.length - 1 ? '완료' : '다음';
  const target = document.querySelector(step.target);
  if (target && getComputedStyle(target).position !== 'fixed') {
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  }
  byId('guide-title').focus({ preventScroll: true });
  positionGuide();
  scheduleGuidePosition();
}

function openGuide() {
  if (guideProgress) return;
  guideProgress = { index: 0, view: state.view, panel: state.panel, filter, mobileQuoteExpanded, scroll: scrollY };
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
  byId('guide-overlay').hidden = true;
  document.querySelector('.shell').inert = false;
  document.body.classList.remove('guide-active');
  render();
  window.scrollTo({ top: previous.scroll, behavior: 'instant' });
  byId('guide-open').focus({ preventScroll: true });
}

function bindGuide() {
  try { byId('guide-welcome').hidden = Boolean(localStorage.getItem(guideSeenKey)); } catch { /* Leave the banner hidden. */ }
  byId('guide-open').addEventListener('click', openGuide);
  byId('guide-welcome-open').addEventListener('click', openGuide);
  byId('guide-welcome-dismiss').addEventListener('click', () => {
    hideGuideWelcome();
    byId('guide-open').focus({ preventScroll: true });
  });
  byId('guide-close').addEventListener('click', closeGuide);
  byId('guide-next').addEventListener('click', () => {
    if (guideProgress.index === guideSteps.length - 1) closeGuide();
    else {
      guideProgress.index += 1;
      showGuideStep();
    }
  });
  byId('guide-previous').addEventListener('click', () => {
    if (guideProgress.index > 0) {
      guideProgress.index -= 1;
      showGuideStep();
    }
  });
  byId('guide-overlay').addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeGuide();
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
