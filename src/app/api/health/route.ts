import { NextResponse } from "next/server";
import { getAppMode } from "@/lib/app-mode";
import { checkDbHealth } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = getAppMode();
  try {
    const health = await checkDbHealth();
    return NextResponse.json({
      ok: true,
      mode,
      database: health.database,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode,
        error: "Database unavailable",
      },
      { status: 503 },
    );
  }
}
