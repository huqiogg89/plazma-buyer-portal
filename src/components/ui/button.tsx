import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", type = "button", ...props }, ref) => {
    const variantClasses =
      variant === "outline"
        ? "border border-border bg-background text-foreground hover-surface"
        : variant === "ghost"
        ? "text-foreground hover-surface"
        : "bg-primary text-primary-foreground hover:bg-[var(--cta-hover)]";

    const sizeClasses =
      size === "sm"
        ? "h-8 px-3 text-[13px]"
        : size === "lg"
        ? "h-11 px-5 text-[15px]"
        : "h-9 px-3.5 text-[13px]";

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45",
          variantClasses,
          sizeClasses,
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
