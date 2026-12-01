import type { Metadata, Viewport } from "next";
import { Spicy_Rice, Varela } from "next/font/google";
import { StartrackProvider } from "@/lib/store";
import { AuthGate } from "@/components/auth/AuthGate";
import { UpdatePrompt } from "@/components/layout/UpdatePrompt";
import "./globals.css";

const spicyRice = Spicy_Rice({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-spicy-rice",
});

const varela = Varela({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-varela",
});

export const metadata: Metadata = {
  title: "Startrack — Réseau social musical",
  description:
    "Checklist d'écoute, progression d'artistes, avis d'albums et partage musical entre amis.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#222222",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${spicyRice.variable} ${varela.variable} h-full`}
    >
      <body
        className="min-h-full flex flex-col items-center"
        style={{ backgroundColor: "var(--app-backdrop)", fontFamily: "var(--font-varela), sans-serif" }}
      >
        <div
          className="w-full max-w-[393px] min-h-screen flex flex-col relative overflow-x-hidden"
          style={{ backgroundColor: "var(--app-background)" }}
        >
          <StartrackProvider>
            <AuthGate>{children}</AuthGate>
            <UpdatePrompt />
          </StartrackProvider>
        </div>
      </body>
    </html>
  );
}