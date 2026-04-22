export interface AboutImage {
  src: string;
  alt: string;
}

export interface AboutData {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  images: AboutImage[];
}

export const dataCompanyAbout: AboutData = {
  eyebrow: "Nixtla",
  title: "Who we are",
  paragraphs: [
    "We empower businesses to use enterprise grade forecasting and anomaly detection at scale, offering seamless on premises or cloud deployment with robust security, compliance, and dedicated support.",
    "Our platform delivers proven results across industries, from Lyft's 85% reduction in false alerts to Microsoft's sub 5 second TimeGEN 1 deployments. Our solutions deliver up to 42% accuracy improvements and 10x inference efficiency compared to traditional methods. Customers such as Microsoft, Prudential, Unilever, Decathlon, o9, and Zalando rely on Nixtla for reliable, measurable ROI.",
    "Recognized by IDC as the leading time series ecosystem for three consecutive years, Nixtla sets the industry standard for reliability, scalability, and ease of integration, enabling data driven strategic decisions.",
  ],
  images: [
    {
      src: "/img/company/team-1.webp",
      alt: "Nixtla team working on AI forecasting solutions",
    },
    {
      src: "/img/company/team-2.webp",
      alt: "Nixtla team collaboration and innovation",
    },
    {
      src: "/img/company/team-3.webp",
      alt: "Nixtla company culture and team events",
    },
    {
      src: "/img/company/team-4.webp",
      alt: "Nixtla office and workspace",
    },
  ],
};
