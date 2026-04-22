import SectionHeader from "@/shared/components/section-header/section-header";
import { Button } from "@/shared/components/ui/button";
import Link from "next/link";
import { Suspense } from "react";
import { NotFoundTracker } from "@/shared/components/tracker-metrics/not-found-tracker";

export const metadata = {
  title: "404 Page Not Found",
  description: "The page you are looking for could not be found.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-40">
      <Suspense fallback={null}>
        <NotFoundTracker />
      </Suspense>
      <SectionHeader
        title="The page you are looking for could not be found."
        eyebrow="404 not found"
        center={true}
        as="h1"
        size="h3"
      >
        <Link href="/" className="mt-6">
          <Button className="mx-auto">Return to home</Button>
        </Link>
      </SectionHeader>
    </div>
  );
}
