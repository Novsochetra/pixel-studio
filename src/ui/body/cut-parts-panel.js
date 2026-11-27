import { node, replace } from '../dom.js';
import { frameAt } from '../../model/project.js';
import { leftoverLayer } from '../../model/body/body.js';
import { partsList } from './cut-list.js';
import { changeCut } from './cut-mode.js';

function hint({ project, at, cut }) {
  const frame = frameAt(project, { ...at, direction: cut.direction, frame: cut.frame });
  const stays = leftoverLayer(frame, cut.layer?.key)?.name ?? 'the art';
  const unpicked = cut.recut
    ? `Pixels in no part go back to ${stays}, in every frame the parts draw.`
    : `Pixels in no part stay on ${stays}.`;

  return `Select pixels on the canvas, then make them a new part or give them to one. L and R are the picture's left and right. Drag a dot to move where a part turns. ${unpicked}`;
}

// while cutting, the parts stand where the layers do: the same place on a desk and on a phone
export function renderCutParts(el, app) {
  const { state } = app.store;

  replace(
    el,
    node('h2', { tabindex: '0' }, 'Parts'),
    partsList(state.cut, (edit) => changeCut(app, edit)),
    node('p.hint', {}, hint(state)),
  );
}
