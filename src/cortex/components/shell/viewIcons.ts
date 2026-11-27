// The icon each view of the brain carries in the collapsed menu (TopBar), so a
// person learns one mark per view.

import { Activity, ChartColumn, GitCommitHorizontal, Network, ScanSearch, Shapes, type LucideIcon } from "lucide-react";
import type { ViewKey } from "@cortex/lib/views";

export const VIEW_ICONS: Record<ViewKey, LucideIcon> = {
  graph: Network,
  changes: GitCommitHorizontal,
  activity: Activity,
  recalls: ScanSearch,
  ontology: Shapes,
  analysis: ChartColumn,
};
