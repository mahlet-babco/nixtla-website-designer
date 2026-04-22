interface AwardItemType {
  id: string;
  logo: {
    src: string;
    alt: string;
    width: number;
    height: number;
    className: string;
  };
  title: string;
  subtitle: string;
}

export const dataAwards: AwardItemType[] = [
  {
    id: "fast-company",
    logo: {
      src: "/img/fastcompany-white.svg",
      alt: "Fast Company",
      width: 120,
      height: 40,
      className: "dark:invert-0",
    },
    title: "NEXT BIG THINGS",
    subtitle: "IN AI",
  },
  {
    id: "g2-high-performer",
    logo: {
      src: "/img/g2-white.svg",
      alt: "G2",
      width: 32,
      height: 32,
      className: "dark:invert-0",
    },
    title: "LEADER AND HIGH PERFORMER",
    subtitle: "#1 IN TIME SERIES",
  },
  {
    id: "isf-excellence-in-forecasting",
    logo: {
      src: "/img/iif.svg",
      alt: "ISF",
      width: 48,
      height: 42,
      className: "",
    },
    title: "SAS RESEARCH AWARD",
    subtitle: "INSTITUTE OF FORECASTERS",
  },
  {
    id: "idc-market-leader",
    logo: {
      src: "/img/idc-white.svg",
      alt: "IDC",
      width: 64,
      height: 24,
      className: "",
    },
    title: "MARKET LEADER",
    subtitle: "IDC REPORT 2024",
  },
];
