import Link from "next/link";
import { Logo } from "@/components/charte/Logo";
import s from "./landing.module.css";

/** En-tête de la landing : repère PROBANT, six ancres de lecture (dès 1080 px) et l'entrée dans le dossier. */
export function LandingHeader() {
  return (
    <header className={s.header}>
      <Link href="/" aria-label="PROBANT" className={s.brand}>
        <Logo size="md" />
      </Link>
      <nav aria-label="Sections" className={s.nav}>
        <a href="#contexte" className={s.navLink}>Contexte</a>
        <a href="#couches" className={s.navLink}>Méthodologie</a>
        <a href="#cloisons" className={s.navLink}>Revue par cloison</a>
        <a href="#preuve" className={s.navLink}>Dossier de preuve</a>
        <a href="#normatif" className={s.navLink}>Audit Normatif 360</a>
        <a href="#livrables" className={s.navLink}>Livrables</a>
      </nav>
      <Link href="/dashboard/synthese" className={s.demoLink}>Ouvrir le dossier →</Link>
    </header>
  );
}
