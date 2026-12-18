// Tool page entry: sets up the header, then loads and mounts the tool named in <body data-tool="...">.
import { setupHeader } from './core/header.js';
import { getTool } from './core/registry.js';
import { t } from './core/i18n.js';

setupHeader();

const id = document.body.dataset.tool;
const tool = getTool(id);
const root = document.getElementById('tool-root');

if (tool?.load && root) {
  const module = await tool.load();
  root.replaceChildren();
  module.mount(root, { tool, t });
}
