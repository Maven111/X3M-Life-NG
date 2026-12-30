import { createHash } from 'crypto';
import { KnowledgeSourceStatus, KnowledgeSourceType } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { chunkMarkdownDocument, generateEmbedding768 } from '../lib/ai/embeddings';

export interface KnowledgeRecordInput {
  documentId: string;
  title: string;
  sourceType: KnowledgeSourceType;
  accessScope: 'assessment_and_learning' | 'evaluator_only' | 'provenance';
  domain: string;
  careerTrackId?: string | null;
  version?: number;
  tags: string[];
  markdownContent: string;
}

export interface RetrievedChunkDTO {
  chunkId: string;
  sourceId: string;
  sourceTitle: string;
  sourceType: KnowledgeSourceType;
  documentId: string | null;
  section: string | null;
  accessScope: string | null;
  content: string;
  similarity: number;
  /** 1 = brief-linked, 2 = career-track, 3 = GENERAL (KB-CORE-001) agency guides */
  priorityTier: 1 | 2 | 3;
}

export interface BriefGroundingRetrieval {
  /** Combined brief prompt + player scenario response that was embedded for retrieval. */
  queryText: string;
  chunks: RetrievedChunkDTO[];
  latencyMs: number;
  topK: number;
  minSimilarity: number;
  accessScopes: Array<'assessment_and_learning' | 'evaluator_only' | 'provenance'>;
}

export class RagService {
  /**
   * Idempotently ingest a single labelled KnowledgeSource and its pgvector chunks.
   * Uses SHA-256 contentHash so unchanged records are skipped cleanly unless `force` is true.
   */
  public static async ingestKnowledgeRecord(
    input: KnowledgeRecordInput,
    options: { force?: boolean } = {}
  ) {
    const contentHash = createHash('sha256')
      .update(`${input.documentId}|v${input.version ?? 1}|${input.markdownContent}`)
      .digest('hex');

    const existing = await prisma.knowledgeSource.findUnique({
      where: { contentHash },
      include: { _count: { select: { chunks: true } } }
    });

    if (existing && !options.force && existing._count.chunks > 0) {
      return {
        sourceId: existing.id,
        documentId: input.documentId,
        title: existing.title,
        chunksCount: existing._count.chunks,
        skipped: true
      };
    }

    const source = await prisma.knowledgeSource.upsert({
      where: { contentHash },
      update: {
        title: input.title,
        sourceType: input.sourceType,
        careerTrackId: input.careerTrackId ?? null,
        version: input.version ?? 1,
        status: KnowledgeSourceStatus.APPROVED
      },
      create: {
        title: input.title,
        sourceType: input.sourceType,
        careerTrackId: input.careerTrackId ?? null,
        version: input.version ?? 1,
        status: KnowledgeSourceStatus.APPROVED,
        contentHash
      }
    });

    // Rebuild chunks cleanly for this source
    await prisma.knowledgeChunk.deleteMany({ where: { sourceId: source.id } });

    const chunks = chunkMarkdownDocument(input.markdownContent);
    for (const chunk of chunks) {
      const { values, engine } = await generateEmbedding768(chunk.content);
      const vectorLiteral = `[${values.join(',')}]`;
      const metadata = {
        documentId: input.documentId,
        documentTitle: input.title,
        accessScope: input.accessScope,
        domain: input.domain,
        section: chunk.section,
        tags: input.tags,
        embeddingEngine: engine
      };

      await prisma.$executeRaw`
        INSERT INTO knowledge_chunks (id, source_id, chunk_index, content, metadata, embedding, created_at)
        VALUES (
          gen_random_uuid(),
          ${source.id}::uuid,
          ${chunk.chunkIndex},
          ${chunk.content},
          ${JSON.stringify(metadata)}::jsonb,
          ${vectorLiteral}::vector,
          NOW()
        )
      `;
    }

    return {
      sourceId: source.id,
      documentId: input.documentId,
      title: source.title,
      chunksCount: chunks.length,
      skipped: false
    };
  }

