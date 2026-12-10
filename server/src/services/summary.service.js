import { z } from 'zod';
import PDFDocument from 'pdfkit';
import Appointment from '../models/Appointment.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Summary from '../models/Summary.js';
import Chunk from '../models/Chunk.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { getAllowedRecordIds } from './consent.service.js';
import { retrieveConsentedChunks } from './retrieval.service.js';
import { generateJSON, generateText } from './llm.service.js';
import { deidentifyText } from './deidentify.service.js';
import { SUMMARY_SYSTEM_PROMPT, buildSummaryUserPrompt } from '../prompts/summary.prompt.js';
import { QA_SYSTEM_PROMPT, buildQaUserPrompt } from '../prompts/qa.prompt.js';
import { logAudit } from './audit.service.js';

export const AI_DISCLAIMER = 'AI-assisted summary. Verify against source documents.';

const citedTextSchema = z.object({
  text: z.string(),
  sources: z.array(z.string()).default([]),
});

const summaryContentSchema = z.object({
  chiefComplaint: z
    .object({
      text: z.string().default(''),
      sources: z.array(z.string()).default([]),
    })
    .default({ text: '', sources: [] }),
  pastHistory: z
    .array(
      z.object({
        text: z.string(),
        date: z.string().optional().default(''),
        sources: z.array(z.string()).default([]),
      })
    )
    .default([]),
  currentMedications: z
    .array(
      z.object({
        name: z.string(),
        dose: z.string().optional().default(''),
        frequency: z.string().optional().default(''),
        sources: z.array(z.string()).default([]),
      })
    )
    .default([]),
  allergies: z.array(citedTextSchema).default([]),
  abnormalFindings: z
    .array(
      z.object({
        test: z.string(),
        value: z.union([z.string(), z.number()]).transform(String),
        unit: z.string().optional().default(''),
        flag: z.enum(['high', 'low']).default('high'),
        date: z.string().optional().default(''),
        sources: z.array(z.string()).default([]),
      })
    )
    .default([]),
  timeline: z
    .array(
      z.object({
        date: z.string().optional().default(''),
        event: z.string(),
        sources: z.array(z.string()).default([]),
      })
    )
    .default([]),
  conflicts: z.array(citedTextSchema).default([]),
  missingInfo: z.array(z.string()).default([]),
});

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '');
}

