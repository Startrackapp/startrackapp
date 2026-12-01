import { NextRequest, NextResponse } from "next/server";
import { searchDeezerCatalog } from "@/lib/services/deezer";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    const data = await searchDeezerCatalog(q);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur Deezer";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}