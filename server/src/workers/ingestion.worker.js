import MedicalRecord from '../models/MedicalRecord.js';
import Chunk from '../models/Chunk.js';
import Summary from '../models/Summary.js';
import User from '../models/User.js';
import { readStoredFile } from '../services/storage.service.js';
import { extractTextFromBuffer } from '../services/ocr.service.js';
import { deidentifyText } from '../services/deidentify.service.js';
import { extractStructuredData } from '../services/extraction.service.js';
import { chunkText } from '../services/chunking.service.js';
import { generateChunkEmbeddings } from '../services/embedding.service.js';
import logger from '../config/logger.js';

export async function processRecordIngestion(recordId) {
  const startedAt = Date.now();
  const record = await MedicalRecord.findById(recordId);
  if (!record) return null;

  record.processingStatus = 'processing';
  record.processingError = '';
  await record.save();

  try {
    const buffer = await readStoredFile({
      fileUrl: record.fileUrl,
      filePublicId: record.filePublicId,
      mimeType: record.mimeType,
    });

    const ocr = await extractTextFromBuffer({ buffer, mimeType: record.mimeType });
    const patientUser = await User.findById(record.patient).select('name').lean();
    const safeText = deidentifyText(ocr.text, {
      patientName: patientUser?.name || '',
      patientId: String(record.patient),
    });

    const extractedData = await extractStructuredData(safeText);
    const rawChunks = chunkText(safeText);
    const embeddings = await generateChunkEmbeddings(rawChunks.map((c) => c.text));

    await Chunk.deleteMany({ record: record._id });
    if (rawChunks.length > 0) {
      await Chunk.insertMany(
        rawChunks.map((c, idx) => ({
          patient: record.patient,
          record: record._id,
          docType: record.type,
          docDate: extractedData.documentDate
            ? new Date(extractedData.documentDate)
            : record.recordDate,
          page: c.page,
          text: c.text,
          embedding: embeddings[idx] || [],
          ocrConfidence: ocr.confidence,
        }))
      );
    }

    record.ocrText = ocr.text;
    record.ocrConfidence = ocr.confidence;
    record.pageCount = ocr.pageCount;
    record.extractedData = extractedData;
    record.processingStatus = 'processed';
    record.processingTimeMs = Date.now() - startedAt;
    await record.save();

    await Summary.updateMany(
      { patient: record.patient, status: 'ready' },
      { $set: { status: 'stale' } }
    );

    return record;
  } catch (err) {
    logger.error({ recordId: String(recordId), err: err.message }, 'Ingestion pipeline failed');
    record.processingStatus = 'failed';
    record.processingError = err.message || 'Processing failed';
    record.processingTimeMs = Date.now() - startedAt;
    await record.save();
    return record;
  }
}
