import { NextResponse } from "next/server";
import { getPersonalizedRecommendations } from "@/lib/services/deezer";

const isDeezerId = (value: unknown): value is string =>
  typeof value === "string" && /^\d{1,15}$/.test(value) && Number(value) > 0;

const isDeezerIdList = (
  value: unknown,
  maximumLength: number,
): value is string[] =>
  Array.isArray(value) &&
  value.length <= maximumLength &&
  value.every(isDeezerId);

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Le format de la demande est invalide." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("artistIds" in body) ||
    !("excludedAlbumIds" in body) ||
    !isDeezerIdList(body.artistIds, 6) ||
    !isDeezerIdList(body.excludedAlbumIds, 250)
  ) {
    return NextResponse.json({ error: "Les identifiants transmis sont invalides." }, { status: 400 });
  }

  try {
    const albums = await getPersonalizedRecommendations(
      body.artistIds,
      body.excludedAlbumIds,
    );
    return NextResponse.json({ albums });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur Deezer";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
