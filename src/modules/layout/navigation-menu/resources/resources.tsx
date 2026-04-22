import * as icons from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ListItem from "../list-item";
import { resources } from "@/shared/data/navigation/navigation";

function resolveIcon(name: string): LucideIcon {
  return (
    (icons as unknown as Record<string, LucideIcon>)[name] ?? icons.Package
  );
}

const ResourcesMenu = () => {
  return (
    <ul className="grid gap-4 sm:w-[300px] md:w-[300px] md:grid-cols-1 lg:w-[300px]">
      <li>
        <div className="w-full flex flex-col gap-3">
          <ul className="w-full grid grid-cols-1 gap-2">
            {resources.map((item) => {
              const Icon = resolveIcon(item.icon);
              return (
                <ListItem key={item.title} href={item.href}>
                  <div className="w-full flex flex-row items-start justify-start gap-2">
                    <div className="w-7 h-8 p-1 border flex items-center justify-center">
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

export default ResourcesMenu;
