"use client";

import { createContext, useContext } from "react";

const GithubStarsContext = createContext(0);
const TotalDownloadsContext = createContext(0);

export function OSSMetricsProvider({
  stars,
  downloads,
  children,
}: {
  stars: number;
  downloads: number;
  children: React.ReactNode;
}) {
  return (
    <GithubStarsContext.Provider value={stars}>
      <TotalDownloadsContext.Provider value={downloads}>
        {children}
      </TotalDownloadsContext.Provider>
    </GithubStarsContext.Provider>
  );
}

export function useGithubStars() {
  return useContext(GithubStarsContext);
}

export function useTotalDownloads() {
  return useContext(TotalDownloadsContext);
}
