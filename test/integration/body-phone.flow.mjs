// Posing on a phone, where there is the least room for it: the cut on the canvas, the Pose
// bar, and the frames' tabs with the phone on its side.
import { fingers, openStudio } from './harness.mjs';
import { openDock, openExample, shutDock } from './studio.mjs';

const { page, context, check, finish, shots } = await openStudio({ device: 'Pixel 7' });
await openExample(page);

// Cut on the canvas, where a finger has the whole screen and a pinch to zoom. The bar is wider
// than a phone: what ends the cut comes first in it.
const bar = page.locator('.pose-bar');

await page.locator('#rail [aria-label^="Pose"]').evaluate((button) => button.click());
await bar.getByRole('button', { name: /Cut into parts/ }).tap();
await page.waitForTimeout(600);
const firstInBar = await bar.locator(':scope > :first-child').boundingBox();
check(
  firstInBar.x >= 0 && (await bar.locator(':scope > :first-child').textContent()).includes('Cut'),
  'on a phone the cut’s bar starts with what makes the cut',
);

await openDock(page, 'Layers');
await page.waitForTimeout(300);
check(
  await page.locator('.cut-part').first().isVisible(),
  'the parts open where the layers do, as a sheet',
);
const small = await page
  .locator('.cut-part')
  .first()
  .evaluate((part) =>
    [...part.querySelectorAll('button, select')]
      .map((control) => control.getBoundingClientRect())
      .filter((box) => box.width < 40 || box.height < 40),
  );
check(
  small.length === 0,
  `a part’s colour and buttons are a finger’s size (${small.length} smaller)`,
);
await page.screenshot({ path: `${shots}/body-cut-phone-parts.png` });
await shutDock(page);

// A second finger landing in the middle of a loop drew with it too: two fingers set down to
// zoom left a selection. It takes the loop back, as on the editor's canvas.
const touch = await fingers(context, page);
const sizes = () => page.locator('.cut-size').allTextContents();
const guessed = (await sizes()).join();
const art = await page.locator('.canvas-holder canvas').boundingBox();
const at = ([x, y]) => [
  art.x + (art.width * (x + 0.5)) / 160,
  art.y + (art.height * (y + 0.5)) / 160,
];
const undo = page.locator('#toolbar').getByRole('button', { name: 'Undo', exact: true });

await page.keyboard.press('l');
await touch('touchStart', [at([60, 34])]);
await page.waitForTimeout(300);
await touch('touchMove', [at([98, 34])]);
await touch('touchStart', [at([98, 34]), at([98, 60])]);
await touch('touchMove', [at([96, 34]), at([100, 62])]);
await touch('touchEnd', []);
await page.waitForTimeout(300);
check(
  (await page.locator('.cut-count').count()) === 0 && (await undo.isDisabled()),
  'a second finger in the cut takes the loop back, and leaves no step',
);
await page.waitForTimeout(1500);
for (const [kind, point] of [
  ['touchStart', [60, 34]],
  ['touchMove', [98, 34]],
  ['touchMove', [98, 60]],
  ['touchMove', [60, 60]],
  ['touchMove', [60, 34]],
]) {
  await touch(kind, [at(point)]);
  await page.waitForTimeout(kind === 'touchStart' ? 300 : 60);
}
await touch('touchEnd', []);
await page.waitForTimeout(300);
const barAt = await bar.boundingBox();

check(
  (await page.locator('.cut-count').count()) === 1 && barAt.x >= 0,
  'one finger alone draws the loop, and the bar says what it selected',
);
await page.screenshot({ path: `${shots}/body-cut-phone-selected.png` });
// Chromium makes no click of the first tap after a driven stroke, wherever it lands
await bar.getByRole('button', { name: 'Take off' }).evaluate((button) => button.click());
await page.waitForTimeout(250);
check((await sizes()).join() !== guessed, 'and Take off takes those pixels off their parts');
await undo.evaluate((button) => button.click());
await page.waitForTimeout(250);
check((await sizes()).join() === guessed, 'and Undo under a finger takes that back');
await bar.locator('.btn.primary').evaluate((button) => button.click());
await page.waitForTimeout(800);
const firstControl = await page.locator('.pose-bar > :first-child').boundingBox();
check(firstControl.x >= 0, 'the Pose bar starts at its first control, the rest a scroll away');

// another bar opened where the last one was scrolled to, its part picker off the screen
await page.selectOption('#pose-part', { index: 1 });
await page.waitForTimeout(200);
// with a part picked, the menu of what else a pose can do was a scroll past the screen's edge
const moreAt = await page.getByRole('button', { name: 'More for the pose' }).boundingBox();
check(
  moreAt.x + moreAt.width <= 412,
  `with a part picked the Pose bar’s ⋯ is on the screen (its right at ${Math.round(moreAt.x + moreAt.width)}px)`,
);
await bar.evaluate((row) => {
  row.scrollLeft = row.scrollWidth;
});
await page.getByRole('button', { name: 'More for the pose' }).evaluate((button) => button.click());
await page.getByRole('menuitem', { name: 'Draw on part' }).tap();
await page.waitForTimeout(300);
const drawingBar = await bar.evaluate((row) => ({
  scrolled: row.scrollLeft,
  first: row.firstElementChild.getBoundingClientRect().left,
}));
check(
  drawingBar.scrolled === 0 && drawingBar.first >= 0,
  'the bar for drawing on a part starts at its first control too',
);
await page.screenshot({ path: `${shots}/body-phone-drawing.png` });

// on its side a phone shows the frames in a narrow panel: sharing a row with Play, the open
// tab showed two letters of its name
await page.setViewportSize({ width: 844, height: 390 });
await page.waitForTimeout(400);
await openDock(page, 'Frames');
const tab = await page.locator('.grid-tab[aria-selected="true"]').evaluate((open) => {
  const strip = open.closest('.grid-tabs').getBoundingClientRect();
  const box = open.getBoundingClientRect();

  return {
    whole: open.scrollWidth <= open.clientWidth,
    inside: box.left >= strip.left - 1 && box.right <= strip.right + 1,
  };
});
check(tab.whole && tab.inside, 'with the phone on its side the open tab shows its whole name');
await page.screenshot({ path: `${shots}/body-phone-landscape.png` });

// the shortest phone on its side: the art ran past its card, its caption under the buttons
await page.setViewportSize({ width: 658, height: 320 });
await page.waitForTimeout(400);
await page.keyboard.press('Escape');
await page
  .locator('[aria-label^="Pose"]')
  .first()
  .evaluate((button) => button.click());
await page.getByRole('button', { name: 'More for the pose' }).evaluate((button) => button.click());
await page.getByRole('menuitem', { name: 'Edit the cut…' }).tap();
await page.waitForTimeout(600);
const savesAt = await bar.locator('.btn.primary').boundingBox();

check(
  savesAt.x >= 0 && savesAt.x + savesAt.width <= 658 && savesAt.y >= 0,
  'on the shortest phone on its side, what saves the cut is in sight',
);
await page.screenshot({ path: `${shots}/body-phone-short-cut.png` });

await finish();
