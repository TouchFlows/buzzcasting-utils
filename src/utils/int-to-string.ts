import type { ISiPrefix } from "./si-prefix";
import { formatWithPrefix, SI_PREFIXES, SI_PREFIXES_BILLION } from "./si-prefix";

/* `num` may arrive already formatted ("1 234 €", "1.2k"), so anything that is
 * not a number is reduced to its numeric characters first. */
const toNumber = (num: any) =>
  Object.prototype.toString.call(num) === "[object String]"
    ? Number.parseFloat(num.toString().replace(/[^0-9.]/g, ""))
    : num;

const abbreviate = (
  num: any,
  digits: number,
  locale: string,
  prefixes: readonly ISiPrefix[],
): string => {
  if (num === undefined) {
    return "";
  }
  const value = toNumber(num);

  if (value < 1000) {
    // Small values are never abbreviated, only rounded/tabbed off.
    return Math.round(value) === value ? value : value.toFixed(digits);
  }

  /* The number is used as a number here. Re-reading its string form stripped
   * the "e+24" in exponential notation and silently divided garbage below 1e3:
   * 1e24 came out as "0k" rather than "1Y". */
  return formatWithPrefix(value, digits, prefixes);
};

/**
 * Abbreviates a large number with SI-style suffixes, "G" for billions.
 * `1234 -> "1.2k"`.
 */
export const intToString = (
  num: any,
  digits: number = 0,
  abbreviateNumbers: boolean = true,
  locale: string = "en",
): string => {
  if (num === undefined) {
    return "";
  }
  if (abbreviateNumbers === false) {
    return toNumber(num).toLocaleString(locale);
  }
  return abbreviate(num, digits, locale, SI_PREFIXES);
};

/**
 * Same as `intToString`, except 1e9 reads "B" (billions) rather than "G".
 */
export const abbr = (
  num: any,
  digits: number = 0,
  abbreviateNumbers: boolean = true,
  locale: string = "en",
): string => {
  if (num === undefined) {
    return "";
  }
  if (abbreviateNumbers === false) {
    return toNumber(num).toLocaleString(locale);
  }
  return abbreviate(num, digits, locale, SI_PREFIXES_BILLION);
};
