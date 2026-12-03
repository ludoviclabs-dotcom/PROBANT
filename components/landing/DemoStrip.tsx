import Link from "next/link";
import s from "./landing.module.css";

/**
 * Bandeau d'accueil : dit d'emblée que le site est une démonstration sur une société fictive et donne l'entrée
 * directe vers le parcours d'audit. Une ligne, un filet, aucun aplat de couleur.
 */
export function DemoStrip({ dossier, href }: { dossier: string; href: string }) {
  return (
    <div role="note" aria-label="Dossier de démonstration" className={s.strip}>
      <span className={s.stripStrong}>Dossier de démonstration, société fictive</span>
      <span>{dossier}</span>
      <Link href={href} className={s.stripLink}>
        Ouvrir le parcours d’audit →
      </Link>
    </div>
  );
}
