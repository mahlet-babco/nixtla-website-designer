import {
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/shared/components/ui/breadcrumb";

export interface BreadcrumbPath {
  label: string;
  /** Optional for the last item (current page) — not rendered as a link */
  href?: string;
}

interface BreadcrumbsProps {
  paths: BreadcrumbPath[];
}

export default function Breadcrumbs({ paths }: BreadcrumbsProps) {
  if (paths.length === 0) return null;

  const lastIndex = paths.length - 1;

  return (
    <Breadcrumb>
      <BreadcrumbList className="eyebrow">
        {paths.map((item, index) => {
          const isLast = index === lastIndex;

          return (
            <li key={item.label} className="inline-flex items-center gap-1.5">
              {index > 0 && (
                <span className="text-ink-muted" aria-hidden="true">
                  /
                </span>
              )}
              {isLast ? (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink href={item.href} className="text-ink-muted">
                  {item.label}
                </BreadcrumbLink>
              )}
            </li>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
