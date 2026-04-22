export interface LogoItem {
  src: string;
  alt: string;
  height: number;
  successStory: boolean;
  brightness?: string;
}

export const topRow: LogoItem[] = [
  { src: "decathlon.svg", alt: "Decathlon", height: 28, successStory: false },
  { src: "redrink.webp", alt: "Redrink", height: 24, successStory: true },
  { src: "unilever.svg", alt: "Unilever", height: 26, successStory: false },
  { src: "lyft.webp", alt: "Lyft", height: 36, successStory: true },
  { src: "skulicity.webp", alt: "Skulicity", height: 30, successStory: true },
  { src: "eversana.webp", alt: "Eversana", height: 34, successStory: true },
  { src: "prudential.svg", alt: "Prudential", height: 30, successStory: true },
  {
    src: "tradesmith-black.svg",
    alt: "Tradesmith",
    height: 30,
    successStory: true,
  },
  { src: "bullish.svg", alt: "Bullish", height: 24, successStory: true },
  { src: "nestle.svg", alt: "Nestlé", height: 30, successStory: false },
];

export const bottomRow: LogoItem[] = [
  { src: "gridstor.svg", alt: "Gridstor", height: 28, successStory: true },
  { src: "zalando.webp", alt: "Zalando", height: 28, successStory: false },
  { src: "microsoft.webp", alt: "Microsoft", height: 32, successStory: true },
  { src: "imss.webp", alt: "IMSS", height: 56, successStory: false },
  { src: "darnytsia.svg", alt: "Darnytsia", height: 38, successStory: true },
  { src: "grab.svg", alt: "Grab", height: 24, successStory: false },
  { src: "oizom.webp", alt: "Oizom", height: 20, successStory: true },
  { src: "flieber.svg", alt: "Flieber", height: 24, successStory: false },
  { src: "intergrid.svg", alt: "Intergrid", height: 28, successStory: true },
  {
    src: "zoneandco.webp",
    alt: "Zone & Co",
    height: 28,
    successStory: false,
    brightness: "brightness-100",
  },
];
