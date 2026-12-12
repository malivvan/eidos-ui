// The cortex view's wire types are kept in the shared layer (lib/cortex-types)
// so another page — the people view reads the same graph contract — does not
// have to import this app's modules (Decision 2). This file stays as the app's
// own entry point for them.
export * from "@/lib/cortex-types";
