
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { EngineConfig, EngineMetric } from "../types";

/**
 * Helper to delay execution
 */
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Global circuit breaker state to prevent calls if we hit a hard quota limit
 */
let isQuotaExhausted = false;
let quotaResetTime = 0;

const checkQuota = () => {
  if (isQuotaExhausted && Date.now() < quotaResetTime) {
    return false;
  }
  isQuotaExhausted = false;
  return true;
};

/**
 * Robust wrapper for Gemini API calls with exponential backoff.
 * Handles 429 (Rate Limit) and other transient errors.
 */
async function callWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  initialDelay: number = 3000
): Promise<T> {
  if (!checkQuota()) {
    throw new Error('429: Local quota protection active. Cooldown in progress.');
  }

  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const errorMsg = error?.message?.toLowerCase() || "";
      const isRateLimit = errorMsg.includes('429') || errorMsg.includes('quota') || errorMsg.includes('exhausted');
      
      if (isRateLimit) {
        // Hard fail for quota exhausted, set a 2-minute cooldown
        isQuotaExhausted = true;
        quotaResetTime = Date.now() + 120000; 
        
        if (i < maxRetries - 1) {
          const waitTime = initialDelay * Math.pow(3, i);
          console.warn(`Gemini API rate limited. Retrying in ${waitTime}ms... (Attempt ${i + 1}/${maxRetries})`);
          await delay(waitTime);
          continue;
        }
      }
      throw error;
    }
  }
  throw lastError;
}

const getAIClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Uses gemini-3-flash-preview for fast, low-latency periodic diagnostics.
 */
export const getEngineAdvice = async (
  metrics: EngineMetric[],
  config: EngineConfig,
  currentStatus: string
): Promise<string> => {
  try {
    if (!checkQuota()) return "Neural core cooling down (Quota exceeded). Diagnostic interval paused.";

    const latestMetrics = metrics[metrics.length - 1];
    if (!latestMetrics) return "No telemetry data.";

    const prompt = `
      Act as the Primed Engine Neural Optimizer. 
      Current status: ${currentStatus}.
      Latest metrics: Throughput: ${latestMetrics.throughput}, Temperature: ${latestMetrics.temperature}C, Efficiency: ${latestMetrics.efficiency}%.
      Current Configuration: Core Frequency: ${config.coreFrequency}GHz, Plasma Density: ${config.plasmaDensity}, Coolant Flow: ${config.coolantFlow}L/s.
      
      Provide a 1-sentence fast diagnostic. Focus on speed and precision.
    `;

    const response = await callWithRetry(() => 
      getAIClient().models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { temperature: 0.4 },
      })
    ) as GenerateContentResponse;

    return response.text || "Stable.";
  } catch (error: any) {
    const errorMsg = error?.message?.toLowerCase() || "";
    if (errorMsg.includes('429') || errorMsg.includes('quota')) {
      return "Neural core rate-limited. Diagnostics paused for 120s to restore bandwidth.";
    }
    console.error("Flash diagnostic error:", error);
    return "Telemetry link unstable.";
  }
};

/**
 * Chat interface supporting optional Google Search Grounding with gemini-3-flash-preview.
 */
export const chatWithNeuralCore = async (
  message: string, 
  useSearch: boolean = false
): Promise<{ text: string; sources?: { uri: string; title: string }[] }> => {
  try {
    const config: any = {
      systemInstruction: "You are the Primed Engine AI interface. You assist engineers in managing, debugging, and optimizing the Primed Engine system. When Search is enabled, use it to find real-world engine benchmarks or technical documentation.",
    };

    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await callWithRetry(() => 
      getAIClient().models.generateContent({
        model: "gemini-3-flash-preview",
        contents: message,
        config: config
      })
    ) as GenerateContentResponse;

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => chunk.web)
      .filter((web: any) => web && web.uri);

    return {
      text: response.text || "No response generated.",
      sources: sources
    };
  } catch (error: any) {
    const errorMsg = error?.message?.toLowerCase() || "";
    const isRateLimit = errorMsg.includes('429') || errorMsg.includes('quota');
    return { 
      text: isRateLimit 
        ? "The Neural Core is temporarily exhausted (Rate Limit reached). System is in protective cooldown mode." 
        : "Neural connection interrupted." 
    };
  }
};

/**
 * Uses gemini-3-pro-preview for complex reasoning and deep optimization analysis.
 */
export const deepEngineAnalysis = async (
  metrics: EngineMetric[],
  config: EngineConfig
): Promise<string> => {
  try {
    const prompt = `
      Perform a Deep Architectural Analysis of the Primed Engine.
      Historical Data Summary (Last 10 frames): ${JSON.stringify(metrics.slice(-10))}
      Current Config: ${JSON.stringify(config)}
      
      Evaluate thermodynamic stability, quantum plasma cavitation risks, and provide a 3-step optimization plan. 
      Use highly technical language.
    `;

    const response = await callWithRetry(() => 
      getAIClient().models.generateContent({
        model: "gemini-3-pro-preview",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingBudget: 32768 }
        }
      })
    ) as GenerateContentResponse;

    return response.text || "Analysis inconclusive.";
  } catch (error: any) {
    const errorMsg = error?.message?.toLowerCase() || "";
    if (errorMsg.includes('429') || errorMsg.includes('quota')) {
      return "Deep Analysis resource exhausted. Protective cooldown active.";
    }
    console.error("Deep Pro analysis error:", error);
    return "Deep analysis link failed.";
  }
};
