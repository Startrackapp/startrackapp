import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "tertiary";
  size?: "s" | "m" | "l";
}

export function Button({
  variant = "primary",
  size = "m",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-[999px] transition-opacity disabled:opacity-50 cursor-pointer",
        variant === "primary" && "bg-action-main text-bg-light hover:opacity-90",
        variant === "secondary" &&
          "border border-stroke-default text-bg-light hover:border-action-main",
        variant === "tertiary" && "text-text-main hover:underline",
        size === "s" && "h-10 px-4 text-sm",
        size === "m" && "h-12 px-5 text-base",
        size === "l" && "h-14 px-6 text-xl",
        className
      )}
      {...props}
    />
  );
}