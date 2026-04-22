"use client";

import {
  useGithubStars,
  useTotalDownloads,
} from "@/shared/context/github-stars-context";

export default function HeroCompany() {
  const stars = useGithubStars();
  const downloads = useTotalDownloads();

  return (
    <section>
      <div className="hero-company__wrapper">
        <div className="hero-company__stats">
          <div>{downloads} Million Downloads</div>
          <div>{stars}k Github Stars</div>
        </div>
        <h1 className="hero-company__title">
          AI forecasting and anomaly{" "}
          <span className="font-dot-gothic">detection</span>
        </h1>
        <p className="hero-company__description">
          By the creators of TimeGPT, StatsForecast, NeuralForecast and the open
          source Nixtlaverse.
        </p>
      </div>
    </section>
  );
}
