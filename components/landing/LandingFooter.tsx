import s from "./landing.module.css";

/** Pied de page : rappel du périmètre (sociétés fictives, aucune certification) et versions réellement chargées. */
export function LandingFooter({ dossier, engineVersion, referentiel, cycles }: { dossier: string; engineVersion: string; referentiel: string; cycles: number }) {
  return (
    <footer className={s.footer}>
      <div className={s.footerBrand}>
        <span className={s.footerWord}>PROBANT</span>
        <span>Démonstration de revue analytique des états financiers français.</span>
      </div>
      <div className={s.footerNote}>
        <span>Dossier de démonstration : sociétés fictives ({dossier} ; illustrations DEMO SA, exercice 2024). Aucun résultat ne vaut certification ni avis juridique.</span>
        <span className={s.footerMeta}>
          moteur {engineVersion} · référentiel {referentiel} · {cycles} cycles · revue requise
        </span>
      </div>
    </footer>
  );
}
