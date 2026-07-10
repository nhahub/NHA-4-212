"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search, Activity } from "lucide-react";

const breadcrumbs: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/predict": "Predict Sales",
  "/dashboard/history": "Prediction History",
  "/dashboard/analytics": "Analytics",
  "/dashboard/model-info": "Model Information",
  "/dashboard/assistant": "AI Assistant",
  "/dashboard/settings": "Settings",
};

export function Topbar() {
  const pathname = usePathname();
  const title = breadcrumbs[pathname] || "Dashboard";

  return (
    <header className="h-14 px-6 flex items-center justify-between border-b border-white/[0.06] bg-[rgba(7,7,15,0.8)] backdrop-blur-xl flex-shrink-0">
      <div className="flex items-center gap-2">
        <h1 className="text-base font-semibold text-white/90">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Status indicator */}
        <div className="flex items-center gap-1.5 text-xs text-green-400 glass px-3 py-1.5 rounded-full">
          <Activity className="w-3 h-3 animate-pulse" />
          <span>Model Active</span>
        </div>

        <a
          href="http://localhost:8000/docs"
          target="_blank"
          rel="noreferrer"
          className="text-xs text-slate-400 hover:text-white transition-colors glass px-3 py-1.5 rounded-full"
        >
          API Docs
        </a>
      </div>
    </header>
  );
}
