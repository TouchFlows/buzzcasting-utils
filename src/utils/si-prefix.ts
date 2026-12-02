/**
 * Shared SI-prefix table for the package's number abbreviators.
 *
 * `intToString`, `abbr` and `numberFormatter` each carried their own copy of
 * this table (and of the trailing-zero regex), and the copies disagreed: two
 * used "G" for 1e9 and one used "B". The values are unchanged - only the
 * duplication and the drift are gone.
 */
export interface ISiPrefix {
  readonly v: number;
  readonly s: string;
}

export const SI_PREFIXES: readonly ISiPrefix[] = [
  { v: 1, s: "" },
  { v: 1e3, s: "k" },
  { v: 1e6, s: "M" },
  { v: 1e9, s: "G" },
  { v: 1e12, s: "T" },
  { v: 1e15, s: "P" },
  { v: 1e18, s: "E" },
  { v: 1e21, s: "Z" },
  { v: 1e24, s: "Y" },
];

/** Same table, but 1e9 reads "B" (billions) instead of "G". */
export const SI_PREFIXES_BILLION: readonly ISiPrefix[] = SI_PREFIXES.map(
  (prefix) => (prefix.v === 1e9 ? { v: 1e9, s: "B" } : prefix),
);

/** Strips a trailing ".0", ".00", ... or ".10" -> ".1" from a fixed-point string. */
export const TRAILING_ZEROS = /\.0+$|(\.\d*[1-9])0+$/;

/**
 * Picks the largest prefix not greater than `num` and formats `num / prefix`,
 * keeping the `.toFixed(digits)` + trailing-zero-trim behaviour both callers
 * relied on.
 */
export const formatWithPrefix = (
  num: number,
  digits: number,
  prefixes: readonly ISiPrefix[],
): string => {
  let index: number;
  for (index = prefixes.length - 1; index > 0; index--) {
    if (num >= prefixes[index].v) {
      break;
    }
  }

  return (
    (num / prefixes[index].v)
      .toFixed(digits)
      .replace(TRAILING_ZEROS, "$1") + prefixes[index].s
  );
};
