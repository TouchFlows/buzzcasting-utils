/**
 * Abbreviates a large number with SI-style suffixes, "G" for billions.
 * `1234 -> "1.2k"`.
 */
export declare const intToString: (num: any, digits?: number, abbreviateNumbers?: boolean, locale?: string) => string;
/**
 * Same as `intToString`, except 1e9 reads "B" (billions) rather than "G".
 */
export declare const abbr: (num: any, digits?: number, abbreviateNumbers?: boolean, locale?: string) => string;
