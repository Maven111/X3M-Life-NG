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

/**
 * Preserve all markdown section headings (## and ###) during chunking.
 */
function chunkMarkdownPreservingHeadings(
  markdown: string,
  maxWordsPerChunk = 420,
  overlapWords = 60
) {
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

const KB_DIR = path.join(process.cwd(), 'knowledge-base', 'digital-strategy');

interface DigDocSpec {
  fileName: string;
  documentId: string;
  title: string;
  category: string;
  difficulty: string;
  sourceType: KnowledgeSourceType;
  accessScope: 'assessment_and_learning' | 'evaluator_only' | 'provenance';
  tags: string[];
}

const DIGITAL_STRATEGY_DOCS: DigDocSpec[] = [
  {
    fileName: 'KB-DIG-001-A.md',
    documentId: 'KB-DIG-001-A',
    title: 'KB-DIG-001-A · Digital Strategy Foundations',
    category: 'Digital Marketing Fundamentals',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'digital-strategy', 'digital-marketing', 'digital-advertising', 'strategy-vs-tactics']
  },
  {
    fileName: 'KB-DIG-002.md',
    documentId: 'KB-DIG-002',
    title: 'KB-DIG-002 · Digital Planning and Campaign Strategy',
    category: 'Digital Planning and Campaign Development',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'campaign-planning', 'objectives', 'funnel', 'digital-brief']
  },
  {
    fileName: 'KB-DIG-003.md',
    documentId: 'KB-DIG-003',
    title: 'KB-DIG-003 · Digital Audience Understanding and Targeting',
    category: 'Audience Strategy and Targeting',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'segmentation', 'targeting', 'personas', 'search-intent', 'nigerian-audience']
  },
  {
    fileName: 'KB-DIG-004.md',
    documentId: 'KB-DIG-004',
    title: 'KB-DIG-004 · Paid Digital Advertising and Performance Marketing',
    category: 'Paid Media and Performance Marketing',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'paid-media', 'performance-marketing', 'google-ads', 'ad-rank', 'meta-ads', 'keywords']
  },
  {
    fileName: 'KB-DIG-005.md',
    documentId: 'KB-DIG-005',
    title: 'KB-DIG-005 · Digital Tracking, Analytics and Measurement',
    category: 'Analytics and Measurement',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'tracking', 'ga4', 'utm', 'attribution', 'incrementality', 'ctr', 'cpc', 'cpa', 'roas']
  },
  {
    fileName: 'KB-DIG-006.md',
    documentId: 'KB-DIG-006',
    title: 'KB-DIG-006 · Content Marketing and Digital Content Strategy',
    category: 'Content Strategy',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'content-marketing', 'content-pillars', 'content-calendar', 'content-distribution']
  },
  {
    fileName: 'KB-DIG-007.md',
    documentId: 'KB-DIG-007',
    title: 'KB-DIG-007 · Search Engine Optimisation (SEO) and Search Marketing',
    category: 'SEO and Search Strategy',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'seo', 'sem', 'crawling', 'indexing', 'on-page-seo', 'technical-seo', 'off-page-seo', 'local-seo']
  },
  {
    fileName: 'KB-DIG-008.md',
    documentId: 'KB-DIG-008',
    title: 'KB-DIG-008 · Influencer Marketing and Creator Strategy',
    category: 'Influencer and Creator Marketing',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'influencer-marketing', 'creators', 'engagement-rate', 'arcon-compliance']
  },
  {
    fileName: 'KB-DIG-009.md',
    documentId: 'KB-DIG-009',
    title: 'KB-DIG-009 · Email Marketing and Marketing Automation',
    category: 'Email Marketing and Automation',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'email-marketing', 'list-building', 'segmentation', 'automation', 'deliverability']
  },
  {
    fileName: 'KB-DIG-010.md',
    documentId: 'KB-DIG-010',
    title: 'KB-DIG-010 · Landing Pages, CRO and Customer Experience',
    category: 'Conversion Strategy and Digital Experience',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'landing-page', 'message-match', 'cro', 'conversion-friction', 'ab-testing']
  },
  {
    fileName: 'KB-DIG-011.md',
    documentId: 'KB-DIG-011',
    title: 'KB-DIG-011 · Digital Channel Strategy and Integration',
    category: 'Channel Planning and Integrated Digital Marketing',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'channel-strategy', 'channel-roles', 'integrated-digital', 'customer-journey']
  },
  {
    fileName: 'KB-DIG-012.md',
    documentId: 'KB-DIG-012',
    title: 'KB-DIG-012 · Digital Research, Competitor Analysis and Strategic Thinking',
    category: 'Digital Research and Strategic Analysis',
    difficulty: 'Intermediate to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'digital-research', 'competitor-analysis', 'social-listening', 'digital-insight']
  },
  {
    fileName: 'KB-DIG-013.md',
    documentId: 'KB-DIG-013',
    title: 'KB-DIG-013 · Digital Budgeting and Commercial Thinking',
    category: 'Budgeting and Commercial Performance',
    difficulty: 'Intermediate to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'budgeting', 'budget-allocation', 'efficiency-vs-effectiveness', 'break-even']
  },
  {
    fileName: 'KB-DIG-014.md',
    documentId: 'KB-DIG-014',
    title: 'KB-DIG-014 · Digital Strategy, Technology and Emerging Practices',
    category: 'Digital Technology and Emerging Trends',
    difficulty: 'Intermediate to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'martech', 'crm', 'first-party-data', 'personalisation', 'ai-in-marketing']
  },
  {
    fileName: 'KB-DIG-015.md',
    documentId: 'KB-DIG-015',
    title: 'KB-DIG-015 · Digital Strategy in the Nigerian Advertising Environment',
    category: 'Nigerian Market and Regulatory Context',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.APPROVED_AGENCY_GUIDE,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'nigeria', 'arcon', 'ndpa-2023', 'cultural-relevance', 'compliance']
  },
  {
    fileName: 'KB-DIG-016.md',
    documentId: 'KB-DIG-016',
    title: 'KB-DIG-016 · Strategic Problem-Solving and Campaign Diagnosis',
    category: 'Applied Digital Strategy',
    difficulty: 'Intermediate to Advanced',
    sourceType: KnowledgeSourceType.CURATED_ADVERTISING,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'campaign-diagnosis', 'hypothesis-testing', 'optimisation']
  },
  {
    fileName: 'KB-DIG-017.md',
    documentId: 'KB-DIG-017',
    title: 'KB-DIG-017 · Digital Strategy Working Within an Agency',
    category: 'Agency Workflow and Collaboration',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.APPROVED_AGENCY_GUIDE,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'agency-workflow', 'collaboration', 'presentations']
  },
  {
    fileName: 'KB-DIG-018.md',
    documentId: 'KB-DIG-018',
    title: 'KB-DIG-018 · Digital Strategy Glossary',
    category: 'Reference Glossary',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.EDUCATIONAL_MATERIAL,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'glossary', 'definitions', 'terminology']
  },
  {
    fileName: 'KB-DIG-019.md',
    documentId: 'KB-DIG-019',
    title: 'KB-DIG-019 · Common Digital Strategy Misconceptions',
    category: 'Conceptual Accuracy and Misconceptions',
    difficulty: 'Beginner to Advanced',
    sourceType: KnowledgeSourceType.EDUCATIONAL_MATERIAL,
    accessScope: 'assessment_and_learning',
    tags: ['KB-DIG-001', 'misconceptions', 'true-false-reference']
  },
  {
    fileName: 'KB-DIG-020.md',
    documentId: 'KB-DIG-020',
    title: 'KB-DIG-020 · Digital Strategy Knowledge Coverage for Assessments',
    category: 'Assessment Coverage Mapping',
    difficulty: 'Levels 1–5',
    sourceType: KnowledgeSourceType.EDUCATIONAL_MATERIAL,
    accessScope: 'evaluator_only',
    tags: ['KB-DIG-001', 'assessment-mapping', 'levels-1-5']
  },
  {
    fileName: 'KB-DIG-021.md',
    documentId: 'KB-DIG-021',
    title: 'KB-DIG-021 · RAG Retrieval and Assessment Grounding Rules',
    category: 'AI Retrieval Guidance',
    difficulty: 'Internal Reference',
    sourceType: KnowledgeSourceType.EDUCATIONAL_MATERIAL,
    accessScope: 'evaluator_only',
    tags: ['KB-DIG-001', 'rag-rules', 'evaluator-guidance']
  },
  {
    fileName: 'KB-DIG-022.md',
    documentId: 'KB-DIG-022',
    title: 'KB-DIG-022 · Digital Strategy Source Register and Reference Material',
    category: 'Sources and Further Reading',
    difficulty: 'Reference',
    sourceType: KnowledgeSourceType.TRUSTED_EXTERNAL,
    accessScope: 'provenance',
    tags: ['KB-DIG-001', 'sources', 'google-ads', 'ga4', 'arcon', 'meta']
  }
];

