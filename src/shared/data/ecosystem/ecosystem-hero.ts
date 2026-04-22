export interface EcosystemStat {
  title: string;
  description: string;
  icon: string;
}

const STATS = {
  organizations: 642,
  repositories: 831,
  stars: 148012,
};

const formatStars = (num: number) => `${(num / 1000).toFixed(0)}k`;

export const dataEcosystemStats: EcosystemStat[] = [
  {
    title: `${STATS.organizations}+`,
    description: "Organizations depending on Nixtla packages",
    icon: "/img/ecosystem/building.svg",
  },
  {
    title: `${STATS.repositories}+`,
    description: "Open source repositories",
    icon: "/img/ecosystem/git.svg",
  },
  {
    title: formatStars(STATS.stars),
    description: "Combined GitHub stars",
    icon: "/img/ecosystem/star.svg",
  },
];
