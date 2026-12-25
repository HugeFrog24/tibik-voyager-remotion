/** Basic six-dot letter cells, verified against DBSV's published A–Z table.
 * Reading face: dots 1,2,3 down the left; 4,5,6 down the right.
 * Uppercase print labels identify the letters; these are not capital-prefixed words.
 */
export const BRAILLE_BOARD_YAW = Math.PI / 2;
export const BRAILLE_ALPHABET = [
  1, 3, 9, 25, 17, 11, 27, 19, 10, 26, 5, 7, 13, 29, 21, 15, 31, 23, 14, 30, 37,
  39, 58, 45, 61, 53,
].map((mask, i) => ({ letter: String.fromCharCode(65 + i), mask }));

export const brailleBoardCell = (i: number) => {
  const x = -0.78 + (i % 7) * 0.245,
    y = 0.47 - Math.floor(i / 7) * 0.39;
  return { x, y, labelX: x + 0.039, labelY: y + 0.09 };
};
export const brailleBoardDots = (i: number) => {
  const cell = brailleBoardCell(i);
  return [1, 2, 3, 4, 5, 6]
    .filter((n) => BRAILLE_ALPHABET[i].mask & (1 << (n - 1)))
    .map((number) => ({
      number,
      position: [
        cell.x + (number > 3 ? 0.078 : 0),
        cell.y - ((number - 1) % 3) * 0.078,
        0.045,
      ] as [number, number, number],
    }));
};
