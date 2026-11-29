import { z } from "zod";
import { NextResponse } from "next/server";
import { requireUser, route } from "@/lib/api";
import { exportReportCsv } from "@/lib/reports";

const querySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectId: z.string().uuid().optional(),
});

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const params = Object.fromEntries(
    Object.entries(Object.fromEntries(new URL(req.url).searchParams)).filter(
      ([, value]) => value !== "",
    ),
  );
  const filters = querySchema.parse(params);
  const { csv, from, to } = await exportReportCsv(user, filters);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="taskflow-report-${from}-${to}.csv"`,
    },
  });
});
