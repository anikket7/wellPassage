import { connectDB, disconnectDB } from '../src/config/db.js';
import Chunk from '../src/models/Chunk.js';
import logger from '../src/config/logger.js';

export const VECTOR_INDEX_DEFINITION = {
  name: 'chunk_vector_index',
  type: 'vectorSearch',
  definition: {
    fields: [
      { type: 'vector', path: 'embedding', numDimensions: 768, similarity: 'cosine' },
      { type: 'filter', path: 'patient' },
      { type: 'filter', path: 'record' },
      { type: 'filter', path: 'docType' },
    ],
  },
};

async function run() {
  await connectDB();
  try {
    await Chunk.collection.createSearchIndex(VECTOR_INDEX_DEFINITION);
    logger.info('Created Atlas vector search index: chunk_vector_index');
  } catch (err) {
    logger.warn(
      { err: err.message },
      'Could not auto-create Atlas search index (expected on non-Atlas local MongoDB). Create manually in Atlas UI using:'
    );
    console.warn(JSON.stringify(VECTOR_INDEX_DEFINITION, null, 2));
  } finally {
    await disconnectDB();
  }
}

run();
