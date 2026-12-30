import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync } from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { KnowledgeSourceStatus, KnowledgeSourceType, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const EMBEDDING_DIMENSION = 768;
const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-001';
const KB_DIR = path.join(process.cwd(), 'knowledge-base', 'brand-account-management');
const CAREER_TRACK_CODE = 'BRAND_MANAGEMENT';
const EVALUATOR_ONLY_HEADING = /KNOWLEDGE BASE APPLICATION AND GEMINI EVALUATION GUIDANCE|ASSESSMENT AND KNOWLEDGE RETRIEVAL/;

function resolveGeminiKey(): string {
  const fromEnv = (process.env.GEMINI_API_KEY || '').replace(/^["']|["']$/g, '').trim();
  if (fromEnv.length > 10) return fromEnv;
  for (const f of ['.env.local', '.env']) {
    const p = path.join(process.cwd(), f);
    if (!existsSync(p)) continue;
    const line = readFileSync(p, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('GEMINI_API_KEY='));
    if (line) {
      const val = line.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '');
      if (val.length > 10) return val;
    }
  }
  return '';
}

const geminiKey = resolveGeminiKey();
const aiClient = geminiKey ? new GoogleGenAI({ apiKey: geminiKey }) : null;

function deterministicHashEmbedding768(text: string): number[] {
  const vec = new Float64Array(EMBEDDING_DIMENSION);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const addFeature = (feature: string, weight: number) => {
    const digest = createHash('sha256').update(feature).digest();
    const idx = digest.readUInt16BE(0) % EMBEDDING_DIMENSION;
    const sign = (digest[2] & 1) === 0 ? 1 : -1;
    vec[idx] += sign * weight;
  };

  for (let i = 0; i < tokens.length; i++) {
    addFeature(`u:${tokens[i]}`, 1.0);
    if (i + 1 < tokens.length) addFeature(`b:${tokens[i]}_${tokens[i + 1]}`, 1.4);
    if (i + 2 < tokens.length) addFeature(`t:${tokens[i]}_${tokens[i + 1]}_${tokens[i + 2]}`, 1.2);
  }

  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIMENSION; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;

  return Array.from({ length: EMBEDDING_DIMENSION }, (_, i) => Number((vec[i] / norm).toFixed(6)));
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function generateEmbeddings768(texts: string[]) {
  if (aiClient && texts.length > 0) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const res = await aiClient.models.embedContent({
          model: DEFAULT_EMBEDDING_MODEL,
          contents: texts.map((t) => t.trim()),
          config: { outputDimensionality: EMBEDDING_DIMENSION }
        });
        const embeddings = res.embeddings;
        if (
          Array.isArray(embeddings) &&
          embeddings.length === texts.length &&
          embeddings.every(
            (e) => Array.isArray(e.values) && e.values.length === EMBEDDING_DIMENSION
          )
        ) {
          return embeddings.map((e) => ({
            values: e.values as number[],
            engine: 'gemini-embedding-001' as const
          }));
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(
          `[seed-brand-account-management-kb] Gemini embedding attempt ${attempt + 1} failed: ${message.slice(0, 200)}`
        );
        await delay(1000 * (attempt + 1));
      }
    }
  }
  return texts.map((text) => ({
    values: deterministicHashEmbedding768(text),
    engine: 'local-768-ngram' as const
  }));
}

function chunkMarkdownPreservingAllHeadings(
  markdown: string,
  maxWordsPerChunk = 420,
  overlapWords = 60
) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections: Array<{ heading: string; body: string }> = [];
  let h1 = '';
  let h2 = '';
  let h3 = '';
  let buffer: string[] = [];

  const flush = () => {
    const body = buffer.join('\n').trim();
    if (body.length > 0) {
      sections.push({
        heading: [h1, h2, h3].filter(Boolean).join(' › ') || 'Overview',
        body
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const m1 = line.match(/^#\s+(.+)$/);
    const m2 = line.match(/^##\s+(.+)$/);
    const m3 = line.match(/^###\s+(.+)$/);
    if (m1) {
      flush();
      h1 = m1[1].trim();
      h2 = '';
      h3 = '';
    } else if (m2) {
      flush();
      h2 = m2[1].trim();
      h3 = '';
    } else if (m3) {
      flush();
      h3 = m3[1].trim();
    } else {
      buffer.push(line);
    }
  }
  flush();

  const chunks: Array<{ chunkIndex: number; section: string; content: string }> = [];
  let idx = 0;
  for (const sec of sections) {
    const words = sec.body.split(/\s+/).filter(Boolean);
    if (words.length <= maxWordsPerChunk) {
      chunks.push({
        chunkIndex: idx++,
        section: sec.heading,
        content: `[${sec.heading}]\n${sec.body}`
      });
      continue;
    }
    let start = 0;
    while (start < words.length) {
      const end = Math.min(words.length, start + maxWordsPerChunk);
      chunks.push({
        chunkIndex: idx++,
        section: sec.heading,
        content: `[${sec.heading}]\n${words.slice(start, end).join(' ')}`
      });
      if (end >= words.length) break;
      start = Math.max(start + 1, end - overlapWords);
    }
  }
  return chunks;
}

function extractDocumentId(markdown: string, fileName: string): string {
  const matches: string[] = [];
  const re = /\*\*Document ID:\*\*\s*([A-Za-z0-9_-]+)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(markdown)) !== null) {
    matches.push(match[1].trim());
  }
  const unique: string[] = [];
  for (const id of matches) {
    if (!unique.includes(id)) {
      unique.push(id);
    }
  }
  if (unique.length > 1) {
    throw new Error(`Multiple Document IDs in ${fileName}: ${unique.join(', ')}`);
  }
  return unique[0] ?? path.basename(fileName, '.md').replace(/[^A-Za-z0-9_-]+/g, '-').toUpperCase();
}

async function main() {
  const force = process.argv.includes('--force');
  const track = await prisma.careerTrack.findFirst({ where: { code: CAREER_TRACK_CODE } });
  if (!track) {
    throw new Error(`${CAREER_TRACK_CODE} CareerTrack not found in database.`);
  }

  const files = readdirSync(KB_DIR)
    .filter((f) => f.toLowerCase().endsWith('.md'))
    .sort();
  if (files.length === 0) {
    throw new Error(`No markdown knowledge base files found in ${KB_DIR}`);
  }

  const briefs = await prisma.brief.findMany({
    where: { careerTrackId: track.id },
    include: { versions: { where: { isCurrent: true }, take: 1, select: { id: true } } }
  });
  const briefVersionIds = briefs
    .map((b) => b.versions[0]?.id)
    .filter((id): id is string => Boolean(id));

  const seenDocumentIds = new Set<string>();
  const backfill = process.argv.includes('--backfill');

  if (backfill) {
    const sources = await prisma.knowledgeSource.findMany({
      where: {
        careerTrackId: track.id,
        title: { startsWith: `KB-BAM-001 ·` }
      }
    });
    for (const source of sources) {
      const allChunks = await prisma.knowledgeChunk.findMany({
        where: { sourceId: source.id },
        select: { id: true, content: true, metadata: true }
      });
      const localChunks = allChunks.filter(
        (c) => ((c.metadata || {}) as Record<string, unknown>).embeddingEngine === 'local-768-ngram'
      );
      console.log(
        `[seed-brand-account-management-kb] Backfilling ${localChunks.length} local chunks for ${source.title}`
      );
      for (let i = 0; i < localChunks.length; i += 8) {
        const batch = localChunks.slice(i, i + 8);
        const embeddings = await generateEmbeddings768(batch.map((c) => c.content));
        for (let j = 0; j < batch.length; j++) {
          const chunk = batch[j];
          const { values, engine } = embeddings[j];
          if (engine !== 'gemini-embedding-001') break;
          const vectorLiteral = `[${values.join(',')}]`;
          await prisma.$executeRawUnsafe(
            `UPDATE knowledge_chunks SET embedding = $1::vector, metadata = jsonb_set(metadata::jsonb, '{embeddingEngine}', '"gemini-embedding-001"', true) WHERE id = $2::uuid`,
            vectorLiteral,
            chunk.id
          );
        }
        await delay(2500);
      }
    }
    console.log('[seed-brand-account-management-kb] Backfill complete.');
    return;
  }

  for (const file of files) {
    const filePath = path.join(KB_DIR, file);
    const markdownContent = readFileSync(filePath, 'utf8');
    const documentId = extractDocumentId(markdownContent, file);
    if (seenDocumentIds.has(documentId)) {
      throw new Error(`Duplicate Document ID ${documentId} in ${KB_DIR}`);
    }
    seenDocumentIds.add(documentId);

    const declaredTrack = markdownContent.match(/\*\*Career Track:\*\*\s*([A-Z_]+)/)?.[1]?.trim();
    if (declaredTrack && declaredTrack !== CAREER_TRACK_CODE) {
      throw new Error(`${file} declares Career Track ${declaredTrack}, expected ${CAREER_TRACK_CODE}`);
    }

    const kbHeading = markdownContent
      .match(/^###\s+KNOWLEDGE BASE \d+:\s*(.+)$/m)?.[1]
      ?.trim()
      .replace(/\s+/g, ' ');
    const title = `${documentId} · ${kbHeading || path.basename(file, '.md')}`.slice(0, 180);
    const difficulty =
      markdownContent.match(/\*\*Knowledge Level:\*\*\s*(.+)/)?.[1]?.trim() ||
      'Foundational to Intermediate';
    const contentHash = createHash('sha256')
      .update(`${documentId}|v1|${markdownContent}`)
      .digest('hex');

    let source = await prisma.knowledgeSource.findUnique({
      where: { contentHash },
      include: { _count: { select: { chunks: true } } }
    });

    if (!source || force || source._count.chunks === 0) {
      source = await prisma.knowledgeSource.upsert({
        where: { contentHash },
        update: {
          title,
          sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
          careerTrackId: track.id,
          version: 1,
          status: KnowledgeSourceStatus.APPROVED
        },
        create: {
          title,
          sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
          careerTrackId: track.id,
          version: 1,
          status: KnowledgeSourceStatus.APPROVED,
          contentHash
        },
        include: { _count: { select: { chunks: true } } }
      });

      await prisma.knowledgeChunk.deleteMany({ where: { sourceId: source.id } });

      const chunks = chunkMarkdownPreservingAllHeadings(markdownContent);
      const prepared: Array<{
        chunkIndex: number;
        content: string;
        metadata: Record<string, unknown>;
        vectorLiteral: string;
      }> = [];

      for (let i = 0; i < chunks.length; i += 16) {
        const batch = chunks.slice(i, i + 16);
        const embeddings = await generateEmbeddings768(batch.map((c) => c.content));
        for (let j = 0; j < batch.length; j++) {
          const chunk = batch[j];
          const { values, engine } = embeddings[j];
          const isEvaluatorOnly = EVALUATOR_ONLY_HEADING.test(chunk.section);
          prepared.push({
            chunkIndex: chunk.chunkIndex,
            content: chunk.content,
            vectorLiteral: `[${values.join(',')}]`,
            metadata: {
              documentId,
              documentTitle: title,
              careerTrack: CAREER_TRACK_CODE,
              category: 'Brand Management, Client Service and Account Management',
              difficulty,
              accessScope: isEvaluatorOnly ? 'evaluator_only' : 'assessment_and_learning',
              section: chunk.section,
              tags: [
                documentId.toLowerCase(),
                'brand_management',
                'account_management',
                'client_service',
                'brand_positioning',
                'brand_equity',
                'campaign_management',
                'briefing',
                'project_coordination',
                'budgeting',
                'stakeholder_management',
                'agency_operations',
                'nigerian_advertising'
              ],
              embeddingEngine: engine
            }
          });
        }
        if (i + 16 < chunks.length) {
          await delay(2000);
        }
      }

      for (let i = 0; i < prepared.length; i += 20) {
        const batch = prepared.slice(i, i + 20);
        const params: unknown[] = [];
        const rows = batch.map((item, idx) => {
          const base = idx * 5;
          params.push(
            source!.id,
            item.chunkIndex,
            item.content,
            JSON.stringify(item.metadata),
            item.vectorLiteral
          );
          return `(gen_random_uuid(), $${base + 1}::uuid, $${base + 2}::int, $${base + 3}, $${base + 4}::jsonb, $${base + 5}::vector, NOW())`;
        });
        await prisma.$executeRawUnsafe(
          `INSERT INTO knowledge_chunks (id, source_id, chunk_index, content, metadata, embedding, created_at) VALUES ${rows.join(',')}`,
          ...params
        );
      }

      console.log(`[seed-brand-account-management-kb] Ingested ${documentId}: ${prepared.length} chunks.`);
    } else {
      console.log(
        `[seed-brand-account-management-kb] ${documentId}: ${source._count.chunks} chunks (skipped - unchanged).`
      );
    }

    const linkRows = briefVersionIds.map((briefVersionId) => ({
      briefVersionId,
      knowledgeSourceId: source!.id
    }));
    if (linkRows.length > 0) {
      await prisma.briefReferenceLink.createMany({ data: linkRows, skipDuplicates: true });
    }
    console.log(
      `[seed-brand-account-management-kb] ${documentId} linked to ${linkRows.length} ${CAREER_TRACK_CODE} BriefVersions.`
    );
  }
}

main()
  .catch((err) => {
    console.error('[seed-brand-account-management-kb] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
