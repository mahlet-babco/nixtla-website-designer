import { CardContent } from "@/shared/components/content-card/card";
import dataIndustries from "@/shared/data/industries";
import FeaturesGrid from "@/modules/features/features-grid";

export const metadata = {
  title: "Industries & Use Cases",
  description:
    "Explore how Nixtla's TimeGPT powers forecasting across supply chain, energy, and financial markets with state-of-the-art foundation models for time series.",
  alternates: {
    canonical: "/industries",
  },
  openGraph: {
    title: "Industries & Use Cases | Nixtla",
    description:
      "Explore how TimeGPT powers forecasting across supply chain, energy, and financial markets.",
    url: "https://www.nixtla.io/industries",
  },
};

export default function UseCasesPage() {
  return (
    <FeaturesGrid
      eyebrow="Industry wide applications"
      title="Use Cases"
      items={dataIndustries}
      keyExtractor={(item) => item.id}
      renderItem={(item) => (
        <CardContent
          href={item.href}
          className="h-full"
          image={item.image}
          icon={item.icon}
          title={item.title}
          description={item.description}
          actionLabel="/READ MORE+"
        />
      )}
    />
  );
}
