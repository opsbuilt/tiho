// A grid of PDF pages. Thumbnails are drawn only when they scroll into view, one at a time,
// so a 500-page file does not freeze the phone.
import { el } from './dom.js';
import { t } from './i18n.js';

const THUMB_PX = 160;
const EAGER = 12;

/**
 * createPageGrid({ count, preview, tile(index, thumb) → element })
 * preview: from openPreview(), or null (numbers only). thumb: the box to show the page in.
 */
export function createPageGrid({ count, preview, tile }) {
  const grid = el('ol', { class: 'page-grid' });
  const queue = [];
  let busy = false;
  let alive = true;

  async function pump() {
    if (busy || !alive) return;
    busy = true;
    while (queue.length && alive) {
      const { index, thumb } = queue.shift();
      try {
        const canvas = await preview.render(index, THUMB_PX);
        if (!alive) break;
        canvas.className = 'page-thumb__canvas';
        canvas.setAttribute('aria-hidden', 'true');
        thumb.querySelector('.page-thumb__number')?.remove();
        thumb.prepend(canvas);
      } catch {
        // Leave the page number in place.
      }
    }
    busy = false;
  }

  const observer =
    preview && 'IntersectionObserver' in window
      ? new IntersectionObserver(
          (items) => {
            for (const item of items) {
              if (!item.isIntersecting) continue;
              observer.unobserve(item.target);
              queue.push({ index: Number(item.target.dataset.index), thumb: item.target });
            }
            queue.sort((a, b) => a.index - b.index);
            pump();
          },
          { rootMargin: '400px 0px' },
        )
      : null;

  for (let index = 0; index < count; index++) {
    const thumb = el(
      'div',
      { class: 'page-thumb', dataset: { index } },
      el('span', { class: 'page-thumb__number', 'aria-hidden': 'true' }, String(index + 1)),
    );
    grid.append(el('li', { class: 'page-tile' }, tile(index, thumb), el('span', { class: 'page-tile__label', 'aria-hidden': 'true' }, t('pdf.pageLabel', { n: index + 1 }))));
    // The first pages draw straight away; the rest when they scroll into view.
    if (preview && (index < EAGER || !observer)) queue.push({ index, thumb });
    else observer?.observe(thumb);
  }
  if (preview) pump();

  return {
    element: grid,
    destroy() {
      alive = false;
      observer?.disconnect();
      preview?.destroy();
    },
  };
}
