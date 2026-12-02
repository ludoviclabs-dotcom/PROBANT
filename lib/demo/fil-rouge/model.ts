/**
 * Dossier fil rouge « Altiverre SAS » — modèle comptable sur trois exercices.
 *
 * Société fictive. Tous les montants sont en euros entiers. Le modèle produit
 * les comptes 2024 et 2025, puis deux versions de 2026 : les comptes présentés
 * (livres de la société, portés par le FEC) et les comptes audités (après les
 * ajustements acceptés). Chaque bouclage est vérifié par `verifierBouclages`.
 *
 * Ce fichier est une donnée de démonstration, pas un moteur : il ne remplace
 * ni le moteur d'impôt ni les règles. Les conventions fiscales et sociales
 * retenues (participation, forfait social, contribution sociale) sont celles
 * de la spécification du dossier et restent à faire confirmer.
 */

const K = 1000;

/** Arrondi à l'euro le plus proche d'une fraction num/den, 0,50 compté pour 1. */
function arrondi(num: bigint, den: bigint): number {
  if (den < 0n) return arrondi(-num, -den);
  if (num >= 0n) return Number((2n * num + den) / (2n * den));
  return -Number((2n * -num + den) / (2n * den));
}

export const CONVENTIONS = {
  tauxIs: { num: 25n, den: 100n },
  tauxContributionSociale: { num: 33n, den: 1000n },
  abattementContributionSociale: 763_000,
  tauxForfaitSocial: { num: 20n, den: 100n },
  tauxReductionMecenat: { num: 60n, den: 100n },
} as const;

export interface Bilan {
  immo_brut: number; immo_amort: number;
  stock_mp: number; stock_pf: number; stock_march: number; dep_stocks: number;
  clients_brut: number; dep_clients: number;
  tva_deductible: number; autres_creances: number; cca: number;
  cash: number;
  provisions: number;
  emprunts: number; cc_associes: number;
  fournisseurs: number; frs_immos: number;
  dettes_sociales: number; participation_due: number; forfait_du: number;
  tva_a_payer: number; is_du: number; autres_impots: number;
  autres_dettes: number; pca: number;
  capital: number; reserve_legale: number; reserves_ran: number; resultat: number;
}

export interface EntreesExercice {
  ventes_march: number; prod_vendue: number; subventions: number; autres_produits: number;
  rep_stocks: number; rep_clients: number; rep_risques: number;
  achats_march: number; achats_mp: number; externes: number; impots_taxes: number;
  salaires: number; charges_sociales: number;
  dap_amort: number; dot_risques: number; dot_stocks: number; dot_clients: number; autres_charges: number;
  interets: number; produits_fin: number;
  amendes: number; prix_cession: number; immo_cedee_brut: number; immo_cedee_amort: number;
  capex: number; rebut: number; emprunts_nouveaux: number; emprunts_rembourses: number; dividendes: number;
  stock_mp: number; stock_pf: number; stock_march: number;
  clients_brut: number; tva_deductible: number; autres_creances: number; cca: number;
  fournisseurs: number; frs_immos: number; dettes_sociales: number; tva_a_payer: number;
  autres_impots: number; autres_dettes: number; pca: number;
  taxe_vehicules: number; amort_excedentaires: number; dons: number;
}

type Classement = { amendes: "expl" | "exc"; cession: "expl" | "exc" };

function enEuros<T extends Record<string, number>>(o: T): T {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * K])) as T;
}

/** Bilan d'ouverture au 31/12/2023 ; les réserves sont la variable d'équilibre. */
const OUVERTURE = enEuros({
  immo_brut: 79_600, immo_amort: 43_200,
  stock_mp: 5_100, stock_pf: 3_930, stock_march: 560, dep_stocks: 300,
  clients_brut: 13_150, dep_clients: 250,
  tva_deductible: 1_150, autres_creances: 420, cca: 310,
  cash: 3_300,
  provisions: 600,
  emprunts: 33_700, cc_associes: 300,
  fournisseurs: 7_600, frs_immos: 600,
  dettes_sociales: 2_900, participation_due: 1_050, forfait_du: 210,
  tva_a_payer: 1_900, is_du: 150, autres_impots: 210,
  autres_dettes: 380, pca: 150,
  capital: 5_000, reserve_legale: 500, resultat: 5_600,
});
const IS_2023 = 2_050 * K;

