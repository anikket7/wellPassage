import { embedTexts } from './llm.service.js';

export async function generateChunkEmbeddings(chunkTexts = []) {
  if (!chunkTexts.length) return [];
  const batchSize = 20;
  const allVectors = [];
  for (let i = 0; i < chunkTexts.length; i += batchSize) {
    const batch = chunkTexts.slice(i, i + batchSize);
    const vectors = await embedTexts(batch);
    allVectors.push(...vectors);
  }
  return allVectors;
}