export function validateSummaryContent({
  rawContent,
  retrievedChunks = [],
  extractedRecords = [],
  appointmentReason = '',
}) {
  const parsed = summaryContentSchema.parse(rawContent);
  const chunkMap = new Map(retrievedChunks.map((c) => [String(c._id), c]));
  const report = {
    droppedItems: [],
    invalidSourceIdsRemoved: 0,
    unverifiedClaimsFlagged: [],
    totalItemsChecked: 0,
    validCitedItems: 0,
  };

  const filterSources = (sources = []) => {
    const valid = [];
    for (const sid of sources) {
      if (chunkMap.has(String(sid))) {
        valid.push(String(sid));
      } else {
        report.invalidSourceIdsRemoved += 1;
      }
    }
    return [...new Set(valid)];
  };

  const extractedCorpus = normalizeText(
    JSON.stringify(extractedRecords.map((r) => r.extractedData || {}))
  );

  const checkCitedArray = (arr, sectionName, verifyFn = null) => {
    const kept = [];
    for (const item of arr) {
      report.totalItemsChecked += 1;
      const validSources = filterSources(item.sources);
      if (!validSources.length) {
        report.droppedItems.push({ section: sectionName, item, reason: 'no_valid_sources' });
        continue;
      }
      if (verifyFn) {
        const citedTexts = validSources
          .map((id) => normalizeText(chunkMap.get(id)?.text || ''))
          .join(' ');
        if (!verifyFn(item, citedTexts, extractedCorpus)) {
          report.unverifiedClaimsFlagged.push({ section: sectionName, item });
          report.droppedItems.push({ section: sectionName, item, reason: 'not_found_in_source' });
          continue;
        }
      }
      report.validCitedItems += 1;
      kept.push({ ...item, sources: validSources });
    }
    return kept;
  };

  const pastHistory = checkCitedArray(parsed.pastHistory, 'pastHistory');
  const allergies = checkCitedArray(parsed.allergies, 'allergies');
  const conflicts = checkCitedArray(parsed.conflicts, 'conflicts');

  const currentMedications = checkCitedArray(
    parsed.currentMedications,
    'currentMedications',
    (item, citedTexts, extCorpus) => {
      const token = normalizeText(item.name);
      return token.length > 0 && (citedTexts.includes(token) || extCorpus.includes(token));
    }
  );

  const abnormalFindings = checkCitedArray(
    parsed.abnormalFindings,
    'abnormalFindings',
    (item, citedTexts, extCorpus) => {
      const testTok = normalizeText(item.test);
      const valTok = normalizeText(item.value);
      return (
        testTok.length > 0 &&
        valTok.length > 0 &&
        ((citedTexts.includes(testTok) && citedTexts.includes(valTok)) ||
          (extCorpus.includes(testTok) && extCorpus.includes(valTok)))
      );
    }
  );

  const rawTimeline = checkCitedArray(parsed.timeline, 'timeline');
  const seenTimeline = new Set();
  const timeline = rawTimeline
    .filter((t) => {
      const key = `${t.date}|${normalizeText(t.event)}`;
      if (seenTimeline.has(key)) return false;
      seenTimeline.add(key);
      return true;
    })
    .sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(a.date) - new Date(b.date);
    });

  return {
    content: {
      chiefComplaint: {
        text: appointmentReason || parsed.chiefComplaint?.text || '',
        sources: filterSources(parsed.chiefComplaint?.sources || []),
      },
      pastHistory,
      currentMedications,
      allergies,
      abnormalFindings,
      timeline,
      conflicts,
      missingInfo: parsed.missingInfo || [],
    },
    validationReport: report,
  };
}

