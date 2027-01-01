/*
 * Star Hopper - pure simulation (no DOM access).
 * Loaded as a classic script in the browser (global `StarHopperSim`)
 * and as a CommonJS module in Node for logic tests.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.StarHopperSim = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var W = 960;
  var H = 540;

  var CRAFT_R = 9; // collision radius of the craft
  var CRAFT_GAP = 14; // distance between an orb surface and the docked craft
  var ROT_SPEED = 2.5; // rad/s while docked
  var LAUNCH_SPEED = 310; // px/s
  var THRUST = 300; // px/s^2 steering in flight
  var MAX_SPEED = 430; // px/s
  var FLIGHT_TIME = 4; // seconds of flight on a full energy bar
  var SPARK_R = 20;
  var SPARK_ENERGY = 0.25;
  var SPARK_SCORE = 5;
  var RAMP_SECONDS = 90; // time until difficulty reaches its maximum
  var RELAND_LOCK = 0.4; // seconds during which the launch orb is ignored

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

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function difficulty(state) {
    return clamp(state.time / RAMP_SECONDS, 0, 1);
  }

  function scrollSpeed(state) {
    return 46 + 84 * difficulty(state);
  }

  function orbLife(state) {
    return 7 - 3.5 * difficulty(state);
  }

  function spawnNext(state) {
    var rng = state.rng;
    var d = difficulty(state);
    var prevX = state.spawnX;
    var prevY = state.spawnY;
    var x = prevX + 190 + rng() * (60 + 50 * d);
    var y = clamp(prevY + (rng() * 2 - 1) * 150, 90, H - 90);
    var life = orbLife(state);
    var orb = {
      id: state.nextId++,
      x: x,
      baseY: y,
      y: y,
      r: 40 - rng() * 6 - rng() * 12 * d,
      phase: rng() * Math.PI * 2,
      bobAmp: rng() * (8 + 26 * d),
      bobSpeed: 0.8 + rng() * 1.2,
      visited: false,
      landed: false,
      life: life,
      maxLife: life,
    };
    state.orbs.push(orb);

    var midX = (prevX + x) / 2;
    var midY = (prevY + y) / 2;
    // Unit normal of the segment between the two orbs.
    var segX = x - prevX;
    var segY = y - prevY;
    var segLen = Math.sqrt(segX * segX + segY * segY) || 1;
    var nx = -segY / segLen;
    var ny = segX / segLen;

    if (rng() < 0.75) {
      var off = (rng() * 2 - 1) * 30;
      state.sparks.push({
        id: state.nextId++,
        x: midX + nx * off,
        y: clamp(midY + ny * off, 24, H - 24),
        phase: rng() * Math.PI * 2,
      });
    }

    var thornChance = state.time < 6 ? 0 : 0.15 + 0.5 * d;
    if (rng() < thornChance) {
      var side = rng() < 0.5 ? -1 : 1;
      state.thorns.push({
        id: state.nextId++,
        x: midX,
        baseY: clamp(midY + side * (70 + rng() * 40), 30, H - 30),
        y: midY,
        r: 14,
        phase: rng() * Math.PI * 2,
        amp: 20 + rng() * 40 * d,
        speed: 1 + rng() * 1.5,
      });
    }

    state.spawnX = x;
    state.spawnY = y;
  }

  function fillOrbs(state) {
    var guard = 0;
    while (state.spawnX < W + 160 && guard < 64) {
      spawnNext(state);
      guard++;
    }
  }

  function createState(seed) {
    var state = {
      rng: mulberry32(seed === undefined ? 1 : seed),
      time: 0,
      started: false,
      over: false,
      reason: null,
      score: 0,
      hops: 0,
      sparksCollected: 0,
      streak: 0,
      energy: 1,
      nextId: 1,
      orbs: [],
      sparks: [],
      thorns: [],
      spawnX: 230,
      spawnY: 290,
      craft: null,
    };
    var first = {
      id: state.nextId++,
      x: 230,
      baseY: 290,
      y: 290,
      r: 42,
      phase: 0,
      bobAmp: 0,
      bobSpeed: 1,
      visited: true,
      landed: false,
      life: 7,
      maxLife: 7,
    };
    state.orbs.push(first);
    state.craft = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      dir: 1,
      heading: -Math.PI / 2,
      orb: first,
      thrusting: false,
      ignoreOrbId: 0,
      ignoreTime: 0,
    };
    placeDocked(state.craft);
    fillOrbs(state);
    return state;
  }

  function placeDocked(craft) {
    var orb = craft.orb;
    var dist = orb.r + CRAFT_GAP;
    craft.x = orb.x + Math.cos(craft.angle) * dist;
    craft.y = orb.y + Math.sin(craft.angle) * dist;
    craft.heading = craft.angle;
  }

  function launch(state, events, forced) {
    var craft = state.craft;
    var orb = craft.orb;
    craft.vx = Math.cos(craft.angle) * LAUNCH_SPEED;
    craft.vy = Math.sin(craft.angle) * LAUNCH_SPEED;
    craft.ignoreOrbId = orb.id;
    craft.ignoreTime = RELAND_LOCK;
    craft.orb = null;
    if (!state.started) {
      state.started = true;
      orb.landed = true;
    }
    events.push({ type: forced ? 'collapse' : 'launch', x: craft.x, y: craft.y });
  }

  function endGame(state, events, reason) {
    state.over = true;
    state.reason = reason;
    events.push({ type: 'over', x: state.craft.x, y: state.craft.y, reason: reason });
  }

  /**
   * Advance the simulation.
   * input: { x: -1..1, y: -1..1, launch: boolean, target: {x, y} | null }
   * Returns a list of events: { type, x, y } for the renderer.
   */
  function step(state, input, dt) {
    var events = [];
    if (state.over || !(dt > 0)) return events;
    var craft = state.craft;
    var i;

    if (craft.orb) {
      if (input.x < 0) craft.dir = -1;
      else if (input.x > 0) craft.dir = 1;
      craft.angle += craft.dir * ROT_SPEED * dt;
      if (craft.angle > Math.PI) craft.angle -= Math.PI * 2;
      else if (craft.angle < -Math.PI) craft.angle += Math.PI * 2;
      placeDocked(craft);
      if (input.launch) launch(state, events, false);
    }

    if (!state.started) return events;

    state.time += dt;
    var scroll = scrollSpeed(state) * dt;

    for (i = 0; i < state.orbs.length; i++) {
      var o = state.orbs[i];
      o.x -= scroll;
      o.phase += o.bobSpeed * dt;
      o.y = o.baseY + Math.sin(o.phase) * o.bobAmp;
      if (o.landed) o.life -= dt;
    }
    for (i = 0; i < state.sparks.length; i++) {
      state.sparks[i].x -= scroll;
      state.sparks[i].phase += 3 * dt;
    }
    for (i = 0; i < state.thorns.length; i++) {
      var th = state.thorns[i];
      th.x -= scroll;
      th.phase += th.speed * dt;
      th.y = th.baseY + Math.sin(th.phase) * th.amp;
    }
    state.spawnX -= scroll;

    if (craft.orb) {
      placeDocked(craft);
      craft.thrusting = false;
      if (craft.orb.life <= 0) {
        launch(state, events, true);
      } else if (craft.x < -12) {
        endGame(state, events, 'lost');
        return events;
      }
    } else {
      var ax = 0;
      var ay = 0;
      if (input.target) {
        var tx = input.target.x - craft.x;
        var ty = input.target.y - craft.y;
        var tl = Math.sqrt(tx * tx + ty * ty);
        if (tl > 8) {
          ax = tx / tl;
          ay = ty / tl;
        }
      } else if (input.x !== 0 || input.y !== 0) {
        var il = Math.sqrt(input.x * input.x + input.y * input.y);
        ax = input.x / il;
        ay = input.y / il;
      }
      craft.thrusting = ax !== 0 || ay !== 0;
      craft.vx += ax * THRUST * dt;
      craft.vy += ay * THRUST * dt;
      var sp = Math.sqrt(craft.vx * craft.vx + craft.vy * craft.vy);
      if (sp > MAX_SPEED) {
        craft.vx = (craft.vx / sp) * MAX_SPEED;
        craft.vy = (craft.vy / sp) * MAX_SPEED;
      }
      craft.x += craft.vx * dt;
      craft.y += craft.vy * dt;
      if (sp > 1) craft.heading = Math.atan2(craft.vy, craft.vx);
      if (craft.ignoreTime > 0) craft.ignoreTime -= dt;

      state.energy -= dt / FLIGHT_TIME;

      for (i = 0; i < state.orbs.length; i++) {
        var orb = state.orbs[i];
        if (orb.life <= 0) continue;
        if (orb.id === craft.ignoreOrbId && craft.ignoreTime > 0) continue;
        var dx = craft.x - orb.x;
        var dy = craft.y - orb.y;
        var reach = orb.r + CRAFT_R;
        if (dx * dx + dy * dy <= reach * reach) {
          craft.orb = orb;
          craft.angle = Math.atan2(dy, dx);
          craft.vx = 0;
          craft.vy = 0;
          craft.thrusting = false;
          orb.landed = true;
          if (!orb.visited) {
            orb.visited = true;
            state.streak += 1;
            state.hops += 1;
            var gained = 10 + 2 * Math.min(state.streak - 1, 10);
            state.score += gained;
            state.energy = 1;
            events.push({ type: 'land', x: craft.x, y: craft.y, gained: gained });
          } else {
            state.streak = 0;
            events.push({ type: 'reland', x: craft.x, y: craft.y, gained: 0 });
          }
          placeDocked(craft);
          break;
        }
      }

      if (!craft.orb) {
        if (craft.x < -20 || craft.x > W + 20 || craft.y < -20 || craft.y > H + 20) {
          endGame(state, events, 'lost');
          return events;
        }
        if (state.energy <= 0) {
          state.energy = 0;
          endGame(state, events, 'energy');
          return events;
        }
      }
    }

    // Pickups and hazards apply both docked and in flight.
    for (i = state.sparks.length - 1; i >= 0; i--) {
      var s = state.sparks[i];
      var sdx = craft.x - s.x;
      var sdy = craft.y - s.y;
      if (sdx * sdx + sdy * sdy <= SPARK_R * SPARK_R) {
        state.sparks.splice(i, 1);
        state.sparksCollected += 1;
        state.score += SPARK_SCORE;
        state.energy = Math.min(1, state.energy + SPARK_ENERGY);
        events.push({ type: 'spark', x: s.x, y: s.y, gained: SPARK_SCORE });
      } else if (s.x < -40) {
        state.sparks.splice(i, 1);
      }
    }
    for (i = state.thorns.length - 1; i >= 0; i--) {
      var t = state.thorns[i];
      var tdx = craft.x - t.x;
      var tdy = craft.y - t.y;
      var hit = t.r + CRAFT_R - 3;
      if (tdx * tdx + tdy * tdy <= hit * hit) {
        endGame(state, events, 'thorn');
        return events;
      }
      if (t.x < -40) state.thorns.splice(i, 1);
    }
    for (i = state.orbs.length - 1; i >= 0; i--) {
      var ob = state.orbs[i];
      if (ob === craft.orb) continue;
      if (ob.life <= 0) {
        events.push({ type: 'fade', x: ob.x, y: ob.y, r: ob.r });
        state.orbs.splice(i, 1);
      } else if (ob.x < -90) {
        state.orbs.splice(i, 1);
      }
    }

    fillOrbs(state);
    return events;
  }

  return {
    W: W,
    H: H,
    CRAFT_R: CRAFT_R,
    LAUNCH_SPEED: LAUNCH_SPEED,
    FLIGHT_TIME: FLIGHT_TIME,
    createState: createState,
    step: step,
    difficulty: difficulty,
    scrollSpeed: scrollSpeed,
    mulberry32: mulberry32,
  };
});
