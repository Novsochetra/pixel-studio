import { CLEAR, getPixel } from '../sprite.js';

// The cut picks pixels first and says which part they go to after: a selection over the art
// ({ width, height, cells }), as the editor's is. Only art is ever in it: a clear pixel has no
// part to go to.

// The editor's tools select by place; only the art in what they hold is the cut's
export function artOnly(source, selection) {
  if (!selection) {
    return null;
  }

  const { width } = source;
  const cells = selection.cells.map((on, i) =>
    on && getPixel(source, i % width, Math.floor(i / width)) !== CLEAR ? 1 : 0,
  );

  return cells.includes(1) ? { ...selection, cells } : null;
}

export function selectedCount(selection) {
  return selection ? selection.cells.reduce((count, on) => count + on, 0) : 0;
}

// -1 gives the pixels to no part: they stay on the art
export function giveSelected(plan, selection, index) {
  selection.cells.forEach((on, i) => {
    if (on) {
      plan.owners[i] = index;
    }
  });
}
