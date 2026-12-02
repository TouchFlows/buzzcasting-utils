import { describe, expect, it } from "vitest";
import { abbr, intToString } from "../src/utils/int-to-string";
import { numberFormatter } from "../src/utils/number-formatter";

/* These lock in the behaviour the three formerly-separate SI tables had, so the
 * shared table in si-prefix.ts cannot drift from it again. */
describe("intToString", () => {
  it("abbreviates thousands, millions and up", () => {
    expect(intToString(1234, 1)).toEqual("1.2k");
    expect(intToString(1500000, 1)).toEqual("1.5M");
    expect(intToString(1e12)).toEqual("1T");
  });

  it("uses G for billions, where abbr uses B", () => {
    expect(intToString(1e9)).toEqual("1G");
    expect(abbr(1e9)).toEqual("1B");
  });

  it("does not abbreviate values below 1000", () => {
    expect(intToString(999)).toEqual(999);
    expect(intToString(999.5, 1)).toEqual("999.5");
  });

  it("reduces a pre-formatted string to its digits first", () => {
    expect(intToString("1234")).toEqual("1k");
    expect(intToString("1 234,5")).toEqual("12k");
  });

  it("groups thousands when abbreviating is off", () => {
    expect(intToString(1234, 0, false)).toEqual("1,234");
  });

  it("keeps returning an empty string for undefined", () => {
    expect(intToString(undefined)).toEqual("");
    expect(abbr(undefined)).toEqual("");
  });

  /* Regression: these used to be re-parsed from `Number#toString()`, which is
   * exponential above 1e20 - "1e+24" lost its exponent and came out as "0k". */
  it("handles values at and above 1e21 without exponential-notation damage", () => {
    expect(intToString(1e21)).toEqual("1Z");
    expect(intToString(5e23)).toEqual("500Z");
    expect(intToString(1e24)).toEqual("1Y");
  });
});

describe("numberFormatter", () => {
  it("abbreviates with the same prefixes as intToString", () => {
    expect(numberFormatter(1500, 1)).toEqual("1.5k");
    expect(numberFormatter(1e9, 0)).toEqual("1G");
    expect(numberFormatter(999, 0)).toEqual("999");
  });
});
