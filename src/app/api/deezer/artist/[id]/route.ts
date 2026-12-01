import { NextResponse } from "next/server";
import { getDeezerArtist } from "@/lib/services/deezer";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const artist = await getDeezerArtist(id);
    return NextResponse.json(artist);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Artiste introuvable";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}