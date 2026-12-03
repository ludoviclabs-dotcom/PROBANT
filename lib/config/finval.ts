// Site FinVal Studio, qui valorise les comptes qu'audite PROBANT. Seule adresse de base à changer si le site déménage.

/** Adresse de base du site FinVal Studio (sans barre finale). */
export const FINVAL_BASE_URL = "https://fin-val-studio.vercel.app";

/**
 * Parcours de valorisation d'Altiverre SAS en quatre étapes (`app/parcours/page.tsx` de FinVal Studio) : des comptes
 * audités que PROBANT exporte à la fourchette de valeur.
 */
export const FINVAL_PARCOURS_URL = `${FINVAL_BASE_URL}/parcours`;
