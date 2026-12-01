import Image from "next/image";
import type { ReactNode } from "react";

export function AppLoadingScreen({
  message,
  children,
}: {
  message?: string;
  children?: ReactNode;
}) {
  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-screen w-full items-center justify-center px-5"
      style={{ backgroundColor: "#222222" }}
    >
      <div className="-translate-y-10 flex w-full max-w-[320px] flex-col items-center gap-10 text-center">
        <Image
          src="/assets/startrack-logo.png"
          alt=""
          width={86}
          height={122}
          priority
          className="startrack-logo-heartbeat"
        />
        {message && (
          <p className="font-display text-[36px] leading-[1.25] startrack-gradient-text">
            {message}
          </p>
        )}
        {children}
      </div>
    </main>
  );
}
