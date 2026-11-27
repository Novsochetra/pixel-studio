import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { artOnly, giveSelected, selectedCount } from '../../src/model/body/cut-select.js';
import { combineSelections, lassoSelection } from '../../src/editor/lasso-select.js';
import { rectSelection } from '../../src/editor/selection.js';
import { pack, setPixel } from '../../src/model/sprite.js';
import { frontSprite } from './body-helpers.js';

const RED = pack(255, 0, 0);

function strip() {
  const sprite = { width: 4, height: 1, pixels: new Uint8ClampedArray(16) };

  [0, 1, 3].forEach((x) => setPixel(sprite, x, 0, RED));

  return sprite;
}

const cellsOf = (selection) => [...(selection?.cells ?? [])];
const box = (from, to) => artOnly(strip(), rectSelection({ width: 4, height: 1 }, from, to));

test('what a tool holds is cut down to the art: a clear pixel has no part to go to', () => {
  assert.deepEqual(cellsOf(box([0, 0], [3, 0])), [1, 1, 0, 1]);
  assert.equal(box([2, 0], [2, 0]), null, 'only clear: nothing');
  assert.equal(artOnly(strip(), null), null);
});

test('a lasso round the fist selects its art, and only art', () => {
  const source = frontSprite();
  const loop = [
    [50, 80],
    [64, 80],
    [64, 96],
    [50, 96],
  ];
  const selection = artOnly(source, lassoSelection(source, loop));

  assert.ok(selectedCount(selection) > 50, `${selectedCount(selection)} pixels`);
  assert.equal(selection.cells[88 * 160 + 58], 1);
  assert.equal(selection.cells[81 * 160 + 51], 0, 'a clear pixel inside is not selected');
});

test('pixels added to a selection and taken away from it, as a part is put right', () => {
  const added = combineSelections(box([0, 0], [0, 0]), box([3, 0], [3, 0]), 'add');
  const taken = combineSelections(added, box([0, 0], [0, 0]), 'remove');

  assert.deepEqual(cellsOf(added), [1, 0, 0, 1]);
  assert.deepEqual(cellsOf(taken), [0, 0, 0, 1]);
  assert.equal(selectedCount(taken), 1);
  assert.equal(selectedCount(null), 0);
});

test('the selected pixels go to a part, and with -1 to none', () => {
  const plan = { parts: [{ id: 'a' }, { id: 'b' }], owners: new Int16Array([0, 0, -1, 1]) };
  const selection = { width: 4, height: 1, cells: new Uint8Array([0, 1, 0, 1]) };

  giveSelected(plan, selection, 1);
  assert.deepEqual([...plan.owners], [0, 1, -1, 1]);
  giveSelected(plan, selection, -1);
  assert.deepEqual([...plan.owners], [0, -1, -1, -1]);
});
