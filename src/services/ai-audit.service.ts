import { AIFeatureType } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface AIInteractionLogInput {
  playerId?: string | null;
  feature: AIFeatureType;
  modelName: string;
  promptVersion: string;
  inputTokens?: number | null;
  outputTokens?: number | null;
  latencyMs?: number | null;
  validationPassed: boolean;
  fallbackUsed?: boolean;
}

const MAX_MODEL_NAME_LENGTH = 64;
const MAX_PROMPT_VERSION_LENGTH = 32;

/**
 * Append-only audit trail for AI-backed features (brief evaluation, salary negotiation,
 * NPC conversation, learning support). Writes are non-blocking: a logging failure must
 * never break gameplay or hide the primary error.
 */
export async function recordAIInteraction(input: AIInteractionLogInput): Promise<void> {
  try {
    await prisma.aIInteractionLog.create({
      data: {
        playerId: input.playerId ?? null,
        feature: input.feature,
        modelName: input.modelName.slice(0, MAX_MODEL_NAME_LENGTH),
        promptVersion: input.promptVersion.slice(0, MAX_PROMPT_VERSION_LENGTH),
        inputTokens: input.inputTokens ?? null,
        outputTokens: input.outputTokens ?? null,
        latencyMs: input.latencyMs ?? null,
        validationPassed: input.validationPassed,
        fallbackUsed: input.fallbackUsed ?? false
      }
    });
  } catch (logErr) {
    console.warn('[AIInteractionLog] Non-blocking write skipped:', logErr);
  }
}
