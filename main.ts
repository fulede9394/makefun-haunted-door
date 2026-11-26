// Funniest Sign on a Haunted Server Room Door — make.fun entry
// The program writes one line, the sign taped to the door, to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt) and then
// re-reads the file to prove the bytes on disk are exactly the sign.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";

// The house rules for this bounty, frozen so nothing mutates them.
const SIGN_SPEC = Object.freeze({
  minChars: 1,
  maxChars: 120,
  fileName: "entry.txt",
  defaultDir: "/output",
});

// The sign, in two beats: the warning first, the haunting second,
// so the punch (who the ghost blames) lands on the last word.
const SIGN_BEATS = Object.freeze([
  "DO NOT REBOOT THE RACK:",
  "the ghost in aisle 3 has been up for 47 days and blames you for the outage.",
]);

// Join the beats into the single line that goes on the door.
function assembleSignText(beats: readonly string[]): string {
  return beats.join(" ");
}

// Guard the line against the sealed scorer's gate: length, blankness,
// single-line shape, and no stray control characters.
function auditSign(text: string): void {
  const count = [...text].length;
  if (count < SIGN_SPEC.minChars || count > SIGN_SPEC.maxChars) {
    throw new Error(
      `sign must be ${SIGN_SPEC.minChars}-${SIGN_SPEC.maxChars} chars, got ${count}`,
    );
  }
  if (text.trim().length === 0) {
    throw new Error("sign must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("sign must be a single line");
  }
  if (/\p{Cc}/u.test(text)) {
    throw new Error("sign must not contain control characters");
  }
  if (!text.endsWith(".")) {
    throw new Error("sign must end with a period");
  }
}

// Where the sign goes: the harness dir, or /output when unset.
function pickDestination(): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || SIGN_SPEC.defaultDir;
  return resolve(dir, SIGN_SPEC.fileName);
}

// A short fingerprint of the text, printed as a receipt.
function sealText(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

// Write the sign, then read it back and compare byte for byte.
async function postSign(): Promise<void> {
  const text = assembleSignText(SIGN_BEATS);
  auditSign(text);
  const dest = pickDestination();
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, text, "utf8");
  const roundTrip = await readFile(dest, "utf8");
  if (roundTrip !== text) {
    throw new Error("round-trip mismatch: file on disk differs from the sign");
  }
  const chars = [...text].length;
  console.log(
    `sign posted: ${dest} (${chars} chars, sha256 ${sealText(text).slice(0, 12)})`,
  );
  console.log(text);
}

await postSign();