export const ENTREES: Record<2024 | 2025 | 2026, EntreesExercice> = {
  2024: enEuros({
    ventes_march: 2_800, prod_vendue: 75_800, subventions: 180, autres_produits: 90,
    rep_stocks: 100, rep_clients: 70, rep_risques: 90,
    achats_march: 2_050, achats_mp: 28_300, externes: 14_100, impots_taxes: 1_300,
    salaires: 13_100, charges_sociales: 5_400,
    dap_amort: 3_900, dot_risques: 150, dot_stocks: 120, dot_clients: 90, autres_charges: 180,
    interets: 1_430, produits_fin: 40,
    amendes: 12, prix_cession: 0, immo_cedee_brut: 0, immo_cedee_amort: 0,
    capex: 4_700, rebut: 500, emprunts_nouveaux: 3_500, emprunts_rembourses: 5_000, dividendes: 3_600,
    stock_mp: 5_280, stock_pf: 4_050, stock_march: 590,
    clients_brut: 13_670, tva_deductible: 1_190, autres_creances: 430, cca: 320,
    fournisseurs: 7_850, frs_immos: 640, dettes_sociales: 3_000, tva_a_payer: 1_960,
    autres_impots: 220, autres_dettes: 390, pca: 160,
    taxe_vehicules: 18, amort_excedentaires: 22, dons: 40,
  }),
  2025: enEuros({
    ventes_march: 2_900, prod_vendue: 78_900, subventions: 190, autres_produits: 95,
    rep_stocks: 110, rep_clients: 80, rep_risques: 90,
    achats_march: 2_120, achats_mp: 29_150, externes: 14_600, impots_taxes: 1_350,
    salaires: 13_600, charges_sociales: 5_600,
    dap_amort: 4_100, dot_risques: 160, dot_stocks: 130, dot_clients: 100, autres_charges: 190,
    interets: 1_365, produits_fin: 45,
    amendes: 12, prix_cession: 0, immo_cedee_brut: 0, immo_cedee_amort: 0,
    capex: 4_900, rebut: 550, emprunts_nouveaux: 3_700, emprunts_rembourses: 5_200, dividendes: 4_000,
    stock_mp: 5_500, stock_pf: 4_200, stock_march: 610,
    clients_brut: 14_290, tva_deductible: 1_230, autres_creances: 440, cca: 330,
    fournisseurs: 8_100, frs_immos: 680, dettes_sociales: 3_120, tva_a_payer: 2_030,
    autres_impots: 230, autres_dettes: 400, pca: 170,
    taxe_vehicules: 18, amort_excedentaires: 22, dons: 40,
  }),
  /** Livres de la société, avant audit. */
  2026: enEuros({
    ventes_march: 3_000, prod_vendue: 82_612, subventions: 200, autres_produits: 100,
    rep_stocks: 115, rep_clients: 85, rep_risques: 100,
    achats_march: 2_200, achats_mp: 29_770, externes: 15_032, impots_taxes: 1_400,
    salaires: 14_000, charges_sociales: 5_760,
    dap_amort: 4_390, dot_risques: 170, dot_stocks: 135, dot_clients: 105, autres_charges: 200,
    interets: 1_290, produits_fin: 50,
    amendes: 12, prix_cession: 520, immo_cedee_brut: 1_400, immo_cedee_amort: 1_080,
    capex: 5_100, rebut: 600, emprunts_nouveaux: 3_400, emprunts_rembourses: 5_400, dividendes: 5_200,
    stock_mp: 5_730, stock_pf: 3_982, stock_march: 630,
    clients_brut: 14_819, tva_deductible: 1_270, autres_creances: 450, cca: 340,
    fournisseurs: 8_400, frs_immos: 720, dettes_sociales: 3_230, tva_a_payer: 2_100,
    autres_impots: 240, autres_dettes: 410, pca: 180,
    taxe_vehicules: 18, amort_excedentaires: 22, dons: 40,
  }),
};

