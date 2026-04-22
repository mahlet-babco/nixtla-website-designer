export const links = {
  meeting: "/book-a-call",
  freeTrial: "/free-trial",
  dashboard: "/book-a-free-trial?utm_source=nixtla.io",
};

export function getDashboardLink(pathname: string): string {
  const encoded = encodeURIComponent(pathname);
  if (!encoded || encoded === "%2F") return links.dashboard;
  return `${links.dashboard}&utm_campaign=${encoded}`;
}
