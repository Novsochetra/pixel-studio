// What the flows of cutting share: the screen point over a pixel of the example, a part's size
// in the list, and how many pixels are selected.
export const canvasOf = (page) => page.locator('.canvas-holder canvas');

export async function over(page, [x, y]) {
  const box = await canvasOf(page).boundingBox();
  const scale = box.width / 160;

  return [box.x + (x + 0.5) * scale, box.y + (y + 0.5) * scale];
}

export const partRow = (page, name) =>
  page.locator('.cut-part', { has: page.getByRole('button', { name: `Pick ${name}` }) });

export const sizeOf = (page, name) => partRow(page, name).locator('.cut-size').textContent();

export async function selected(page) {
  const count = page.locator('.cut-count');

  return (await count.count()) ? parseInt(await count.textContent(), 10) : 0;
}

export async function loopRound(page, corners) {
  const points = await Promise.all(corners.map((corner) => over(page, corner)));

  await page.mouse.move(...points[0]);
  await page.mouse.down();

  for (const point of [...points.slice(1), points[0]]) {
    await page.mouse.move(...point, { steps: 4 });
  }

  await page.mouse.up();
}