/** Variations (en euros) que chaque ajustement accepté applique aux entrées 2026. */
export const AJUSTEMENTS_SUR_ENTREES: Record<string, Partial<EntreesExercice>> = {
  A1: { prod_vendue: -612 * K, pca: 612 * K, stock_pf: 398 * K },
  A2: { dot_risques: 480 * K },
  A3: { dot_clients: 155 * K },
  A5: { externes: -72 * K, cca: 72 * K },
  A6: { dap_amort: -90 * K },
  A7: { externes: 140 * K, tva_deductible: 28 * K, fournisseurs: 168 * K },
  A8: { clients_brut: -54 * K },
};

const CLASSEMENT: Record<2024 | 2025 | 2026, Classement> = {
  2024: { amendes: "exc", cession: "exc" }, // PCG au 01/01/2024
  2025: { amendes: "expl", cession: "expl" }, // ANC 2022-06
  2026: { amendes: "expl", cession: "exc" }, // livres : cession laissée en exceptionnel
};

export interface CompteDeResultat {
  ca: number; ventes_march: number; prod_vendue: number; prod_stockee: number;
  achats_march: number; var_march: number; achats_mp: number; var_mp: number; externes: number;
  va: number; subventions: number; impots_taxes: number; salaires: number;
  charges_sociales: number; forfait: number; ebe: number;
  reprises: number; autres_produits: number; dap_amort: number; dot_prov: number;
  dot_risques: number; dot_stocks: number; dot_clients: number; autres_charges: number;
  prix_expl: number; vnc_expl: number; amendes_expl: number; re: number;
  produits_fin: number; interets: number; rcai: number;
  prix_exc: number; vnc_exc: number; amendes_exc: number; res_exc: number;
  participation: number; is_charge: number; rn: number;
}
export interface Fiscal {
  pbt: number; reint_participation: number; deduc_participation: number; reint_fixes: number;
  rf: number; is_brut: number; csb: number; reduc_mecenat: number; is_charge: number; acomptes: number;
  B: number; C: number; S: number; VA: number; participation: number; forfait: number;
}
export interface Flux {
  rn: number; dotations_nettes: number; pv_cession: number; variation_bfr: number; cfo: number;
  acquisitions_decaissees: number; prix_cession: number; cfi: number;
  emprunts_nouveaux: number; remboursements: number; dividendes: number; cff: number;
  variation: number; cash_ouverture: number; cash_cloture: number; capex: number;
}
export interface Totaux {
  immo_net: number; stocks_net: number; clients_net: number; autres_actifs: number; cash: number; actif: number;
  equity: number; provisions: number; dette_fin: number; fournisseurs: number; dfs: number;
  autres_passifs: number; passif: number;
}
export interface Exercice { cr: CompteDeResultat; bilan: Bilan; flux: Flux; fiscal: Fiscal; tot: Totaux }

export function totaux(b: Bilan): Totaux {
  const immo_net = b.immo_brut - b.immo_amort;
  const stocks_net = b.stock_mp + b.stock_pf + b.stock_march - b.dep_stocks;
  const clients_net = b.clients_brut - b.dep_clients;
  const is_creance = Math.max(0, -b.is_du);
  const is_dette = Math.max(0, b.is_du);
  const autres_actifs = b.tva_deductible + b.autres_creances + b.cca + is_creance;
  const actif = immo_net + stocks_net + clients_net + autres_actifs + b.cash;
  const equity = b.capital + b.reserve_legale + b.reserves_ran + b.resultat;
  const dette_fin = b.emprunts + b.cc_associes;
  const dfs = b.dettes_sociales + b.participation_due + b.forfait_du + b.tva_a_payer + is_dette + b.autres_impots;
  const autres_passifs = dfs + b.frs_immos + b.autres_dettes + b.pca;
  const passif = equity + b.provisions + dette_fin + b.fournisseurs + autres_passifs;
  return { immo_net, stocks_net, clients_net, autres_actifs, cash: b.cash, actif, equity,
    provisions: b.provisions, dette_fin, fournisseurs: b.fournisseurs, dfs, autres_passifs, passif };
}

