/**
 * Game player: loads a static HTML5 game into a sandboxed iframe on demand.
 *
 * The iframe is sandboxed WITHOUT allow-same-origin, so the game runs in an opaque
 * origin and this script never reaches into it. Everything here works from the outside:
 * focus hand-off, parent scroll prevention, restart (fresh iframe) and fullscreen.
 * The iframe's `allow` list includes "fullscreen" so a game's own fullscreen button
 * works too; that grants no access to this page.
 *
 * DOM contract inside [data-game-player] (data-src, data-title):
 *   [data-player-shell]       element that goes fullscreen (stage + toolbar)
 *   [data-player-stage]       box with the game aspect ratio
 *   [data-player-frame-host]  where the iframe is inserted
 *   [data-player-start]       "start" overlay button
 *   [data-player-restart]     restart button
 *   [data-player-fullscreen]  fullscreen toggle (aria-pressed)
 *   [data-player-status]      live status text
 */

const SANDBOX = 'allow-scripts allow-pointer-lock';

const SCROLL_KEYS: ReadonlySet<string> = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  ' ',
  'Spacebar',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

const SCROLL_LOCK_CLASS = 'is-scroll-locked';
const EXPANDED_CLASS = 'is-expanded';

type PlayerState = 'idle' | 'loading' | 'playing';

interface FullscreenCapableElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface FullscreenCapableDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

const STATUS_TEXT = {
  idle: '대기 중',
  loading: '불러오는 중…',
  active: '플레이 중',
  inactive: '게임 화면을 클릭하면 조작할 수 있습니다',
} as const;

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.matches('input, textarea, select');
}

function isActivatable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.closest('a[href], button, summary, [role="button"]') !== null;
}

