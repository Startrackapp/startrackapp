import { NextResponse } from "next/server";
import { getPersonalizedNewReleases } from "@/lib/services/deezer";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Le format de la demande est invalide." },
      { status: 400 },
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("artistIds" in body) ||
    !Array.isArray(body.artistIds) ||
    body.artistIds.length > 6 ||
    body.artistIds.some(
      (id) =>
        typeof id !== "string" ||
        !/^\d{1,15}$/.test(id) ||
        Number(id) <= 0,
    )
  ) {
    return NextResponse.json(
      { error: "Les identifiants transmis sont invalides." },
      { status: 400 },
    );
  }

  try {
    const albums = await getPersonalizedNewReleases(body.artistIds);
    return NextResponse.json({ albums });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur Deezer";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
