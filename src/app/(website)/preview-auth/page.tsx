import SectionHeader from "@/shared/components/section-header/section-header";
import { PreviewAuthForm } from "./preview-auth-form";

export const metadata = {
  title: "Preview Access | Nixtla",
  robots: { index: false, follow: false },
};

export default async function PreviewAuthPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = params?.redirect || "/dashboard";

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-canvas">
      <div className="w-full max-w-sm space-y-6 px-6 text-center">
        <div className="space-y-2">
          <SectionHeader
            title="Preview Access"
            as="h1"
            size="h2"
            description="Enter the preview password to continue."
          />
        </div>
        <PreviewAuthForm redirectTo={redirectTo} />
      </div>
    </div>
  );
}
