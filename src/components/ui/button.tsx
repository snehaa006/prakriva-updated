import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const Slot = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }>(
  ({ children, className, ...props }, ref) => {
    if (!React.isValidElement(children)) {
      return null;
    }
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ...props,
      ...child.props,
      className: cn(className, child.props?.className),
      ref: ref
        ? (node: HTMLElement) => {
            if (typeof ref === "function") ref(node);
            else if (ref) (ref as React.MutableRefObject<HTMLElement | null>).current = node;
            const childRef = (child as any).ref;
            if (typeof childRef === "function") childRef(node);
            else if (childRef) childRef.current = node;
          }
        : (child as any).ref,
    });
  },
);
Slot.displayName = "Slot";

// Motion notes, since every button in the app inherits this line:
//
//   * the transition names its properties rather than using `transition-all`,
//     which on a button also animates width, padding and font colour changes
//     that should be instant;
//   * hover changes colour and nothing moves: a row of buttons that each jump
//     under the pointer makes a working screen feel unsettled;
//   * heights come from `--control`, which is 44px on touch widths and 42px on
//     a desktop, so every button is thumb-sized without a per-page class;
//   * the press is a scale rather than a second translate. Tailwind composes
//     every transform utility from the same set of CSS variables, so a scale
//     and a translate stack cleanly whatever order they land in — two
//     competing `translate-y` rules would have depended on that order;
//   * it runs at 110ms against the 180ms release. Going down faster than it
//     comes back up is the whole trick: it is what makes the button feel like
//     it has weight rather than like it is playing an animation.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold ring-offset-background transition-[transform,box-shadow,background-color,border-color,color,opacity,filter] duration-quick ease-ios focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] active:duration-press disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-rose-700 dark:hover:bg-primary/85",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-card text-foreground hover:border-border-strong hover:bg-muted",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-foreground-secondary hover:bg-foreground/[0.05] hover:text-foreground",
        // A link has no surface to push, so only its underline changes.
        link: "text-primary underline-offset-4 hover:underline active:!scale-100",
        gold: "bg-accent text-accent-foreground hover:bg-accent/90",
      },
      size: {
        default: "h-control px-5",
        sm: "h-control-sm px-3.5",
        lg: "h-[3.25rem] px-7 text-base",
        icon: "h-control w-control shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref as React.Ref<HTMLElement>}
          {...props}
        />
      );
    }
    return <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
