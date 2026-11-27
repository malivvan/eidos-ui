import { useEffect, useState } from "react";

/** What the server says about the companion, from GET /api/info. */
export type CompanionInfo = {
  name?: string;
  version?: string;
  model?: string;
  vision?: boolean;
};

export const INFO_PATH = "/api/info";
export const FALLBACK_NAME = "eidos";

/** The companion's name, or the neutral fallback while /api/info is unknown. */
export function companionName(info: CompanionInfo | null): string {
  const name = typeof info?.name === "string" ? info.name.trim() : "";
  return name || FALLBACK_NAME;
}

/**
 * useCompanionInfo reads GET /api/info once. A failure is not fatal: the page
 * keeps the fallback name and simply does not offer image input, which is the
 * capability the response also carries.
 */
export function useCompanionInfo(): CompanionInfo | null {
  const [info, setInfo] = useState<CompanionInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(INFO_PATH, { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = (await response.json()) as CompanionInfo;
        if (!cancelled) setInfo(body);
      } catch (err) {
        console.warn("eidos: could not load /api/info; using the fallback name", err);
        if (!cancelled) setInfo(null);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return info;
}
