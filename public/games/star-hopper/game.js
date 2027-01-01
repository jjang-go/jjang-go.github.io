/*
 * Star Hopper - rendering, input and screen flow.
 * Runs inside a sandboxed iframe with an opaque origin: storage access is
 * wrapped in try/catch and the parent window is never touched.
 */
(function () {
  'use strict';

  var Sim = window.StarHopperSim;
  var W = Sim.W;
  var H = Sim.H;
  var TAU = Math.PI * 2;
  var BEST_KEY = 'star-hopper-best';

  var stage = document.getElementById('stage');
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var pauseBtn = document.getElementById('pause-btn');
  var overlays = {
    menu: document.getElementById('overlay-menu'),
    paused: document.getElementById('overlay-pause'),
    over: document.getElementById('overlay-over'),
  };
  var startBtn = document.getElementById('start-btn');
  var resumeBtn = document.getElementById('resume-btn');
  var restartBtn = document.getElementById('restart-btn');
  var overReason = document.getElementById('over-reason');
  var overScore = document.getElementById('over-score');
  var overBest = document.getElementById('over-best');
  var overRecord = document.getElementById('over-record');

  var REASONS = {
    thorn: '가시 덩굴에 부딪혔어요.',
    energy: '비행 중에 에너지가 바닥났어요.',
    lost: '화면 밖으로 떠내려갔어요.',
  };

  var COLORS = {
    orb: '#1b2748',
    orbRing: '#7fd4ff',
    orbVisited: '#4d628f',
    craft: '#ffd166',
    spark: '#7cf5c4',
    thorn: '#ff5d73',
    text: '#eef2ff',
    muted: '#9aa6cf',
  };

  // ---------------------------------------------------------------- storage
  var memoryBest = 0;

  function loadBest() {
    try {
      var raw = window.localStorage.getItem(BEST_KEY);
      var n = raw === null ? 0 : parseInt(raw, 10);
      return isFinite(n) && n > 0 ? n : 0;
    } catch (err) {
      return memoryBest;
    }
  }

  function saveBest(value) {
    memoryBest = value;
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch (err) {
      /* opaque origin: keep the in-memory value only */
    }
  }

  // ------------------------------------------------------------------ state
  var mode = 'menu'; // menu | playing | paused | over
  var sim = Sim.createState(newSeed());
  var best = loadBest();
  var keys = { left: false, right: false, up: false, down: false };
  var launchQueued = false;
  var pointer = { down: false, x: 0, y: 0 };
  var particles = [];
  var popups = [];
  var trail = [];
  var shake = 0;
  var clock = 0; // visual time, keeps running on the menu
  var lastTs = 0;
  var cssScale = 1;
  var reducedMotion = false;

  try {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (err) {
    reducedMotion = false;
  }

  function newSeed() {
    return (Math.random() * 0xffffffff) >>> 0;
  }

  // Static star field, three depth layers.
  var stars = (function () {
    var rng = Sim.mulberry32(20261231);
    var list = [];
    for (var i = 0; i < 110; i++) {
      var depth = i % 3;
      list.push({
        x: rng() * W,
        y: rng() * H,
        size: 0.8 + depth * 0.5 + rng() * 0.6,
        speed: 6 + depth * 10,
        alpha: 0.25 + depth * 0.2 + rng() * 0.15,
      });
    }
    return list;
  })();

  // ----------------------------------------------------------------- layout
  function resize() {
    var rect = stage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    cssScale = Math.max(0.05, rect.width / W);
  }

  // Resizing clears the canvas, so repaint in the same task to avoid a blank frame.
  function onResize() {
    resize();
    render();
  }

  // ------------------------------------------------------------ screen flow
  function showOverlay(name) {
    Object.keys(overlays).forEach(function (key) {
      overlays[key].hidden = key !== name;
    });
    pauseBtn.hidden = name !== null;
  }

  function resetInput() {
    keys.left = keys.right = keys.up = keys.down = false;
    launchQueued = false;
    pointer.down = false;
  }

  function startGame() {
    sim = Sim.createState(newSeed());
    particles.length = 0;
    popups.length = 0;
    trail.length = 0;
    shake = 0;
    resetInput();
    mode = 'playing';
    showOverlay(null);
    canvas.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (mode !== 'playing') return;
    mode = 'paused';
    resetInput();
    showOverlay('paused');
    resumeBtn.focus({ preventScroll: true });
  }

  function resumeGame() {
    if (mode !== 'paused') return;
    mode = 'playing';
    lastTs = 0;
    showOverlay(null);
    canvas.focus({ preventScroll: true });
  }

  function finishGame(reason) {
    mode = 'over';
    var isRecord = sim.score > best;
    if (isRecord) {
      best = sim.score;
      saveBest(best);
    }
    overReason.textContent = REASONS[reason] || '';
    overScore.textContent = String(sim.score);
    overBest.textContent = String(best);
    overRecord.hidden = !isRecord || sim.score === 0;
    // Let the burst play for a moment before covering the field.
    window.setTimeout(function () {
      if (mode !== 'over') return;
      showOverlay('over');
      restartBtn.focus({ preventScroll: true });
    }, 650);
  }

  function primaryAction() {
    if (mode === 'menu') startGame();
    // Ignore key mashing until the result has actually been shown.
    else if (mode === 'over' && !overlays.over.hidden) startGame();
    else if (mode === 'paused') resumeGame();
  }

  // ------------------------------------------------------------------ input
  var KEY_MAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
  };

  function isButton(target) {
    return !!target && target.tagName === 'BUTTON';
  }

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var dir = KEY_MAP[e.code];
    if (dir) {
      keys[dir] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (mode === 'playing') {
        if (!e.repeat) launchQueued = true;
        e.preventDefault();
      } else if (!isButton(e.target)) {
        // Focused buttons handle Space/Enter themselves through `click`.
        if (!e.repeat) primaryAction();
        e.preventDefault();
      }
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (e.repeat) return;
      if (mode === 'playing') pauseGame();
      else if (mode === 'paused') resumeGame();
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', function (e) {
    var dir = KEY_MAP[e.code];
    if (dir) keys[dir] = false;
  });

  function pointerToWorld(e) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    pointer.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if (mode !== 'playing') return;
    pointerToWorld(e);
    pointer.down = true;
    if (sim.craft.orb) launchQueued = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* capture is optional */
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    if (pointer.down) pointerToWorld(e);
  });

  function pointerEnd() {
    pointer.down = false;
  }
  canvas.addEventListener('pointerup', pointerEnd);
  canvas.addEventListener('pointercancel', pointerEnd);
  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);
  resumeBtn.addEventListener('click', resumeGame);
  pauseBtn.addEventListener('click', pauseGame);

  window.addEventListener('blur', pauseGame);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseGame();
  });
  window.addEventListener('resize', onResize);
  if (typeof window.ResizeObserver === 'function') {
    new window.ResizeObserver(onResize).observe(stage);
  }

  // ---------------------------------------------------------------- effects
  function burst(x, y, color, count, speed) {
    if (reducedMotion) count = Math.ceil(count / 3);
    for (var i = 0; i < count; i++) {
      var a = Math.random() * TAU;
      var v = speed * (0.35 + Math.random() * 0.65);
      var life = 0.35 + Math.random() * 0.45;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life,
        max: life,
        size: 1.5 + Math.random() * 2.5,
        color: color,
      });
    }
    if (particles.length > 400) particles.splice(0, particles.length - 400);
  }

  function popup(x, y, text, color) {
    popups.push({ x: x, y: y, text: text, color: color, life: 0.9, max: 0.9 });
  }

  function handleEvents(events) {
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === 'launch') {
        burst(ev.x, ev.y, COLORS.craft, 8, 120);
      } else if (ev.type === 'collapse') {
        burst(ev.x, ev.y, COLORS.orbRing, 14, 160);
      } else if (ev.type === 'land') {
        burst(ev.x, ev.y, COLORS.orbRing, 12, 140);
        popup(ev.x, ev.y - 18, '+' + ev.gained, COLORS.orbRing);
      } else if (ev.type === 'reland') {
        burst(ev.x, ev.y, COLORS.orbVisited, 5, 90);
      } else if (ev.type === 'spark') {
        burst(ev.x, ev.y, COLORS.spark, 12, 150);
        popup(ev.x, ev.y - 14, '+' + ev.gained, COLORS.spark);
      } else if (ev.type === 'fade') {
        burst(ev.x, ev.y, COLORS.orbVisited, 10, 110);
      } else if (ev.type === 'over') {
        burst(ev.x, ev.y, ev.reason === 'thorn' ? COLORS.thorn : COLORS.craft, 36, 260);
        shake = reducedMotion ? 0 : 0.35;
        finishGame(ev.reason);
      }
    }
  }

  function updateEffects(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.8 * dt;
      p.vy *= 1 - 1.8 * dt;
    }
    for (i = popups.length - 1; i >= 0; i--) {
      popups[i].life -= dt;
      popups[i].y -= 28 * dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }
    for (i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= dt;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }
    if (shake > 0) shake = Math.max(0, shake - dt);
  }

  // ----------------------------------------------------------------- update
  function update(dt) {
    var input = {
      x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
      y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0),
      launch: launchQueued,
      target: pointer.down ? { x: pointer.x, y: pointer.y } : null,
    };
    launchQueued = false;
    var events = Sim.step(sim, input, dt);
    var craft = sim.craft;
    if (!craft.orb && !sim.over) {
      trail.push({ x: craft.x, y: craft.y, life: 0.35, max: 0.35 });
      if (trail.length > 60) trail.shift();
    }
    handleEvents(events);
  }

  var IDLE_INPUT = { x: 0, y: 0, launch: false, target: null };

  // ----------------------------------------------------------------- render
  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#080c1b');
    g.addColorStop(1, '#121936');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var drift = reducedMotion ? 0 : clock;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var x = (((s.x - drift * s.speed) % W) + W) % W;
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = '#dfe7ff';
      ctx.fillRect(x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawOrb(orb, docked) {
    var lifeRatio = Math.max(0, Math.min(1, orb.life / orb.maxLife));
    var ring = orb.visited ? COLORS.orbVisited : COLORS.orbRing;

    var glow = ctx.createRadialGradient(orb.x, orb.y, orb.r * 0.2, orb.x, orb.y, orb.r * 1.7);
    glow.addColorStop(0, orb.visited ? 'rgba(77, 98, 143, 0.28)' : 'rgba(127, 212, 255, 0.3)');
    glow.addColorStop(1, 'rgba(127, 212, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * 1.7, 0, TAU);
    ctx.fill();

    ctx.fillStyle = COLORS.orb;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, TAU);
    ctx.fill();

    // Inner core shrinks as the orb destabilises.
    ctx.fillStyle = orb.visited ? 'rgba(127, 212, 255, 0.16)' : 'rgba(127, 212, 255, 0.34)';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * (0.25 + 0.3 * lifeRatio), 0, TAU);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, TAU);
    ctx.stroke();

    // Remaining stability as an arc.
    ctx.strokeStyle = orb.landed && lifeRatio < 0.3 ? COLORS.thorn : ring;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, -Math.PI / 2, -Math.PI / 2 + TAU * lifeRatio);
    ctx.stroke();

    if (docked) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.r + 14, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawSpark(s) {
    var pulse = 1 + 0.15 * Math.sin(s.phase);
    var r = 9 * pulse;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(124, 245, 196, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.spark;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.62, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.62, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawThorn(t) {
    var spikes = 8;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(reducedMotion ? 0 : t.phase * 0.8);
    ctx.fillStyle = 'rgba(255, 93, 115, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, t.r * 1.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.thorn;
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var rad = i % 2 === 0 ? t.r * 1.25 : t.r * 0.55;
      var a = (i / (spikes * 2)) * TAU;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a0d18';
    ctx.beginPath();
    ctx.arc(0, 0, t.r * 0.28, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawCraft() {
    var craft = sim.craft;
    var i;
    for (i = 0; i < trail.length; i++) {
      var tr = trail[i];
      var k = tr.life / tr.max;
      ctx.globalAlpha = 0.5 * k;
      ctx.fillStyle = COLORS.craft;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 1 + 3.5 * k, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (sim.over) return;

    if (craft.orb) {
      // Aim guide: where a hop would go right now.
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.moveTo(craft.x + Math.cos(craft.angle) * 14, craft.y + Math.sin(craft.angle) * 14);
      ctx.lineTo(craft.x + Math.cos(craft.angle) * 96, craft.y + Math.sin(craft.angle) * 96);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.translate(craft.x, craft.y);
    ctx.rotate(craft.heading);
    if (craft.thrusting) {
      ctx.fillStyle = '#ff9f5a';
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(-14 - Math.random() * 6, 0);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = COLORS.craft;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1405';
    ctx.beginPath();
    ctx.arc(3, 0, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawEffects() {
    var i;
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function fontFor(px, weight) {
    return (
      (weight || 600) +
      ' ' +
      px +
      "px 'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', system-ui, sans-serif"
    );
  }

  function drawHud() {
    // Keep HUD text at a readable on-screen size when the canvas is small.
    var main = Math.max(20, 12 / cssScale);
    var sub = Math.max(14, 9.5 / cssScale);
    var pad = Math.max(16, 7 / cssScale);
    var i;

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = fontFor(main, 700);
    ctx.fillStyle = COLORS.text;
    ctx.fillText('점수 ' + sim.score, pad, pad);
    ctx.font = fontFor(sub, 500);
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('최고 ' + Math.max(best, sim.score), pad, pad + main * 1.25);

    // Energy bar
    var barW = 260;
    var barH = Math.max(10, 5 / cssScale);
    var bx = (W - barW) / 2;
    var by = pad + 2;
    var energy = Math.max(0, Math.min(1, sim.energy));
    ctx.fillStyle = 'rgba(238, 242, 255, 0.14)';
    roundRect(bx, by, barW, barH, barH / 2);
    ctx.fill();
    if (energy > 0) {
      ctx.fillStyle = energy < 0.3 ? COLORS.thorn : COLORS.spark;
      roundRect(bx, by, Math.max(barH, barW * energy), barH, barH / 2);
      ctx.fill();
    }
    if (cssScale >= 0.6) {
      ctx.font = fontFor(13, 600);
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'center';
      ctx.fillText('에너지', W / 2, by + barH + 6);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (i = 0; i < popups.length; i++) {
      var pop = popups[i];
      ctx.globalAlpha = Math.max(0, pop.life / pop.max);
      ctx.font = fontFor(Math.max(16, 10 / cssScale), 700);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    if (mode === 'playing' && !sim.started) {
      var hint = Math.max(20, 12 / cssScale);
      ctx.font = fontFor(hint, 600);
      ctx.fillStyle = COLORS.text;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(clock * 4);
      ctx.fillText('스페이스 또는 터치로 도약!', W / 2, H - pad - hint);
      ctx.globalAlpha = 1;
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.closePath();
  }

  function render() {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    drawBackground();

    ctx.save();
    if (shake > 0) {
      var mag = shake * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    var i;
    for (i = 0; i < sim.orbs.length; i++) {
      drawOrb(sim.orbs[i], sim.orbs[i] === sim.craft.orb);
    }
    for (i = 0; i < sim.sparks.length; i++) drawSpark(sim.sparks[i]);
    for (i = 0; i < sim.thorns.length; i++) drawThorn(sim.thorns[i]);
    drawCraft();
    drawEffects();
    ctx.restore();

    if (mode !== 'menu') drawHud();
  }

  // ------------------------------------------------------------------- loop
  function frame(ts) {
    window.requestAnimationFrame(frame);
    var dt = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;

    if (mode === 'playing') {
      clock += dt;
      update(dt);
      updateEffects(dt);
    } else if (mode === 'menu') {
      clock += dt;
      Sim.step(sim, IDLE_INPUT, dt); // the craft idles around the first orb
    } else if (mode === 'over') {
      clock += dt;
      updateEffects(dt);
    }
    render();
  }

  resize();
  showOverlay('menu');
  try {
    startBtn.focus({ preventScroll: true });
  } catch (err) {
    /* focus is best-effort */
  }
  window.requestAnimationFrame(frame);
})();
