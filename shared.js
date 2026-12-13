'use strict';

const boardCodeKey = 'grandpark-board-access';
const boardRevisionKey = 'sharedBaseRevision';
const boardNameKey = 'grandpark-board-user';
let boardAccessCode = '';
let boardUser = '';
let boardBaseRevision = null;
let boardServerRevision = null;
let boardBusy = false;

function boardHeaders(code = boardAccessCode) {
  return code ? { Authorization: 'Bearer ' + code } : {};
}

function boardMessage(message, error = false) {
  const status = byId('shared-status');
  status.textContent = message;
  status.classList.toggle('error', error);
}

function updateBoardControls() {
  const connected = boardServerRevision !== null;
  byId('shared-connect').hidden = connected;
  byId('shared-actions').hidden = !connected;
  byId('shared-code').disabled = boardBusy;
  byId('shared-name').disabled = boardBusy;
  byId('current-user').hidden = !connected;
  byId('current-user').textContent = connected ? `사용자 · ${boardUser}` : '';
  byId('shared-connect-button').disabled = boardBusy;
  byId('shared-load').disabled = boardBusy || !boardServerRevision;
  byId('shared-save').disabled = boardBusy || !connected || boardServerRevision !== boardBaseRevision;
  byId('shared-logout').disabled = boardBusy;
}

async function boardRequest(path, options = {}, code = boardAccessCode) {
  const response = await fetch('/api/shared/' + path, {
    ...options,
    cache: 'no-store',
    headers: { ...boardHeaders(code), ...options.headers },
    signal: AbortSignal.timeout(90_000),
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('공동 작업 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.');
  }
  if (!response.ok) throw Object.assign(new Error(result.message || '공동 작업 요청을 완료하지 못했습니다.'), { status: response.status });
  return result;
}

function boardRevisionMessage() {
  if (!boardServerRevision) return '공동 작업에 연결했습니다. 첫 서버 저장을 할 수 있습니다.';
  if (boardBaseRevision === boardServerRevision) return `서버 버전 ${boardServerRevision}에 연결했습니다.`;
  return `서버에 버전 ${boardServerRevision}이 있습니다. 먼저 서버 내용을 불러와 주세요.`;
}

function disconnectBoard() {
  boardAccessCode = '';
  boardUser = '';
  boardServerRevision = null;
  try { sessionStorage.removeItem(boardCodeKey); sessionStorage.removeItem(boardNameKey); } catch { /* Session storage may be blocked. */ }
  byId('shared-connect').reset();
}

async function runBoardAction(action) {
  if (boardBusy) return;
  boardBusy = true;
  updateBoardControls();
  try {
    await action();
  } catch (error) {
    if (error.status === 401) disconnectBoard();
    if (error.status === 409) {
      boardServerRevision = (await boardRequest('status').catch(() => ({}))).revision ?? boardServerRevision;
      boardBaseRevision = null;
      save();
    }
    boardMessage(error.name === 'TimeoutError' ? '공동 작업 서버의 응답 시간이 초과됐습니다. 다시 시도해 주세요.' :
      (error.message || '공동 작업 요청을 완료하지 못했습니다.'), true);
  } finally {
    boardBusy = false;
    updateBoardControls();
  }
}

function connectBoard(code, name) {
  name = String(name || '').trim().slice(0, 40);
  if (!name) {
    boardMessage('사용자명을 입력해 주세요.', true);
    return;
  }
  return runBoardAction(async () => {
    boardMessage('공동 작업에 연결하는 중입니다…');
    const remote = await boardRequest('status', {}, code);
    boardAccessCode = code;
    boardUser = name;
    boardServerRevision = remote.revision;
    byId('shared-connect').reset();
    try { sessionStorage.setItem(boardCodeKey, code); sessionStorage.setItem(boardNameKey, name); } catch { /* Session storage may be blocked. */ }
    if (remote.revision === 0) {
      boardBaseRevision = 0;
      save();
    }
    boardMessage(boardRevisionMessage());
  });
}

function loadBoard() {
  return runBoardAction(async () => {
    boardMessage('최신 서버 내용을 가져오는 중입니다…');
    const remote = await boardRequest('board');
    boardServerRevision = remote.revision;
    if (!remote.snapshot) {
      boardMessage(boardRevisionMessage());
      return;
    }
    const restored = normalizeState({ ...remote.snapshot, view: state.view, panel: state.panel });
    if (!confirm('현재 브라우저의 견적과 배치를 서버 내용으로 바꿀까요? 필요한 경우 먼저 견적 백업을 내려받을 수 있습니다.')) {
      boardMessage(boardRevisionMessage());
      return;
    }
    const previousState = state;
    const previousRevision = boardBaseRevision;
    state = restored;
    boardBaseRevision = remote.revision;
    if (!save()) {
      state = previousState;
      boardBaseRevision = previousRevision;
      throw new Error('브라우저 저장 공간이 부족해 서버 내용을 적용하지 못했습니다.');
    }
    filter = 'all';
    render();
    boardMessage(`서버 버전 ${remote.revision}을 불러왔습니다.`);
  });
}

function storeBoard() {
  if (boardServerRevision === null || boardServerRevision !== boardBaseRevision) return;
  return runBoardAction(async () => {
    boardMessage('현재 견적과 배치를 서버에 저장하는 중입니다…');
    const { view, panel, ...snapshot } = state;
    const remote = await boardRequest('board', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: boardBaseRevision, snapshot }),
    });
    boardBaseRevision = boardServerRevision = remote.revision;
    save();
    boardMessage(`서버 버전 ${remote.revision}에 저장했습니다.`);
  });
}

async function setupSharedBoard() {
  try {
    const { enabled } = await boardRequest('config');
    if (!enabled) return;
  } catch {
    return;
  }
  const dialog = byId('shared-dialog');
  const button = byId('shared-open');
  button.hidden = false;
  button.addEventListener('click', () => dialog.showModal());
  byId('shared-connect').addEventListener('submit', (event) => {
    event.preventDefault();
    connectBoard(byId('shared-code').value.trim(), byId('shared-name').value);
  });
  byId('shared-save').addEventListener('click', storeBoard);
  byId('shared-load').addEventListener('click', loadBoard);
  byId('shared-logout').addEventListener('click', () => {
    disconnectBoard();
    updateBoardControls();
    boardMessage('공동 작업 연결을 해제했습니다.');
  });
  let code, name;
  try { code = sessionStorage.getItem(boardCodeKey); name = sessionStorage.getItem(boardNameKey); } catch { /* Session storage may be blocked. */ }
  if (code && name) connectBoard(code, name);
}
