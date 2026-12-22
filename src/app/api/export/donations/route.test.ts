import { desc } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/db", () => ({ db: { select: vi.fn() } }));

import { auth } from "@/auth";
import { db } from "@/db";
import { donations } from "@/db/schema";
import { GET } from "./route";

const mockAuth = vi.mocked(auth);
const mockSelect = vi.mocked(db.select);

function mockRows(rows: unknown[]) {
  const orderBy = vi.fn().mockResolvedValue(rows);
  mockSelect.mockReturnValue({ from: () => ({ orderBy }) } as never);
  return orderBy;
}

/** `Response.text()` drops a leading BOM, so decode the bytes ourselves. */
async function body(res: Response) {
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(
    await res.arrayBuffer(),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/export/donations", () => {
  it("404s when there is no session", async () => {
    mockAuth.mockResolvedValue(null as never);
    const res = await GET();
    expect(res.status).toBe(404);
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it.each(["viewer", "editor"])("404s for a %s session", async (role) => {
    mockAuth.mockResolvedValue({ user: { role } } as never);
    const res = await GET();
    expect(res.status).toBe(404);
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it("returns a dated, uncached CSV attachment, newest first", async () => {
    mockAuth.mockResolvedValue({ user: { role: "admin" } } as never);
    const orderBy = mockRows([
      {
        name: "Asha Rao",
        businessName: null,
        amount: 5000,
        createdAt: new Date("2026-05-10T06:00:00Z"),
      },
    ]);

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="mdpva-donations-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(orderBy).toHaveBeenCalledWith(
      desc(donations.createdAt),
      donations.id,
    );
    expect(await body(res)).toBe(
      '\uFEFFName,Business name,Amount,Added\nAsha Rao,,5000,"10 May 2026, 11:30 am IST"',
    );
  });

  it("returns only the header when there are no donations", async () => {
    mockAuth.mockResolvedValue({ user: { role: "admin" } } as never);
    mockRows([]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await body(res)).toBe("\uFEFFName,Business name,Amount,Added\n");
  });
});
