import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = Date.now();

  try {
    const { error } = await supabase
      .from("spots")
      .select("id")
      .limit(1)
      .abortSignal(AbortSignal.timeout(5000));

    if (error) throw error;

    return Response.json(
      {
        status: "ok",
        database: "connected",
        responseTime: Date.now() - start,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return Response.json(
      {
        status: "error",
        database: "unavailable",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}