import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import {
  BRAILLE_ALPHABET,
  BRAILLE_BOARD_YAW,
  brailleBoardCell,
  brailleBoardDots,
} from "../src/neighborhood/brailleAlphabet.ts";
const reference = JSON.parse(
  readFileSync("tests/fixtures/braille-alphabet-reference.json", "utf8"),
);

test("all 26 raised-dot letters match the independent DBSV dot-number reference and their print labels", () => {
  assert.deepEqual(
    BRAILLE_ALPHABET.map((c) => c.letter),
    Object.keys(reference.dots),
  );
  for (let i = 0; i < 26; i++)
    assert.deepEqual(
      brailleBoardDots(i).map((d) => d.number),
      reference.dots[BRAILLE_ALPHABET[i].letter],
      BRAILLE_ALPHABET[i].letter,
    );
});

test("mounted board reads from the front: correct left/right columns and row order, with the print label above each cell", () => {
  const camera = new PerspectiveCamera(65, 1, 0.01, 10);
  camera.position.set(3, 0, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const screen = (x: number, y: number) =>
    new Vector3(x, y, 0.045)
      .applyAxisAngle(new Vector3(0, 1, 0), BRAILLE_BOARD_YAW)
      .project(camera);
  for (let i = 0; i < 26; i++) {
    const c = brailleBoardCell(i),
      left = screen(c.x, c.y),
      right = screen(c.x + 0.078, c.y),
      lower = screen(c.x, c.y - 0.156),
      label = screen(c.labelX, c.labelY);
    assert.ok(
      left.x < right.x && left.y > lower.y,
      "not mirrored or upside down",
    );
    assert.ok(
      label.x > left.x && label.x < right.x && label.y > left.y,
      "label must sit over its own cell",
    );
  }
});
