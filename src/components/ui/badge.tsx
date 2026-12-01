import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "secondary" | "destructive" | "outline" }) {
  const variants = {
    default: "border-transparent bg-red-700 text-white",
    secondary: "border-transparent bg-stone-100 text-stone-700",
    destructive: "border-transparent bg-red-100 text-red-800",
    outline: "border-stone-300 bg-transparent text-stone-700",
  };
  return (
    <span
      className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", variants[variant], className)}
      {...props}
    />
  );
}
