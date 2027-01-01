import type { IconName } from '../lib/icons';

/**
 * Single source of truth for project categories.
 * Adding a category = adding one entry to this array.
 * `icon` is the name of an inline SVG in src/lib/icons.ts (render with <Icon name={...} />).
 */
export const CATEGORIES = [
  {
    id: 'game',
    label: '게임',
    description: '브라우저에서 바로 플레이할 수 있는 게임',
    icon: 'gamepad',
  },
  {
    id: 'web-app',
    label: '웹 앱',
    description: '브라우저에서 동작하는 서비스와 도구',
    icon: 'window',
  },
  {
    id: 'agent',
    label: 'AI 에이전트',
    description: '스스로 계획하고 도구를 사용하는 에이전트와 워크플로',
    icon: 'bot',
  },
  {
    id: 'automation',
    label: '자동화',
    description: '반복 작업을 대신 처리하는 스크립트와 봇',
    icon: 'workflow',
  },
  {
    id: 'cli-tool',
    label: 'CLI·개발 도구',
    description: '터미널 도구, 라이브러리, 개발 생산성 도구',
    icon: 'terminal',
  },
  {
    id: 'data-ml',
    label: '데이터·ML',
    description: '데이터 분석, 시각화, 머신러닝 실험',
    icon: 'chart',
  },
  {
    id: 'creative',
    label: '크리에이티브',
    description: '그림, 음악, 글 등 창작 실험',
    icon: 'palette',
  },
  {
    id: 'infra',
    label: '인프라·클라우드',
    description: '쿠버네티스, 클라우드, 서버 운영에 쓰는 드라이버와 도구',
    icon: 'server',
  },
  {
    id: 'etc',
    label: '기타',
    description: '어느 분류에도 속하지 않는 프로젝트',
    icon: 'box',
  },
] as const satisfies readonly {
  id: string;
  label: string;
  description: string;
  icon: IconName;
}[];

export type Category = (typeof CATEGORIES)[number];

export type CategoryId = Category['id'];

type IdsOf<T extends readonly { id: string }[]> = { readonly [K in keyof T]: T[K]['id'] };

type CategoryIdTuple = IdsOf<typeof CATEGORIES>;

/** Tuple of all category ids, in display order. Usable with `z.enum(CATEGORY_IDS)`. */
export const CATEGORY_IDS = CATEGORIES.map((category) => category.id) as unknown as CategoryIdTuple;

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && CATEGORIES.some((category) => category.id === value);
}

/** Looks up a category by id. Throws on an unknown id (ids are schema-validated upstream). */
export function getCategory(id: CategoryId): Category {
  const category = CATEGORIES.find((item) => item.id === id);
  if (!category) {
    throw new Error(`Unknown category id: ${String(id)}`);
  }
  return category;
}