function bfr(x: Bilan): number {
  return x.stock_mp + x.stock_pf + x.stock_march + x.clients_brut + x.tva_deductible + x.autres_creances + x.cca
    - x.fournisseurs - x.dettes_sociales - x.participation_due - x.forfait_du - x.tva_a_payer
    - x.is_du - x.autres_impots - x.autres_dettes - x.pca;
}

function cloturer(
  prev: Bilan, inp: EntreesExercice, cls: Classement,
  participationPrec: number, isPrec: number,
): Exercice {
  const c = CONVENTIONS;
  const d_mp = inp.stock_mp - prev.stock_mp;
  const d_pf = inp.stock_pf - prev.stock_pf;
  const d_ma = inp.stock_march - prev.stock_march;
  const ca = inp.ventes_march + inp.prod_vendue;
  const reprises = inp.rep_stocks + inp.rep_clients + inp.rep_risques;
  const dot_prov = inp.dot_risques + inp.dot_stocks + inp.dot_clients;
  const vnc = inp.immo_cedee_brut - inp.immo_cedee_amort;
  const pv = inp.prix_cession - vnc;
  const prix_expl = cls.cession === "expl" ? inp.prix_cession : 0;
  const vnc_expl = cls.cession === "expl" ? vnc : 0;
  const amendes_expl = cls.amendes === "expl" ? inp.amendes : 0;
  const prix_exc = inp.prix_cession - prix_expl;
  const vnc_exc = vnc - vnc_expl;
  const amendes_exc = inp.amendes - amendes_expl;
  const res_exc = prix_exc - vnc_exc - amendes_exc;
  const C = prev.capital + prev.reserve_legale + prev.reserves_ran + prev.resultat - inp.dividendes;
  const reint_fixes = inp.amendes + inp.taxe_vehicules + inp.amort_excedentaires + inp.dons;
  const va = (inp.ventes_march - (inp.achats_march - d_ma)) + (inp.prod_vendue + d_pf)
    - (inp.achats_mp - d_mp + inp.externes);

  // Le forfait social dépend de la participation, qui dépend du résultat fiscal,
  // qui dépend du forfait : itération jusqu'au point fixe, à l'euro.
  let P = 0, F = 0;
  let s!: { charges_sociales: number; ebe: number; re: number; rcai: number; pbt: number; rf: number;
    is_brut: number; csb: number; reduc: number; is_charge: number; B: number; VA: number };
  for (let i = 0; ; i++) {
    if (i > 200) throw new Error("participation non convergée");
    const charges_sociales = inp.charges_sociales + F;
    const personnel = inp.salaires + charges_sociales;
    const ebe = va + inp.subventions - inp.impots_taxes - personnel;
    const re = ebe + reprises + inp.autres_produits + prix_expl - inp.dap_amort - dot_prov
      - inp.autres_charges - vnc_expl - amendes_expl;
    const rcai = re + inp.produits_fin - inp.interets;
    const pbt = rcai + res_exc - P;
    const rf = pbt + P - participationPrec + reint_fixes;
    const is_brut = arrondi(BigInt(rf) * c.tauxIs.num, c.tauxIs.den);
    const csb = arrondi(
      BigInt(Math.max(0, is_brut - c.abattementContributionSociale)) * c.tauxContributionSociale.num,
      c.tauxContributionSociale.den,
    );
    const reduc = arrondi(BigInt(inp.dons) * c.tauxReductionMecenat.num, c.tauxReductionMecenat.den);
    const B = rf - is_brut;
    const VA = personnel + inp.impots_taxes + inp.interets + inp.dap_amort + dot_prov + rcai;
    // RSP = 1/2 x (B - 5 % C) x S / VA
    const P2 = Math.max(0, arrondi((100n * BigInt(B) - 5n * BigInt(C)) * BigInt(inp.salaires), 200n * BigInt(VA)));
    const F2 = arrondi(BigInt(P2) * c.tauxForfaitSocial.num, c.tauxForfaitSocial.den);
    s = { charges_sociales, ebe, re, rcai, pbt, rf, is_brut, csb, reduc, is_charge: is_brut + csb - reduc, B, VA };
    if (P2 === P && F2 === F) break;
    P = P2; F = F2;
  }
  const rn = s.pbt - s.is_charge;

  const cr: CompteDeResultat = {
    ca, ventes_march: inp.ventes_march, prod_vendue: inp.prod_vendue, prod_stockee: d_pf,
    achats_march: inp.achats_march, var_march: -d_ma, achats_mp: inp.achats_mp, var_mp: -d_mp, externes: inp.externes,
    va, subventions: inp.subventions, impots_taxes: inp.impots_taxes, salaires: inp.salaires,
    charges_sociales: s.charges_sociales, forfait: F, ebe: s.ebe,
    reprises, autres_produits: inp.autres_produits, dap_amort: inp.dap_amort, dot_prov,
    dot_risques: inp.dot_risques, dot_stocks: inp.dot_stocks, dot_clients: inp.dot_clients,
    autres_charges: inp.autres_charges, prix_expl, vnc_expl, amendes_expl, re: s.re,
    produits_fin: inp.produits_fin, interets: inp.interets, rcai: s.rcai,
    prix_exc, vnc_exc, amendes_exc, res_exc, participation: P, is_charge: s.is_charge, rn,
  };
  const fiscal: Fiscal = {
    pbt: s.pbt, reint_participation: P, deduc_participation: participationPrec, reint_fixes,
    rf: s.rf, is_brut: s.is_brut, csb: s.csb, reduc_mecenat: s.reduc, is_charge: s.is_charge, acomptes: isPrec,
    B: s.B, C, S: inp.salaires, VA: s.VA, participation: P, forfait: F,
  };
  const b: Bilan = {
    immo_brut: prev.immo_brut + inp.capex - inp.rebut - inp.immo_cedee_brut,
    immo_amort: prev.immo_amort + inp.dap_amort - inp.rebut - inp.immo_cedee_amort,
    stock_mp: inp.stock_mp, stock_pf: inp.stock_pf, stock_march: inp.stock_march,
    dep_stocks: prev.dep_stocks + inp.dot_stocks - inp.rep_stocks,
    clients_brut: inp.clients_brut,
    dep_clients: prev.dep_clients + inp.dot_clients - inp.rep_clients,
    tva_deductible: inp.tva_deductible, autres_creances: inp.autres_creances, cca: inp.cca,
    cash: 0,
    provisions: prev.provisions + inp.dot_risques - inp.rep_risques,
    emprunts: prev.emprunts + inp.emprunts_nouveaux - inp.emprunts_rembourses,
    cc_associes: prev.cc_associes,
    fournisseurs: inp.fournisseurs, frs_immos: inp.frs_immos,
    dettes_sociales: inp.dettes_sociales, participation_due: P, forfait_du: F,
    tva_a_payer: inp.tva_a_payer, is_du: s.is_charge - isPrec, autres_impots: inp.autres_impots,
    autres_dettes: inp.autres_dettes, pca: inp.pca,
    capital: prev.capital, reserve_legale: prev.reserve_legale,
    reserves_ran: prev.reserves_ran + prev.resultat - inp.dividendes,
    resultat: rn,
  };
  const d_bfr = bfr(b) - bfr(prev);
  const dotations_nettes = inp.dap_amort + dot_prov - reprises;
  const cfo = rn + dotations_nettes - pv - d_bfr;
  const acquisitions_decaissees = -(inp.capex - (b.frs_immos - prev.frs_immos));
  const cfi = acquisitions_decaissees + inp.prix_cession;
  const cff = inp.emprunts_nouveaux - inp.emprunts_rembourses - inp.dividendes;
  b.cash = prev.cash + cfo + cfi + cff;
  const flux: Flux = {
    rn, dotations_nettes, pv_cession: -pv, variation_bfr: -d_bfr, cfo,
    acquisitions_decaissees, prix_cession: inp.prix_cession, cfi,
    emprunts_nouveaux: inp.emprunts_nouveaux, remboursements: -inp.emprunts_rembourses,
    dividendes: -inp.dividendes, cff, variation: cfo + cfi + cff,
    cash_ouverture: prev.cash, cash_cloture: b.cash, capex: inp.capex,
  };
  return { cr, bilan: b, flux, fiscal, tot: totaux(b) };
}

