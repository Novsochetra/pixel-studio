import { cssVar, drawSprite } from '../draw.js';
import { drawLoop, drawSelection } from '../stage-marks.js';
import { PART_COLOURS } from '../../art/editor-colours.js';
import { pivotsOf } from '../../model/body/cut-plan.js';

export const partColour = (index) => PART_COLOURS[index % PART_COLOURS.length];

// Each part's colour over the art, painted once at the art's own size and stretched: a pass of
// a rectangle per pixel at every move of the pointer was too slow on a large canvas.
const tints = new WeakMap();

function tintOf(cut) {
  const key = `${cut.version}:${cut.selected}`;
  const kept = tints.get(cut);

  if (kept?.key === key) {
    return kept.canvas;
  }

  const { width, height } = cut.source;
  const canvas = kept?.canvas ?? document.createElement('canvas');
  const context = Object.assign(canvas, { width, height }).getContext('2d');

  cut.plan.owners.forEach((owner, i) => {
    if (owner >= 0) {
      context.globalAlpha = owner === cut.selected ? 0.7 : 0.4;
      context.fillStyle = partColour(owner);
      context.fillRect(i % width, Math.floor(i / width), 1, 1);
    }
  });
  tints.set(cut, { key, canvas });

  return canvas;
}

export function paintCutArt(context, cut, scale) {
  const { width, height } = cut.source;

  drawSprite(context, cut.source, scale);
  context.save();
  context.imageSmoothingEnabled = false;
  context.drawImage(tintOf(cut), 0, 0, width * scale, height * scale);
  context.restore();
}

function drawPivots(context, cut, scale) {
  context.save();
  context.lineWidth = 1.5;
  context.strokeStyle = cssVar('--ink');
  pivotsOf(cut.plan, cut.source).forEach((pivot, index) => {
    if (pivot) {
      const picked = index === cut.selected;

      context.beginPath();
      context.arc((pivot.x + 0.5) * scale, (pivot.y + 0.5) * scale, picked ? 6 : 4, 0, Math.PI * 2);
      // white under the black ring, whatever the theme: on dark art the dots were lost
      context.fillStyle = picked ? partColour(index) : cssVar('--on-tint');
      context.fill();
      context.stroke();
    }
  });
  context.restore();
}

export function paintCutMarks(context, state, scale) {
  const { cut, lassoLoop } = state;

  if (cut.selection) {
    drawSelection(context, cut.selection, scale);
  }

  if (lassoLoop) {
    drawLoop(context, lassoLoop, { canvas: cut.source, scale });
  }

  drawPivots(context, cut, scale);
}
