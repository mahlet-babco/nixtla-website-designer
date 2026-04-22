import * as icons from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ListItem from "../list-item";
import {
  platformSolutions,
  deploymentOptions,
} from "@/shared/data/navigation/navigation";

function resolveIcon(name: string): LucideIcon {
  return (
    (icons as unknown as Record<string, LucideIcon>)[name] ?? icons.Package
  );
}

const PlatformMenu = () => {
  return (
    <ul className="grid gap-4 p-4 sm:w-[400px] md:w-[500px] md:grid-cols-2 lg:w-[450px]">
      <li>
        <div className="w-full flex flex-col gap-3">
          <p className="eyebrow text-ink-muted px-2">Capabilities</p>
          <ul className="w-full grid grid-cols-1 gap-2">
            {platformSolutions.map((item) => {
              const Icon = resolveIcon(item.icon);
              return (
                <ListItem key={item.title} href={item.href}>
                  <div className="w-full flex flex-row items-start justify-start gap-2">
                    <div className="w-6 h-6 p-1 border flex items-center justify-center">
                      <Icon className="size-5" strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-col">
                      <p className="eyebrow">{item.title}</p>
                      <p className="font-ui text-xs text-ink-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </ListItem>
              );
            })}
          </ul>
        </div>
      </li>
      <li>
        <div className="w-full flex flex-col gap-3">
          <p className="eyebrow text-ink-muted px-2">Deployment Options</p>
          <ul className="w-full grid grid-cols-1 gap-2">
            {deploymentOptions.map((item) => {
              const Icon = resolveIcon(item.icon);
              return (
                <ListItem key={item.title} href={item.href}>
                  <div className="w-full flex flex-row items-start justify-start gap-2">
                    <div className="w-6 h-6 p-1 border flex items-center justify-center">
                      <Icon className="size-5" strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-col">
                      <p className="eyebrow">{item.title}</p>
                      <p className="font-ui text-xs text-ink-muted">
                        {item.description}
                      </p>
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

export default PlatformMenu;
