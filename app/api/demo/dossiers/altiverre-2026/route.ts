import { NextResponse } from "next/server";
import { getDossierAltiverre } from "@/lib/demo/fil-rouge/dossier";

/**
 * Snapshot du dossier par défaut « Altiverre SAS 2026 », société fictive.
 *
 * Lecture seule et sans donnée personnelle : le dossier est construit par le
 * pipeline d'import réel à partir du générateur déterministe du dossier fil
 * rouge, comme DEMO SA est construit à partir de son jeu de données. La route
 * est statique : même code, même snapshot, même empreinte.
 */
export const runtime = "nodejs";
export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json(await getDossierAltiverre());
}