export async function generateSummaryForAppointment({
  appointmentId,
  doctorId = null,
  req = null,
}) {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');

  const effectiveDoctorId = doctorId || appointment.doctor;
  if (String(appointment.doctor) !== String(effectiveDoctorId)) {
    throw new ApiError(403, 'Access denied');
  }

  let summary = await Summary.findOne({ appointment: appointment._id });
  if (!summary) {
    summary = await Summary.create({
      patient: appointment.patient,
      appointment: appointment._id,
      status: 'generating',
    });
  } else {
    summary.status = 'generating';
    summary.errorMessage = '';
    await summary.save();
  }

  try {
    const allowedIds = await getAllowedRecordIds(effectiveDoctorId, appointment.patient);
    if (!allowedIds.length) {
      summary.status = 'ready';
      summary.generatedAt = new Date();
      summary.modelVersion = 'none-no-consent';
      summary.sourceRecordIds = [];
      summary.content = {
        chiefComplaint: { text: appointment.reason, sources: [] },
        pastHistory: [],
        currentMedications: [],
        allergies: [],
        abnormalFindings: [],
        timeline: [],
        conflicts: [],
        missingInfo: ['No medical records have been consented/shared for this consultation.'],
      };
      summary.validationReport = { validCitedItems: 0, totalItemsChecked: 0, droppedItems: [] };
      await summary.save();
      return summary;
    }

    // Per-section retrieval & merge/dedupe
    const queries = [
      appointment.reason || 'chief complaint medical history',
      'medications prescriptions dose frequency',
      'lab report abnormal high low HbA1c creatinine cholesterol',
      'allergies chronic conditions past history discharge',
    ];

    const chunkById = new Map();
    for (const q of queries) {
      const { chunks } = await retrieveConsentedChunks({
        doctorId: effectiveDoctorId,
        patientId: appointment.patient,
        queryText: q,
        topK: 6,
      });
      for (const c of chunks) {
        chunkById.set(String(c._id), c);
      }
    }

    // Ensure consented chunks are covered even if embeddings are sparse
    if (chunkById.size === 0) {
      const directChunks = await Chunk.find({
        patient: appointment.patient,
        record: { $in: allowedIds },
      })
        .limit(20)
        .lean();
      for (const c of directChunks) {
        chunkById.set(String(c._id), c);
      }
    }

    const retrievedChunks = Array.from(chunkById.values()).sort(
      (a, b) => new Date(a.docDate || 0) - new Date(b.docDate || 0)
    );

    const patientUser = await User.findById(appointment.patient).select('name').lean();
    const deidentifiedChunks = retrievedChunks.map((c) => ({
      ...c,
      text: deidentifyText(c.text, {
        patientName: patientUser?.name || '',
        patientId: String(appointment.patient),
      }),
    }));

    const records = await MedicalRecord.find({ _id: { $in: allowedIds } })
      .select('_id title type recordDate extractedData')
      .lean();

    const userPrompt = buildSummaryUserPrompt({
      chiefComplaint: appointment.reason,
      chunks: deidentifiedChunks,
    });

    let llmRes;
    let validated;
    try {
      llmRes = await generateJSON({
        systemPrompt: SUMMARY_SYSTEM_PROMPT,
        userPrompt,
        temperature: 0.1,
        task: 'summary',
      });
      validated = validateSummaryContent({
        rawContent: llmRes.data,
        retrievedChunks,
        extractedRecords: records,
        appointmentReason: appointment.reason,
      });
    } catch {
      // Retry once on schema validation failure per Section 8.4
      llmRes = await generateJSON({
        systemPrompt: SUMMARY_SYSTEM_PROMPT,
        userPrompt,
        temperature: 0.1,
        task: 'summary',
      });
      validated = validateSummaryContent({
        rawContent: llmRes.data,
        retrievedChunks,
        extractedRecords: records,
        appointmentReason: appointment.reason,
      });
    }

    summary.status = 'ready';
    summary.generatedAt = new Date();
    summary.modelVersion = llmRes.modelVersion || 'unknown';
    summary.sourceRecordIds = allowedIds;
    summary.content = validated.content;
    summary.validationReport = validated.validationReport;
    summary.errorMessage = '';
    await summary.save();

    await logAudit({
      actor: effectiveDoctorId,
      actorRole: 'doctor',
      action: 'SUMMARY_GENERATED',
      resourceType: 'Summary',
      resourceId: summary._id,
      patient: appointment.patient,
      req,
    });

    return summary;
  } catch (err) {
    summary.status = 'failed';
    summary.errorMessage = err.message || 'Summary generation failed';
    await summary.save();
    return summary;
  }
}

export async function getSummaryForAppointment({ appointmentId, doctorId, req = null }) {
  const appointment = await Appointment.findById(appointmentId).lean();
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (String(appointment.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Access denied');
  }

  const allowedIds = await getAllowedRecordIds(doctorId, appointment.patient);
  if (!allowedIds.length) {
    throw new ApiError(403, 'Patient has not granted or has revoked record access consent');
  }

  let summary = await Summary.findOne({ appointment: appointment._id }).lean();
  if (!summary) {
    summary = await generateSummaryForAppointment({ appointmentId, doctorId, req });
    summary = summary.toObject ? summary.toObject() : summary;
  }

  // Hydrate chunk references so UI SourceLink drawer can preview chunk + record metadata
  const chunks = await Chunk.find({
    patient: appointment.patient,
    record: { $in: allowedIds },
  })
    .populate('record', 'title type recordDate mimeType')
    .select('_id record docType docDate page text ocrConfidence')
    .lean();

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'SUMMARY_VIEWED',
    resourceType: 'Summary',
    resourceId: summary._id,
    patient: appointment.patient,
    req,
  });

  return { summary, chunks, appointment };
}

