import { useState } from "react";
import { Eye, EyeOff } from "@/components/ui/icons";

import { Input } from "@/components/ui/input";

/** A password field with a button to read back what was typed. */
export const PasswordInput = (props: Omit<React.ComponentProps<typeof Input>, "type">) => {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pr-12" />
      <button
        type="button"
        aria-label={shown ? "Hide what you typed" : "Show what you typed"}
        aria-pressed={shown}
        aria-controls={props.id}
        onClick={() => setShown((s) => !s)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-foreground-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon aria-hidden className="h-5 w-5" />
      </button>
    </div>
  );
};
