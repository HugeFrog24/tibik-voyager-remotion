import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const hashFile = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
