"use client";
import { useGithubStars } from "@/shared/context/github-stars-context";
import Link from "next/link";
import { Button } from "../ui/button";
import Image from "next/image";

const GithubLink = () => {
  const stars = useGithubStars();
  return (
    <Link href="https://github.com/nixtla" target="_blank">
      <Button variant="outline">
        <div className="flex items-center justify-center lg:p-2">
          <Image
            src="/img/star-pixelated.svg"
            alt="github"
            width={14}
            height={14}
            className="mr-1 dark:invert"
          />
          {stars}k
        </div>
      </Button>
    </Link>
  );
};

export default GithubLink;
