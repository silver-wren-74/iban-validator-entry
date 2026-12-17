// Bulk IBAN checksum validator: one pass over the input bytes.
// Per line: strip spaces, uppercase a-z; first two chars must be A-Z or the
// answer is "XX INVALID"; else "CC VALID" iff length 15..34, pattern
// ^[A-Z]{2}[0-9]{2}[A-Z0-9]+$, and the rearranged number (first 4 chars
// moved to the end, A-Z = 10..35) is 1 mod 97.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);

const len = buf.length;
let out = new Uint8Array(len + 1024);
let p = 0;

// Write "CC VALID\n" / "CC INVALID\n" as raw bytes.
function answer(a, b, valid) {
  if (p + 11 > out.length) {
    const bigger = new Uint8Array(out.length * 2);
    bigger.set(out);
    out = bigger;
  }
  out[p++] = a;
  out[p++] = b;
  out[p++] = 32;
  if (valid) {
    out[p++] = 86; out[p++] = 65; out[p++] = 76; out[p++] = 73; out[p++] = 68;
  } else {
    out[p++] = 73; out[p++] = 78; out[p++] = 86; out[p++] = 65;
    out[p++] = 76; out[p++] = 73; out[p++] = 68;
  }
  out[p++] = 10;
}

let n = 0; // normalized chars on this line (never exceeds 34: 35th is dead)
let c0 = 0;
let c1 = 0;
let head = 0; // value of first 4 chars expanded (2 letters + 2 digits)
let body = 0; // chars from index 4 on, reduced mod 97 only past 1e13
let pending = false; // any byte seen since the last LF

// Answer for a line scanned to its end. n >= 2 implies both leading chars
// are A-Z and the pattern held, else the line died earlier via the skip.
function emit() {
  if (n < 2) answer(88, 88, false);
  else if (n >= 15 && ((body % 97) * 27 + head) % 97 === 1) {
    answer(c0, c1, true); // 10^6 mod 97 = 27, head expands to 6 digits
  } else answer(c0, c1, false);
  n = 0;
  body = 0;
  pending = false;
}

for (let i = 0; i < len; i++) {
  const b = buf[i];
  if (b === 10) {
    emit();
    continue;
  }
  pending = true;
  if (b === 32) continue;
  const c = b >= 97 && b <= 122 ? b - 32 : b;
  // Once the answer is decided, jump to the LF with native memchr instead
  // of walking the rest of the line byte by byte.
  if (n === 0) {
    if (c < 65 || c > 90) {
      answer(88, 88, false);
      i = buf.indexOf(10, i);
      n = 0; body = 0; pending = false;
      if (i === -1) break;
      continue;
    }
    c0 = c;
    head = c - 55;
  } else if (n === 1) {
    if (c < 65 || c > 90) {
      answer(88, 88, false);
      i = buf.indexOf(10, i);
      n = 0; body = 0; pending = false;
      if (i === -1) break;
      continue;
    }
    c1 = c;
    head = head * 100 + (c - 55);
  } else if (n < 4) {
    if (c < 48 || c > 57) {
      answer(c0, c1, false);
      i = buf.indexOf(10, i);
      n = 0; body = 0; pending = false;
      if (i === -1) break;
      continue;
    }
    head = head * 10 + (c - 48);
  } else if (n === 34) {
    answer(c0, c1, false); // a 35th normalized char: too long whatever it is
    i = buf.indexOf(10, i);
    n = 0; body = 0; pending = false;
    if (i === -1) break;
    continue;
  } else if (c >= 48 && c <= 57) {
    body = body * 10 + (c - 48);
    if (body > 1e13) body %= 97; // body*100 stays exact below 2^53
  } else if (c >= 65 && c <= 90) {
    body = body * 100 + (c - 55);
    if (body > 1e13) body %= 97;
  } else {
    answer(c0, c1, false);
    i = buf.indexOf(10, i);
    n = 0; body = 0; pending = false;
    if (i === -1) break;
    continue;
  }
  n++;
}
if (pending) emit();

writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out.subarray(0, p));