  /**
   * Semantic pgvector cosine-similarity retrieval across APPROVED knowledge chunks
   * with priority-tier filtering:
   *   1. Sources linked to the brief version via BriefReferenceLink
   *   2. Sources scoped to the player's career track
   *   3. GENERAL (KB-CORE-001) agency guides (knowledge sources without a career track)
   *
   * Results are returned highest-priority tier first, then by similarity descending,
   * so retrieval broadens only when higher-priority tiers cannot fill topK.
   */
  public static async retrieveRelevantChunks(params: {
    queryText: string;
    briefVersionId?: string | null;
    careerTrackId?: string | null;
    accessScopes?: Array<'assessment_and_learning' | 'evaluator_only' | 'provenance'>;
    topK?: number;
    minSimilarity?: number;
  }): Promise<RetrievedChunkDTO[]> {
    const topK = Math.max(1, Math.min(4, params.topK ?? 4));
    const minSimilarity = params.minSimilarity ?? 0.15;
    const briefVersionId = params.briefVersionId ?? null;
    const careerTrackId = params.careerTrackId ?? null;
    const { values } = await generateEmbedding768(params.queryText);
    const vectorLiteral = `[${values.join(',')}]`;
    // Default to player-safe learning material only. Evaluator-only guidance
    // (e.g. KB-CORE-ASSESS-001) must be explicitly requested by server-side
    // grading/evaluation callers and never returned to player-facing features.
    const scopes = params.accessScopes ?? ['assessment_and_learning'];

    const rows = await prisma.$queryRaw<
      Array<{
        chunkId: string;
        sourceId: string;
        sourceTitle: string;
        sourceType: KnowledgeSourceType;
        documentId: string | null;
        section: string | null;
        accessScope: string | null;
        content: string;
        similarity: number;
        priorityTier: number;
      }>
    >`
      WITH candidates AS (
        SELECT
          kc.id::text AS "chunkId",
          ks.id::text AS "sourceId",
          ks.title AS "sourceTitle",
          ks.source_type AS "sourceType",
          kc.metadata->>'documentId' AS "documentId",
          kc.metadata->>'section' AS "section",
          kc.metadata->>'accessScope' AS "accessScope",
          kc.content AS "content",
          (1 - (kc.embedding <=> ${vectorLiteral}::vector))::float8 AS "similarity",
          CASE
            WHEN bvl.id IS NOT NULL THEN 1
            WHEN ks.career_track_id IS NOT NULL AND ks.career_track_id = ${careerTrackId}::uuid THEN 2
            WHEN ks.career_track_id IS NULL THEN 3
            ELSE 4
          END AS "priorityTier"
        FROM knowledge_chunks kc
        INNER JOIN knowledge_sources ks ON ks.id = kc.source_id
        LEFT JOIN brief_reference_links bvl
          ON bvl.knowledge_source_id = ks.id
         AND bvl.brief_version_id = ${briefVersionId}::uuid
        WHERE ks.status = 'APPROVED'
          AND kc.embedding IS NOT NULL
          AND (kc.metadata->>'accessScope' = ANY(${scopes}::text[]))
          AND (
            bvl.id IS NOT NULL
            OR (${careerTrackId}::uuid IS NOT NULL AND ks.career_track_id = ${careerTrackId}::uuid)
            OR ks.career_track_id IS NULL
          )
      )
      SELECT
        "chunkId",
        "sourceId",
        "sourceTitle",
        "sourceType",
        "documentId",
        "section",
        "accessScope",
        "content",
        "similarity",
        "priorityTier"
      FROM candidates
      WHERE "priorityTier" <= 3
        AND "similarity" >= ${minSimilarity}
      ORDER BY "priorityTier" ASC, "similarity" DESC, "chunkId" ASC
      LIMIT ${topK}
    `;

    return rows
      .filter((r) => Number.isFinite(r.similarity) && r.similarity >= minSimilarity)
      .map((r) => ({
        ...r,
        priorityTier: (r.priorityTier === 1 ? 1 : r.priorityTier === 2 ? 2 : 3) as 1 | 2 | 3
      }));
  }

  /**
   * Retrieve RAG grounding passages for an AI brief evaluation using the brief prompt
   * plus the player's written scenario response as the semantic query. Callers should
   * invoke this BEFORE evaluateBriefSubmission and pass the returned `chunks` into it.
   */
  public static async retrieveBriefGrounding(params: {
    briefPrompt: string;
    writtenResponse: string;
    briefVersionId?: string | null;
    careerTrackId?: string | null;
    topK?: number;
    minSimilarity?: number;
    accessScopes?: Array<'assessment_and_learning' | 'evaluator_only' | 'provenance'>;
  }): Promise<BriefGroundingRetrieval> {
    const queryText = [params.briefPrompt, params.writtenResponse]
      .map((part) => (part ?? '').trim())
      .filter(Boolean)
      .join('\n')
      .slice(0, 6000);
    const topK = Math.max(1, Math.min(4, params.topK ?? 4));
    const minSimilarity = params.minSimilarity ?? 0.15;
    const accessScopes = params.accessScopes ?? ['assessment_and_learning', 'evaluator_only'];
    const startedAt = Date.now();

    const chunks = await RagService.retrieveRelevantChunks({
      queryText,
      briefVersionId: params.briefVersionId ?? null,
      careerTrackId: params.careerTrackId ?? null,
      accessScopes,
      topK,
      minSimilarity
    });

    return {
      queryText,
      chunks,
      latencyMs: Date.now() - startedAt,
      topK,
      minSimilarity,
      accessScopes
    };
  }
}
