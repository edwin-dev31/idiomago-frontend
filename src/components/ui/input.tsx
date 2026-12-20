import * as React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        {...props}
        className={cn(
          "neo-input w-full h-11 px-4 rounded-2xl text-sm md:text-base",
          className
        )}
      />
    );
  }
);

Input.displayName = "Input";

export { Input };
