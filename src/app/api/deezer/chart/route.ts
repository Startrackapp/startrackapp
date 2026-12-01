import { NextResponse } from "next/server";
import { getHomeCatalog } from "@/lib/services/deezer";

export async function GET() {
  try {
    const data = await getHomeCatalog();
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur Deezer";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}