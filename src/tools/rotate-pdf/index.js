import { el, setStatus, svgIcon } from '../../core/dom.js';
import { mountSinglePdf } from '../../core/pdf-single.js';
import { createPageGrid } from '../../core/page-grid.js';
import { runPdf } from '../../core/pdf-client.js';
import { downloadBlob } from '../../core/download.js';

const LEFT = ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'];
const RIGHT = ['M21 12a9 9 0 1 1-3-6.7', 'M21 4v5h-5'];

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  mountSinglePdf(root, {
    accepts: tool.accepts,
    chooseLabel: k('choose'),
    anotherLabel: k('another'),
    build: ({ bytes, count, preview, base }, status) => {
      const turns = new Array(count).fill(0); // extra degrees per page
      const thumbs = [];
      const turned = () => turns.filter((d) => d % 360 !== 0).length;

      function show(index) {
        thumbs[index].style.setProperty('--turn', `${turns[index]}deg`);
      }
      function turn(index, by) {
        turns[index] += by;
        show(index);
      }

      const grid = createPageGrid({
        count,
        preview,
        tile: (index, thumb) => {
          thumb.classList.add('page-thumb--turnable');
          thumbs[index] = thumb;
          const button = (icon, label, by) =>
            el('button', { type: 'button', class: 'icon-btn', 'aria-label': label, onClick: () => turn(index, by) }, svgIcon(icon));
          return el(
            'div',
            { class: 'page-tile__inner' },
            thumb,
            el('div', { class: 'page-tile__buttons' }, button(LEFT, k('left', { n: index + 1 }), -90), button(RIGHT, k('right', { n: index + 1 }), 90)),
          );
        },
      });

      const toolButton = (label, onClick) => {
        const b = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, label);
        b.addEventListener('click', onClick);
        return b;
      };
      const all = (by) => () => turns.forEach((_, i) => turn(i, by));
      const reset = () => turns.forEach((_, i) => {
        turns[i] = 0;
        show(i);
      });

      const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));
      action.addEventListener('click', async () => {
        const n = turned();
        if (!n) return setStatus(status, 'error', k('nothing'));
        const rotations = {};
        turns.forEach((d, i) => d % 360 && (rotations[i] = d % 360));
        action.disabled = true;
        setStatus(status, 'success', t('pdf.working'));
        const done = await runPdf('rotate', { file: bytes, rotations });
        action.disabled = false;
        if (!done.ok) return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
        const name = `${base}-rotated.pdf`;
        downloadBlob(new Blob([done.result], { type: 'application/pdf' }), name);
        setStatus(status, 'success', k('done', { name, n }));
      });

      const element = el(
        'div',
        { class: 'image-work' },
        el(
          'div',
          { class: 'card options' },
          el('div', { class: 'toolbar' }, toolButton(k('allLeft'), all(-90)), toolButton(k('allRight'), all(90)), toolButton(k('reset'), reset)),
          el('p', { class: 'note' }, k('hint')),
        ),
        grid.element,
        el('div', { class: 'actions' }, action),
      );
      return { element, destroy: grid.destroy };
    },
  });
}
