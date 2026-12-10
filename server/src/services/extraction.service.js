import { z } from 'zod';
import { generateJSON } from './llm.service.js';
import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
} from '../prompts/extraction.prompt.js';

export const extractedDataSchema = z.object({
  documentType: z
    .enum(['prescription', 'lab_report', 'imaging', 'discharge_summary', 'vaccination', 'other'])
    .default('other'),
  documentDate: z.string().nullable().default(null),
  providerName: z.string().nullable().default(null),
  diagnoses: z
    .array(
      z.object({
        name: z.string().default(''),
        icdHint: z.string().nullable().optional().default(null),
      })
    )
    .default([]),
  medications: z
    .array(
      z.object({
        name: z.string().default(''),
        dose: z.string().optional().default(''),
        frequency: z.string().optional().default(''),
        duration: z.string().optional().default(''),
      })
    )
    .default([]),
  labValues: z
    .array(
      z.object({
        test: z.string().default(''),
        value: z.union([z.string(), z.number()]).transform(String).default(''),
        unit: z.string().optional().default(''),
        referenceRange: z.string().optional().default(''),
        flag: z.enum(['high', 'low', 'normal', 'unknown']).default('unknown'),
      })
    )
    .default([]),
  procedures: z
    .array(
      z.object({
        name: z.string().default(''),
        date: z.string().nullable().optional().default(null),
      })
    )
    .default([]),
  allergies: z.array(z.string()).default([]),
  notes: z.string().optional().default(''),
});

export async function extractStructuredData(deidentifiedText) {
  if (!deidentifiedText || !deidentifiedText.trim()) {
    return extractedDataSchema.parse({});
  }

  const res = await generateJSON({
    systemPrompt: EXTRACTION_SYSTEM_PROMPT,
    userPrompt: buildExtractionUserPrompt(deidentifiedText),
    temperature: 0.1,
    task: 'extraction',
  });

  return extractedDataSchema.parse(res.data || {});
}
