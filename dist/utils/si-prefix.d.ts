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
export declare const SI_PREFIXES: readonly ISiPrefix[];
/** Same table, but 1e9 reads "B" (billions) instead of "G". */
export declare const SI_PREFIXES_BILLION: readonly ISiPrefix[];
/** Strips a trailing ".0", ".00", ... or ".10" -> ".1" from a fixed-point string. */
export declare const TRAILING_ZEROS: RegExp;
/**
 * Picks the largest prefix not greater than `num` and formats `num / prefix`,
 * keeping the `.toFixed(digits)` + trailing-zero-trim behaviour both callers
 * relied on.
 */
export declare const formatWithPrefix: (num: number, digits: number, prefixes: readonly ISiPrefix[]) => string;
