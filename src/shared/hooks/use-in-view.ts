import { useEffect, useState, useMemo, type RefObject } from "react";

interface UseInViewOptions {
  threshold?: number;
  once?: boolean;
}

export function useInViewAnimation(
  ref: RefObject<Element | null>,
  options?: UseInViewOptions
) {
  const [hasAnimated, setHasAnimated] = useState(false);

  const memoizedOptions = useMemo(
    () => ({
      threshold: options?.threshold ?? 0.1,
      once: options?.once ?? true,
    }),
    [options?.threshold, options?.once]
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (hasAnimated && memoizedOptions.once) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasAnimated(true);
          if (memoizedOptions.once) observer.disconnect();
        } else if (!memoizedOptions.once) {
          setHasAnimated(false);
        }
      },
      { threshold: memoizedOptions.threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, hasAnimated, memoizedOptions]);

  return { hasAnimated };
}
