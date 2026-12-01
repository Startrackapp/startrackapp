import { Suspense, type ReactNode } from "react";
import { MobileTopBar } from "./MobileTopBar";
import { MobileBottomNav } from "./MobileBottomNav";

interface MobileShellProps {
  title?: string;
  showTopBar?: boolean;
  showBell?: boolean;
  showNav?: boolean;
  noPadding?: boolean;
  backgroundColor?: string;
  children: ReactNode;
}

export function MobileShell({
  title = "Startrack",
  showTopBar = true,
  showBell = true,
  showNav = true,
  noPadding = false,
  backgroundColor = "var(--app-background)",
  children,
}: MobileShellProps) {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor }}>
      {showTopBar && <MobileTopBar title={title} showBell={showBell} />}
      <main className={noPadding ? "flex-1 pb-28" : "flex-1 px-5 pt-2 pb-28"}>
        {children}
      </main>
      {showNav && (
        <Suspense fallback={<div className="h-[72px]" />}>
          <MobileBottomNav />
        </Suspense>
      )}
    </div>
  );
}