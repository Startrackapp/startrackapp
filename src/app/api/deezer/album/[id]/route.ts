import { NextResponse } from "next/server";
import { getDeezerAlbum } from "@/lib/services/deezer";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const album = await getDeezerAlbum(id);
    return NextResponse.json(album);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Album introuvable";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}