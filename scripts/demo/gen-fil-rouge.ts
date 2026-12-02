/**
 * Génère le dossier fil rouge Altiverre 2026.
 *
 *   npx tsx scripts/demo/gen-fil-rouge.ts            écrit le paquet de comptes audités
 *   npx tsx scripts/demo/gen-fil-rouge.ts <dossier>  écrit aussi le FEC dans <dossier>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { NOM_FEC, construireModele, construirePaquet, genererLivres, serialiserPaquet, versFec } from "../../lib/demo/fil-rouge";

const modele = construireModele();
const paquet = construirePaquet(modele);
const cible = path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json");
writeFileSync(cible, serialiserPaquet(paquet));
console.log(`Paquet écrit : ${cible}\n${paquet.empreinte}`);

const sortie = process.argv[2];
if (sortie) {
  mkdirSync(sortie, { recursive: true });
  const fichier = path.join(sortie, NOM_FEC);
  writeFileSync(fichier, versFec(genererLivres(modele).ecritures));
  console.log(`FEC écrit : ${fichier} (${paquet.fichierDesEcritures.lignes} lignes)`);
}
