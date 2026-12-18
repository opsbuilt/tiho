// Small DOM helpers. All text is set with textContent: no innerHTML anywhere,
// so user content (file names, pasted text) can never become HTML.

/**
 * el('button', { class: 'btn', type: 'button', onClick: fn }, 'Label', otherNode)
 * Attributes starting with "on" become event listeners. null/false attributes are skipped.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'class') {
      node.className = value;
    } else if (key === 'dataset') {
      Object.assign(node.dataset, value);
    } else {
      node.setAttribute(key, value === true ? '' : String(value));
    }
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Builds an SVG icon from path data: svgIcon(['M4 4h16'], { viewBox: '0 0 24 24' }) */
export function svgIcon(paths, { viewBox = '0 0 24 24', strokeWidth = 2 } = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(strokeWidth));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** Shows a success or error message in a status element (an aria-live region). */
export function setStatus(node, type, text) {
  node.className = `status status--${type}`;
  node.textContent = text;
}

export function clearStatus(node) {
  node.className = 'status';
  node.textContent = '';
}
