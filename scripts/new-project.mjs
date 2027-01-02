#!/usr/bin/env node
/**
 * Scaffolds a new showcase project.
 *
 *   npm run new -- <slug> --category <id> [--title "..."] [--game]
 *
 * Creates:
 *   src/content/projects/<slug>/index.md    frontmatter template + body skeleton
 *   src/content/projects/<slug>/cover.svg   placeholder cover (replace it)
 *   public/games/<slug>/index.html          only with --game: a minimal working canvas page
 *
 * No dependencies. Category ids are read from src/data/categories.ts so this
 * script never drifts from the single source of truth.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CATEGORIES_FILE = join(ROOT, 'src', 'data', 'categories.ts');
const PROJECTS_DIR = join(ROOT, 'src', 'content', 'projects');
const GAMES_DIR = join(ROOT, 'public', 'games');

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MAX_LENGTH = 60;
const GAME_CATEGORY = 'game';

const USAGE = `사용법:
  npm run new -- <slug> --category <id> [--title "제목"] [--game]

인자:
  <slug>            폴더 이름이자 주소가 됩니다. 영문 소문자, 숫자, 하이픈만 사용합니다. 예: my-cool-app
  --category <id>   카테고리 id (아래 목록 참고). --game 을 쓰면 생략할 수 있습니다.
  --title "제목"    화면에 표시할 제목. 생략하면 slug 로 채워 둡니다.
  --game            플레이 가능한 게임으로 만듭니다. public/games/<slug>/index.html 도 함께 생성합니다.
  -h, --help        이 도움말을 표시합니다.

예시:
  npm run new -- my-cool-app --category web-app --title "나의 멋진 앱"
  npm run new -- space-runner --game --title "스페이스 러너"`;

/** Prints an error in Korean and exits with a non-zero code. */
function fail(message, { showUsage = false } = {}) {
  console.error(`오류: ${message}`);
  if (showUsage) console.error(`\n${USAGE}`);
  process.exit(1);
}

/**
 * Reads { id, label } pairs out of src/data/categories.ts.
 * Relies on every entry being written as `id: '...'` followed by `label: '...'`.
 */
function readCategories() {
  let source;
  try {
    source = readFileSync(CATEGORIES_FILE, 'utf8');
  } catch {
    fail(`카테고리 파일을 읽을 수 없습니다: ${relative(ROOT, CATEGORIES_FILE)}`);
  }
  const pattern = /\bid:\s*(['"])([^'"]+)\1\s*,\s*label:\s*(['"])((?:(?!\3).)+)\3/g;
  const categories = [...source.matchAll(pattern)].map((match) => ({ id: match[2], label: match[4] }));
  if (categories.length === 0) {
    fail(`${relative(ROOT, CATEGORIES_FILE)} 에서 카테고리 id 를 찾지 못했습니다.`);
  }
  return categories;
}

function parseArgs(argv) {
  const options = { slug: undefined, category: undefined, title: undefined, game: false, help: false };
  const valueFlags = new Set(['--category', '--title']);

  for (let index = 0; index < argv.length; index += 1) {
    let arg = argv[index];
    let inlineValue;
    const equals = arg.startsWith('--') ? arg.indexOf('=') : -1;
    if (equals !== -1) {
      inlineValue = arg.slice(equals + 1);
      arg = arg.slice(0, equals);
    }

    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--game') {
      if (inlineValue !== undefined) fail('--game 에는 값을 줄 수 없습니다.', { showUsage: true });
      options.game = true;
    } else if (valueFlags.has(arg)) {
      const value = inlineValue ?? argv[(index += 1)];
      if (value === undefined || (inlineValue === undefined && value.startsWith('--'))) {
        fail(`${arg} 뒤에 값이 필요합니다.`, { showUsage: true });
      }
      options[arg.slice(2)] = value.trim();
    } else if (arg.startsWith('-')) {
      fail(`알 수 없는 옵션입니다: ${arg}`, { showUsage: true });
    } else if (options.slug === undefined) {
      options.slug = arg;
    } else {
      fail(`인자가 너무 많습니다: ${arg} (제목에 공백이 있으면 따옴표로 감싸 주세요)`, { showUsage: true });
    }
  }
  return options;
}

