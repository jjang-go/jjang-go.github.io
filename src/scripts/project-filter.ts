/**
 * Client-side filtering of the home page project grid by category, tag and text.
 * The state lives in the URL query (?category=&tag=&q=) so a filtered view can be shared.
 *
 * DOM contract (all inside or referenced from [data-filter-root]):
 *   [data-filter-search]            text input
 *   [data-filter-category="<id>"]   category chip ("" = all)
 *   [data-filter-tag="<tag>"]       tag chip (also matched document-wide, e.g. on cards)
 *   [data-filter-tags-toggle]       optional "show more tags" button
 *   [data-filter-tag-extra]         tag list items collapsed by default
 *   [data-project-card]             list item with data-category, data-tags (JSON), data-search
 *   [data-filter-grid]              the list element
 *   [data-filter-count]             live region with the result count
 *   [data-filter-empty]             empty state
 *   [data-filter-reset]             buttons that clear every filter
 */
import { FILTER_PARAMS, normalizeSearchText } from './filter-url';

interface FilterState {
  category: string;
  tag: string;
  query: string;
}

interface CardRecord {
  element: HTMLElement;
  category: string;
  tags: readonly string[];
  search: string;
}

function parseTags(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function isPlainClick(event: MouseEvent): boolean {
  return (
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
  );
}

export function initProjectFilter(root: HTMLElement): void {
  const searchInput = root.querySelector<HTMLInputElement>('[data-filter-search]');
  const grid = root.querySelector<HTMLElement>('[data-filter-grid]');
  const countEl = root.querySelector<HTMLElement>('[data-filter-count]');
  const emptyEl = root.querySelector<HTMLElement>('[data-filter-empty]');
  const tagsToggle = root.querySelector<HTMLButtonElement>('[data-filter-tags-toggle]');
  const categoryChips = [...root.querySelectorAll<HTMLElement>('[data-filter-category]')];
  const resetButtons = [...root.querySelectorAll<HTMLElement>('[data-filter-reset]')];

  const cards: CardRecord[] = [...root.querySelectorAll<HTMLElement>('[data-project-card]')].map(
    (element) => ({
      element,
      category: element.dataset.category ?? '',
      tags: parseTags(element.dataset.tags),
      search: element.dataset.search ?? '',
    }),
  );

  const knownCategories = new Set(
    categoryChips.map((chip) => chip.dataset.filterCategory ?? '').filter((id) => id !== ''),
  );

  const state: FilterState = { category: '', tag: '', query: '' };

  function readUrl(): void {
    const params = new URLSearchParams(window.location.search);
    const category = params.get(FILTER_PARAMS.category) ?? '';
    state.category = knownCategories.has(category) ? category : '';
    state.tag = (params.get(FILTER_PARAMS.tag) ?? '').trim();
    state.query = params.get(FILTER_PARAMS.query) ?? '';
  }

  function writeUrl(): void {
    const params = new URLSearchParams(window.location.search);
    const entries: [string, string][] = [
      [FILTER_PARAMS.category, state.category],
      [FILTER_PARAMS.tag, state.tag],
      [FILTER_PARAMS.query, state.query.trim()],
    ];
    for (const [key, value] of entries) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    // location.pathname already contains the base path, so this works under a sub-path.
    const next = window.location.pathname + (query ? `?${query}` : '') + window.location.hash;
    const current = window.location.pathname + window.location.search + window.location.hash;
    if (next !== current) window.history.replaceState(window.history.state, '', next);
  }

  function setTagsExpanded(expanded: boolean): void {
    if (!tagsToggle) return;
    for (const item of root.querySelectorAll<HTMLElement>('[data-filter-tag-extra]')) {
      item.hidden = !expanded;
    }
    tagsToggle.setAttribute('aria-expanded', String(expanded));
    const label = tagsToggle.querySelector<HTMLElement>('[data-filter-tags-toggle-label]');
    if (label) {
      label.textContent = expanded
        ? (tagsToggle.dataset.labelLess ?? '')
        : (tagsToggle.dataset.labelMore ?? '');
    }
  }

  function render(): void {
    const tokens = normalizeSearchText(state.query).split(' ').filter(Boolean);
    let visible = 0;

    for (const card of cards) {
      const match =
        (state.category === '' || card.category === state.category) &&
        (state.tag === '' || card.tags.includes(state.tag)) &&
        tokens.every((token) => card.search.includes(token));
      card.element.hidden = !match;
      if (match) visible += 1;
    }

    for (const chip of categoryChips) {
      if ((chip.dataset.filterCategory ?? '') === state.category) {
        chip.setAttribute('aria-current', 'true');
      } else {
        chip.removeAttribute('aria-current');
      }
    }

    let activeTagIsCollapsed = false;
    for (const chip of root.querySelectorAll<HTMLElement>('button[data-filter-tag]')) {
      const active = chip.dataset.filterTag === state.tag;
      chip.setAttribute('aria-pressed', String(active));
      if (active && chip.closest('[data-filter-tag-extra]')) activeTagIsCollapsed = true;
    }
    if (activeTagIsCollapsed) setTagsExpanded(true);

    if (searchInput && searchInput.value !== state.query) searchInput.value = state.query;

    const filtered = state.category !== '' || state.tag !== '' || tokens.length > 0;
    if (countEl) {
      countEl.textContent = filtered
        ? `전체 ${cards.length}개 중 ${visible}개 표시`
        : `프로젝트 ${cards.length}개`;
    }
    if (grid) grid.hidden = visible === 0;
    if (emptyEl) emptyEl.hidden = visible !== 0;
    for (const button of resetButtons) {
      // The reset button inside the empty state is always available while it is shown.
      if (!button.closest('[data-filter-empty]')) button.hidden = !filtered;
    }
  }

  function update(patch: Partial<FilterState>): void {
    Object.assign(state, patch);
    writeUrl();
    render();
  }

  function scrollToResults(): void {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  searchInput?.addEventListener('input', () => update({ query: searchInput.value }));

  // Enter in the search field must not submit or reload anything.
  searchInput?.closest('form')?.addEventListener('submit', (event) => event.preventDefault());

  tagsToggle?.addEventListener('click', () => {
    setTagsExpanded(tagsToggle.getAttribute('aria-expanded') !== 'true');
  });

  for (const button of resetButtons) {
    button.addEventListener('click', () => {
      update({ category: '', tag: '', query: '' });
      searchInput?.focus();
    });
  }

  // Category chips are real links to the category pages; on this page they filter in place.
  for (const chip of categoryChips) {
    chip.addEventListener('click', (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      update({ category: chip.dataset.filterCategory ?? '' });
    });
  }

  // Tag chips: buttons in the filter bar and links on any card of this page.
  document.addEventListener('click', (event) => {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return;
    const chip = event.target.closest<HTMLElement>('[data-filter-tag]');
    const tag = chip?.dataset.filterTag;
    if (!chip || !tag) return;
    event.preventDefault();
    const isToggle = chip instanceof HTMLButtonElement;
    update({ tag: isToggle && state.tag === tag ? '' : tag });
    if (!root.contains(chip)) scrollToResults();
  });

  window.addEventListener('popstate', () => {
    readUrl();
    render();
  });

  readUrl();
  render();
  root.dataset.filterReady = 'true';
}

export function initProjectFilters(): void {
  for (const root of document.querySelectorAll<HTMLElement>('[data-filter-root]')) {
    if (root.dataset.filterReady !== 'true') initProjectFilter(root);
  }
}
