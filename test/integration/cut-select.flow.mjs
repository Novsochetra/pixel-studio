// Cutting on the canvas: the editor's Wand, Shift to add and Take away to take out, a lasso
// given to a part, a new part made of what is selected, and the cut made from the bar.
import { openStudio } from './harness.mjs';
import { openExample, showViews } from './studio.mjs';
import { loopRound, over, partRow, selected, sizeOf } from './cutting.mjs';

const { page, check, finish, shots } = await openStudio();
const bar = page.locator('.pose-bar');
const hair = [80, 40];
const chest = [78, 72];

await openExample(page);
await showViews(page, 'Front only');
await page.keyboard.press('o');
await bar.getByRole('button', { name: 'Cut into parts…' }).click();
await page.waitForTimeout(300);
check(
  (await page.locator('.cut-part').count()) === 13 &&
    (await page.locator('#inspector h2:visible').first().textContent()) === 'Parts',
  'cutting starts on the canvas, its 13 parts where the layers stand',
);
check(
  (await page.locator('.grid-bar').evaluate((row) => row.inert)) &&
    (await page.locator('#rail [aria-label="Select a colour"][aria-pressed="true"]').count()) === 1,
  'the frames wait, and the Wand is in hand',
);

const headSize = await sizeOf(page, 'Head');

await page.mouse.click(...(await over(page, hair)));
await page.waitForTimeout(150);
const oneColour = await selected(page);

check(
  oneColour > 0 && (await sizeOf(page, 'Head')) === headSize,
  'the wand selects a colour of the art and gives it to no part yet',
);
await page.keyboard.down('Shift');
await page.mouse.click(...(await over(page, chest)));
await page.keyboard.up('Shift');
await page.waitForTimeout(150);
check((await selected(page)) > oneColour, 'with Shift the wand adds to the selection');
await bar.getByRole('button', { name: 'Take away', exact: true }).click();
await page.mouse.click(...(await over(page, chest)));
await page.waitForTimeout(150);
check((await selected(page)) === oneColour, 'and Take away takes those pixels out of it again');
await page.screenshot({ path: `${shots}/cut-selected.png` });
await bar.getByRole('button', { name: 'Take off', exact: true }).click();
await page.waitForTimeout(150);
check(
  (await sizeOf(page, 'Head')) !== headSize && (await selected(page)) === 0,
  'Take off takes the selected pixels off their part, and lets go of them',
);

await bar.getByRole('button', { name: 'New', exact: true }).click();
await page.keyboard.press('l');
const torsoSize = parseInt(await sizeOf(page, 'Torso'), 10);

await loopRound(page, [
  [58, 30],
  [100, 30],
  [100, 58],
  [58, 58],
]);
await page.waitForTimeout(150);
await page.getByLabel('Give to').selectOption({ label: 'Torso' });
await page.waitForTimeout(150);
check(
  parseInt(await sizeOf(page, 'Torso'), 10) > torsoSize + 100 &&
    (await partRow(page, 'Torso').getAttribute('class')).includes('picked'),
  'L and a lasso round the head, then Give to, gives what it holds to that part, and picks it',
);

await page.keyboard.press('w');
await page.mouse.click(...(await over(page, chest)));
await bar.getByRole('button', { name: 'New part', exact: true }).click();
await page.waitForTimeout(150);
check(
  (await page.locator('.cut-part').count()) === 14 &&
    (await page.evaluate(() => document.activeElement?.value)) === 'Part' &&
    (await page.locator('.cut-part.picked .cut-size').textContent()) !== 'empty',
  'W and New part make a part of the selected pixels, its name ready to type',
);
await page.keyboard.type('Belt');
await page.keyboard.press('Tab');
await page.waitForTimeout(150);
check((await sizeOf(page, 'Belt')) !== 'empty', 'and the new part is named as it is typed');
await page.screenshot({ path: `${shots}/cut-new-part.png` });

await bar.getByRole('button', { name: 'Cut into 14 parts' }).click();
await page.waitForTimeout(400);
check(
  (await page.locator('.cut-part').count()) === 0 &&
    !(await page.locator('.grid-bar').evaluate((row) => row.inert)) &&
    (await page.locator('.layer-row', { hasText: 'Body' }).count()) === 1,
  'the cut is made from the bar: the layers and frames are back, with a Body',
);
check(
  (await page.locator('#pose-part option', { hasText: 'Belt' }).count()) === 1,
  'and the new part can be posed',
);

await finish();
