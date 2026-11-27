import { toolsFor } from '../tool-list.js';
import { artOnly } from '../../model/body/cut-select.js';
import { changeCut, stepCut } from './cut-mode.js';
import { giveTo } from './cut-selected.js';

const SELECTS = new Set(['wand', 'lasso', 'select']);
const ZOOMS = new Set(['+', '=', '-']);

function commandKey(app, event, key) {
  if (key === 'z' || key === 'y') {
    stepCut(app, key === 'z' && !event.shiftKey);
  } else if (key === 'a') {
    changeCut(app, (cut) => {
      const everything = new Uint8Array(cut.source.width * cut.source.height).fill(1);

      cut.selection = artOnly(cut.source, { ...cut.source, cells: everything });
    });
  } else {
    return key === 's';
  }

  event.preventDefault();

  return false;
}

function plainKey(app, event, key) {
  const { cut, project } = app.store.state;
  const tool = toolsFor(project).find((candidate) => candidate.key === key);

  if (key === 'escape' && cut.selection) {
    changeCut(app, (it) => (it.selection = null));
  } else if ((key === 'delete' || key === 'backspace') && cut.selection) {
    giveTo(app, -1);
  } else if (tool && !event.altKey && SELECTS.has(tool.id)) {
    app.store.set({ tool: tool.id });
  } else {
    return ZOOMS.has(key);
  }

  event.preventDefault();

  return false;
}

// While cutting, the keys work on the cut, and what would change the art under it (a flip, a
// frame moved, the editor's undo) waits. Returns whether the editor still has the key (zoom, ⌘S).
export function passesCutKey(app, event, key) {
  const command = event.metaKey || event.ctrlKey;

  return command ? commandKey(app, event, key) : plainKey(app, event, key);
}
