/**
 * Screenshot lightbox built on <dialog>. showModal() provides the focus trap,
 * Esc-to-close and an inert page behind it; this script adds arrow-key navigation.
 *
 * DOM contract inside [data-gallery]:
 *   [data-gallery-item]  thumbnail button with data-full, data-width, data-height,
 *                        data-alt and optional data-caption
 *   [data-lightbox]      the <dialog>
 *   [data-lightbox-image], [data-lightbox-caption], [data-lightbox-counter]
 *   [data-lightbox-prev], [data-lightbox-next], [data-lightbox-close]
 */

const SCROLL_LOCK_CLASS = 'is-scroll-locked';

function initGallery(root: HTMLElement): void {
  const items = [...root.querySelectorAll<HTMLButtonElement>('[data-gallery-item]')];
  const dialog = root.querySelector<HTMLDialogElement>('[data-lightbox]');
  const image = root.querySelector<HTMLImageElement>('[data-lightbox-image]');
  const caption = root.querySelector<HTMLElement>('[data-lightbox-caption]');
  const counter = root.querySelector<HTMLElement>('[data-lightbox-counter]');
  const prevButton = root.querySelector<HTMLButtonElement>('[data-lightbox-prev]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-lightbox-next]');
  const closeButton = root.querySelector<HTMLButtonElement>('[data-lightbox-close]');
  if (!dialog || !image || items.length === 0) return;
  // Very old browsers without <dialog>: thumbnails stay as plain images.
  if (typeof dialog.showModal !== 'function') return;

  let index = 0;

  function show(nextIndex: number): void {
    const count = items.length;
    index = ((nextIndex % count) + count) % count;
    const item = items[index];
    if (!item) return;

    const width = Number(item.dataset.width);
    const height = Number(item.dataset.height);
    if (width > 0 && height > 0) {
      image!.width = width;
      image!.height = height;
    }
    image!.alt = item.dataset.alt ?? '';
    image!.src = item.dataset.full ?? '';

    const text = item.dataset.caption ?? '';
    if (caption) {
      caption.textContent = text;
      caption.hidden = text === '';
    }
    if (counter) counter.textContent = `${index + 1} / ${count}`;
  }

  function open(startIndex: number): void {
    show(startIndex);
    document.documentElement.classList.add(SCROLL_LOCK_CLASS);
    dialog!.showModal();
  }

  items.forEach((item, itemIndex) => {
    item.addEventListener('click', () => open(itemIndex));
  });

  const single = items.length < 2;
  if (prevButton) prevButton.hidden = single;
  if (nextButton) nextButton.hidden = single;

  prevButton?.addEventListener('click', () => show(index - 1));
  nextButton?.addEventListener('click', () => show(index + 1));
  closeButton?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        show(index - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        show(index + 1);
        break;
      case 'Home':
        event.preventDefault();
        show(0);
        break;
      case 'End':
        event.preventDefault();
        show(items.length - 1);
        break;
    }
  });

  // A click on the backdrop area (anything that is not the image or a control) closes.
  dialog.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest('[data-lightbox-keep]')) dialog.close();
  });

  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove(SCROLL_LOCK_CLASS);
    image.removeAttribute('src');
    // Return focus to the thumbnail of the image that was showing.
    items[index]?.focus();
  });

  root.dataset.galleryReady = 'true';
}

export function initGalleries(): void {
  for (const root of document.querySelectorAll<HTMLElement>('[data-gallery]')) {
    if (root.dataset.galleryReady !== 'true') initGallery(root);
  }
}
