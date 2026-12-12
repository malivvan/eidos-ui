import { useSyncExternalStore } from "react";

const NARROW = "(max-width: 767px)";

/** True below the md breakpoint, where panels become sheets. */
export function useIsNarrow(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(NARROW);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}
