import { useEffect, useRef, useState } from "react";

/** Whether the element is on screen. With `once`, stays true after the first time. True where it can't be observed. */
export function useInView<T extends Element>({ once = false, margin = "0px" } = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [once, margin]);
  return [ref, inView] as const;
}
