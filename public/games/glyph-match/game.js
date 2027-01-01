/*
 * Glyph Match - DOM rendering, input and screen flow.
 * Runs inside a sandboxed iframe with an opaque origin: storage access is
 * wrapped in try/catch and the parent window is never touched.
 */
(function () {
  'use strict';

  var Logic = window.GlyphLogic;
  var STORAGE_KEY = 'glyph-match-progress';

  var GLYPH_NAMES = ['고리', '십자', '세모', '마름모', '세 줄', '반달'];
  var GLYPH_MARKUP = [
    '<circle cx="50" cy="50" r="25"/>',
    '<path d="M50 23V77M23 50H77"/>',
    '<path d="M50 24L77 72H23Z"/>',
    '<path class="tint" d="M50 20L78 50L50 80L22 50Z"/>',
    '<path d="M26 32H74M26 50H74M26 68H74"/>',
    '<path d="M24 60A26 26 0 0 1 76 60"/><circle class="solid" cx="50" cy="66" r="6"/>',
  ];
  var PIVOT_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.6-5.4"/><path d="M19 4v4h-4"/></svg>';

  var playEl = document.getElementById('play');
  var boardEl = document.getElementById('board');
  var targetEl = document.getElementById('target');
  var levelEl = document.getElementById('level');
  var movesEl = document.getElementById('moves');
  var movesWrap = movesEl.parentNode;
  var liveEl = document.getElementById('live');
  var prevBtn = document.getElementById('prev-btn');
  var nextBtn = document.getElementById('next-btn');
  var dirBtn = document.getElementById('dir-btn');
  var dirLabel = document.getElementById('dir-label');
  var undoBtn = document.getElementById('undo-btn');
  var resetBtn = document.getElementById('reset-btn');
  var introOverlay = document.getElementById('overlay-intro');
  var startBtn = document.getElementById('start-btn');
  var resultOverlay = document.getElementById('overlay-result');
  var resultTitle = document.getElementById('result-title');
  var resultStars = document.getElementById('result-stars');
  var resultText = document.getElementById('result-text');
  var resultPrimary = document.getElementById('result-primary');
  var resultSecondary = document.getElementById('result-secondary');

  // ---------------------------------------------------------------- storage
  var memoryProgress = { level: 1, unlocked: 1 };

  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return memoryProgress;
      var data = JSON.parse(raw);
      var unlocked = Math.max(1, Math.floor(Number(data.unlocked)) || 1);
      var level = Math.max(1, Math.floor(Number(data.level)) || 1);
      return { level: Math.min(level, unlocked), unlocked: unlocked };
    } catch (err) {
      return memoryProgress;
    }
  }

  function saveProgress() {
    memoryProgress = { level: state.levelNo, unlocked: state.unlocked };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryProgress));
    } catch (err) {
      /* opaque origin: keep the in-memory value only */
    }
  }

  // ------------------------------------------------------------------ state
  var progress = loadProgress();
  var state = {
    levelNo: progress.level,
    unlocked: progress.unlocked,
    level: null, // generated level data
    board: [], // glyph kind per cell
    tileAt: [], // tile element index per cell
    history: [], // { row, col, dir }
    movesLeft: 0,
    dir: 1, // 1 clockwise, -1 counter-clockwise
    cursor: { row: 0, col: 0 },
    locked: true, // true while an overlay is open or the level is finished
    resultKind: null, // 'win' | 'fail'
  };
  var tiles = []; // tile elements, index = tile id
  var pivots = []; // pivot buttons, row-major over (size-1)^2
  var resultTimer = 0;

  // ----------------------------------------------------------------- render
  function glyphSvg(kind) {
    return (
      '<svg class="glyph g' +
      kind +
      '" viewBox="0 0 100 100" aria-hidden="true">' +
      GLYPH_MARKUP[kind] +
      '</svg>'
    );
  }

  function buildBoard() {
    var size = state.level.size;
    var cell = 100 / size;
    boardEl.textContent = '';
    tiles = [];
    pivots = [];
    state.tileAt = [];

    for (var i = 0; i < size * size; i++) {
      var tile = document.createElement('div');
      tile.className = 'tile';
      tile.style.width = cell + '%';
      tile.style.height = cell + '%';
      tile.setAttribute('role', 'img');
      tile.innerHTML = '<div class="tile-face">' + glyphSvg(state.board[i]) + '</div>';
      boardEl.appendChild(tile);
      tiles.push(tile);
      state.tileAt.push(i);
    }

    for (var r = 0; r < size - 1; r++) {
      for (var c = 0; c < size - 1; c++) {
        var pivot = document.createElement('button');
        pivot.type = 'button';
        pivot.className = 'pivot';
        pivot.style.width = cell * 0.5 + '%';
        pivot.style.height = cell * 0.5 + '%';
        pivot.style.left = (c + 1) * cell + '%';
        pivot.style.top = (r + 1) * cell + '%';
        pivot.dataset.row = String(r);
        pivot.dataset.col = String(c);
        pivot.setAttribute('aria-label', r + 1 + '행 ' + (c + 1) + '열 묶음 돌리기');
        pivot.innerHTML = '<span class="pivot-dot">' + PIVOT_ICON + '</span>';
        boardEl.appendChild(pivot);
        pivots.push(pivot);
      }
    }
  }

  function buildTarget() {
    var size = state.level.size;
    var html = '';
    var names = [];
    for (var i = 0; i < state.level.target.length; i++) {
      var kind = state.level.target[i];
      html += '<div class="target-cell">' + glyphSvg(kind) + '</div>';
      names.push(GLYPH_NAMES[kind]);
    }
    targetEl.style.gridTemplateColumns = 'repeat(' + size + ', 1fr)';
    targetEl.innerHTML = html;
    targetEl.setAttribute('aria-label', '목표 무늬: ' + names.join(', '));
  }

  function layoutTiles() {
    var size = state.level.size;
    var target = state.level.target;
    for (var pos = 0; pos < state.tileAt.length; pos++) {
      var tile = tiles[state.tileAt[pos]];
      var row = Math.floor(pos / size);
      var col = pos % size;
      tile.style.transform = 'translate(' + col * 100 + '%, ' + row * 100 + '%)';
      var match = state.board[pos] === target[pos];
      tile.classList.toggle('is-match', match);
      tile.setAttribute(
        'aria-label',
        row + 1 + '행 ' + (col + 1) + '열 ' + GLYPH_NAMES[state.board[pos]] + (match ? ' (맞음)' : ''),
      );
    }
  }

  function updateHud() {
    levelEl.textContent = String(state.levelNo);
    movesEl.textContent = String(state.movesLeft);
    movesWrap.classList.toggle('is-low', state.movesLeft <= 1);
    undoBtn.disabled = state.history.length === 0;
    resetBtn.disabled = state.history.length === 0;
    prevBtn.disabled = state.levelNo <= 1;
    nextBtn.disabled = state.levelNo >= state.unlocked;
    var ccw = state.dir < 0;
    dirBtn.setAttribute('aria-pressed', ccw ? 'true' : 'false');
    dirLabel.textContent = ccw ? '반시계 방향' : '시계 방향';
    boardEl.classList.toggle('is-ccw', ccw);
  }

  function announce(text) {
    liveEl.textContent = text;
  }

  function highlightBlock(row, col, on) {
    var size = state.level.size;
    var cells = [row * size + col, row * size + col + 1, (row + 1) * size + col, (row + 1) * size + col + 1];
    for (var i = 0; i < tiles.length; i++) tiles[i].classList.remove('in-block');
    if (!on) return;
    for (var k = 0; k < cells.length; k++) {
      tiles[state.tileAt[cells[k]]].classList.add('in-block');
    }
  }

  function pivotAt(row, col) {
    return pivots[row * (state.level.size - 1) + col];
  }

  function setCursor(row, col, focus) {
    var max = state.level.size - 2;
    row = Math.max(0, Math.min(max, row));
    col = Math.max(0, Math.min(max, col));
    state.cursor.row = row;
    state.cursor.col = col;
    for (var i = 0; i < pivots.length; i++) pivots[i].tabIndex = -1;
    var pivot = pivotAt(row, col);
    pivot.tabIndex = 0;
    if (focus) pivot.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------- flow
  function setLocked(locked) {
    state.locked = locked;
    if (locked) playEl.setAttribute('inert', '');
    else playEl.removeAttribute('inert');
  }

  function loadLevel(levelNo) {
    window.clearTimeout(resultTimer);
    state.levelNo = Math.max(1, levelNo);
    if (state.levelNo > state.unlocked) state.unlocked = state.levelNo;
    state.level = Logic.generateLevel(state.levelNo);
    state.board = state.level.start.slice();
    state.history = [];
    state.movesLeft = state.level.moveLimit;
    state.resultKind = null;
    boardEl.classList.remove('is-solved');
    buildBoard();
    buildTarget();
    layoutTiles();
    setCursor(0, 0, false);
    updateHud();
    saveProgress();
  }

  function beginPlay(message) {
    introOverlay.hidden = true;
    resultOverlay.hidden = true;
    setLocked(false);
    setCursor(state.cursor.row, state.cursor.col, true);
    announce(message || '레벨 ' + state.levelNo + ', 남은 이동 ' + state.movesLeft + '회');
  }

  function resetLevel() {
    window.clearTimeout(resultTimer);
    state.board = state.level.start.slice();
    state.history = [];
    state.movesLeft = state.level.moveLimit;
    state.resultKind = null;
    boardEl.classList.remove('is-solved');
    var keep = { row: state.cursor.row, col: state.cursor.col };
    var hadFocus = boardEl.contains(document.activeElement);
    buildBoard();
    layoutTiles();
    setCursor(keep.row, keep.col, hadFocus);
    updateHud();
  }

  function showResult(kind) {
    state.resultKind = kind;
    var used = state.history.length;
    if (kind === 'win') {
      var stars = Logic.starsFor(used, state.level.par);
      resultTitle.textContent = '완성!';
      resultStars.hidden = false;
      resultStars.innerHTML =
        '<span aria-hidden="true">' +
        '★'.repeat(stars) +
        '<span class="off">' +
        '★'.repeat(3 - stars) +
        '</span></span><span class="sr-only">별 ' +
        stars +
        '개</span>';
      resultText.textContent = used + '번 만에 맞췄어요. (기준 ' + state.level.par + '번)';
      resultPrimary.textContent = '다음 레벨';
      resultSecondary.textContent = '다시 풀기';
    } else {
      resultTitle.textContent = '이동을 모두 썼어요';
      resultStars.hidden = true;
      resultText.textContent = '한 수 물러서 다시 살펴보거나, 처음부터 천천히 풀어 보세요.';
      resultPrimary.textContent = '다시 도전';
      resultSecondary.textContent = '한 수 되돌리기';
    }
    setLocked(true);
    resultOverlay.hidden = false;
    resultPrimary.focus({ preventScroll: true });
  }

  function rotate(row, col, dir) {
    if (state.locked || state.movesLeft <= 0) return;
    var size = state.level.size;
    Logic.rotateBlock(state.board, size, row, col, dir);
    Logic.rotateBlock(state.tileAt, size, row, col, dir);
    state.history.push({ row: row, col: col, dir: dir });
    state.movesLeft -= 1;
    layoutTiles();
    updateHud();

    if (Logic.isSolved(state.board, state.level.target)) {
      setLocked(true);
      boardEl.classList.add('is-solved');
      highlightBlock(0, 0, false);
      if (state.unlocked < state.levelNo + 1) state.unlocked = state.levelNo + 1;
      saveProgress();
      announce('무늬를 완성했어요.');
      resultTimer = window.setTimeout(function () {
        showResult('win');
      }, 700);
    } else if (state.movesLeft <= 0) {
      setLocked(true);
      announce('이동을 모두 썼어요.');
      resultTimer = window.setTimeout(function () {
        showResult('fail');
      }, 500);
    } else {
      announce('남은 이동 ' + state.movesLeft + '회');
    }
  }

  function undo() {
    if (state.history.length === 0) return;
    var last = state.history.pop();
    var size = state.level.size;
    Logic.rotateBlock(state.board, size, last.row, last.col, -last.dir);
    Logic.rotateBlock(state.tileAt, size, last.row, last.col, -last.dir);
    state.movesLeft += 1;
    layoutTiles();
    updateHud();
    announce('한 수 되돌렸어요. 남은 이동 ' + state.movesLeft + '회');
  }

  function toggleDir() {
    state.dir = -state.dir;
    updateHud();
    announce(state.dir < 0 ? '반시계 방향으로 돌립니다.' : '시계 방향으로 돌립니다.');
  }

  // ------------------------------------------------------------------ input
  function pivotFromEvent(e) {
    var el = e.target;
    while (el && el !== boardEl) {
      if (el.classList && el.classList.contains('pivot')) return el;
      el = el.parentNode;
    }
    return null;
  }

  boardEl.addEventListener('click', function (e) {
    var pivot = pivotFromEvent(e);
    if (!pivot) return;
    var row = Number(pivot.dataset.row);
    var col = Number(pivot.dataset.col);
    setCursor(row, col, false);
    rotate(row, col, state.dir);
  });

  // Right click turns the block the other way.
  boardEl.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    var pivot = pivotFromEvent(e);
    if (!pivot) return;
    var row = Number(pivot.dataset.row);
    var col = Number(pivot.dataset.col);
    setCursor(row, col, false);
    rotate(row, col, -state.dir);
  });

  boardEl.addEventListener('pointerover', function (e) {
    var pivot = pivotFromEvent(e);
    if (pivot && !state.locked) highlightBlock(Number(pivot.dataset.row), Number(pivot.dataset.col), true);
  });
  boardEl.addEventListener('pointerleave', function () {
    var active = document.activeElement;
    if (active && active.classList && active.classList.contains('pivot') && !state.locked) {
      highlightBlock(Number(active.dataset.row), Number(active.dataset.col), true);
    } else {
      highlightBlock(0, 0, false);
    }
  });
  boardEl.addEventListener('focusin', function (e) {
    var pivot = pivotFromEvent(e);
    if (!pivot) return;
    setCursor(Number(pivot.dataset.row), Number(pivot.dataset.col), false);
    if (!state.locked) highlightBlock(state.cursor.row, state.cursor.col, true);
  });
  boardEl.addEventListener('focusout', function () {
    highlightBlock(0, 0, false);
  });

  var ARROWS = {
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
  };

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var arrow = ARROWS[e.key];
    if (arrow) {
      // Arrow keys never scroll; they move between pivots while playing.
      e.preventDefault();
      if (!state.locked) setCursor(state.cursor.row + arrow[0], state.cursor.col + arrow[1], true);
      return;
    }
    var onButton = !!(e.target && e.target.tagName === 'BUTTON');
    if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !onButton && !e.repeat) {
      // Inside a sandboxed frame the boot-time focus() on the start button can be
      // blocked, leaving focus on <body>. Enter/Space then run the open overlay's
      // primary action so the game can always be started from the keyboard.
      if (!introOverlay.hidden) {
        e.preventDefault();
        beginPlay();
        return;
      }
      if (!resultOverlay.hidden) {
        e.preventDefault();
        resultPrimary.click();
        return;
      }
    }
    if (e.code === 'Space' && !onButton) {
      e.preventDefault();
      if (!state.locked) {
        setCursor(state.cursor.row, state.cursor.col, true);
        if (!e.repeat) rotate(state.cursor.row, state.cursor.col, state.dir);
      }
      return;
    }
    if (state.locked || e.repeat) return;
    if (e.code === 'KeyE') {
      rotate(state.cursor.row, state.cursor.col, 1);
    } else if (e.code === 'KeyQ') {
      rotate(state.cursor.row, state.cursor.col, -1);
    } else if (e.code === 'KeyZ' || e.code === 'Backspace') {
      e.preventDefault();
      undo();
    } else if (e.code === 'KeyR') {
      resetLevel();
      announce('처음 상태로 되돌렸어요.');
    } else if (e.code === 'KeyD') {
      toggleDir();
    }
  });

  dirBtn.addEventListener('click', toggleDir);
  undoBtn.addEventListener('click', undo);
  resetBtn.addEventListener('click', function () {
    resetLevel();
    announce('처음 상태로 되돌렸어요.');
  });
  prevBtn.addEventListener('click', function () {
    if (state.levelNo <= 1) return;
    loadLevel(state.levelNo - 1);
    announce('레벨 ' + state.levelNo);
  });
  nextBtn.addEventListener('click', function () {
    if (state.levelNo >= state.unlocked) return;
    loadLevel(state.levelNo + 1);
    announce('레벨 ' + state.levelNo);
  });

  startBtn.addEventListener('click', function () {
    beginPlay();
  });

  resultPrimary.addEventListener('click', function () {
    if (state.resultKind === 'win') loadLevel(state.levelNo + 1);
    else resetLevel();
    beginPlay();
  });

  resultSecondary.addEventListener('click', function () {
    if (state.resultKind === 'win') {
      resetLevel();
      beginPlay();
    } else {
      state.resultKind = null;
      // beginPlay unlocks first so the undo is announced after the level line.
      beginPlay();
      undo();
    }
  });

  // ------------------------------------------------------------------- boot
  loadLevel(state.levelNo);
  setLocked(true);
  try {
    startBtn.focus({ preventScroll: true });
  } catch (err) {
    /* focus is best-effort */
  }
})();
