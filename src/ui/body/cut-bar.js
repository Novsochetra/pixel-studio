import { node } from '../dom.js';
import { forHands } from '../platform-keys.js';
import { guessOwners } from '../../model/body/guess.js';
import { makeCut } from './cut-apply.js';
import { corrected } from './cut-leave.js';
import { changeCut, leaveCut } from './cut-mode.js';
import { selectionPart } from './cut-selected.js';

const MODES = [
  { id: 'new', name: 'New', does: 'Each selection starts again' },
  { id: 'add', name: 'Add', does: 'Add pixels to the selection', keys: ' (or hold Shift)' },
  { id: 'remove', name: 'Take away', does: 'Take pixels out of it', keys: ' (or hold Alt)' },
];

function modeSwitch(app, cut) {
  const choice = ({ id, name, does, keys = '' }) =>
    node(
      'button',
      {
        'aria-pressed': String(cut.mode === id),
        title: forHands(does + keys, does),
        onclick: () => changeCut(app, (it) => (it.mode = id)),
      },
      name,
    );

  return node(
    'div.segmented',
    { role: 'group', 'aria-label': 'Selection mode' },
    MODES.map(choice),
  );
}

// the first guess again, from the proportions: with the parts it starts over, not with the cut
function guessAgain(app) {
  changeCut(app, (cut) => {
    cut.plan.owners = guessOwners(cut.source, cut.plan.parts);
    cut.plan.parts.forEach((part) => (part.pivot = null));
  });
}

function partsCount(cut) {
  const painted = [...cut.plan.owners].filter((owner) => owner >= 0 && cut.plan.parts[owner]);

  return new Set(painted).size;
}

// What is picked here is no step of the editor's until the cut is made, so undo could not bring
// it back: leaving on corrections asks first, where the bar stood.
function cancel(app) {
  const { cut } = app.store.state;

  if (corrected(cut)) {
    changeCut(app, (it) => (it.asking = true));
  } else {
    leaveCut(app);
  }
}

function finish(app, cut, compact) {
  const count = partsCount(cut);
  const words = `${cut.recut ? 'Save the cut:' : 'Cut into'} ${count} ${count === 1 ? 'part' : 'parts'}`;

  const buttons = [
    node('button.btn.quiet', { onclick: () => cancel(app) }, 'Cancel'),
    node('button.btn.primary', { onclick: () => makeCut(app), disabled: !count }, words),
  ];

  return compact ? buttons.reverse() : buttons;
}

// "Keep" alone could be the changes or the cut: the answers say which
function asking(app) {
  return [
    node('span.ask-question', {}, 'Stop cutting? What you changed in the cut goes.'),
    node(
      'span.ask-answers',
      {},
      node('button.btn.danger', { onclick: () => leaveCut(app) }, 'Stop cutting'),
      node(
        'button.btn',
        { onclick: () => changeCut(app, (it) => (it.asking = false)) },
        'Go on cutting',
      ),
    ),
  ];
}

export function cutBar(app) {
  const { cut, layout } = app.store.state;

  if (cut.asking) {
    return asking(app);
  }

  const picking = [...selectionPart(app), modeSwitch(app, cut)];
  const guess = node(
    'button.btn.quiet',
    { onclick: () => guessAgain(app), title: 'Guess the parts again from the proportions' },
    'Guess again',
  );

  // on a phone the bar is one row that scrolls: what ends the cut comes first there
  if (layout === 'compact') {
    return [...finish(app, cut, true), ...picking, guess];
  }

  return [...picking, node('span.pose-gap'), guess, ...finish(app, cut, false)];
}
