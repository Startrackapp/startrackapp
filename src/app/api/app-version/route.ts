import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const buildId = (
      await readFile(join(process.cwd(), ".next", "BUILD_ID"), "utf8")
    ).trim();
    return NextResponse.json(
      { buildId },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      return NextResponse.json(
        { buildId: "development" },
        { headers: { "Cache-Control": "no-store, max-age=0" } },
      );
    }

    console.error("Impossible de lire la version de l’application.", error);
    return NextResponse.json(
      { error: "Impossible de vérifier les mises à jour." },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }
}
