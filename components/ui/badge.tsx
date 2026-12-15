import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium leading-none tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-slate-900 text-white",
        secondary: "border-slate-200 bg-slate-100 text-slate-700",
        destructive: "border-transparent bg-red-600 text-white",
        outline: "border-slate-300 bg-white text-slate-700",
        sehat: "border-transparent bg-green-700 text-white",
        perhatian: "border-amber-300 bg-amber-100 text-amber-900",
        sakit: "border-red-300 bg-red-100 text-red-800",
        mati: "border-transparent bg-slate-900 text-white",
        success: "border-transparent bg-green-700 text-white",
        warning: "border-transparent bg-amber-700 text-white",
        info: "border-transparent bg-blue-700 text-white",
        gray: "border-transparent bg-slate-600 text-white",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
