import darnytsiaStory from "./darnytsia";
// import decathlonData from "./stories/decathlon";
import bullishStory from "./bullish";
import intergridStory from "./intergrid";
import eversanaStory from "./eversana";
import gridstorStory from "./gridstor";
import lyftStory from "./lyft";
import microsoftStory from "./microsoft";
import oizomStory from "./oizom";
// import prudentialData from "./stories/prudential"; // shouldn't be published yet
import redrinkStory from "./redrink";
import skulicityStory from "./skulicity";
import tradesmithStory from "./tradesmith";
import prudentialStory from "./prudential";
// import flieberStory from "./stories/flieber"; // shouldn't be published yet

const dataCustomers = {
  microsoft: microsoftStory,
  lyft: lyftStory,
  prudential: prudentialStory,
  // decathlon: decathlonData,
  // prudential: prudentialData,
  darnytsia: darnytsiaStory,
  bullish: bullishStory,
  intergrid: intergridStory,
  eversana: eversanaStory,
  gridstor: gridstorStory,
  oizom: oizomStory,
  redrink: redrinkStory,
  skulicity: skulicityStory,
  tradesmith: tradesmithStory,
  // flieber: flieberStory,
};

export function getStoryIndex(slug: string): number {
  return Object.keys(dataCustomers).indexOf(slug);
}

export default dataCustomers;
