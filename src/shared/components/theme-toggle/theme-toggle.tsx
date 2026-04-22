"use client";

import { useTheme } from "@/shared/context/theme-provider-context";
import { Button } from "@/shared/components/ui/button";
import Image from "next/image";

export const ThemeToggle = () => {
  const { toggleTheme } = useTheme();

  return (
    <Button
      className="flex p-2 overflow-hidden cursor-pointer select-none"
      onClick={toggleTheme}
      variant="outline"
    >
      Toggle theme:
      <div className="relative w-6 h-6">
        <div className="absolute duration-300 ease-in-out transform dark:rotate-180 right-2 top-1">
          <Image
            src="/img/moon.svg"
            alt="moon"
            width={20}
            height={20}
            className="mb-2 opacity-100 dark:opacity-0"
          />
          <Image
            src="/img/sun.svg"
            alt="sun"
            width={20}
            height={20}
            className="opacity-100 dark:opacity-100 invert"
          />
        </div>
      </div>
    </Button>
  );
};
