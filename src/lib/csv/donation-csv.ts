import Papa from "papaparse";

import { formatDateTimeIST } from "@/lib/format-date";
import { escapeCsvCell } from "@/lib/validation/text-safety";

export interface ExportableDonation {
  name: string;
  businessName: string | null;
  /** Whole rupees. */
  amount: number;
  createdAt: Date;
}

/** Excel reads a CSV as ANSI unless it starts with this, garbling Kannada. */
const UTF8_BOM = "\uFEFF";

const HEADERS = ["Name", "Business name", "Amount", "Added"];

/** Serialise donations to CSV, in the order given. */
export function donationsToCsv(donations: ExportableDonation[]): string {
  // Text cells are formula-escaped; the amount stays a number so it can be summed.
  const data = donations.map((d) => [
    escapeCsvCell(d.name),
    escapeCsvCell(d.businessName ?? ""),
    d.amount,
    formatDateTimeIST(d.createdAt),
  ]);
  return UTF8_BOM + Papa.unparse({ fields: HEADERS, data }, { newline: "\n" });
}
