"use client";

import Link from "next/link";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/shared/components/ui/navigation-menu";
import DevelopersMenu from "./developers/developers";
import ResourcesMenu from "./resources/resources";
import UseCasesMenu from "./use-cases/use-cases";

export function Navigation() {
  return (
    <NavigationMenu>
      <NavigationMenuList className="flex-wrap">
        {/* <NavigationMenuItem>
          <NavigationMenuTrigger className="eyebrow">
            Platform
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <PlatformMenu />
          </NavigationMenuContent>
        </NavigationMenuItem> */}
        <NavigationMenuItem>
          <NavigationMenuTrigger>
            <span className="supply text-[0.5rem] mr-2">01</span> Use Cases
          </NavigationMenuTrigger>
          <NavigationMenuContent className="bg-canvas">
            <UseCasesMenu />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem className="hidden md:block">
          <NavigationMenuTrigger>
            <span className="supply text-[0.5rem] mr-2">02</span>Developers
          </NavigationMenuTrigger>
          <NavigationMenuContent className="bg-canvas">
            <DevelopersMenu />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem className="hidden md:block">
          <NavigationMenuTrigger>
            <span className="supply text-[0.5rem] mr-2">03</span>Resources
          </NavigationMenuTrigger>
          <NavigationMenuContent className="bg-canvas">
            <ResourcesMenu />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
            <Link href="/success-stories" className="eyebrow-sm flex flex-row">
              <span className="supply text-[0.5rem] mr-2">04</span> Customers
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
            <Link href="/company" className="eyebrow-sm flex flex-row">
              <span className="supply text-[0.5rem] mr-2">05</span> Company
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