// Assessment mapping (from Document 20 KB-DIG-020 & Document 21 KB-DIG-021) connecting existing Digital Strategy BriefVersions to KnowledgeSources
const BRIEF_TO_KB_MAP: Record<string, string[]> = {
  'dig-l1-paid-media-foundations': [
    'KB-DIG-001-A',
    'KB-DIG-004',
    'KB-DIG-005',
    'KB-DIG-007',
    'KB-DIG-010',
    'KB-DIG-019',
    'KB-DIG-020'
  ],
  'dig-l1-content-influencer-performance': [
    'KB-DIG-003',
    'KB-DIG-005',
    'KB-DIG-006',
    'KB-DIG-007',
    'KB-DIG-008',
    'KB-DIG-009',
    'KB-DIG-020'
  ],
  'dig-l2-campaign-execution-optimisation': [
    'KB-DIG-002',
    'KB-DIG-003',
    'KB-DIG-004',
    'KB-DIG-005',
    'KB-DIG-010',
    'KB-DIG-011',
    'KB-DIG-020'
  ],
  'dig-l3-funnel-attribution-blueprint': [
    'KB-DIG-002',
    'KB-DIG-005',
    'KB-DIG-011',
    'KB-DIG-012',
    'KB-DIG-016',
    'KB-DIG-020'
  ],
  'dig-l4-integrated-incrementality-crisis': [
    'KB-DIG-005',
    'KB-DIG-011',
    'KB-DIG-013',
    'KB-DIG-014',
    'KB-DIG-015',
    'KB-DIG-016',
    'KB-DIG-020'
  ],
  'dig-l5-leadership-growth-transformation': [
    'KB-DIG-001-A',
    'KB-DIG-012',
    'KB-DIG-013',
    'KB-DIG-014',
    'KB-DIG-015',
    'KB-DIG-017',
    'KB-DIG-020'
  ],
  'social-launch-funnel': [
    'KB-DIG-002',
    'KB-DIG-003',
    'KB-DIG-006',
    'KB-DIG-008',
    'KB-DIG-011',
    'KB-DIG-020'
  ],
  'dig-core-question-bank': [
    'KB-DIG-001-A',
    'KB-DIG-002',
    'KB-DIG-003',
    'KB-DIG-004',
    'KB-DIG-005',
    'KB-DIG-006',
    'KB-DIG-007',
    'KB-DIG-008',
    'KB-DIG-009',
    'KB-DIG-010',
    'KB-DIG-011',
    'KB-DIG-012',
    'KB-DIG-016',
    'KB-DIG-018',
    'KB-DIG-019',
    'KB-DIG-020'
  ]
};

