const AnnouncementBarSkeleton = () => (
  <div className="fixed flex inner-padding h-12 md:h-8 items-center justify-center left-0 text-center top-0 w-full z-50 bg-accent eyebrow-sm transition-transform duration-300 ease">
    <span>
      Nixtla Enterprise now offers top foundation models, MCP, and agentic
      capabilities:&nbsp;
      <span>
        <span className="hidden md:inline underline">/ join the list +</span>
      </span>
    </span>
  </div>
);

export default AnnouncementBarSkeleton;
