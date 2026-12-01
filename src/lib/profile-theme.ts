import type { CSSProperties } from "react";
import type { UserProfile } from "@/types/startrack";

export const DEFAULT_PROFILE_PRIMARY_COLOR = "#222222";
export const DEFAULT_PROFILE_TEXT_COLOR = "#fff7de";

type ProfileThemeStyle = CSSProperties & {
  "--color-bg-light": string;
  "--color-bg-dark": string;
};

function normalizeColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value)
    ? value
    : fallback;
}

export function getProfileTheme(
  profile: Pick<UserProfile, "primaryColor" | "textColor">,
) {
  const primaryColor = normalizeColor(
    profile.primaryColor,
    DEFAULT_PROFILE_PRIMARY_COLOR,
  );
  const textColor = normalizeColor(profile.textColor, DEFAULT_PROFILE_TEXT_COLOR);
  const style: ProfileThemeStyle = {
    "--color-bg-light": textColor,
    "--color-bg-dark": primaryColor,
    backgroundColor: primaryColor,
  };

  return {
    primaryColor,
    textColor,
    style,
  };
}
