import { GoogleGenerativeAI } from '@google/generative-ai';
import env from '../config/env.js';
import logger from '../config/logger.js';

let customAdapter = null;

export function setLlmAdapter(adapter) {
  customAdapter = adapter;
}

function deterministicEmbed(text, dimensions = env.EMBEDDING_DIMENSIONS) {
  const vec = new Array(dimensions).fill(0);
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s.]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const word of words) {
    let hash = 2166136261;
    for (let i = 0; i < word.length; i += 1) {
      hash ^= word.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % dimensions;
    vec[idx] += 1;
  }

  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

function mockExtractFromText(promptText) {
  const text = String(promptText || '');
  const dateMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const providerMatch = text.match(
    /(?:hospital|clinic|labs?|diagnostics?)\s*[:-]?\s*([A-Za-z0-9\s&]+)/i
  );

  const medications = [];
  const medRegex =
    /\b(Metformin|Telmisartan|Aspirin|Atorvastatin|Amlodipine|Levothyroxine|Paracetamol|Insulin|Losartan|Pantoprazole)\b(?:\s+(\d+(?:\.\d+)?\s*(?:mg|mcg|IU|ml)))?(?:\s+(OD|BD|TDS|HS|once daily|twice daily))?/gi;
  let m;
  while ((m = medRegex.exec(text)) !== null) {
    medications.push({
      name: m[1],
      dose: m[2] || '',
      frequency: m[3] || '',
      duration: '',
    });
  }

  const labValues = [];
  const labRegex =
    /\b(HbA1c|Hemoglobin|Creatinine|Fasting\s+Glucose|Blood\s+Sugar|TSH|Total\s+Cholesterol|LDL|Platelets|SGPT)\b\s*[:-]?\s*(\d+(?:\.\d+)?)\s*(%|mg\/dL|g\/dL|mIU\/L|U\/L|\/uL)?(?:\s*\(?(HIGH|LOW|NORMAL)\)?)?/gi;
  let l;
  while ((l = labRegex.exec(text)) !== null) {
    const rawFlag = (l[4] || '').toLowerCase();
    let flag = ['high', 'low', 'normal'].includes(rawFlag) ? rawFlag : 'unknown';
    const numVal = parseFloat(l[2]);
    if (flag === 'unknown' && l[1].toLowerCase() === 'hba1c' && numVal >= 6.5) flag = 'high';
    if (flag === 'unknown' && l[1].toLowerCase() === 'creatinine' && numVal > 1.3) flag = 'high';
    if (flag === 'unknown' && /cholesterol/i.test(l[1]) && numVal > 200) flag = 'high';
    labValues.push({
      test: l[1],
      value: l[2],
      unit: l[3] || '',
      referenceRange: '',
      flag,
    });
  }

  const diagnoses = [];
  const dxList = [
    'Type 2 Diabetes',
    'Hypertension',
    'Hypothyroidism',
    'Dyslipidemia',
    'Anemia',
    'Asthma',
  ];
  for (const dx of dxList) {
    if (new RegExp(dx, 'i').test(text)) {
      diagnoses.push({ name: dx, icdHint: null });
    }
  }

  const allergies = [];
  const allergyMatch = text.match(/allerg(?:y|ies)\s*[:-]\s*([^\n.]+)/i);
  if (allergyMatch && !/none|nkda/i.test(allergyMatch[1])) {
    allergies.push(allergyMatch[1].trim());
  }

  return {
    documentType: /lab|hba1c|creatinine|cbc/i.test(text)
      ? 'lab_report'
      : /discharge/i.test(text)
        ? 'discharge_summary'
        : 'prescription',
    documentDate: dateMatch ? dateMatch[1] : null,
    providerName: providerMatch ? providerMatch[0].trim().slice(0, 80) : null,
    diagnoses,
    medications,
    labValues,
    procedures: [],
    allergies,
    notes: '',
  };
}

function mockSummarizeFromPrompt(userPrompt) {
  const chunkMatches = [
    ...String(userPrompt || '').matchAll(
      /\[CHUNK id="([^"]+)" docType="([^"]+)" date="([^"]+)" page="[^"]*"\]\n([\s\S]*?)(?=\n\n\[CHUNK|$)/g
    ),
  ];
  const chunks = chunkMatches.map((m) => ({
    id: m[1],
    docType: m[2],
    date: m[3],
    text: m[4].trim(),
  }));

  const pastHistory = [];
  const currentMedications = [];
  const allergies = [];
  const abnormalFindings = [];
  const timeline = [];
  const conflicts = [];
  const medSeen = new Map();

  for (const c of chunks) {
    const ext = mockExtractFromText(c.text);
    for (const dx of ext.diagnoses) {
      pastHistory.push({ text: dx.name, date: c.date, sources: [c.id] });
    }
    for (const med of ext.medications) {
      currentMedications.push({
        name: med.name,
        dose: med.dose,
        frequency: med.frequency,
        sources: [c.id],
      });
      const prev = medSeen.get(med.name.toLowerCase());
      if (prev && med.dose && prev.dose && prev.dose !== med.dose) {
        conflicts.push({
          text: `${med.name} listed with dose ${prev.dose} and ${med.dose} across records.`,
          sources: [prev.chunkId, c.id],
        });
      }
      medSeen.set(med.name.toLowerCase(), { dose: med.dose, chunkId: c.id });
    }
    for (const al of ext.allergies) {
      allergies.push({ text: al, sources: [c.id] });
    }
    for (const lab of ext.labValues) {
      if (lab.flag === 'high' || lab.flag === 'low') {
        abnormalFindings.push({
          test: lab.test,
          value: lab.value,
          unit: lab.unit,
          flag: lab.flag,
          date: c.date,
          sources: [c.id],
        });
      }
    }
    timeline.push({
      date: c.date === 'unknown' ? '' : c.date,
      event: `${c.docType.replace('_', ' ')}: ${c.text.slice(0, 110)}`,
      sources: [c.id],
    });
  }

  return {
    chiefComplaint: { text: '', sources: [] },
    pastHistory,
    currentMedications,
    allergies,
    abnormalFindings,
    timeline,
    conflicts,
    missingInfo: allergies.length
      ? []
      : ['Allergy history not explicitly documented in shared chunks'],
  };
}

function mockQaFromPrompt(userPrompt) {
  const qMatch = userPrompt.match(/Question:\s*(.+)/);
  const question = (qMatch?.[1] || '').toLowerCase();
  const lines = [...userPrompt.matchAll(/\[chunk:([^\]]+)\][^:]*:\s*(.+)/g)];

  const qTerms = question
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const hits = [];
  for (const [, id, text] of lines) {
    const lower = text.toLowerCase();
    if (qTerms.some((t) => lower.includes(t))) {
      hits.push(`${text.slice(0, 180)} [chunk:${id}]`);
    }
  }

  if (!hits.length) {
    return "Not found in the patient's records.\n\nAI-assisted summary. Verify against source documents.";
  }

  return `${hits.slice(0, 3).join(' ')}\n\nAI-assisted summary. Verify against source documents.`;
}

