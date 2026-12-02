import { formatWithPrefix, SI_PREFIXES } from "./si-prefix";

/**
 * SI-prefix abbreviation ("G" for billions) used by the hashtag/dynamics tables.
 * Kept as its own exported name because callers import it alongside
 * `intToString` for a different field style.
 */
export function numberFormatter(num: number, digits: number) {
  return formatWithPrefix(num, digits, SI_PREFIXES);
}
