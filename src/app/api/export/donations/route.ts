import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { db } from "@/db";
import { donations } from "@/db/schema";
import { donationsToCsv } from "@/lib/csv/donation-csv";
import { hasRole } from "@/lib/rbac";

/** Admin-only CSV export of every donation, newest first. */
export async function GET() {
  const session = await auth();
  if (!session?.user || !hasRole(session.user.role, "admin")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const rows = await db
    .select({
      name: donations.name,
      businessName: donations.businessName,
      amount: donations.amount,
      createdAt: donations.createdAt,
    })
    .from(donations)
    .orderBy(desc(donations.createdAt), donations.id);

  const csv = donationsToCsv(rows);
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mdpva-donations-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
