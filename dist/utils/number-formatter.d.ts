/**
 * SI-prefix abbreviation ("G" for billions) used by the hashtag/dynamics tables.
 * Kept as its own exported name because callers import it alongside
 * `intToString` for a different field style.
 */
export declare function numberFormatter(num: number, digits: number): string;
