import { getGithubStars } from "@/shared/lib/get-github-stars";
import { getTotalDownloads } from "@/shared/lib/get-total-downloads";
import ChatInput from "@/shared/components/chat-input";
import Image from "next/image";
import GridLines from "@/shared/components/grid-lines/grid-lines";
import Awards from "../home/awards";
import ScrambleCycle from "@/shared/components/animations/scramble-cycle";

const HERO_WORDS = ["Researcher", "Engineer", "Scientist", "Expert", "Agent"];

const HeroMain = async () => {
  const [stars, downloads] = await Promise.all([
    getGithubStars(),
    getTotalDownloads(),
  ]);
  return (
    <section>
      <div className="hero-main__wrapper">
        <div className="hero-main__stats">
          <div>{downloads}M Downloads</div>
          <div className="flex gap-1 items-center">
            <span>{stars}k</span>
            <Image
              src="/img/star-pixelated.svg"
              alt="github"
              width={14}
              height={14}
              className="dark:invert"
            />
          </div>
        </div>

        <h1 className="hero-main__title">
          Enterprise AI Forecasting
          <br />
          <ScrambleCycle words={HERO_WORDS} />
        </h1>

        <div className="hero-main__visual">
          <div className="hero-main__grid">
            <GridLines
              id="sales-hero"
              hLines={["32%", "68%", "100%"]}
              vLines={["23%", "77%"]}
              dots={[
                { top: "32%", left: "23%" },
                { top: "32%", left: "77%" },
                { top: "68%", left: "23%" },
                { top: "68%", left: "77%" },
              ]}
              className="w-full h-full max-md:vlines-responsive md:max-lg:vl-inner md:max-lg:hl-compact lg:max-xl:vl-18"
            >
              <div className="hero-main__chat">
                <ChatInput className="border-r-0 border-b-0" />
              </div>
            </GridLines>
          </div>

          <div className="hero-main__awards">
            <Awards />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroMain;
