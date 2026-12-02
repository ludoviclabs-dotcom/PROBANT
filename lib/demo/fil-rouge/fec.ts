/**
 * Dossier fil rouge — sérialisation des livres au format du fichier des
 * écritures comptables (dix-huit rubriques, tabulation, montants à la virgule).
 */
import { FEC_COLUMNS } from "@/lib/canonical-model";
import { JOURNAUX, PLAN_COMPTES, libelleTiers, type Ecriture } from "./ledger";

const montant = (n: number) => `${n},00`;

export function versFec(ecritures: Ecriture[]): string {
  const lignes: string[] = [FEC_COLUMNS.join("\t")];
  ecritures.forEach((e, i) => {
    const num = String(i + 1).padStart(6, "0");
    for (const l of e.lignes) {
      const lib = PLAN_COMPTES[l.compte];
      if (!lib) throw new Error(`Compte ${l.compte} absent du plan de comptes du dossier`);
      lignes.push([
        e.journal, JOURNAUX[e.journal], num, e.date,
        l.compte, lib, l.aux ?? "", l.aux ? libelleTiers(l.aux) : "",
        e.piece, e.date, e.libelle,
        montant(l.debit), montant(l.credit),
        l.lettre ?? "", l.dateLettrage ?? "", e.date, "", "",
      ].join("\t"));
    }
  });
  return `${lignes.join("\r\n")}\r\n`;
}
