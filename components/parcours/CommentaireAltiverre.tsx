"use client";

/**
 * Commentaire d'auditeur réservé au dossier Altiverre SAS 2026 : sur un écran partagé entre dossiers (Dépôt,
 * Cloisons, Cartographie des risques), il ne s'affiche que lorsque le dossier actif est Altiverre. Sur DEMO SA,
 * un scénario ou un dossier de session, rien n'est rendu : ces analyses ne parlent que de ce dossier.
 */
import { ALTIVERRE_DOSSIER_ID } from "@/lib/demo/fil-rouge/identite";
import type { Analyse } from "@/lib/demo/fil-rouge/analyses";
import { useOptionalActiveDossier } from "@/lib/dossier/client";
import { CommentaireAuditeur } from "./CommentaireAuditeur";

export function CommentaireAltiverre({ analyse, portee }: { analyse: Analyse; portee: string }) {
  const actif = useOptionalActiveDossier();
  if (actif?.context.dossierId !== ALTIVERRE_DOSSIER_ID) return null;
  return <CommentaireAuditeur analyse={analyse} portee={portee} />;
}
