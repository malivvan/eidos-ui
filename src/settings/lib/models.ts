// The consolidated five-role Models setup: wire shapes and pure form helpers.
//
// The Models section reads /api/models (the host's stored roles plus the provider
// presets it supports) and saves one structured `models` payload through the
// console's ordinary settings.save.models operation. Keeping the encode/decode
// here means the page and its tests share one contract and no secret is ever
// placed back into a payload when its box is left blank.

export type RoleKey = "companion" | "planner" | "executor" | "listener" | "speaker";

export const TEXT_ROLES: readonly RoleKey[] = ["companion", "planner", "executor"];
export const SPEECH_ROLES: readonly RoleKey[] = ["listener", "speaker"];
export const ROLE_KEYS: readonly RoleKey[] = [...TEXT_ROLES, ...SPEECH_ROLES];

export interface ProviderPreset {
  id: string;
  kind: string;
  label: string;
  description: string;
  baseUrl: string;
  variant?: string;
  requiresBaseUrl?: boolean;
  defaultSpeakerModel?: string;
  defaultListenerModel?: string;
}

export interface RoleModel {
  provider: string;
  baseUrl: string;
  model: string;
  variant?: string;
  fallbacks?: string[];
  contextWindow?: number;
  capabilities?: string[];
  voiceId?: string;
  language?: string;
  enabled?: boolean;
  hasApiKey?: boolean;
}

export interface ModelsSetup {
  companion?: RoleModel;
  planner?: RoleModel;
  executor?: RoleModel;
  listener?: RoleModel;
  speaker?: RoleModel;
}

export interface ModelsResponse {
  current?: {
    provider?: string;
    baseUrl?: string;
    model?: string;
    variant?: string;
    fallbacks?: string[];
    contextWindow?: number;
    capabilities?: string[];
    hasApiKey?: boolean;
    roles?: ModelsSetup;
    guardianEnabled?: boolean;
  };
  providers?: ProviderPreset[];
  speechProviders?: ProviderPreset[];
  available?: string[];
  listingError?: string;
}

export interface RoleForm {
  provider: string;
  baseUrl: string;
  model: string;
  variant: string;
  fallbacks: string;
  contextWindow: string;
  voiceId: string;
  language: string;
  enabled: boolean;
  /** What the operator typed in the secret box; empty keeps the stored key. */
  apiKey: string;
  apiKeyStored: boolean;
}

export type ModelsForm = Record<RoleKey, RoleForm> & { guardianEnabled: boolean };

export function emptyRole(): RoleForm {
  return {
    provider: "",
    baseUrl: "",
    model: "",
    variant: "",
    fallbacks: "",
    contextWindow: "",
    voiceId: "",
    language: "",
    enabled: false,
    apiKey: "",
    apiKeyStored: false,
  };
}

function roleFromWire(role: RoleModel | undefined): RoleForm {
  const base = emptyRole();
  if (!role) return base;
  return {
    provider: role.provider ?? "",
    baseUrl: role.baseUrl ?? "",
    model: role.model ?? "",
    variant: role.variant ?? "",
    fallbacks: (role.fallbacks ?? []).join(", "),
    contextWindow: role.contextWindow ? String(role.contextWindow) : "",
    voiceId: role.voiceId ?? "",
    language: role.language ?? "",
    enabled: Boolean(role.enabled),
    apiKey: "",
    apiKeyStored: Boolean(role.hasApiKey),
  };
}

export function formFromResponse(resp: ModelsResponse): ModelsForm {
  const current = resp.current ?? {};
  const roles = current.roles ?? {};
  const companion = roleFromWire(roles.companion ?? {
    provider: current.provider ?? "",
    baseUrl: current.baseUrl ?? "",
    model: current.model ?? "",
    variant: current.variant ?? "",
    fallbacks: current.fallbacks,
    contextWindow: current.contextWindow,
    hasApiKey: current.hasApiKey,
  });
  return {
    companion,
    planner: roleFromWire(roles.planner),
    executor: roleFromWire(roles.executor),
    listener: roleFromWire(roles.listener),
    speaker: roleFromWire(roles.speaker),
    guardianEnabled: Boolean(current.guardianEnabled),
  };
}

function rolePayload(role: RoleForm, key: RoleKey): Record<string, unknown> {
  const out: Record<string, unknown> = {
    provider: role.provider.trim(),
    baseUrl: role.baseUrl.trim(),
    model: role.model.trim(),
  };
  if (key === "companion" || key === "planner" || key === "executor") {
    out.variant = role.variant.trim();
    out.fallbacks = role.fallbacks
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const window = role.contextWindow.trim();
    out.contextWindow = window === "" ? 0 : Number(window);
  }
  if (key === "listener") {
    out.enabled = role.enabled;
    out.language = role.language.trim();
  }
  if (key === "speaker") {
    out.enabled = role.enabled;
    out.voiceId = role.voiceId.trim();
  }
  // A blank secret box keeps the stored key; never send the placeholder state.
  const secret = role.apiKey.trim();
  if (secret !== "") out.apiKey = secret;
  return out;
}

export function payloadFromForm(form: ModelsForm): {
  models: Record<RoleKey, Record<string, unknown>>;
  guardianEnabled: boolean;
} {
  const models = {} as Record<RoleKey, Record<string, unknown>>;
  for (const key of ROLE_KEYS) models[key] = rolePayload(form[key], key);
  return { models, guardianEnabled: form.guardianEnabled };
}

export function defaultModelForRole(role: RoleKey, preset?: ProviderPreset): string {
  if (role === "planner") return "deepseek-pro";
  if (role === "executor") return "deepseek-flash";
  if (role === "listener") return preset?.defaultListenerModel ?? "";
  if (role === "speaker") return preset?.defaultSpeakerModel ?? "";
  return "";
}

/**
 * Selecting a provider fills its preset base URL and dialect, and seeds a role
 * default model when the model box is still empty. An operator's own base URL or
 * model is never overwritten by an automatic fill.
 */
export function applyProviderChange(
  role: RoleForm,
  key: RoleKey,
  providerID: string,
  presets: readonly ProviderPreset[],
): RoleForm {
  const preset = presets.find((item) => item.id === providerID);
  const next: RoleForm = { ...role, provider: providerID };
  if (preset) {
    if (preset.baseUrl) next.baseUrl = preset.baseUrl;
    if (preset.variant) next.variant = preset.variant;
    if (!next.model.trim()) next.model = defaultModelForRole(key, preset);
    else if (key === "listener" && preset.defaultListenerModel && next.model === role.model && !role.model) {
      next.model = preset.defaultListenerModel;
    } else if (key === "speaker" && preset.defaultSpeakerModel && !role.model) {
      next.model = preset.defaultSpeakerModel;
    }
  }
  return next;
}

export function variantSelectValue(variant: string): string {
  return variant.trim() === "" ? "__inherit__" : variant.trim();
}

export function variantFromSelect(value: string): string {
  return value === "__inherit__" ? "" : value;
}
