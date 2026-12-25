import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { CodemodsInternals, type CodemodValue } from "@remotion/codemods";

/** Use Studio's own source reader, so a renderable but unsavable preset fails. */
export const readPresetProps = (source: string, id: string) => {
  const status = CodemodsInternals.computeCanUpdateDefaultPropsFromContent(
    source,
    id,
    null,
  );
  assert.ok(
    status.canUpdate,
    `${id}: ${status.canUpdate ? "" : status.reason}`,
  );
  return status.currentDefaultProps as Record<string, CodemodValue>;
};

const canonical = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(canonical)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.entries(value)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
            .map(([key, child]) => [key, canonical(child)]),
        )
      : value;

/** Hash values, rather than JSX formatting or the former metadata references. */
export const presetHash = (value: unknown) =>
  createHash("sha256")
    .update(JSON.stringify(canonical(value)))
    .digest("hex");
