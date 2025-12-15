import { Info } from "lucide-react";

export function InfoTooltip({ content }: { content: string }) {
  return (
    <div className="group relative flex items-center">
      <Info className="w-4 h-4 text-muted-foreground cursor-help" />
      <div className="absolute bottom-full left-1/2 mb-2 hidden w-48 -translate-x-1/2 rounded-md bg-black/90 px-3 py-2 text-xs text-white shadow-md group-hover:block z-50 text-center pointer-events-none">
        {content}
        {/* Little arrow */}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-black/90"></div>
      </div>
    </div>
  );
}
