import { PDFParse } from 'pdf-parse';
import sharp from 'sharp';
import Tesseract from 'tesseract.js';
import logger from '../config/logger.js';

export async function extractTextFromBuffer({ buffer, mimeType }) {
  if (mimeType === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const text = (result.text || '').trim();
      return {
        text,
        pageCount: result.total || result.pages?.length || 1,
        confidence: text.length > 20 ? 95 : 50,
      };
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  // Image preprocessing with sharp (grayscale + normalize + sharpen) then Tesseract OCR
  const preprocessed = await sharp(buffer).grayscale().normalize().sharpen().png().toBuffer();

  try {
    const result = await Tesseract.recognize(preprocessed, 'eng', {
      logger: () => {},
    });
    return {
      text: (result.data?.text || '').trim(),
      pageCount: 1,
      confidence: Math.round(result.data?.confidence || 0),
    };
  } catch (err) {
    logger.warn({ err: err.message }, 'Tesseract OCR fallback');
    return { text: '', pageCount: 1, confidence: 0 };
  }
}
