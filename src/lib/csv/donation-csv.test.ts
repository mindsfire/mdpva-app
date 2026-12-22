import Papa from "papaparse";
import { describe, expect, it } from "vitest";

import { donationsToCsv, type ExportableDonation } from "./donation-csv";

function donation(
  overrides: Partial<ExportableDonation> = {},
): ExportableDonation {
  return {
    name: "Asha Rao",
    businessName: "Asha Studio",
    amount: 125000,
    createdAt: new Date("2026-03-31T20:00:00Z"),
    ...overrides,
  };
}

function parse(csv: string): string[][] {
  return Papa.parse<string[]>(csv.slice(1)).data;
}

describe("donationsToCsv", () => {
  it("starts with a UTF-8 BOM", () => {
    expect(donationsToCsv([donation()]).startsWith("\uFEFFName,")).toBe(true);
  });

  it("writes the columns, with a plain amount and an IST timestamp", () => {
    expect(parse(donationsToCsv([donation()]))).toEqual([
      ["Name", "Business name", "Amount", "Added"],
      ["Asha Rao", "Asha Studio", "125000", "1 Apr 2026, 1:30 am IST"],
    ]);
  });

  it("leaves a missing business name empty and keeps Kannada text", () => {
    const [, row] = parse(
      donationsToCsv([donation({ name: "ಆಶಾ ರಾವ್", businessName: null })]),
    );
    expect(row.slice(0, 2)).toEqual(["ಆಶಾ ರಾವ್", ""]);
  });

  it("neutralises formulas in text cells", () => {
    const [, row] = parse(
      donationsToCsv([
        donation({ name: "=HYPERLINK(1)", businessName: "@SUM(A1)" }),
      ]),
    );
    expect(row.slice(0, 2)).toEqual(["'=HYPERLINK(1)", "'@SUM(A1)"]);
  });

  it("writes only the header for no donations", () => {
    expect(donationsToCsv([])).toBe("\uFEFFName,Business name,Amount,Added\n");
  });
});
