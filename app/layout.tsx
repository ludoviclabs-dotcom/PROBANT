import { Suspense } from "react";
import { DossierRouteBoundary } from "@/components/probant/DossierRouteBoundary";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { GuidedTour } from "@/components/probant/GuidedTour";
import { AxeCoreDevTools } from "@/components/probant/AxeCoreDevTools";
import { WebVitalsReporter } from "@/components/probant/WebVitalsReporter";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "PROBANT — Démonstration de revue analytique des états financiers",
  description:
    "Dossier de démonstration sur une société fictive, Altiverre SAS : contexte du dossier, méthode de revue du FEC par cloison, livrables d'audit. Aucun résultat ne vaut certification.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`dark ${inter.variable} ${jetbrainsMono.variable}`}>
      <body>
        <Suspense fallback={<p role="status">Lecture du contexte…</p>}><DossierRouteBoundary>{children}</DossierRouteBoundary></Suspense>
        <GuidedTour />
        <AxeCoreDevTools />
        <WebVitalsReporter />
      </body>
    </html>
  );
}
