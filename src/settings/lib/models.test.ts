import { describe, expect, it } from "vitest";
import {
  applyProviderChange,
  emptyRole,
  formFromResponse,
  payloadFromForm,
  variantFromSelect,
  variantSelectValue,
  type ModelsResponse,
  type ProviderPreset,
} from "./models";

const PRESETS: ProviderPreset[] = [
  { id: "openai", kind: "chat", label: "OpenAI", description: "", baseUrl: "https://api.openai.com/v1", variant: "openai" },
  { id: "deepseek", kind: "chat", label: "DeepSeek", description: "", baseUrl: "https://api.deepseek.com/v1", variant: "deepseek" },
  { id: "fish", kind: "speech", label: "fish.audio", description: "", baseUrl: "https://api.fish.audio", defaultSpeakerModel: "speech-1.5", defaultListenerModel: "transcribe-1" },
];

describe("formFromResponse", () => {
  it("fills all five roles from the host's read, marking stored secrets without values", () => {
    const response: ModelsResponse = {
      current: {
        guardianEnabled: true,
        roles: {
          companion: { provider: "nano-gpt", baseUrl: "https://nano-gpt.com/api/v1", model: "glm", variant: "openai", fallbacks: ["a", "b"], contextWindow: 128000, hasApiKey: true },
          planner: { provider: "deepseek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-pro", variant: "deepseek" },
          executor: { provider: "nano-gpt", baseUrl: "https://nano-gpt.com/api/v1", model: "deepseek-flash", variant: "openai", hasApiKey: true },
          listener: { provider: "fish", baseUrl: "https://api.fish.audio", model: "transcribe-1", language: "en", enabled: true, hasApiKey: true },
          speaker: { provider: "fish", baseUrl: "https://api.fish.audio", model: "speech-1.5", voiceId: "voice-1", enabled: true },
        },
      },
    };
    const form = formFromResponse(response);
    expect(form.guardianEnabled).toBe(true);
    expect(form.companion.model).toBe("glm");
    expect(form.companion.fallbacks).toBe("a, b");
    expect(form.companion.contextWindow).toBe("128000");
    expect(form.companion.apiKey).toBe("");
    expect(form.companion.apiKeyStored).toBe(true);
    expect(form.planner.provider).toBe("deepseek");
    expect(form.listener.enabled).toBe(true);
    expect(form.listener.language).toBe("en");
    expect(form.speaker.voiceId).toBe("voice-1");
    expect(form.speaker.apiKeyStored).toBe(false);
  });
});

describe("payloadFromForm", () => {
  it("encodes all five roles and omits blank secrets", () => {
    const form = formFromResponse({
      current: {
        roles: {
          companion: { provider: "nano-gpt", baseUrl: "https://nano-gpt.com/api/v1", model: "glm", variant: "openai", hasApiKey: true },
          planner: { provider: "deepseek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-pro", variant: "deepseek" },
          executor: { provider: "nano-gpt", baseUrl: "https://nano-gpt.com/api/v1", model: "deepseek-flash", variant: "openai" },
          listener: { provider: "fish", baseUrl: "https://api.fish.audio", model: "transcribe-1", enabled: true, language: "en" },
          speaker: { provider: "fish", baseUrl: "https://api.fish.audio", model: "speech-1.5", enabled: true, voiceId: "v1" },
        },
      },
    });
    form.companion.fallbacks = "a, b";
    form.companion.contextWindow = "64000";
    form.planner.apiKey = "sk-planner";
    const payload = payloadFromForm(form);
    expect(payload.guardianEnabled).toBe(false);
    expect(payload.models.companion).toMatchObject({
      provider: "nano-gpt",
      model: "glm",
      variant: "openai",
      fallbacks: ["a", "b"],
      contextWindow: 64000,
    });
    expect(payload.models.companion.apiKey).toBeUndefined();
    expect(payload.models.companion.apiKeyStored).toBeUndefined();
    expect(payload.models.planner.apiKey).toBe("sk-planner");
    expect(payload.models.listener).toMatchObject({ provider: "fish", model: "transcribe-1", enabled: true, language: "en" });
    expect(payload.models.speaker).toMatchObject({ provider: "fish", model: "speech-1.5", enabled: true, voiceId: "v1" });
  });
});

describe("provider changes and variants", () => {
  it("fills the preset endpoint and dialect without clobbering a chosen model", () => {
    const role = { ...emptyRole(), model: "custom/model" };
    const next = applyProviderChange(role, "companion", "deepseek", PRESETS);
    expect(next.provider).toBe("deepseek");
    expect(next.baseUrl).toBe("https://api.deepseek.com/v1");
    expect(next.variant).toBe("deepseek");
    expect(next.model).toBe("custom/model");
  });

  it("seeds a role default model when empty and maps inherit variants", () => {
    const next = applyProviderChange(emptyRole(), "planner", "deepseek", PRESETS);
    expect(next.model).toBe("deepseek-pro");
    const listener = { ...emptyRole(), model: "" };
    const speech = applyProviderChange(listener, "listener", "fish", PRESETS);
    expect(speech.model).toBe("transcribe-1");
    expect(variantSelectValue("")).toBe("__inherit__");
    expect(variantFromSelect("__inherit__")).toBe("");
    expect(variantFromSelect("glm")).toBe("glm");
  });
});