export async function addSummaryFeedback({ summaryId, doctorId, itemPath, reason }) {
  const summary = await Summary.findById(summaryId);
  if (!summary) throw new ApiError(404, 'Summary not found');
  const appt = await Appointment.findById(summary.appointment);
  if (!appt || String(appt.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Access denied');
  }

  summary.feedback.push({ itemPath, reason, createdBy: doctorId });
  await summary.save();
  return summary;
}

export async function exportSummaryPdf({ appointmentId, doctorId, req = null }) {
  const { summary, appointment } = await getSummaryForAppointment({
    appointmentId,
    doctorId,
    req,
  });
  const patient = await User.findById(appointment.patient).select('name').lean();
  const doctor = await User.findById(doctorId).select('name').lean();

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'SUMMARY_EXPORTED_PDF',
    resourceType: 'Summary',
    resourceId: summary._id,
    patient: appointment.patient,
    req,
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48 });
    const buffers = [];
    doc.on('data', (d) => buffers.push(d));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    doc.fontSize(18).text('WellPassage — Pre-Consultation Brief', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#b45309').text(`DISCLAIMER: ${AI_DISCLAIMER}`);
    doc.fillColor('#000000').moveDown(0.75);
    doc.fontSize(11).text(`Patient: ${patient?.name || 'Patient'}`);
    doc.text(`Doctor: Dr. ${doctor?.name || 'Doctor'}`);
    doc.text(`Appointment: ${new Date(appointment.slotStart).toLocaleString()}`);
    doc.text(`Chief Complaint: ${summary.content?.chiefComplaint?.text || appointment.reason}`);
    doc.moveDown();

    const addSection = (title, lines) => {
      doc.fontSize(13).text(title, { underline: true });
      doc.moveDown(0.3);
      if (!lines.length) {
        doc.fontSize(10).text('None recorded.');
      } else {
        lines.forEach((line) => doc.fontSize(10).text(`• ${line}`));
      }
      doc.moveDown(0.6);
    };

    const c = summary.content || {};
    addSection(
      'Abnormal Findings',
      (c.abnormalFindings || []).map(
        (f) =>
          `${f.test}: ${f.value} ${f.unit || ''} (${f.flag.toUpperCase()}) [sources: ${f.sources.join(', ')}]`
      )
    );
    addSection(
      'Current Medications',
      (c.currentMedications || []).map(
        (m) => `${m.name} ${m.dose || ''} ${m.frequency || ''} [sources: ${m.sources.join(', ')}]`
      )
    );
    addSection(
      'Allergies',
      (c.allergies || []).map((a) => `${a.text} [sources: ${a.sources.join(', ')}]`)
    );
    addSection('Conflicts & Missing Info', [
      ...(c.conflicts || []).map((x) => `Conflict: ${x.text}`),
      ...(c.missingInfo || []).map((m) => `Missing: ${m}`),
    ]);

    doc.end();
  });
}

export async function askPatientQuestion({ doctorId, patientId, question, req = null }) {
  const { allowedIds, chunks } = await retrieveConsentedChunks({
    doctorId,
    patientId,
    queryText: question,
    topK: 8,
  });

  if (!allowedIds.length) {
    throw new ApiError(403, 'No active consent to query this patient’s records');
  }

  const patientUser = await User.findById(patientId).select('name').lean();
  const safeChunks = chunks.map((c) => ({
    ...c,
    text: deidentifyText(c.text, {
      patientName: patientUser?.name || '',
      patientId: String(patientId),
    }),
  }));

  const res = await generateText({
    systemPrompt: QA_SYSTEM_PROMPT,
    userPrompt: buildQaUserPrompt({ question, chunks: safeChunks }),
    temperature: 0.1,
    task: 'qa',
  });

  const answerText = res.text.includes(AI_DISCLAIMER)
    ? res.text
    : `${res.text}\n\n${AI_DISCLAIMER}`;

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'SUMMARY_QA_ASKED',
    resourceType: 'User',
    resourceId: patientId,
    patient: patientId,
    req,
  });

  return {
    answer: answerText,
    disclaimer: AI_DISCLAIMER,
    sources: safeChunks.map((c) => ({
      chunkId: String(c._id),
      recordId: String(c.record),
      docType: c.docType,
      docDate: c.docDate,
      page: c.page,
      excerpt: c.text.slice(0, 180),
    })),
  };
}
