import mongoose from 'mongoose';
import Chunk from '../models/Chunk.js';
import { getAllowedRecordIds } from './consent.service.js';
import { embedTexts } from './llm.service.js';

function cosineSimilarity(a = [], b = []) {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom ? dot / denom : 0;
}

export async function retrieveConsentedChunks({
  doctorId,
  patientId,
  queryText,
  topK = 8,
  docType = null,
}) {
  const allowedIds = await getAllowedRecordIds(doctorId, patientId);
  if (!allowedIds.length) {
    return { allowedIds: [], chunks: [] };
  }

  const [queryVector] = await embedTexts([queryText]);
  const patientObjectId = new mongoose.Types.ObjectId(patientId);
  const recordObjectIds = allowedIds.map((id) => new mongoose.Types.ObjectId(id));

  // Try Atlas $vectorSearch first; gracefully fall back to in-process cosine search for local MongoDB/tests
  try {
    const filter = {
      patient: patientObjectId,
      record: { $in: recordObjectIds },
    };
    if (docType) filter.docType = docType;

    const results = await Chunk.aggregate([
      {
        $vectorSearch: {
          index: 'chunk_vector_index',
          path: 'embedding',
          queryVector,
          numCandidates: Math.max(topK * 5, 40),
          limit: topK,
          filter,
        },
      },
      {
        $project: {
          _id: 1,
          patient: 1,
          record: 1,
          docType: 1,
          docDate: 1,
          page: 1,
          text: 1,
          ocrConfidence: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ]);
    return { allowedIds, chunks: results };
  } catch {
    const query = {
      patient: patientObjectId,
      record: { $in: recordObjectIds },
    };
    if (docType) query.docType = docType;

    const candidates = await Chunk.find(query).lean();
    const scored = candidates
      .map((c) => ({
        ...c,
        score: cosineSimilarity(queryVector, c.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return { allowedIds, chunks: scored };
  }
}
