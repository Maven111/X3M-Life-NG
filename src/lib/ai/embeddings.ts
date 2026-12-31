import { createHash } from 'crypto';
import { GoogleGenAI } from '@google/genai';

export const EMBEDDING_DIMENSION = 768;
export const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-001';

const apiKey = (process.env.GEMINI_API_KEY || '').replace(/^["']|["']$/g, '').trim();
const aiClient = apiKey.length > 10 ? new GoogleGenAI({ apiKey }) : null;

export interface ChunkInput {
  chunkIndex: number;
  section: string;
  content: string;
}

/**
 * Deterministic 768-dimensional unit vector fallback when GEMINI_API_KEY is not configured.
 * Uses unigram + bigram + trigram hashed projections so cosine similarity still captures
 * lexical & topical overlap cleanly during local development.
 */
export function deterministicHashEmbedding768(text: string): number[] {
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
    if (i + 1 < tokens.length) {
      addFeature(`b:${tokens[i]}_${tokens[i + 1]}`, 1.4);
    }
    if (i + 2 < tokens.length) {
      addFeature(`t:${tokens[i]}_${tokens[i + 1]}_${tokens[i + 2]}`, 1.2);
    }
  }

  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIMENSION; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;

  const out = new Array<number>(EMBEDDING_DIMENSION);
  for (let i = 0; i < EMBEDDING_DIMENSION; i++) {
    out[i] = Number((vec[i] / norm).toFixed(6));
  }
  return out;
}

/**
 * Generate a 768-dimensional embedding vector via Gemini (`gemini-embedding-001`)
 * with automatic fallback to deterministic 768-dim hashing if no API key is present.
 */
export async function generateEmbedding768(text: string): Promise<{
  values: number[];
  engine: 'gemini-embedding-001' | 'local-768-ngram';
}> {
  const normalized = text.trim();
  if (!normalized) {
    return { values: new Array<number>(EMBEDDING_DIMENSION).fill(0), engine: 'local-768-ngram' };
  }

  if (aiClient) {
    try {
      const res = await aiClient.models.embedContent({
        model: DEFAULT_EMBEDDING_MODEL,
        contents: normalized,
        config: { outputDimensionality: EMBEDDING_DIMENSION }
      });
      const vals = res.embeddings?.[0]?.values;
      if (Array.isArray(vals) && vals.length === EMBEDDING_DIMENSION) {
        return { values: vals, engine: 'gemini-embedding-001' };
      }
    } catch (err) {
      console.warn('[Embeddings] Gemini embedContent failed, using local 768d fallback:', err);
    }
  }

  return {
    values: deterministicHashEmbedding768(normalized),
    engine: 'local-768-ngram'
  };
}

/**
 * Split a markdown knowledge document into heading-aware semantic chunks (~420 words max, 60-word overlap)
 * so each chunk carries its section heading context for high-precision retrieval.
 */
export function chunkMarkdownDocument(
  markdown: string,
  maxWordsPerChunk = 420,
  overlapWords = 60
): ChunkInput[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections: Array<{ heading: string; body: string }> = [];

  let currentH2 = '';
  let currentH3 = '';
  let buffer: string[] = [];

  const flushSection = () => {
    const body = buffer.join('\n').trim();
    if (body.length > 0) {
      const heading = [currentH2, currentH3].filter(Boolean).join(' › ') || 'Overview';
      sections.push({ heading, body });
    }
    buffer = [];
  };

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    const h3 = line.match(/^###\s+(.+)$/);
    if (h2) {
      flushSection();
      currentH2 = h2[1].trim();
      currentH3 = '';
    } else if (h3) {
      flushSection();
      currentH3 = h3[1].trim();
    } else {
      buffer.push(line);
    }
  }
  flushSection();

  const chunks: ChunkInput[] = [];
  let chunkIndex = 0;

  for (const sec of sections) {
    const words = sec.body.split(/\s+/).filter(Boolean);
    if (words.length <= maxWordsPerChunk) {
      chunks.push({
        chunkIndex: chunkIndex++,
        section: sec.heading,
        content: `[${sec.heading}]\n${sec.body}`
      });
      continue;
    }

    let start = 0;
    while (start < words.length) {
      const end = Math.min(words.length, start + maxWordsPerChunk);
      const slice = words.slice(start, end).join(' ');
      chunks.push({
        chunkIndex: chunkIndex++,
        section: sec.heading,
        content: `[${sec.heading}]\n${slice}`
      });
      if (end >= words.length) break;
      start = Math.max(start + 1, end - overlapWords);
    }
  }

  return chunks;
}
