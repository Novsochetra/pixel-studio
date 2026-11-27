import { toast } from '../dom.js';
import { lassoModeFor } from '../tools-select.js';
import { colourSelection, rectSelection } from '../../editor/selection.js';
import { combineSelections, lassoPiece, lassoSelection } from '../../editor/lasso-select.js';
import { artOnly } from '../../model/body/cut-select.js';
import { pivotsOf } from '../../model/body/cut-plan.js';
import { keepStep, planCopy } from '../../model/body/cut-steps.js';

// While cutting, the editor's own selecting tools pick the pixels for a part, on the art being
// cut: Shift adds, Alt takes away, or what the bar is set to. A press on a dot moves where its
// part turns, whatever the tool.

const DOT_REACH_PX = 9;

function select(app, piece, mode) {
  const { cut } = app.store.state;

  cut.selection = combineSelections(cut.selection, artOnly(cut.source, piece), mode);
  app.store.touch('cut');
}

function wandPress(app, [x, y], mode) {
  select(app, colourSelection(app.store.state.cut.source, x, y, false), mode);

  return null;
}

function lassoDrag(app, start, mode) {
  const loop = [start];
  const { source } = app.store.state.cut;

  app.store.set({ lassoLoop: [...loop] });

  return {
    move([x, y]) {
      const [lastX, lastY] = loop.at(-1);

      if (x !== lastX || y !== lastY) {
        loop.push([x, y]);
        app.store.set({ lassoLoop: [...loop] });
      }
    },
    end() {
      const piece = mode === 'new' ? lassoSelection(source, loop) : lassoPiece(source, loop);

      app.store.set({ lassoLoop: null });
      select(app, piece, mode);
    },
    cancel: () => app.store.set({ lassoLoop: null }),
  };
}

function boxDrag(app, start, mode) {
  const { cut } = app.store.state;
  const before = cut.selection;
  const show = (to) => {
    cut.selection = before;
    select(app, rectSelection(cut.source, start, to), mode);
  };

  show(start);

  return {
    move: show,
    cancel() {
      cut.selection = before;
      app.store.touch('cut');
    },
  };
}

function dotUnder({ cut, zoom }, [x, y]) {
  const reach = Math.max(1, DOT_REACH_PX / zoom);

  return pivotsOf(cut.plan, cut.source).findIndex(
    (pivot) => pivot && Math.hypot(pivot.x - x, pivot.y - y) <= reach,
  );
}

// each move redraws the canvas alone: the parts list, drawn again at every move, lagged the dot
function dotDrag(app, index) {
  const { cut } = app.store.state;
  const before = planCopy(cut.plan);

  cut.selected = index;
  app.store.touch('cut');

  return {
    move([x, y]) {
      cut.plan.parts[index].pivot = { x, y };
      app.store.touch('stroke');
    },
    end() {
      keepStep(cut.steps, before, cut.plan);
      app.store.touch('cut');
    },
    cancel() {
      cut.plan = before;
      app.store.touch('cut');
    },
  };
}

const PRESSES = { wand: wandPress, lasso: lassoDrag, select: boxDrag };

export function cutPress(app, point, event) {
  const { state } = app.store;
  const dot = dotUnder(state, point);

  if (dot >= 0) {
    return dotDrag(app, dot);
  }

  const press = PRESSES[state.tool];

  if (!press) {
    toast('While cutting, the Wand, Lasso and Select pick pixels; drag a dot to move a turn.');

    return null;
  }

  return press(app, point, lassoModeFor(event, state.cut.mode));
}