async function main() {
  const force = process.argv.includes('--force');
  const digTrack = await prisma.careerTrack.findFirst({
    where: { code: 'DIGITAL_STRATEGY' }
  });
  if (!digTrack) {
    throw new Error('DIGITAL_STRATEGY CareerTrack not found in database.');
  }

  console.log(
    `[seed-digital-strategy-kb] Ingesting ${DIGITAL_STRATEGY_DOCS.length} separate Digital Strategy records (trackId=${digTrack.id}, force=${force})...`
  );

  const sourceIdByDocId = new Map<string, string>();
  let totalChunks = 0;

  for (const doc of DIGITAL_STRATEGY_DOCS) {
    const markdownContent = readFileSync(path.join(KB_DIR, doc.fileName), 'utf8');
    const contentHash = createHash('sha256')
      .update(`${doc.documentId}|v1|${markdownContent}`)
      .digest('hex');

    const existing = await prisma.knowledgeSource.findUnique({
      where: { contentHash },
      include: { _count: { select: { chunks: true } } }
    });

    if (existing && !force && existing._count.chunks > 0) {
      sourceIdByDocId.set(doc.documentId, existing.id);
      totalChunks += existing._count.chunks;
      console.log(`  • ${doc.documentId}: ${existing._count.chunks} chunks (skipped - unchanged)`);
      continue;
    }

    const source = await prisma.knowledgeSource.upsert({
      where: { contentHash },
      update: {
        title: doc.title,
        sourceType: doc.sourceType,
        careerTrackId: digTrack.id,
        version: 1,
        status: KnowledgeSourceStatus.APPROVED
      },
      create: {
        title: doc.title,
        sourceType: doc.sourceType,
        careerTrackId: digTrack.id,
        version: 1,
        status: KnowledgeSourceStatus.APPROVED,
        contentHash
      }
    });

    await prisma.knowledgeChunk.deleteMany({ where: { sourceId: source.id } });

    const chunks = chunkMarkdownPreservingHeadings(markdownContent);
    if (chunks.length > 0) {
      const valueTuples: string[] = [];
      for (const chunk of chunks) {
        const { values, engine } = await generateEmbedding768(chunk.content);
        const vectorLiteral = `[${values.join(',')}]`;
        const metadata = {
          documentId: doc.documentId,
          documentTitle: doc.title,
          careerTrack: 'DIGITAL_STRATEGY',
          category: doc.category,
          difficulty: doc.difficulty,
          accessScope: doc.accessScope,
          section: chunk.section,
          tags: doc.tags,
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

    sourceIdByDocId.set(doc.documentId, source.id);
    totalChunks += chunks.length;
    console.log(`  • ${doc.documentId}: ${chunks.length} chunks ingested`);
  }

  // Step 2: Connect existing Digital Strategy BriefVersions to their mapped KnowledgeSource records via BriefReferenceLink
  const digBriefs = await prisma.brief.findMany({
    where: { careerTrackId: digTrack.id },
    include: {
      versions: { where: { isCurrent: true }, take: 1 }
    }
  });

  const linkRows: Array<{ briefVersionId: string; knowledgeSourceId: string }> = [];
  for (const brief of digBriefs) {
    const version = brief.versions[0];
    if (!version) continue;
    const mappedDocIds = BRIEF_TO_KB_MAP[brief.slug] ?? ['KB-DIG-001-A', 'KB-DIG-020'];
    for (const docId of mappedDocIds) {
      const sourceId = sourceIdByDocId.get(docId);
      if (!sourceId) continue;
      linkRows.push({
        briefVersionId: version.id,
        knowledgeSourceId: sourceId
      });
    }
  }

  if (linkRows.length > 0) {
    await prisma.briefReferenceLink.createMany({
      data: linkRows,
      skipDuplicates: true
    });
  }
  const linksCreated = linkRows.length;

  console.log(
    `[seed-digital-strategy-kb] Done! 22 separate KnowledgeSource records, ${totalChunks} pgvector chunks, and ${linksCreated} BriefReferenceLink mappings active.`
  );
}

main()
  .catch((err) => {
    console.error('[seed-digital-strategy-kb] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
