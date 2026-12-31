import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { KnowledgeSourceStatus, KnowledgeSourceType, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const EMBEDDING_DIMENSION = 768;
const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-001';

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

async function generateEmbedding768(text: string) {
  if (aiClient) {
    try {
      const res = await aiClient.models.embedContent({
        model: DEFAULT_EMBEDDING_MODEL,
        contents: text.trim(),
        config: { outputDimensionality: EMBEDDING_DIMENSION }
      });
      const vals = res.embeddings?.[0]?.values;
      if (Array.isArray(vals) && vals.length === EMBEDDING_DIMENSION) {
        return { values: vals, engine: 'gemini-embedding-001' as const };
      }
    } catch {
      // Fallback cleanly if rate-limited or offline
    }
  }
  return { values: deterministicHashEmbedding768(text), engine: 'local-768-ngram' as const };
}

function resolveTopicGroup(sectionHeading: string): string {
  const m = sectionHeading.match(/^(\d+)\./);
  const secNum = m ? parseInt(m[1], 10) : 0;
  if (secNum <= 2) return 'CW-001-01';
  if (secNum <= 4) return 'CW-001-02';
  if (secNum === 5) return 'CW-001-03';
  if (secNum <= 7) return 'CW-001-04';
  if (secNum === 8) return 'CW-001-05';
  if (secNum === 9) return 'CW-001-06';
  if (secNum <= 11) return 'CW-001-07';
  if (secNum === 12) return 'CW-001-08';
  if (secNum === 13) return 'CW-001-09';
  if (secNum === 14) return 'CW-001-10';
  if (secNum === 15) return 'CW-001-11';
  if (secNum === 16) return 'CW-001-12';
  if (secNum === 17) return 'CW-001-13';
  if (secNum === 18) return 'CW-001-14';
  if (secNum === 19) return 'CW-001-15';
  if (secNum === 20 || secNum === 21) return 'CW-001-16';
  if (secNum === 22) return 'CW-001-17';
  if (secNum === 23) return 'CW-001-18';
  if (secNum === 24 || secNum === 25) return 'CW-001-19';
  return 'CW-001-20';
}

/**
 * Preserve all markdown section headings (#, ##, ###) during chunking.
 */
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

const KB_DIR = path.join(process.cwd(), 'knowledge-base', 'copywriting');

async function main() {
  const force = process.argv.includes('--force');
  const cwTrack = await prisma.careerTrack.findFirst({
    where: { code: 'COPYWRITING' }
  });
  if (!cwTrack) {
    throw new Error('COPYWRITING CareerTrack not found in database.');
  }

  const documentId = 'KB-CW-001';
  const title = 'KB-CW-001 · Copywriting Fundamentals, Creative Writing & Advertising Communication';
  const markdownContent = readFileSync(path.join(KB_DIR, 'KB-CW-001.md'), 'utf8');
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
        careerTrackId: cwTrack.id,
        version: 1,
        status: KnowledgeSourceStatus.APPROVED
      },
      create: {
        title,
        sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
        careerTrackId: cwTrack.id,
        version: 1,
        status: KnowledgeSourceStatus.APPROVED,
        contentHash
      },
      include: { _count: { select: { chunks: true } } }
    });

    await prisma.knowledgeChunk.deleteMany({ where: { sourceId: source.id } });

    const chunks = chunkMarkdownPreservingAllHeadings(markdownContent);
    if (chunks.length > 0) {
      const valueTuples: string[] = [];
      for (const chunk of chunks) {
        const { values, engine } = await generateEmbedding768(chunk.content);
        const vectorLiteral = `[${values.join(',')}]`;
        const isEvaluatorOnly = chunk.section.includes('26. ASSESSMENT AND KNOWLEDGE RETRIEVAL');
        const metadata = {
          documentId,
          documentTitle: title,
          topicGroup: resolveTopicGroup(chunk.section),
          careerTrack: 'COPYWRITING',
          category: 'Advertising Copywriting and Creative Communication',
          difficulty: 'Levels 1-5',
          accessScope: isEvaluatorOnly ? 'evaluator_only' : 'assessment_and_learning',
          section: chunk.section,
          tags: [
            'KB-CW-001',
            'copywriting_fundamentals',
            'headline_writing',
            'tagline_writing',
            'brand_voice',
            'storytelling',
            'scriptwriting',
            'digital_copywriting',
            'editing',
            'nigerian_advertising'
          ],
          embeddingEngine: engine
        };
        const escapedContent = chunk.content.replace(/'/g, "''");
        const escapedMeta = JSON.stringify(metadata).replace(/'/g, "''");
        valueTuples.push(
          `(gen_random_uuid(), '${source.id}'::uuid, ${chunk.chunkIndex}, '${escapedContent}', '${escapedMeta}'::jsonb, '${vectorLiteral}'::vector, NOW())`
        );
      }
      await prisma.$executeRawUnsafe(
        `INSERT INTO knowledge_chunks (id, source_id, chunk_index, content, metadata, embedding, created_at) VALUES ${valueTuples.join(',')}`
      );
    }
    console.log(`[seed-copywriting-kb] Ingested ${documentId}: ${chunks.length} chunks.`);
  } else {
    console.log(`[seed-copywriting-kb] ${documentId}: ${source._count.chunks} chunks (skipped - unchanged).`);
  }

  // Link all existing COPYWRITING BriefVersions to KB-CW-001 via BriefReferenceLink
  const cwBriefs = await prisma.brief.findMany({
    where: { careerTrackId: cwTrack.id },
    include: { versions: { where: { isCurrent: true }, take: 1 } }
  });

  const linkRows = cwBriefs
    .map((b) => b.versions[0]?.id)
    .filter((id): id is string => Boolean(id))
    .map((briefVersionId) => ({
      briefVersionId,
      knowledgeSourceId: source!.id
    }));

  if (linkRows.length > 0) {
    await prisma.briefReferenceLink.createMany({
      data: linkRows,
      skipDuplicates: true
    });
  }

  console.log(
    `[seed-copywriting-kb] Done! KB-CW-001 linked to ${linkRows.length} Copywriting BriefVersions.`
  );
}

main()
  .catch((err) => {
    console.error('[seed-copywriting-kb] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
