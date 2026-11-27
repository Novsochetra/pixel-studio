import { toast } from '../dom.js';
import { currentAnimation, restructure } from '../actions.js';
import { frameAt } from '../../model/project.js';
import { bounds } from '../../model/sprite.js';
import { cutIntoParts, leftOver } from '../../model/body/cut.js';
import { applyCut, bodyKey, leftoverLayer } from '../../model/body/body.js';
import { corrected } from './cut-leave.js';
import { leaveCut } from './cut-mode.js';

// what was made, and where the pixels no part holds went: unsaid, a part removed from a cut
// looked simply deleted
function cutSaid(state, { parts, frames, left }) {
  const { cut } = state;
  const frame = frameAt(state.project, state.at);
  const made = `${cut.recut ? 'The cut now has' : 'Cut into'} ${parts} parts${frames > 1 ? `, in ${frames} frames` : ''}.`;

  return cut.recut && left
    ? `${made} What no part holds is back on ${leftoverLayer(frame)?.name ?? 'the art'}, in every frame it was in.`
    : `${made} Drag a part to pose it; its handle turns it.`;
}

export function makeCut(app) {
  const { cut } = app.store.state;

  // a cut looked at and left as it was is no step, and nothing to tell of
  if (cut.recut && !corrected(cut)) {
    leaveCut(app);

    return;
  }

  const parts = cut.plan.parts.map(({ id, name, parent, pivot }) => ({ id, name, parent, pivot }));
  const rig = cutIntoParts(cut.source, cut.plan.owners, parts);
  const leftover = leftOver(cut.source, cut.plan.owners);
  const said = { parts: rig.pieces.length, frames: 0, left: Boolean(bounds(leftover)) };

  app.store.together(() => {
    restructure(app, cut.recut ? 'Edit the cut' : 'Cut into parts', (draft) => {
      const animation = currentAnimation(draft);
      const cutOf = { direction: cut.direction, frame: cut.frame, rig, source: cut.source };

      said.frames = applyCut(draft.project, animation, {
        ...cutOf,
        layerKey: cut.layer?.key,
        art: cut.layer?.sprite,
        leftover,
      });

      return { layer: bodyKey(animation) };
    });
    toast(cutSaid(app.store.state, said));
    leaveCut(app);
    app.store.set({ piece: null });
  });
}
