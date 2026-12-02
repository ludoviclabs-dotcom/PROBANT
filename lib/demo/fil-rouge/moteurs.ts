/**
 * Dossier fil rouge — résultats des moteurs réels de PROBANT.
 *
 * Rien n'est recopié ici : chaque valeur sort d'un moteur exécuté sur le
 * dossier (règles du fichier des écritures, rapprochements par cycle, seuils,
 * impôt sur les sociétés). Le paquet de comptes audités les fige, et les
 * tests vérifient qu'une nouvelle exécution redonne le même paquet.
 */
import { computeMateriality } from "@/lib/audit/materiality";
import { parseFec } from "@/lib/fec/parser";
import { rapprocher } from "@/lib/rapprochement";
import { hasBlockingIngestionFinding, runRules } from "@/lib/rules-engine";
import { versFec } from "./fec";
import { controleImpot } from "./impot";
import { NOM_FEC, SIREN_FICTIF, type genererLivres } from "./ledger";
import type { ModeleFilRouge } from "./model";
import { DATE_REFERENCE, construireCycles } from "./pieces";

export function executerMoteurs(m: ModeleFilRouge, livres: ReturnType<typeof genererLivres>) {
  const parsed = parseFec(versFec(livres.ecritures));
  const constats = runRules({ parsed, entries: parsed.entries, nomFichier: NOM_FEC, siren: SIREN_FICTIF, referentielVersion: "fil-rouge" });
  const seuils = computeMateriality({ chiffreAffaires: m["2026_presente"].cr.ca });
  if (!seuils) throw new Error("Seuils non calculables");
  return {
    fichierDesEcritures: {
      lignesLues: parsed.entries.length,
      erreursDeLecture: parsed.parseErrors.length,
      admissible: !hasBlockingIngestionFinding(constats),
      observations: constats
        .map((c) => ({ regle: c.ruleId, gravite: c.severity, titre: c.titre, lignes: c.lignesSource?.length ?? 0 }))
        .sort((a, b) => a.regle.localeCompare(b.regle)),
    },
    seuils: { base: seuils.base, baseMontant: seuils.baseMontant, taux: seuils.taux, signification: seuils.significativite, planification: seuils.performance, remontee: seuils.trivialite },
    rapprochements: construireCycles(m, livres).map((c) => {
      const r = rapprocher(c.source, c.cible, c.config, { dateReference: DATE_REFERENCE });
      return { cycle: c.cycle, ecart: r.ecartGlobal, groupesEnEcart: r.groupes.filter((g) => g.statut === "ecart").length, points: c.points };
    }),
    impot: { presente: controleImpot(m, "2026_presente"), audite: controleImpot(m, "2026_audite") },
  };
}

export type ResultatsMoteurs = ReturnType<typeof executerMoteurs>;
