import { NavigationMenuLink } from "@/shared/components/ui/navigation-menu";
import Link from "next/link";

interface ListItemProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  children: React.ReactNode;
  href: string;
}

export default function ListItem({
  title,
  children,
  href,
  ...props
}: ListItemProps) {
  return (
    <div {...props}>
      <NavigationMenuLink asChild>
        <Link href={href}>
          <div className="font-medium leading-none text-sm">{title}</div>
          <div className="leading-snug line-clamp-2 text-sm">{children}</div>
        </Link>
      </NavigationMenuLink>
    </div>
  );
}
