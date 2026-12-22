import { useEffect, useState } from "react";

/** Tracks a CSS media query. `false` where `matchMedia` doesn't exist (tests). */
export const useMediaQuery = (query: string): boolean => {
  const supported = typeof window !== "undefined" && typeof window.matchMedia === "function";
  const [matches, setMatches] = useState(() =>
    supported ? window.matchMedia(query).matches : false,
  );

  useEffect(() => {
    if (!supported) return;
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query, supported]);

  return matches;
};
