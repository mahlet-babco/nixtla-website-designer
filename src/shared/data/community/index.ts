export interface CommunityCompany {
  name: string;
  domain: string | null;
}

export interface BrandInfo {
  light?: string | null;
  dark?: string | null;
}

export interface BrandData {
  [domain: string]: BrandInfo;
}

export const dataCommunity: CommunityCompany[] = [
  { name: "Lyft", domain: "https://www.lyft.com" },
  { name: "Microsoft", domain: "https://www.microsoft.com" },
  { name: "Amazon", domain: "https://www.amazon.com" },
  { name: "AWS", domain: "https://aws.amazon.com" },
  { name: "Ford", domain: "https://www.ford.com" },
  { name: "H2O", domain: "https://www.h2o.ai" },
  { name: "OpenBB", domain: "https://openbb.co" },
  { name: "Zalando", domain: "https://www.zalando.com" },
  { name: "Kearney", domain: "https://www.kearney.com" },
  { name: "MindsDB", domain: "https://mindsdb.com" },
  { name: "Wayfair", domain: "https://www.wayfair.com" },
  { name: "Pinterest", domain: "https://www.pinterest.com" },
  { name: "FedEx", domain: "https://www.fedex.com" },
  { name: "Telecom", domain: null },
  { name: "Polo Ralph Lauren", domain: "https://www.ralphlauren.com" },
  { name: "Fidelity", domain: "https://www.fidelity.com" },
  { name: "BBVA", domain: "https://www.bbva.com" },
  { name: "Walmart", domain: "https://www.walmart.com" },
  { name: "Databricks", domain: "https://www.databricks.com" },
  { name: "AnyScale", domain: "https://www.anyscale.com" },
  { name: "Nestlé", domain: "https://www.nestle.com" },
  { name: "Thrasio", domain: "https://thrasio.com" },
  { name: "McKinsey", domain: "https://www.mckinsey.com" },
  { name: "Grafana", domain: "https://grafana.com" },
  { name: "UiPath", domain: "https://www.uipath.com" },
  { name: "Fiddlehead Technology", domain: "https://fiddlehead.io" },
  { name: "Mercado Libre", domain: "https://www.mercadolibre.com" },
  { name: "IPCE-RAS", domain: "http://www.ipce.ru" },
  { name: "Monte Carlo Data", domain: "https://www.montecarlodata.com" },
  { name: "SDG Group", domain: "https://www.sdg.group" },
  { name: "Dillard's", domain: "https://www.dillards.com" },
  { name: "Ako-ai", domain: "https://ako.ai" },
  { name: "Scopex ITS", domain: "https://scopexits.com" },
  { name: "Sexytea", domain: null },
  { name: "Mondelez International", domain: "https://www.mondelezinternational.com" },
  { name: "HarmonyAI", domain: "https://harmony.ai" },
  { name: "EY", domain: "https://www.ey.com" },
  { name: "DoorDash", domain: "https://www.doordash.com" },
  { name: "Tesla", domain: "https://www.tesla.com" },
  { name: "Chevron", domain: "https://www.chevron.com" },
  { name: "Vans", domain: "https://www.vans.com" },
  { name: "LinkedIn", domain: "https://www.linkedin.com" },
  { name: "Stihl", domain: "https://www.stihl.com" },
  { name: "CVS", domain: "https://www.cvs.com" },
  { name: "Caterpillar", domain: "https://www.caterpillar.com" },
  { name: "o9 Solutions", domain: "https://o9solutions.com" },
  { name: "Unilever", domain: "https://www.unilever.com" },
  { name: "Zone & Co", domain: "https://zoneandco.com" },
  { name: "Global Payments", domain: "https://www.globalpayments.com" },
  { name: "ASOS", domain: "https://www.asos.com" },
  { name: "Knorr-Bremse", domain: "https://www.knorr-bremse.com" },
  { name: "Blue Yonder", domain: "https://www.blueyonder.com" },
  { name: "PepsiCo", domain: "https://www.pepsico.com" },
  { name: "Kimball Electronics", domain: "https://www.kimballelectronics.com" },
  { name: "Pfizer", domain: "https://www.pfizer.com" },
];
