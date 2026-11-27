import { toast } from '../dom.js';
import { currentAnimation, currentLayer } from '../actions.js';
import { frameAt } from '../../model/project.js';
import { BODY_PARTS } from '../../model/kinds.js';
import { hasArt } from '../../model/frames.js';
import { planFromRig, planFromTemplate } from '../../model/body/cut-plan.js';
import { cutSource, rigOf } from '../../model/body/body.js';
import { keepStep, newSteps, planCopy, stepBack, stepOn } from '../../model/body/cut-steps.js';
import { rememberPlan } from './cut-leave.js';

// The cut is made on the canvas itself, where the art is large and zooms: `state.cut` holds the
// parts, which part each pixel goes to, what is selected and the cut's own undo, until it is
// made or given up. Nothing in it is a step of the editor's until then.

const isArt = (layer) => layer.kind === 'art' && hasArt({ layers: [layer] });

// the layer the parts are cut from: the one being edited if it has art, else the first that does
function cutFrom(state) {
  const chosen = currentLayer(state);

  return isArt(chosen) ? chosen : frameAt(state.project, state.at).layers.find(isArt);
}

function withTopPicked(cut, posing) {
  const posed = cut.plan.parts.findIndex((part) => part.id === posing);

  return { ...cut, selected: posed >= 0 ? posed : cut.plan.parts.length - 1 };
}

function planOf(state) {
  const rig = rigOf(currentAnimation(state), state.at.direction);

  if (rig) {
    const plan = planFromRig(rig, state.project.canvas);

    return { plan, source: plan.source, recut: true };
  }

  const layer = cutFrom(state);

  if (!layer) {
    return null;
  }

  const source = cutSource(frameAt(state.project, state.at), layer);

  return { plan: planFromTemplate(source, BODY_PARTS), source, layer, recut: false };
}

function newCut(state) {
  const planned = planOf(state);

  if (!planned) {
    return null;
  }

  const { direction, frame } = state.at;
  const place = { direction, frame, projectId: state.project.id, steps: newSteps() };
  const cut = { ...place, ...planned, selection: null, mode: 'new', version: 0 };

  return withTopPicked(cut, state.piece);
}

export function startCut(app) {
  const cut = newCut(app.store.state);

  if (!cut) {
    toast('Nothing to cut in this frame yet: draw the view, or clean a picture into it, first.');

    return;
  }

  rememberPlan(cut);
  app.store.set({
    cut,
    cutting: true,
    tool: 'wand',
    selection: null,
    piece: null,
    lassoLoop: null,
  });
}

export function leaveCut(app) {
  app.store.set({ cut: null, cutting: false, tool: 'pose', lassoLoop: null });
}

export function changeCut(app, edit) {
  const { cut } = app.store.state;
  const before = planCopy(cut.plan);

  edit(cut);

  if (keepStep(cut.steps, before, cut.plan)) {
    cut.version += 1;
  }

  app.store.touch('cut');
}

// Undo and redo while cutting are the cut's own: the editor's would change the art under it.
export function stepCut(app, back) {
  const { cut } = app.store.state;
  const waiting = (back ? cut.steps.back : cut.steps.on).length;

  cut.plan = (back ? stepBack : stepOn)(cut.steps, cut.plan);
  cut.selected = Math.max(0, Math.min(cut.selected, cut.plan.parts.length - 1));
  cut.version += 1;
  app.store.touch('cut');

  const word = back ? 'undo' : 'redo';

  toast(waiting ? `${back ? 'Undone' : 'Redone'} in the cut` : `Nothing to ${word} in the cut`);
}

export const cutWaiting = (cut, back) => (back ? cut.steps.back : cut.steps.on).length > 0;

// A canvas sized again under the cut leaves its art the wrong size to cut: the cut is given up.
export function keepCutFitting(app) {
  const { cut, project } = app.store.state;
  const fits = (side) => cut.source[side] === project.canvas[side];

  if (cut && !(fits('width') && fits('height'))) {
    leaveCut(app);
    toast('The canvas changed size, so the cut was given up. Start it again from Pose.');
  }
}
