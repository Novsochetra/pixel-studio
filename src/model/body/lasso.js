// A lasso is the loop a drag draws, in canvas pixels (fractions allowed). A pixel is inside when
// its middle is: a ray from it crosses the loop an odd number of times.
export function insideLoop(loop, [x, y]) {
  let inside = false;

  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[j];

    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  }

  return inside;
}
