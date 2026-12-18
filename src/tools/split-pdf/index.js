import { el, setStatus } from '../../core/dom.js';
import { mountSinglePdf } from '../../core/pdf-single.js';
import { createPageGrid } from '../../core/page-grid.js';
import { parsePageRanges, formatPageRanges } from '../../core/page-ranges.js';
import { runPdf } from '../../core/pdf-client.js';
import { zipFiles } from '../../core/zip.js';
import { downloadBlob } from '../../core/download.js';

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  mountSinglePdf(root, {
    accepts: tool.accepts,
    chooseLabel: k('choose'),
    anotherLabel: k('another'),
    build: ({ bytes, count, preview, base }, status) => {
      const selected = new Set();
      let mode = 'one';
      const buttons = [];

      const input = el('input', { id: 'split-ranges', class: 'input', type: 'text', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'split-hint split-count' });
      const counter = el('output', { id: 'split-count', class: 'note', 'aria-live': 'polite' });
      const action = el('button', { type: 'button', class: 'btn btn--primary' }, k('action'));

      function sync(fromInput) {
        if (!fromInput) input.value = formatPageRanges([...selected]);
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', selected.has(i) ? 'true' : 'false'));
        counter.textContent = k('selected', { n: selected.size, total: count });
      }

      input.addEventListener('input', () => {
        const parsed = parsePageRanges(input.value, count);
        input.removeAttribute('aria-invalid');
        if (!parsed.ok) return; // explained on Split, not while typing
        selected.clear();
        parsed.pages.forEach((p) => selected.add(p));
        sync(true);
      });

      const grid = createPageGrid({
        count,
        preview,
        tile: (index, thumb) => {
          const button = el(
            'button',
            {
              type: 'button',
              class: 'page-pick',
              'aria-pressed': 'false',
              'aria-label': k('pageToggle', { n: index + 1 }),
              onClick: () => {
                if (selected.has(index)) selected.delete(index);
                else selected.add(index);
                sync(false);
              },
            },
            thumb,
          );
          buttons.push(button);
          return button;
        },
      });

      const all = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, k('all'));
      const none = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, k('none'));
      all.addEventListener('click', () => {
        for (let i = 0; i < count; i++) selected.add(i);
        sync(false);
      });
      none.addEventListener('click', () => {
        selected.clear();
        sync(false);
      });

      const output = el(
        'fieldset',
        { class: 'fieldset' },
        el('legend', { class: 'field__label' }, k('outputLegend')),
        ...[
          ['one', k('outputOne')],
          ['each', k('outputEach')],
        ].map(([value, label]) => {
          const radio = el('input', { type: 'radio', name: 'split-mode', value, checked: value === mode || null });
          radio.addEventListener('change', () => (mode = value));
          return el('label', { class: 'check' }, radio, label);
        }),
      );

      action.addEventListener('click', async () => {
        const parsed = parsePageRanges(input.value, count);
        if (!parsed.ok) {
          input.setAttribute('aria-invalid', 'true');
          setStatus(status, 'error', k(parsed.code, { part: parsed.part, total: count }));
          input.focus();
          return;
        }
        action.disabled = true;
        setStatus(status, 'success', t('pdf.working'));
        if (mode === 'one') {
          const done = await runPdf('extract', { file: bytes, pages: parsed.pages });
          action.disabled = false;
          if (!done.ok) return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
          const name = `${base}-pages-${formatPageRanges(parsed.pages).replace(/, /g, '_')}.pdf`.slice(-120);
          downloadBlob(new Blob([done.result], { type: 'application/pdf' }), name);
          setStatus(status, 'success', k('doneOne', { name, n: parsed.pages.length }));
        } else {
          const done = await runPdf('splitEach', { file: bytes, pages: parsed.pages });
          if (!done.ok) {
            action.disabled = false;
            return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
          }
          const zip = await zipFiles(done.result.map((pdf, i) => ({ name: `${base}-page-${parsed.pages[i] + 1}.pdf`, blob: new Blob([pdf]) })));
          action.disabled = false;
          downloadBlob(zip, `${base}-pages.zip`);
          setStatus(status, 'success', k('doneEach', { n: parsed.pages.length }));
        }
      });

      sync(false);
      const element = el(
        'div',
        { class: 'image-work' },
        el(
          'div',
          { class: 'card options' },
          el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'split-ranges' }, k('rangesLabel')), input, el('p', { id: 'split-hint', class: 'note' }, k('rangesHint'))),
          el('div', { class: 'toolbar' }, all, none, counter),
        ),
        grid.element,
        el('div', { class: 'card options' }, output),
        el('div', { class: 'actions' }, action),
      );
      return { element, destroy: grid.destroy };
    },
  });
}