export interface ModeleFilRouge {
  ouverture: { bilan: Bilan; tot: Totaux };
  "2024": Exercice;
  "2025": Exercice;
  "2026_presente": Exercice;
  "2026_audite": Exercice;
}

export function entreesAuditees(): EntreesExercice {
  const e = { ...ENTREES[2026] };
  for (const deltas of Object.values(AJUSTEMENTS_SUR_ENTREES)) {
    for (const [k, v] of Object.entries(deltas) as [keyof EntreesExercice, number][]) e[k] += v;
  }
  return e;
}

export function construireModele(): ModeleFilRouge {
  const o = { ...OUVERTURE, reserves_ran: 0 } as Bilan;
  const t = totaux(o);
  o.reserves_ran = t.actif - t.passif;
  const e24 = cloturer(o, ENTREES[2024], CLASSEMENT[2024], OUVERTURE.participation_due, IS_2023);
  const e25 = cloturer(e24.bilan, ENTREES[2025], CLASSEMENT[2025], e24.cr.participation, e24.cr.is_charge);
  const pre = cloturer(e25.bilan, ENTREES[2026], CLASSEMENT[2026], e25.cr.participation, e25.cr.is_charge);
  const aud = cloturer(e25.bilan, entreesAuditees(), { amendes: "expl", cession: "expl" },
    e25.cr.participation, e25.cr.is_charge);
  return { ouverture: { bilan: o, tot: totaux(o) }, "2024": e24, "2025": e25, "2026_presente": pre, "2026_audite": aud };
}

