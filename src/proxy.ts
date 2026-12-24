import { NextResponse, type NextRequest } from "next/server";
import { REPORT_ID_PATTERN } from "@/lib/reports";
import { selectRows, supabaseConfigured } from "@/lib/server/supabase";

/**
 * The report page streams its data behind a Suspense fallback, so by the time it finds a missing
 * report the response is already a 200. This check runs first and rewrites unknown report links to
 * a route that does not exist, which renders the not-found page with a real 404 status.
 * If the lookup itself fails we let the request through: the page still handles it.
 */
export async function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2] ?? "";
  if (!REPORT_ID_PATTERN.test(id)) return NextResponse.rewrite(new URL("/report-not-found", request.url));
  if (!supabaseConfigured()) return NextResponse.next();
  try {
    const rows = await selectRows<{ id: string }>("reports", `id=eq.${encodeURIComponent(id)}&select=id&limit=1`);
    if (rows.length === 0) return NextResponse.rewrite(new URL("/report-not-found", request.url));
  } catch {
    // fall through
  }
  return NextResponse.next();
}

export const config = { matcher: "/r/:id" };
