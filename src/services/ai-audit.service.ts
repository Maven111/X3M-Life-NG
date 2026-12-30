import { AIFeatureType, Prisma } from '@prisma/client';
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
  ragMetadata?: Record<string, unknown> | null;
}

export interface RagRetrievalChunkSummary {
  documentId: string | null;
  section: string | null;
  sourceTitle: string;
  similarity: number;
  priorityTier: number;
}

export interface RagRetrievalLogInput {
  playerId?: string | null;
  briefVersionId?: string | null;
  careerTrackId?: string | null;
  queryText: string;
  topK: number;
  minSimilarity: number;
  accessScopes: string[];
  latencyMs: number;
  chunks: RagRetrievalChunkSummary[];
  promptVersion: string;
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
        fallbackUsed: input.fallbackUsed ?? false,
        ragMetadata: input.ragMetadata
          ? (input.ragMetadata as unknown as Prisma.InputJsonValue)
          : undefined
      }
    });
  } catch (logErr) {
    console.warn('[AIInteractionLog] Non-blocking write skipped:', logErr);
  }
}

/**
 * Log a pgvector RAG retrieval as its own AIInteractionLog entry (feature = RAG_RETRIEVAL).
 * Captures the query fingerprint, tier counts and matched document/section metadata so
 * retrieval quality can be audited without exposing player-authored text in bulk.
 */
export async function recordRagRetrieval(input: RagRetrievalLogInput): Promise<void> {
  const tierCounts: Record<'1' | '2' | '3', number> = { '1': 0, '2': 0, '3': 0 };
  for (const chunk of input.chunks) {
    if (chunk.priorityTier === 1 || chunk.priorityTier === 2 || chunk.priorityTier === 3) {
      tierCounts[String(chunk.priorityTier) as '1' | '2' | '3'] += 1;
    }
  }

  await recordAIInteraction({
    playerId: input.playerId ?? null,
    feature: AIFeatureType.RAG_RETRIEVAL,
    modelName: 'pgvector-rag',
    promptVersion: input.promptVersion,
    latencyMs: input.latencyMs,
    validationPassed: true,
    fallbackUsed: input.chunks.length === 0,
    ragMetadata: {
      briefVersionId: input.briefVersionId ?? null,
      careerTrackId: input.careerTrackId ?? null,
      queryPreview: input.queryText.slice(0, 400),
      queryLength: input.queryText.length,
      topK: input.topK,
      minSimilarity: input.minSimilarity,
      accessScopes: input.accessScopes,
      matchedCount: input.chunks.length,
      tierCounts,
      matchedChunks: input.chunks.map((chunk) => ({
        documentId: chunk.documentId,
        section: chunk.section,
        sourceTitle: chunk.sourceTitle,
        similarity: Math.round(chunk.similarity * 1000) / 1000,
        priorityTier: chunk.priorityTier
      }))
    }
  });
}