/** Lève une erreur au premier bouclage rompu. Renvoie le nombre de contrôles passés. */
export function verifierBouclages(m: ModeleFilRouge): number {
  let n = 0;
  const ok = (cond: boolean, msg: string) => { if (!cond) throw new Error(`Bouclage rompu : ${msg}`); n++; };
  ok(m.ouverture.tot.actif === m.ouverture.tot.passif, "bilan d'ouverture");
  for (const k of ["2024", "2025", "2026_presente", "2026_audite"] as const) {
    const { cr, bilan, flux, tot } = m[k];
    ok(tot.actif === tot.passif, `${k} actif = passif`);
    ok(bilan.resultat === cr.rn, `${k} résultat du bilan = résultat du compte de résultat`);
    ok(flux.cash_ouverture + flux.variation === flux.cash_cloture && flux.cash_cloture === bilan.cash, `${k} trésorerie`);
    ok(cr.re === cr.ebe + cr.reprises + cr.autres_produits + cr.prix_expl - cr.dap_amort - cr.dot_prov
      - cr.autres_charges - cr.vnc_expl - cr.amendes_expl, `${k} résultat d'exploitation`);
    ok(cr.res_exc === cr.prix_exc - cr.vnc_exc - cr.amendes_exc, `${k} résultat exceptionnel`);
    ok(cr.rn === cr.rcai + cr.res_exc - cr.participation - cr.is_charge, `${k} résultat net`);
  }
  ok(m["2026_audite"].bilan.cash === m["2026_presente"].bilan.cash + 54 * K, "trésorerie auditée = présentée + 54 000");
  return n;
}
