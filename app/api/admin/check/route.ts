import { isAdminSession } from "@/lib/adminSession";
import { NextResponse } from "next/server";

export async function GET() {


  const isAdmin =
    await isAdminSession();

  return NextResponse.json({
    authorized: isAdmin,
  });
}