async function withRetries(fn, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 250 * 2 ** (attempt - 1)));
      }
    }
  }
  throw lastError;
}

function getGeminiClient() {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenerativeAI(env.GEMINI_API_KEY);
}

export async function generateJSON({
  systemPrompt,
  userPrompt,
  temperature = 0.1,
  task = 'generic',
}) {
  if (customAdapter?.generateJSON) {
    return customAdapter.generateJSON({ systemPrompt, userPrompt, temperature, task });
  }

  if (env.LLM_PROVIDER === 'mock' || (!env.GEMINI_API_KEY && env.NODE_ENV !== 'production')) {
    const data =
      task === 'extraction' ? mockExtractFromText(userPrompt) : mockSummarizeFromPrompt(userPrompt);
    return { data, modelVersion: 'mock-deterministic-v1', usage: { totalTokens: 0 } };
  }

  return withRetries(async () => {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({
      model: env.GEMINI_MODEL,
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
      },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const result = await model.generateContent(userPrompt, { signal: controller.signal });
      const text = result.response.text();
      const usage = result.response.usageMetadata || {};
      logger.info({ task, model: env.GEMINI_MODEL, usage }, 'LLM JSON generation completed');
      return {
        data: JSON.parse(text),
        modelVersion: env.GEMINI_MODEL,
        usage,
      };
    } finally {
      clearTimeout(timer);
    }
  });
}

export async function generateText({ systemPrompt, userPrompt, temperature = 0.1, task = 'qa' }) {
  if (customAdapter?.generateText) {
    return customAdapter.generateText({ systemPrompt, userPrompt, temperature, task });
  }

  if (env.LLM_PROVIDER === 'mock' || (!env.GEMINI_API_KEY && env.NODE_ENV !== 'production')) {
    return {
      text: mockQaFromPrompt(userPrompt),
      modelVersion: 'mock-deterministic-v1',
      usage: { totalTokens: 0 },
    };
  }

  return withRetries(async () => {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({
      model: env.GEMINI_MODEL,
      systemInstruction: systemPrompt,
      generationConfig: { temperature },
    });
    const result = await model.generateContent(userPrompt);
    const usage = result.response.usageMetadata || {};
    logger.info({ task, model: env.GEMINI_MODEL, usage }, 'LLM text generation completed');
    return {
      text: result.response.text(),
      modelVersion: env.GEMINI_MODEL,
      usage,
    };
  });
}

export async function embedTexts(texts = []) {
  if (!texts.length) return [];
  if (customAdapter?.embedTexts) {
    return customAdapter.embedTexts(texts);
  }

  if (env.LLM_PROVIDER === 'mock' || (!env.GEMINI_API_KEY && env.NODE_ENV !== 'production')) {
    return texts.map((t) => deterministicEmbed(t));
  }

  return withRetries(async () => {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: env.GEMINI_EMBEDDING_MODEL });
    const vectors = [];
    for (const text of texts) {
      const res = await model.embedContent(text);
      vectors.push(res.embedding.values);
    }
    return vectors;
  });
}
