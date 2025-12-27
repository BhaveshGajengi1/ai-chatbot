import { openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import { logger } from "../logger";
import { ChatSDKError } from "../errors";

export interface ModelConfig {
  id: string;
  provider: "openai";
  name: string;
  maxTokens: number;
  supportsStreaming: boolean;
  supportsTools: boolean;
  costPer1kTokens: {
    input: number;
    output: number;
  };
}

export const MODEL_CONFIGS: Record<string, ModelConfig> = {
  "gpt-4o": {
    id: "gpt-4o",
    provider: "openai",
    name: "GPT-4o",
    maxTokens: 128000,
    supportsStreaming: true,
    supportsTools: true,
    costPer1kTokens: { input: 0.005, output: 0.015 },
  },
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    provider: "openai",
    name: "GPT-4o Mini",
    maxTokens: 128000,
    supportsStreaming: true,
    supportsTools: true,
    costPer1kTokens: { input: 0.00015, output: 0.0006 },
  },
  "gpt-4-turbo": {
    id: "gpt-4-turbo",
    provider: "openai",
    name: "GPT-4 Turbo",
    maxTokens: 128000,
    supportsStreaming: true,
    supportsTools: true,
    costPer1kTokens: { input: 0.01, output: 0.03 },
  },
  "gpt-3.5-turbo": {
    id: "gpt-3.5-turbo",
    provider: "openai",
    name: "GPT-3.5 Turbo",
    maxTokens: 16385,
    supportsStreaming: true,
    supportsTools: true,
    costPer1kTokens: { input: 0.0005, output: 0.0015 },
  },
};

export const DEFAULT_MODEL = "gpt-4o-mini";
export const FALLBACK_MODELS = ["gpt-4o-mini", "gpt-3.5-turbo"];

export class ModelProvider {
  private static instance: ModelProvider;

  private constructor() {}

  static getInstance(): ModelProvider {
    if (!ModelProvider.instance) {
      ModelProvider.instance = new ModelProvider();
    }
    return ModelProvider.instance;
  }

  getModel(modelId: string): LanguageModel {
    const config = MODEL_CONFIGS[modelId];

    if (!config) {
      logger.warn(`Model ${modelId} not found, using default`, {
        requestedModel: modelId,
        defaultModel: DEFAULT_MODEL,
      });
      return this.getModel(DEFAULT_MODEL);
    }

    try {
      return openai(modelId) as unknown as LanguageModel;
    } catch (error) {
      logger.error(`Failed to initialize model ${modelId}`, error as Error);
      throw new ChatSDKError(
        "bad_request:chat",
        `Failed to initialize model: ${modelId}`
      );
    }
  }

  async getModelWithFallback(
    preferredModelId: string
  ): Promise<{ model: LanguageModel; modelId: string }> {
    // Try preferred model first
    try {
      const model = this.getModel(preferredModelId);
      return { model, modelId: preferredModelId };
    } catch (error) {
      logger.warn(`Preferred model ${preferredModelId} failed, trying fallback`);
    }

    // Try fallback models
    for (const fallbackId of FALLBACK_MODELS) {
      if (fallbackId === preferredModelId) continue;

      try {
        const model = this.getModel(fallbackId);
        logger.info(`Using fallback model ${fallbackId}`);
        return { model, modelId: fallbackId };
      } catch (error) {
        logger.warn(`Fallback model ${fallbackId} also failed`);
      }
    }

    throw new ChatSDKError(
      "bad_request:chat",
      "All models unavailable. Please try again later."
    );
  }

  getModelConfig(modelId: string): ModelConfig | null {
    return MODEL_CONFIGS[modelId] || null;
  }

  calculateCost(modelId: string, inputTokens: number, outputTokens: number): number {
    const config = this.getModelConfig(modelId);
    if (!config) return 0;

    const inputCost = (inputTokens / 1000) * config.costPer1kTokens.input;
    const outputCost = (outputTokens / 1000) * config.costPer1kTokens.output;

    return inputCost + outputCost;
  }

  listAvailableModels(): ModelConfig[] {
    return Object.values(MODEL_CONFIGS);
  }
}

export const modelProvider = ModelProvider.getInstance();

