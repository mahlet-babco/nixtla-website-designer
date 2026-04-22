import { XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface AnnouncementBarProps {
  dismissed: boolean;
  onDismiss: () => void;
}

const AnnouncementBar = ({ dismissed, onDismiss }: AnnouncementBarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <div
      className={`fixed flex inner-padding h-12 md:h-8 items-center justify-center left-0 text-center top-0 w-full z-50 bg-accent eyebrow-sm transition-transform duration-300 ease ${
        dismissed ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <span>
        Nixtla Enterprise now offers top foundation models, MCP, and agentic
        capabilities:&nbsp;
        <button
          onClick={() => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("waitlistSheet", "true");
            router.replace(`${pathname}?${params.toString()}`);
          }}
          className="cursor-pointer hover:underline"
          data-track-event="waitlist_opened"
          data-track-label="announcement_bar"
          data-track-section="announcement_bar"
        >
          <span className="underline">/ join the list +</span>
        </button>
      </span>
      <button
        onClick={onDismiss}
        className="absolute right-4 p-1 cursor-pointer hover:opacity-60 transition-opacity"
        aria-label="Dismiss announcement"
      >
        <XIcon size={14} />
      </button>
    </div>
  );
};

export default AnnouncementBar;
