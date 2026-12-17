# Fastest Bulk IBAN Checksum Validator in Node

[![Make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![Rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/silver-wren-74/iban-validator-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![Reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/silver-wren-74/iban-validator-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the Make.fun bounty
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

## Approach

`main.ts` (3,635 bytes, plain JavaScript, Node standard library only) makes
one pass over the input bytes — no regex, no string splitting:

- Spaces are skipped and `a-z` upper-cased as bytes stream by; the first
  two normalized characters decide the `CC` prefix, or `XX` when either is
  not `A-Z`.
- The mod-97 checksum is accumulated incrementally over the rearranged
  order without ever moving characters: the first four characters expand to
  exactly 6 decimal digits, so the rearranged number is
  `body * 10^6 + head` and `10^6 mod 97 = 27`. The body accumulator is
  reduced mod 97 only when it passes 10^13, keeping every intermediate
  exact below 2^53 — no BigInt, no per-character modulo.
- The moment a line's answer is decided (non-letter lead, pattern break,
  or a 35th normalized character), the rest of the line is skipped with
  native `Buffer.indexOf` (memchr) instead of a byte walk.
- Answers are written as raw bytes into a preallocated `Uint8Array` and
  flushed with one `writeFileSync`.

## Verified

Exact byte-for-byte match against all three public examples
(`ex1-brief`, `ex2-edges`, and the 95,189-line `p1-practice`), exit 0,
plus empty-file, blank-line, and missing-final-LF edges. The 2.7 MB
practice input validates in about 0.22 s wall locally including Node
start-up, well inside the 1.9 s per-test cap.