function initGamePlayer(root: HTMLElement): void {
  const src = root.dataset.src;
  const shell = root.querySelector<FullscreenCapableElement>('[data-player-shell]');
  const frameHost = root.querySelector<HTMLElement>('[data-player-frame-host]');
  const startButton = root.querySelector<HTMLButtonElement>('[data-player-start]');
  const restartButton = root.querySelector<HTMLButtonElement>('[data-player-restart]');
  const fullscreenButton = root.querySelector<HTMLButtonElement>('[data-player-fullscreen]');
  const statusEl = root.querySelector<HTMLElement>('[data-player-status]');
  if (!src || !shell || !frameHost || !startButton) return;

  // Re-bound as non-nullable so the nested functions below keep the narrowed types.
  const shellEl: FullscreenCapableElement = shell;
  const hostEl: HTMLElement = frameHost;
  const gameSrc: string = src;

  const doc: FullscreenCapableDocument = document;
  const frameTitle = root.dataset.title ?? '게임';

  let frame: HTMLIFrameElement | null = null;
  let state: PlayerState = 'idle';
  let active = false;

  function renderStatus(): void {
    root.dataset.state = state;
    root.toggleAttribute('data-active', active);
    if (!statusEl) return;
    if (state === 'playing') {
      statusEl.textContent = active ? STATUS_TEXT.active : STATUS_TEXT.inactive;
    } else {
      statusEl.textContent = STATUS_TEXT[state];
    }
  }

  function setActive(value: boolean): void {
    const next = value && state !== 'idle';
    if (next === active) return;
    active = next;
    renderStatus();
  }

  function focusFrame(): void {
    if (!frame) return;
    // Focusing the <iframe> element moves keyboard input into the game document,
    // but only when the element is not already the active element. If it was
    // focused before its document loaded, the game never received focus, so
    // release it first and then focus again.
    if (document.activeElement === frame) frame.blur();
    frame.focus({ preventScroll: true });
    try {
      // Allowed across origins; covers browsers where element focus is not enough.
      frame.contentWindow?.focus();
    } catch {
      // Element focus above is the fallback.
    }
  }

  function mountFrame(): void {
    frame?.remove();
    const next = document.createElement('iframe');
    next.className = 'player__frame';
    next.title = frameTitle;
    // The sandbox must be in place before the document starts loading.
    next.setAttribute('sandbox', SANDBOX);
    // "fullscreen" lets a game's own fullscreen button work. The sandbox still
    // withholds allow-same-origin, so the game stays in an opaque origin.
    next.setAttribute('allow', 'autoplay; gamepad; fullscreen');
    next.setAttribute('referrerpolicy', 'no-referrer');
    next.addEventListener('load', () => {
      if (frame !== next) return;
      state = 'playing';
      renderStatus();
      if (active) focusFrame();
    });
    next.src = gameSrc;
    frame = next;
    state = 'loading';
    hostEl.append(next);
    renderStatus();
  }

  function start(): void {
    active = true;
    mountFrame();
    if (restartButton) restartButton.disabled = false;
    focusFrame();
  }

  // ----- Fullscreen -----

  function nativeFullscreenElement(): Element | null {
    return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  }

  function isExpanded(): boolean {
    return nativeFullscreenElement() === shellEl || shellEl.classList.contains(EXPANDED_CLASS);
  }

  function renderFullscreen(): void {
    const expanded = isExpanded();
    root.toggleAttribute('data-fullscreen', expanded);
    if (!fullscreenButton) return;
    fullscreenButton.setAttribute('aria-pressed', String(expanded));
    const label = expanded ? '전체 화면 종료' : '전체 화면';
    fullscreenButton.setAttribute('aria-label', label);
    fullscreenButton.title = label;
  }

  /** Fallback when the Fullscreen API is missing (e.g. iPhone Safari): fill the viewport. */
  function setPseudoFullscreen(on: boolean): void {
    shellEl.classList.toggle(EXPANDED_CLASS, on);
    document.documentElement.classList.toggle(SCROLL_LOCK_CLASS, on);
    renderFullscreen();
  }

  async function enterFullscreen(): Promise<void> {
    const request =
      typeof shellEl.requestFullscreen === 'function'
        ? () => shellEl.requestFullscreen()
        : typeof shellEl.webkitRequestFullscreen === 'function'
          ? () => shellEl.webkitRequestFullscreen?.()
          : null;
    if (!request) {
      setPseudoFullscreen(true);
      return;
    }
    try {
      await request();
    } catch {
      // Blocked by the browser or an embedding policy: fall back to filling the viewport.
      setPseudoFullscreen(true);
    }
  }

  async function exitFullscreen(): Promise<void> {
    if (shellEl.classList.contains(EXPANDED_CLASS)) {
      setPseudoFullscreen(false);
      return;
    }
    try {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else await doc.webkitExitFullscreen?.();
    } catch {
      // Already left fullscreen; the change event keeps the UI in sync.
    }
  }

  async function toggleFullscreen(): Promise<void> {
    if (isExpanded()) await exitFullscreen();
    else await enterFullscreen();
    renderFullscreen();
    if (state !== 'idle') {
      setActive(true);
      focusFrame();
    }
  }

  // ----- Events -----

  startButton.addEventListener('click', start);

  restartButton?.addEventListener('click', () => {
    if (state === 'idle') return;
    active = true;
    mountFrame();
    focusFrame();
  });

  fullscreenButton?.addEventListener('click', () => {
    void toggleFullscreen();
  });

  // A click on a non-interactive part of the player (status text, empty toolbar
  // area) lands on the shell, which is focusable so focus stays inside the
  // player. Hand the keyboard straight back to the game.
  shellEl.addEventListener('click', (event) => {
    if (state === 'idle' || isActivatable(event.target)) return;
    setActive(true);
    focusFrame();
  });

  // A game may have its own fullscreen button (the iframe allows "fullscreen").
  // Used while the player is already fullscreen, it would stack the iframe on top
  // of the shell and hide the toolbar, so that extra level is left again at once.
  let shellWasFullscreen = false;

  for (const eventName of ['fullscreenchange', 'webkitfullscreenchange']) {
    document.addEventListener(eventName, () => {
      const current = nativeFullscreenElement();
      if (frame && current === frame && shellWasFullscreen) {
        void exitFullscreen();
        return;
      }
      shellWasFullscreen = current === shellEl;
      renderFullscreen();
      if (active) focusFrame();
    });
  }

  // The player is "active" while the user interacts with it and until they
  // click or move focus somewhere else on the page.
  document.addEventListener('pointerdown', (event) => {
    setActive(event.target instanceof Node && root.contains(event.target));
  });

  document.addEventListener('focusin', (event) => {
    setActive(event.target instanceof Node && root.contains(event.target));
  });

  // Clicking inside the iframe is invisible to this document, but it blurs the
  // window while the iframe becomes the active element.
  window.addEventListener('blur', () => {
    window.setTimeout(() => {
      if (frame && document.activeElement === frame) setActive(true);
    }, 0);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && shellEl.classList.contains(EXPANDED_CLASS)) {
      event.preventDefault();
      setPseudoFullscreen(false);
      return;
    }
    if (!active || !SCROLL_KEYS.has(event.key)) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (isTextEntry(event.target)) return;

    const isSpace = event.key === ' ' || event.key === 'Spacebar';
    // Space must still activate a focused button or link (restart, fullscreen).
    if (isSpace && isActivatable(event.target)) return;

    // Keep arrow keys and space from scrolling the page while playing,
    // and hand the keyboard back to the game if focus slipped out of it.
    event.preventDefault();
    if (!isActivatable(event.target)) focusFrame();
  });

  renderStatus();
  renderFullscreen();
  root.dataset.playerReady = 'true';
}

export function initGamePlayers(): void {
  for (const root of document.querySelectorAll<HTMLElement>('[data-game-player]')) {
    if (root.dataset.playerReady !== 'true') initGamePlayer(root);
  }
}
