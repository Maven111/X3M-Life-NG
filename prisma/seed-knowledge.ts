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
      // Fall back cleanly if rate-limited or offline
    }
  }
  return { values: deterministicHashEmbedding768(text), engine: 'local-768-ngram' as const };
}

function chunkMarkdownDocument(markdown: string, maxWordsPerChunk = 420, overlapWords = 60) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections: Array<{ heading: string; body: string }> = [];
  let currentH2 = '';
  let currentH3 = '';
  let buffer: string[] = [];

  const flush = () => {
    const body = buffer.join('\n').trim();
    if (body.length > 0) {
      sections.push({
        heading: [currentH2, currentH3].filter(Boolean).join(' › ') || 'Overview',
        body
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    const h3 = line.match(/^###\s+(.+)$/);
    if (h2) {
      flush();
      currentH2 = h2[1].trim();
      currentH3 = '';
    } else if (h3) {
      flush();
      currentH3 = h3[1].trim();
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
      chunks.push({ chunkIndex: idx++, section: sec.heading, content: `[${sec.heading}]\n${sec.body}` });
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

const CORE_TAGS = [
  'advertising',
  'marketing',
  'advertising-fundamentals',
  'marketing-communications',
  'brand',
  'consumer',
  'target-audience',
  'advertising-objectives',
  'creative-brief',
  'campaign-development',
  'media-planning',
  'integrated-marketing-communications',
  'campaign-measurement',
  'advertising-ethics',
  'ARCON',
  'Nigerian-advertising',
  'agency-operations',
  'X3M-Ideas',
  'agency-knowledge',
  'assessment-reference'
];

const KB_DIR = path.join(process.cwd(), 'knowledge-base');

const LABELLED_RECORDS = [
  {
    fileName: 'KB-ADV-001.md',
    documentId: 'KB-ADV-001',
    title: 'KB-ADV-001 · Advertising Fundamentals',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    domain: 'Advertising Fundamentals',
    tags: [...CORE_TAGS, 'KB-CORE-001', 'KB-ADV-001', '4Ps', '7Ps', 'brand-equity', 'consumer-insight', 'ROAS']
  },
  {
    fileName: 'KB-X3M-001.md',
    documentId: 'KB-X3M-001',
    title: 'KB-X3M-001 · X3M Ideas Agency Knowledge',
    sourceType: KnowledgeSourceType.APPROVED_AGENCY_GUIDE,
    accessScope: 'assessment_and_learning',
    domain: 'Agency Knowledge',
    tags: [...CORE_TAGS, 'KB-CORE-001', 'KB-X3M-001', 'Steve-Babaeko', 'Cannes-Lions', 'LAIF', 'full-service-agency']
  },
  {
    fileName: 'KB-CORE-ASSESS-001.md',
    documentId: 'KB-CORE-ASSESS-001',
    title: 'KB-CORE-ASSESS-001 · Assessment Knowledge Application Guidelines',
    sourceType: KnowledgeSourceType.EDUCATIONAL_MATERIAL,
    accessScope: 'evaluator_only',
    domain: 'Assessment Reference Guidance',
    tags: ['KB-CORE-001', 'KB-CORE-ASSESS-001', 'assessment-reference', 'evaluator-guidelines']
  },
  {
    fileName: 'KB-CORE-SOURCES-001.md',
    documentId: 'KB-CORE-SOURCES-001',
    title: 'KB-CORE-SOURCES-001 · Source Register and Information Provenance',
    sourceType: KnowledgeSourceType.TRUSTED_EXTERNAL,
    accessScope: 'provenance',
    domain: 'Information Provenance & Source Governance',
    tags: ['KB-CORE-001', 'KB-CORE-SOURCES-001', 'provenance', 'ARCON', 'OpenStax', 'AMA']
  }
];

async function main() {
  const force = process.argv.includes('--force');
  console.log(
    `[seed-knowledge] Ingesting ${LABELLED_RECORDS.length} labelled KB-CORE-001 records (geminiKey=${geminiKey ? 'present' : 'fallback'}, force=${force})...`
  );

  let totalChunks = 0;
  for (const rec of LABELLED_RECORDS) {
    const markdownContent = readFileSync(path.join(KB_DIR, rec.fileName), 'utf8');
    const contentHash = createHash('sha256')
      .update(`${rec.documentId}|v1|${markdownContent}`)
      .digest('hex');

    const existing = await prisma.knowledgeSource.findUnique({
      where: { contentHash },
      include: { _count: { select: { chunks: true } } }
    });

    if (existing && !force && existing._count.chunks > 0) {
      totalChunks += existing._count.chunks;
      console.log(`  • ${rec.documentId}: ${existing._count.chunks} chunks (skipped - unchanged)`);
      continue;
    }

    const source = await prisma.knowledgeSource.upsert({
      where: { contentHash },
      update: {
        title: rec.title,
        sourceType: rec.sourceType,
        careerTrackId: null,
        version: 1,
        status: KnowledgeSourceStatus.APPROVED
      },
      create: {
        title: rec.title,
        sourceType: rec.sourceType,
        careerTrackId: null,
        version: 1,
        status: KnowledgeSourceStatus.APPROVED,
        contentHash
      }
    });

    await prisma.knowledgeChunk.deleteMany({ where: { sourceId: source.id } });

    const chunks = chunkMarkdownDocument(markdownContent);
    for (const chunk of chunks) {
      const { values, engine } = await generateEmbedding768(chunk.content);
      const vectorLiteral = `[${values.join(',')}]`;
      const metadata = {
        documentId: rec.documentId,
        documentTitle: rec.title,
        accessScope: rec.accessScope,
        domain: rec.domain,
        section: chunk.section,
        tags: rec.tags,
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

    totalChunks += chunks.length;
    console.log(`  • ${rec.documentId}: ${chunks.length} chunks ingested`);
  }

  console.log(`[seed-knowledge] Done! 4 labelled records active, ${totalChunks} total pgvector chunks.`);
}

main()
  .catch((err) => {
    console.error('[seed-knowledge] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
