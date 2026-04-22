import { Suspense } from "react";
import ShowcaseModels from "@/modules/showcase/showcase-models";
import dataModels from "@/shared/data/models";

export const ModelsSection = () => (
  <Suspense fallback={null}>
    <ShowcaseModels dataModels={dataModels} />
  </Suspense>
);
