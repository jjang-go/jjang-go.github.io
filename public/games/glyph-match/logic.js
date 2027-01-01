/*
 * Glyph Match - pure puzzle logic (no DOM access).
 * Loaded as a classic script in the browser (global `GlyphLogic`)
 * and as a CommonJS module in Node for logic tests.
 *
 * A board is a flat array of length size*size (row-major). One move turns a
 * 2x2 block of tiles a quarter turn. A block is addressed by the row/column
 * of its top-left tile, so valid anchors are 0..size-2.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.GlyphLogic = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var GLYPH_COUNT = 6;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Difficulty settings for a 1-based level number. */
  function levelParams(level) {
    var n = Math.max(1, Math.floor(level));
    var size = n <= 3 ? 3 : 4;
    var kinds = Math.min(GLYPH_COUNT, 3 + Math.floor((n - 1) / 2));
    var scramble = Math.min(8, 2 + Math.floor((n - 1) / 1.5));
    var slack = 2 + Math.floor(scramble / 3);
    return { size: size, kinds: kinds, scramble: scramble, moveLimit: scramble + slack };
  }

  /**
   * Turn the 2x2 block anchored at (row, col) in place.
   * dir = 1 clockwise, dir = -1 counter-clockwise. Works on any array.
   */
  function rotateBlock(board, size, row, col, dir) {
    var a = row * size + col;
    var b = a + 1;
    var d = a + size + 1;
    var c = a + size;
    var va = board[a];
    var vb = board[b];
    var vc = board[c];
    var vd = board[d];
    if (dir >= 0) {
      board[b] = va;
      board[d] = vb;
      board[c] = vd;
      board[a] = vc;
    } else {
      board[a] = vb;
      board[b] = vd;
      board[d] = vc;
      board[c] = va;
    }
    return board;
  }

  function isSolved(board, target) {
    if (board.length !== target.length) return false;
    for (var i = 0; i < board.length; i++) {
      if (board[i] !== target[i]) return false;
    }
    return true;
  }

  function countMatches(board, target) {
    var n = 0;
    for (var i = 0; i < board.length; i++) {
      if (board[i] === target[i]) n++;
    }
    return n;
  }

  /** Symmetric target so the finished board reads as a deliberate pattern. */
  function makeTarget(size, kinds, rng) {
    var target = new Array(size * size);
    var symmetry = Math.floor(rng() * 4);
    var last = size - 1;
    // Each cell copies its value from a canonical representative cell.
    function rep(r, c) {
      var options;
      if (symmetry === 0) options = [[r, c], [r, last - c]]; // mirror left-right
      else if (symmetry === 1) options = [[r, c], [last - r, c]]; // mirror top-bottom
      else if (symmetry === 2) options = [[r, c], [c, r]]; // diagonal
      else options = [[r, c], [c, last - r], [last - r, last - c], [last - c, r]]; // quarter turn
      var bestIdx = size * size;
      for (var i = 0; i < options.length; i++) {
        var idx = options[i][0] * size + options[i][1];
        if (idx < bestIdx) bestIdx = idx;
      }
      return bestIdx;
    }
    var palette = [];
    var k;
    for (k = 0; k < GLYPH_COUNT; k++) palette.push(k);
    // Fisher-Yates, then keep the first `kinds` glyphs.
    for (k = palette.length - 1; k > 0; k--) {
      var j = Math.floor(rng() * (k + 1));
      var tmp = palette[k];
      palette[k] = palette[j];
      palette[j] = tmp;
    }
    palette.length = kinds;

    var assigned = {};
    var next = 0;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        var key = rep(r, c);
        if (assigned[key] === undefined) {
          // Cycle through the palette first so every glyph appears, then vary.
          assigned[key] = next < kinds ? palette[next] : palette[Math.floor(rng() * kinds)];
          next++;
        }
        target[r * size + c] = assigned[key];
      }
    }
    return target;
  }

  /**
   * Build a level. The start board is the target with `scramble` random block
   * turns applied, so it is always solvable within `scramble` moves.
   * Returns { level, size, kinds, target, start, solution, par, moveLimit }.
   * `solution` is a list of { row, col, dir } that solves `start`.
   */
  function generateLevel(level) {
    var params = levelParams(level);
    var size = params.size;
    var attempt = 0;
    while (true) {
      var rng = mulberry32(((level * 7919) ^ 0x51f15e) + attempt * 104729);
      var target = makeTarget(size, params.kinds, rng);
      var board = target.slice();
      var applied = [];
      var prev = null;
      var guard = 0;
      while (applied.length < params.scramble && guard < 500) {
        guard++;
        var row = Math.floor(rng() * (size - 1));
        var col = Math.floor(rng() * (size - 1));
        var dir = rng() < 0.5 ? 1 : -1;
        // Do not undo the previous turn.
        if (prev && prev.row === row && prev.col === col && prev.dir === -dir) continue;
        var before = board.slice();
        rotateBlock(board, size, row, col, dir);
        // Skip turns that change nothing (four identical glyphs).
        if (isSolved(board, before)) continue;
        prev = { row: row, col: col, dir: dir };
        applied.push(prev);
      }
      var tooClose = countMatches(board, target) > board.length - 3;
      if (applied.length === params.scramble && !isSolved(board, target) && !tooClose) {
        var solution = [];
        for (var i = applied.length - 1; i >= 0; i--) {
          solution.push({ row: applied[i].row, col: applied[i].col, dir: -applied[i].dir });
        }
        return {
          level: level,
          size: size,
          kinds: params.kinds,
          target: target,
          start: board,
          solution: solution,
          par: params.scramble,
          moveLimit: params.moveLimit,
        };
      }
      attempt++;
      if (attempt > 200) {
        throw new Error('glyph-match: could not generate level ' + level);
      }
    }
  }

  /** 3 stars within par, 2 within par + 1, otherwise 1. */
  function starsFor(movesUsed, par) {
    if (movesUsed <= par) return 3;
    if (movesUsed <= par + 1) return 2;
    return 1;
  }

  return {
    GLYPH_COUNT: GLYPH_COUNT,
    mulberry32: mulberry32,
    levelParams: levelParams,
    rotateBlock: rotateBlock,
    isSolved: isSolved,
    countMatches: countMatches,
    generateLevel: generateLevel,
    starsFor: starsFor,
  };
});