/** YAML double-quoted scalar (JSON string syntax is valid YAML). */
const yamlString = (value) => JSON.stringify(value);

const escapeXml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JS string literal that is safe inside an inline <script> (no literal `<`). */
const jsString = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Local calendar date as YYYY-MM-DD. */
function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function indexTemplate({ slug, title, category, categoryIds, game }) {
  const playBlock = game
    ? `# play: 플레이 가능한 게임 설정입니다. category 가 game 이면 반드시 있어야 합니다.
play:
  # public/ 아래의 경로를 / 로 시작해서 적습니다. (파일 위치: public/games/${slug}/index.html)
  src: /games/${slug}/index.html
  # 게임 화면 비율 (CSS aspect-ratio 값). 세로형 게임이면 "9 / 16" 처럼 적습니다.
  aspect: "16 / 9"
  # 조작법 안내 (한국어). 플레이어 아래에 표시됩니다.
  controls: "방향키로 이동, 스페이스 바로 점프"
  # 터치로도 플레이할 수 있으면 true 로 바꿉니다.
  touch: false`
    : `# play: 브라우저에서 바로 실행되는 HTML5 빌드가 있을 때만 사용합니다. (category 가 game 이면 필수)
# play:
#   src: /games/${slug}/index.html
#   aspect: "16 / 9"
#   controls: "방향키로 이동, 스페이스 바로 점프"
#   touch: false`;

  const body = game
    ? `## 소개

어떤 게임인지, 목표가 무엇인지 두세 문장으로 적어 주세요.

## 사용법

- 조작법과 규칙을 적어 주세요.
- 알려진 문제나 권장 브라우저가 있다면 함께 적어 주세요.

## 만든 과정

AI 도구를 어떻게 활용했는지 적어 주세요.
`
    : `## 소개

무엇을 하는 프로젝트인지, 왜 만들었는지 두세 문장으로 적어 주세요.

## 설치

\`\`\`bash
git clone https://github.com/your-name/${slug}.git
cd ${slug}
\`\`\`

## 사용법

\`\`\`bash
# 실행 방법을 적어 주세요
\`\`\`

## 만든 과정

AI 도구를 어떻게 활용했는지 적어 주세요.
`;

  return `---
# 제목 (필수)
title: ${yamlString(title)}

# 한두 문장 요약 (필수). 카드와 검색 결과 설명에 쓰입니다.
summary: "이 프로젝트를 한두 문장으로 소개해 주세요."

# 카테고리 (필수). 사용할 수 있는 값: ${categoryIds.join(', ')}
category: ${category}

# 태그 (선택). 홈 화면의 태그 필터에 쓰입니다.
tags: []

# 날짜 (필수, YYYY-MM-DD). 최신순 정렬에 쓰입니다.
date: ${today()}

# true 이면 홈 화면의 추천 영역에 노출됩니다.
featured: false

# true 이면 개발 서버(npm run dev)에서만 보이고 배포 빌드에서는 제외됩니다.
# 공개할 준비가 되면 false 로 바꾸세요.
draft: true

# 표지 이미지 (필수). 이 폴더 안의 파일을 ./ 로 시작하는 경로로 적습니다. 16:10 비율 권장 (예: 1600x1000).
cover: ./cover.svg

# 스크린샷 (선택). 이 폴더에 이미지를 넣고 아래 형식으로 나열합니다. caption 은 생략할 수 있습니다.
screenshots: []
# screenshots:
#   - src: ./screenshot-1.png
#     caption: 메인 화면
#   - src: ./screenshot-2.png

# GitHub 저장소 주소 (선택). https:// 로 시작하는 전체 주소여야 합니다.
# github: https://github.com/your-name/${slug}

# 외부에 배포된 라이브 데모 주소 (선택)
# demo: https://example.com/

# 프로젝트를 이루는 기술 (선택). 저장소에서 확인되는 핵심 기술만 6~10개 적습니다.
stack: []
# stack:
#   - TypeScript
#   - React

# 제작에 사용한 AI 도구 (선택)
aiTools: []
# aiTools:
#   - Claude Code

${playBlock}
---

${body}`;
}

