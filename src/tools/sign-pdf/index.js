import '@fontsource/caveat/latin-400.css';
import { el, setStatus, clearStatus, svgIcon } from '../../core/dom.js';
import { mountSinglePdf } from '../../core/pdf-single.js';
import { runPdf, readBytes } from '../../core/pdf-client.js';
import { downloadBlob } from '../../core/download.js';
import { dragRect } from '../../core/image-math.js';
import { readHead, tooManyPixels } from '../../core/image-size.js';
import { MB } from '../../core/files.js';
import { placeOnPage, visualSize, whiteToTransparent, trimBounds, defaultRect } from './logic.js';

const INKS = [
  ['#1f2a36', 'black'],
  ['#1d3f8f', 'blue'],
];
const CLOSE = ['M6 6l12 12', 'M18 6L6 18'];
const PAGE_PX = 900;

/** Draw pad: pointer, pen and finger. */
function createPad(ink) {
  const canvas = el('canvas', { class: 'sign-pad', width: 1200, height: 400 });
  const ctx = canvas.getContext('2d');
  let last = null;
  let drawn = false;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // drawing still works without capture
    }
    last = at(e);
    ctx.fillStyle = ink();
    ctx.beginPath();
    ctx.arc(last[0], last[1], 3, 0, Math.PI * 2);
    ctx.fill();
    drawn = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const point = at(e);
    ctx.strokeStyle = ink();
    ctx.lineWidth = e.pressure > 0 && e.pointerType === 'pen' ? 3 + e.pressure * 5 : 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last[0], last[1]);
    ctx.lineTo(point[0], point[1]);
    ctx.stroke();
    last = point;
  });
  const stop = () => (last = null);
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
  return {
    canvas,
    clear() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawn = false;
    },
    hasInk: () => drawn,
  };
}

