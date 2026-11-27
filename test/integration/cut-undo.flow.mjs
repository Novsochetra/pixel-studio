// The cut's own undo: pixels taken off a part given back and taken again, by the toolbar's
// buttons and by the keys, a removed part brought back, and the cut given up without a question
// once every change is taken back.
import { openStudio } from './harness.mjs';
import { openExample, showViews } from './studio.mjs';
import { over, partRow, sizeOf } from './cutting.mjs';

const { page, check, finish, shots } = await openStudio();
const bar = page.locator('.pose-bar');
const toolbar = page.locator('#toolbar');
const undo = toolbar.getByRole('button', { name: 'Undo', exact: true });
const redo = toolbar.getByRole('button', { name: 'Redo', exact: true });
const headSize = () => sizeOf(page, 'Head');

await openExample(page);
await showViews(page, 'Front only');
await page.keyboard.press('o');
await bar.getByRole('button', { name: 'Cut into parts…' }).click();
await page.waitForTimeout(300);
check(
  (await undo.isDisabled()) && (await redo.isDisabled()),
  'a cut just started has nothing to undo, whatever the editor had',
);

const guessed = await headSize();

await page.keyboard.press('l');
await page.keyboard.press('w');
check(await undo.isDisabled(), 'picking a tool is no step');
await page.mouse.click(...(await over(page, [80, 40])));
await page.waitForTimeout(150);
check(await undo.isDisabled(), 'and selecting pixels is none either');
await bar.getByRole('button', { name: 'Take off', exact: true }).click();
await page.waitForTimeout(150);
const unpicked = await headSize();

check(unpicked !== guessed, 'Take off takes some of the head away');
check(await undo.isEnabled(), 'and can be undone');
await undo.click();
await page.waitForTimeout(150);
check((await headSize()) === guessed, 'Undo in the toolbar takes it back, in the cut');
await redo.click();
await page.waitForTimeout(150);
check((await headSize()) === unpicked, 'and Redo takes it off again');

await page.keyboard.press('ControlOrMeta+z');
await page.waitForTimeout(150);
check((await headSize()) === guessed, 'the undo keys are the cut’s own while it is open');
await page.keyboard.press('ControlOrMeta+Shift+z');
await page.waitForTimeout(150);
check((await headSize()) === unpicked, 'and the redo keys');

// a part's name typed, then Tab: the list was drawn again under the control Tab was going to
await partRow(page, 'Head').getByLabel('Part name').click();
await page.keyboard.type('x');
await page.keyboard.press('Tab');
await page.waitForTimeout(200);
check(
  (await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')).startsWith(
    'What Headx follows',
  ),
  'a part named in the cut, then Tab, goes on to what it follows',
);
await undo.click();
await page.waitForTimeout(150);
await partRow(page, 'Head').getByRole('button', { name: 'Remove Head' }).click();
await page.waitForTimeout(150);
check((await page.locator('.cut-part').count()) === 12, 'a part is removed');
await undo.click();
await page.waitForTimeout(150);
check((await page.locator('.cut-part').count()) === 13, 'and Undo brings it back');
check((await headSize()) === unpicked, 'with the pixels it had');
await page.screenshot({ path: `${shots}/cut-undo.png` });

await bar.getByRole('button', { name: 'Cancel', exact: true }).click();
await page.waitForTimeout(150);
check(
  (await bar.locator('.ask-question').count()) === 1,
  'giving up a cut with changes in it asks first, in the bar',
);
await bar.getByRole('button', { name: 'Go on cutting', exact: true }).click();
check((await page.locator('.cut-part').count()) === 13, 'and Go on cutting goes on with them');

await undo.click();
await page.waitForTimeout(150);
await bar.getByRole('button', { name: 'Cancel', exact: true }).click();
await page.waitForTimeout(300);
check(
  (await page.locator('.cut-part').count()) === 0,
  'with every change taken back the cut is given up without asking',
);
await page.keyboard.press('ControlOrMeta+z');
await page.waitForTimeout(150);
check(
  (await page.locator('.toast').last().textContent()).includes('Nothing to undo'),
  'and the keys are the editor’s again',
);

await finish();