function coverTemplate({ title, categoryLabel }) {
  // Shrink long titles so they stay inside the 1280px wide safe area (about one em per glyph).
  const titleSize = Math.round(Math.min(88, 1280 / Math.max(1, [...title].length)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000" role="img" aria-label="${escapeXml(title)} 표지 자리 표시 이미지" font-family="'Pretendard','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif">
  <title>${escapeXml(title)}</title>
  <rect width="1600" height="1000" fill="#14161c"/>
  <rect x="60" y="60" width="1480" height="880" rx="28" fill="none" stroke="#3a3f4d" stroke-width="4" stroke-dasharray="18 14"/>
  <rect x="120" y="120" width="${Math.max(120, [...categoryLabel].length * 34 + 56)}" height="64" rx="32" fill="#ff7a45"/>
  <text x="148" y="163" font-size="32" font-weight="700" fill="#14161c">${escapeXml(categoryLabel)}</text>
  <text x="800" y="500" font-size="${titleSize}" font-weight="800" fill="#f1f3f7" text-anchor="middle">${escapeXml(title)}</text>
  <text x="800" y="590" font-size="34" fill="#8b93a7" text-anchor="middle">표지 이미지를 교체해 주세요 (cover.svg 또는 cover.png, 16:10)</text>
</svg>
`;
}

function gameTemplate({ slug, title }) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>${escapeXml(title)}</title>
<style>
  html, body { margin: 0; height: 100%; background: #14161c; overflow: hidden; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; outline: none; }
</style>
</head>
<body>
<!--
  Placeholder game page created by scripts/new-project.mjs.
  Replace this folder's contents with your real HTML5 build:
    public/games/${slug}/index.html   <- entry point (keep this file name)
    public/games/${slug}/...          <- scripts, images, audio (relative paths only)
  The showcase loads this page in a sandboxed iframe without allow-same-origin,
  so localStorage, cookies and IndexedDB are not available. See docs/adding-games.md.
-->
<canvas id="game" tabindex="0" aria-label="${escapeXml(title)}"></canvas>
<script>
(function () {
  'use strict';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var FONT = "'Pretendard','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif";
  var SPEED = 320;
  var width = 0;
  var height = 0;
  var box = { x: 0.5, y: 0.5 };
  var keys = {};
  var pointer = null;
  var last = 0;

  function resize() {
    var ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  var MOVE_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '];

  window.addEventListener('keydown', function (event) {
    if (MOVE_KEYS.indexOf(event.key) !== -1) event.preventDefault();
    keys[event.key] = true;
  });
  window.addEventListener('keyup', function (event) {
    keys[event.key] = false;
  });
  window.addEventListener('blur', function () {
    keys = {};
  });
  canvas.addEventListener('pointerdown', function (event) {
    canvas.focus();
    pointer = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', function (event) {
    if (pointer) pointer = { x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointerup', function () {
    pointer = null;
  });
  window.addEventListener('pointercancel', function () {
    pointer = null;
  });
  window.addEventListener('resize', resize);

  function update(dt) {
    var size = Math.max(24, Math.min(width, height) * 0.08);
    var px = box.x * width;
    var py = box.y * height;
    var dx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    var dy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);

    if (pointer) {
      var tx = pointer.x - px;
      var ty = pointer.y - py;
      var distance = Math.sqrt(tx * tx + ty * ty);
      if (distance > 4) {
        dx = tx / distance;
        dy = ty / distance;
      }
    }

    px = Math.max(size / 2, Math.min(width - size / 2, px + dx * SPEED * dt));
    py = Math.max(size / 2, Math.min(height - size / 2, py + dy * SPEED * dt));
    box.x = width > 0 ? px / width : 0.5;
    box.y = height > 0 ? py / height : 0.5;
    return size;
  }

  function draw(size, time) {
    ctx.fillStyle = '#14161c';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#262a35';
    ctx.lineWidth = 1;
    var step = Math.max(32, Math.round(Math.min(width, height) / 10));
    ctx.beginPath();
    for (var gx = step; gx < width; gx += step) { ctx.moveTo(gx, 0); ctx.lineTo(gx, height); }
    for (var gy = step; gy < height; gy += step) { ctx.moveTo(0, gy); ctx.lineTo(width, gy); }
    ctx.stroke();

    var pulse = 1 + Math.sin(time / 300) * 0.06;
    var drawn = size * pulse;
    ctx.fillStyle = '#ff7a45';
    ctx.fillRect(box.x * width - drawn / 2, box.y * height - drawn / 2, drawn, drawn);

    var unit = Math.max(12, Math.min(width / 28, height / 16));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f1f3f7';
    ctx.font = '700 ' + unit * 1.5 + 'px ' + FONT;
    ctx.fillText(${jsString(title)}, width / 2, unit * 2.6);
    ctx.fillStyle = '#8b93a7';
    ctx.font = unit * 0.8 + 'px ' + FONT;
    ctx.fillText('자리 표시용 페이지입니다. 실제 게임 빌드를 아래 폴더에 넣어 주세요.', width / 2, unit * 4.1);
    ctx.fillStyle = '#ff7a45';
    ctx.font = unit * 0.8 + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('public/games/${slug}/index.html', width / 2, unit * 5.4);
    ctx.fillStyle = '#8b93a7';
    ctx.font = unit * 0.7 + 'px ' + FONT;
    ctx.fillText('방향키 또는 터치·드래그로 사각형을 움직여 입력이 전달되는지 확인할 수 있습니다.', width / 2, height - unit * 1.4);
  }

  function frame(time) {
    var dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    draw(update(dt), time);
    window.requestAnimationFrame(frame);
  }

  resize();
  canvas.focus();
  window.requestAnimationFrame(function (time) {
    last = time;
    window.requestAnimationFrame(frame);
  });
})();
</script>
</body>
</html>
`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const categories = readCategories();
  const categoryIds = categories.map((category) => category.id);
  const categoryList = categories.map((category) => `  ${category.id.padEnd(12)} ${category.label}`).join('\n');

  if (options.help) {
    console.log(`${USAGE}\n\n카테고리:\n${categoryList}`);
    return;
  }

  if (options.slug === undefined) {
    fail('slug 를 입력해 주세요.', { showUsage: true });
  }
  const slug = options.slug;
  if (!SLUG_PATTERN.test(slug) || slug.length > SLUG_MAX_LENGTH) {
    fail(
      `slug 형식이 올바르지 않습니다: "${slug}"\n` +
        `  영문 소문자, 숫자, 하이픈(-)만 쓸 수 있고 하이픈으로 시작하거나 끝날 수 없습니다. (최대 ${SLUG_MAX_LENGTH}자)\n` +
        '  예: my-cool-app',
    );
  }

  // --game without --category means the game category.
  const category = options.category ?? (options.game ? GAME_CATEGORY : undefined);
  if (category === undefined) {
    fail(`--category 를 지정해 주세요.\n\n사용할 수 있는 카테고리:\n${categoryList}`);
  }
  if (!categoryIds.includes(category)) {
    fail(`알 수 없는 카테고리입니다: "${category}"\n\n사용할 수 있는 카테고리:\n${categoryList}`);
  }
  // The schema requires `play` for the game category, so a game entry always gets a bundle.
  const game = options.game || category === GAME_CATEGORY;

  if (options.title !== undefined && options.title === '') {
    fail('--title 값이 비어 있습니다.');
  }
  const title = options.title ?? slug;
  const categoryLabel = categories.find((item) => item.id === category)?.label ?? category;

  const projectDir = join(PROJECTS_DIR, slug);
  const gameDir = join(GAMES_DIR, slug);
  const show = (path) => relative(ROOT, path);

  // Check every target before writing anything so a refusal leaves no partial output.
  if (existsSync(projectDir)) {
    fail(`이미 있는 프로젝트입니다: ${show(projectDir)}\n  덮어쓰지 않습니다. 다른 slug 를 쓰거나 기존 폴더를 먼저 정리해 주세요.`);
  }
  if (game && existsSync(gameDir)) {
    fail(`게임 폴더가 이미 있습니다: ${show(gameDir)}\n  덮어쓰지 않습니다. 다른 slug 를 쓰거나 기존 폴더를 먼저 정리해 주세요.`);
  }

  const files = [
    [join(projectDir, 'index.md'), indexTemplate({ slug, title, category, categoryIds, game })],
    [join(projectDir, 'cover.svg'), coverTemplate({ title, categoryLabel })],
  ];
  if (game) {
    files.push([join(gameDir, 'index.html'), gameTemplate({ slug, title })]);
  }

  for (const [path, content] of files) {
    mkdirSync(dirname(path), { recursive: true });
    // 'wx' fails instead of overwriting if the file appeared in the meantime.
    writeFileSync(path, content, { encoding: 'utf8', flag: 'wx' });
  }

  const created = files.map(([path]) => `  ${show(path)}`).join('\n');
  const steps = game
    ? [
        `public/games/${slug}/ 폴더의 자리 표시용 index.html 을 실제 HTML5 빌드로 교체합니다. (진입 파일 이름은 index.html, 모든 경로는 상대 경로)`,
        `${show(join(projectDir, 'index.md'))} 에서 summary, tags, play.aspect, play.controls 를 채웁니다.`,
        'cover.svg 를 게임 화면 이미지로 교체합니다. (cover.png 로 바꾸면 cover 값도 함께 수정)',
        'npm run dev 로 상세 페이지에서 "플레이 시작"을 눌러 동작을 확인합니다.',
        `공개할 준비가 되면 draft: false 로 바꿉니다. (draft: true 는 상세 페이지와 목록에서만 빼 줍니다. public/games/${slug}/ 의 파일은 draft 와 상관없이 항상 배포되니, 공개하면 안 되는 빌드는 커밋하지 마세요)`,
      ]
    : [
        `${show(join(projectDir, 'index.md'))} 에서 summary, tags, stack, github, aiTools 를 채우고 본문(소개·설치·사용법)을 작성합니다.`,
        'cover.svg 를 실제 화면 이미지로 교체합니다. (cover.png 로 바꾸면 cover 값도 함께 수정)',
        '스크린샷 파일을 같은 폴더에 넣고 screenshots 항목에 나열합니다.',
        'npm run dev 로 화면을 확인합니다.',
        '공개할 준비가 되면 draft: false 로 바꿉니다. (draft: true 인 동안에는 배포 빌드에서 제외됩니다)',
      ];

  console.log(
    `"${title}" 프로젝트를 만들었습니다. (카테고리: ${categoryLabel})\n\n` +
      `생성된 파일:\n${created}\n\n` +
      `다음 단계:\n${steps.map((step, index) => `  ${index + 1}. ${step}`).join('\n')}\n\n` +
      `주소: /projects/${slug}/\n` +
      `자세한 작성 방법: ${game ? 'docs/adding-games.md' : 'docs/writing-guide.md'}`,
  );
}

main();
