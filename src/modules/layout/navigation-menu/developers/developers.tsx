import * as icons from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ListItem from "../list-item";
import { documentationLinks } from "@/shared/data/navigation/navigation";

function resolveIcon(name: string): LucideIcon {
  return (
    (icons as unknown as Record<string, LucideIcon>)[name] ?? icons.Package
  );
}

const DevelopersMenu = () => {
  return (
    <ul className="grid gap-4 sm:w-[400px] md:w-[500px] md:grid-cols-1 lg:w-[260px]">
      <li>
        <div className="flex flex-col gap-3 w-full">
          <ul className="gap-2 grid grid-cols-1 w-full">
            {documentationLinks.map((item) => {
              const Icon = resolveIcon(item.icon);
              return (
                <ListItem key={item.title} href={item.href}>
                  <div className="flex flex-row gap-2 justify-start items-start w-full">
                    <div className="border flex h-8 items-center justify-center p-1 w-7">
                      <Icon className="size-5" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="eyebrow-sm">{item.title}</p>
                      <p className="text-xs">{item.description}</p>
                    </div>
                  </div>
                </ListItem>
              );
            })}
          </ul>
        </div>
      </li>
    </ul>
  );
};

export default DevelopersMenu;
