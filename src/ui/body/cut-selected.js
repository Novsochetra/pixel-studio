import { icon, node } from '../dom.js';
import { hasKeyboard } from '../platform-keys.js';
import { addPart } from '../../model/body/cut-plan.js';
import { giveSelected, selectedCount } from '../../model/body/cut-select.js';
import { freeName } from '../../model/free-name.js';
import { changeCut } from './cut-mode.js';

const SAYS = {
  wand: 'Pick a colour to select it',
  lasso: 'Draw a loop round what to select',
  select: 'Drag a box round what to select',
};

// A new part is named at once: under keys its name is ready to type over, and on a phone,
// where a field raises the keyboard over the art, its row is only brought into sight.
function nameNewPart(id) {
  const name = document.querySelector(`.cut-part[data-part="${id}"] input`);

  name?.scrollIntoView({ block: 'nearest' });

  if (hasKeyboard()) {
    name?.focus();
    name?.select();
  }
}

function newPart(app) {
  changeCut(app, (cut) => {
    const names = cut.plan.parts.map((part) => part.name);
    const parent = cut.plan.parts[cut.selected]?.id ?? null;

    cut.selected = addPart(cut.plan, { name: freeName('Part', names), parent });
    giveSelected(cut.plan, cut.selection, cut.selected);
    cut.selection = null;
  });
  nameNewPart(app.store.state.cut.plan.parts.at(-1).id);
}

export function giveTo(app, index) {
  changeCut(app, (cut) => {
    giveSelected(cut.plan, cut.selection, index);
    cut.selection = null;

    if (index >= 0) {
      cut.selected = index;
    }
  });
}

// the parts, top first as the list has them: the part need not be picked in the list first
function giveMenu(app, cut) {
  const parts = cut.plan.parts.map((part, index) => ({ part, index })).reverse();

  return node(
    'select.input.cut-give',
    {
      id: 'cut-give',
      'aria-label': 'Give to',
      title: 'Give the selected pixels to a part',
      onchange: (event) => giveTo(app, Number(event.target.value)),
    },
    node('option', { value: '', selected: true, disabled: true }, 'Give to…'),
    parts.map(({ part, index }) => node('option', { value: String(index) }, part.name)),
  );
}

function selectedActions(app, cut) {
  return [
    node('small.cut-count', {}, `${selectedCount(cut.selection)} px`),
    node('button.btn', { onclick: () => newPart(app) }, icon('plus'), 'New part'),
    cut.plan.parts.length ? giveMenu(app, cut) : null,
    node(
      'button.btn.quiet',
      { onclick: () => giveTo(app, -1), title: 'Take the selected pixels off every part' },
      'Take off',
    ),
    node(
      'button.btn.quiet.icon-only',
      { 'aria-label': 'Deselect', onclick: () => changeCut(app, (it) => (it.selection = null)) },
      icon('close'),
    ),
  ];
}

export function selectionPart(app) {
  const { cut, tool } = app.store.state;

  if (!cut.selection) {
    return [node('span.hint.cut-says', {}, SAYS[tool] ?? SAYS.wand)];
  }

  return selectedActions(app, cut);
}