/** Trims a canvas to its visible pixels → { blob, ratio, url } or null if empty. */
async function finish(source) {
  const ctx = source.getContext('2d');
  const data = ctx.getImageData(0, 0, source.width, source.height);
  const bounds = trimBounds(data.data, source.width, source.height, { pad: 6 });
  if (!bounds) return null;
  const out = document.createElement('canvas');
  out.width = bounds.width;
  out.height = bounds.height;
  out.getContext('2d').drawImage(source, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
  const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/png'));
  return { blob, ratio: bounds.width / bounds.height, url: URL.createObjectURL(blob) };
}

export function mount(root, { tool, t }) {
  const k = (key, vars) => t(`tools.${tool.id}.ui.${key}`, vars);

  mountSinglePdf(root, {
    accepts: tool.accepts,
    chooseLabel: k('choose'),
    anotherLabel: k('another'),
    build: ({ file, bytes, count, preview, base }, status) => {
      if (!preview) return { element: el('p', { class: 'status status--error' }, k('noPreview')) };

      let ink = INKS[0][0];
      let method = 'draw';
      let signature = null; // { blob, ratio, url }
      let geometry = null; // per page { box, rotation }
      let pageIndex = 0;
      let placements = []; // { id, page, rect (visual points) }
      let nextId = 1;
      let activeId = null;

      // ---------- Step 1: make the signature
      const pad = createPad(() => ink);
      const typed = el('input', { id: 'sign-name', class: 'input', type: 'text', autocomplete: 'name', maxlength: 60 });
      const typedPreview = el('p', { class: 'sign-typed', 'aria-hidden': 'true' });
      typed.addEventListener('input', () => {
        typedPreview.textContent = typed.value;
      });
      const upload = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, tabindex: '-1' });
      const uploadPreview = el('img', { class: 'sign-upload-preview', alt: '', hidden: true });
      let uploaded = null;
      upload.addEventListener('change', async () => {
        const chosen = upload.files?.[0];
        if (!chosen) return;
        // A signature picture is small: refuse huge files and pictures before decoding them.
        if (chosen.size > 20 * MB || tooManyPixels(await readHead(chosen), 60e6)) {
          setStatus(status, 'error', t('images.reasons.tooManyPixels'));
          return;
        }
        try {
          const bitmap = await createImageBitmap(chosen);
          const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
          const c = document.createElement('canvas');
          c.width = Math.round(bitmap.width * scale);
          c.height = Math.round(bitmap.height * scale);
          const ctx = c.getContext('2d');
          ctx.drawImage(bitmap, 0, 0, c.width, c.height);
          const img = ctx.getImageData(0, 0, c.width, c.height);
          whiteToTransparent(img.data);
          ctx.putImageData(img, 0, 0);
          uploaded = c;
          uploadPreview.src = c.toDataURL();
          uploadPreview.hidden = false;
          clearStatus(status);
        } catch {
          setStatus(status, 'error', t('images.reasons.unreadable'));
        }
      });

      const panels = {
        draw: el(
          'div',
          { class: 'sign-panel' },
          el('p', { class: 'note' }, k('drawHint')),
          pad.canvas,
          el('div', { class: 'toolbar' }, el('button', { type: 'button', class: 'btn btn--secondary btn--small', onClick: () => pad.clear() }, k('clear'))),
        ),
        type: el(
          'div',
          { class: 'sign-panel', hidden: true },
          el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'sign-name' }, k('typeLabel')), typed),
          typedPreview,
        ),
        upload: el(
          'div',
          { class: 'sign-panel', hidden: true },
          el('p', { class: 'note' }, k('uploadHint')),
          el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => upload.click() }, k('uploadButton')),
          upload,
          uploadPreview,
        ),
      };

      const methodTabs = el(
        'div',
        { class: 'choice-row', role: 'group', 'aria-label': k('method') },
        ...['draw', 'type', 'upload'].map((m) =>
          el(
            'button',
            {
              type: 'button',
              class: 'chip',
              'aria-pressed': m === method ? 'true' : 'false',
              onClick: (e) => {
                method = m;
                methodTabs.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === e.currentTarget ? 'true' : 'false'));
                Object.entries(panels).forEach(([key, panel]) => (panel.hidden = key !== m));
                inkRow.hidden = m === 'upload';
              },
            },
            k(`method_${m}`),
          ),
        ),
      );

      const inkRow = el(
        'fieldset',
        { class: 'fieldset fieldset--row' },
        el('legend', { class: 'field__label' }, k('ink')),
        ...INKS.map(([color, name]) => {
          const radio = el('input', { type: 'radio', name: 'sign-ink', value: color, checked: color === ink || null });
          radio.addEventListener('change', () => {
            ink = color;
            typedPreview.style.color = color;
          });
          const dot = el('span', { class: 'ink-dot' });
          dot.style.background = color; // set in script, not a style attribute (allowed by the security rules)
          return el('label', { class: 'check' }, radio, dot, k(`ink_${name}`));
        }),
      );
      typedPreview.style.color = ink;

      async function makeSignature() {
        if (method === 'draw') return pad.hasInk() ? finish(pad.canvas) : null;
        if (method === 'upload') return uploaded ? finish(uploaded) : null;
        const text = typed.value.trim();
        if (!text) return null;
        await document.fonts.load('120px Caveat');
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        ctx.font = '120px Caveat, cursive';
        c.width = Math.ceil(ctx.measureText(text).width) + 60;
        c.height = 200;
        ctx.font = '120px Caveat, cursive';
        ctx.fillStyle = ink;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 30, 100);
        return finish(c);
      }

      const useButton = el('button', { type: 'button', class: 'btn btn--primary' }, k('use'));
      const maker = el(
        'div',
        { class: 'card options sign-maker' },
        el('h2', { class: 'card__title' }, k('step1')),
        methodTabs,
        panels.draw,
        panels.type,
        panels.upload,
        inkRow,
        el('div', { class: 'actions' }, useButton),
      );

      // ---------- Step 2: place it
      const pageCanvasWrap = el('div', { class: 'sign-stage' });
      const pageLabel = el('output', { class: 'note', 'aria-live': 'polite' });
      const prev = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, k('prev'));
      const next = el('button', { type: 'button', class: 'btn btn--secondary btn--small' }, k('next'));
      const addHere = el('button', { type: 'button', class: 'btn btn--secondary' }, k('addHere'));
      const change = el('button', { type: 'button', class: 'btn btn--secondary' }, k('change'));
      const save = el('button', { type: 'button', class: 'btn btn--primary' }, k('save'));
      const placer = el(
        'div',
        { class: 'image-work', hidden: true },
        el('div', { class: 'card options' }, el('h2', { class: 'card__title' }, k('step2')), el('p', { class: 'note' }, k('placeHint'))),
        el('div', { class: 'toolbar' }, prev, pageLabel, next),
        el('div', { class: 'crop-frame' }, pageCanvasWrap),
        el('div', { class: 'actions' }, addHere, change),
        el('p', { class: 'note' }, k('notCertified')),
        el('div', { class: 'actions' }, save),
      );

      let pageSize = { width: 1, height: 1 };
      let renderToken = 0;

      function boxStyle(box, rect) {
        box.style.left = `${(rect.x / pageSize.width) * 100}%`;
        box.style.top = `${(rect.y / pageSize.height) * 100}%`;
        box.style.width = `${(rect.width / pageSize.width) * 100}%`;
        box.style.height = `${(rect.height / pageSize.height) * 100}%`;
      }

      function drawBoxes() {
        pageCanvasWrap.querySelectorAll('.sign-box').forEach((b) => b.remove());
        for (const p of placements.filter((pl) => pl.page === pageIndex)) {
          const remove = el(
            'button',
            {
              type: 'button',
              class: 'sign-box__remove',
              'aria-label': k('remove'),
              onClick: (e) => {
                e.stopPropagation();
                placements = placements.filter((x) => x !== p);
                drawBoxes();
                addHere.focus();
              },
            },
            svgIcon(CLOSE),
          );
          const box = el(
            'div',
            { class: 'sign-box', tabindex: '0', role: 'group', 'aria-label': k('boxLabel', { n: pageIndex + 1 }), dataset: { id: p.id, handle: 'move' } },
            el('img', { src: signature.url, alt: '', draggable: 'false' }),
            ...['nw', 'ne', 'sw', 'se'].map((c) => el('span', { class: `crop-handle crop-handle--${c}`, dataset: { handle: c }, 'aria-hidden': 'true' })),
            remove,
          );
          box.addEventListener('focus', () => (activeId = p.id));
          box.addEventListener('keydown', (event) => {
            const step = Math.max(2, pageSize.width / 100);
            const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
            if (event.key === 'Delete' || event.key === 'Backspace') {
              event.preventDefault();
              remove.click();
              return;
            }
            if (!delta) return;
            event.preventDefault();
            p.rect = dragRect(p.rect, event.shiftKey ? 'se' : 'move', delta[0], delta[1], pageSize.width, pageSize.height, signature.ratio, 8);
            boxStyle(box, p.rect);
          });
          boxStyle(box, p.rect);
          pageCanvasWrap.append(box);
        }
      }

      async function showPage(index) {
        pageIndex = index;
        const token = ++renderToken;
        const { box, rotation } = geometry[index];
        pageSize = visualSize(box, rotation);
        pageLabel.textContent = k('pageOf', { n: index + 1, total: count });
        prev.disabled = index === 0;
        next.disabled = index === count - 1;
        const canvas = await preview.render(index, PAGE_PX);
        if (token !== renderToken) return;
        canvas.className = 'sign-stage__page';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', t('pdf.pageLabel', { n: index + 1 }));
        pageCanvasWrap.querySelector('.sign-stage__page')?.remove();
        pageCanvasWrap.prepend(canvas);
        drawBoxes();
      }

      // Dragging boxes
      let drag = null;
      pageCanvasWrap.addEventListener('pointerdown', (event) => {
        const boxEl = event.target.closest('.sign-box');
        if (!boxEl || event.target.closest('.sign-box__remove')) return;
        const placement = placements.find((p) => p.id === Number(boxEl.dataset.id));
        const handle = event.target.closest('[data-handle]')?.dataset.handle ?? 'move';
        event.preventDefault();
        boxEl.focus();
        try {
          pageCanvasWrap.setPointerCapture(event.pointerId);
        } catch {
          // dragging still works without capture
        }
        const scale = pageSize.width / pageCanvasWrap.getBoundingClientRect().width;
        drag = { placement, boxEl, handle, x: event.clientX, y: event.clientY, start: { ...placement.rect }, scale };
      });
      pageCanvasWrap.addEventListener('pointermove', (event) => {
        if (!drag) return;
        const dx = (event.clientX - drag.x) * drag.scale;
        const dy = (event.clientY - drag.y) * drag.scale;
        drag.placement.rect = dragRect(drag.start, drag.handle, dx, dy, pageSize.width, pageSize.height, signature.ratio, 8);
        boxStyle(drag.boxEl, drag.placement.rect);
      });
      const endDrag = () => (drag = null);
      pageCanvasWrap.addEventListener('pointerup', endDrag);
      pageCanvasWrap.addEventListener('pointercancel', endDrag);

      function addPlacement() {
        const rect = defaultRect(pageSize, signature.ratio);
        const id = nextId++;
        placements.push({ id, page: pageIndex, rect });
        drawBoxes();
        pageCanvasWrap.querySelector(`.sign-box[data-id="${id}"]`)?.focus();
      }

      useButton.addEventListener('click', async () => {
        clearStatus(status);
        const made = await makeSignature();
        if (!made) return setStatus(status, 'error', k(`empty_${method}`));
        if (signature) URL.revokeObjectURL(signature.url);
        signature = made;
        if (!geometry) {
          const g = await runPdf('geometry', { file: bytes });
          if (!g.ok) return setStatus(status, 'error', t(`pdf.reasons.${g.code}`));
          geometry = g.result;
        }
        maker.hidden = true;
        placer.hidden = false;
        await showPage(pageIndex);
        if (!placements.length) addPlacement();
        else drawBoxes();
      });

      prev.addEventListener('click', () => showPage(pageIndex - 1));
      next.addEventListener('click', () => showPage(pageIndex + 1));
      addHere.addEventListener('click', addPlacement);
      change.addEventListener('click', () => {
        placer.hidden = true;
        maker.hidden = false;
        useButton.focus();
      });

      save.addEventListener('click', async () => {
        if (!placements.length) return setStatus(status, 'error', k('nothingPlaced'));
        save.disabled = true;
        setStatus(status, 'success', t('pdf.working'));
        const png = await readBytes(signature.blob);
        const list = placements.map((p) => ({ page: p.page, ...placeOnPage(geometry[p.page].box, geometry[p.page].rotation, p.rect) }));
        const done = await runPdf('stamp', { file: bytes, png, placements: list });
        save.disabled = false;
        if (!done.ok) return setStatus(status, 'error', t(`pdf.reasons.${done.code}`));
        const name = `${base}-signed.pdf`;
        downloadBlob(new Blob([done.result], { type: 'application/pdf' }), name);
        const pages = new Set(placements.map((p) => p.page)).size;
        setStatus(status, 'success', k('done', { name, n: placements.length, pages }));
      });

      return {
        element: el('div', { class: 'image-work' }, maker, placer),
        destroy() {
          if (signature) URL.revokeObjectURL(signature.url);
          preview.destroy();
        },
      };
    },
  });
}
