import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { insideLoop } from '../../src/model/body/lasso.js';

const square = [
  [10, 10],
  [20, 10],
  [20, 20],
  [10, 20],
];

test('a point is inside a loop when its middle is, whatever way the loop was drawn', () => {
  assert.ok(insideLoop(square, [15, 15]));
  assert.ok(!insideLoop(square, [25, 15]));
  assert.ok(insideLoop([...square].reverse(), [10.5, 19.5]));
});
