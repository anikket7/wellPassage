import { connectDB, disconnectDB } from '../src/config/db.js';
import Summary from '../src/models/Summary.js';
import Chunk from '../src/models/Chunk.js';

async function evaluate() {
  await connectDB();

  const summaries = await Summary.find({ status: 'ready' }).lean();
  if (!summaries.length) {
    console.log('No ready summaries found. Run `node scripts/seed.js` first.');
    await disconnectDB();
    return;
  }

  let totalItems = 0;
  let validCitations = 0;
  let totalFieldsCovered = 0;
  const maxFields = 5;

  for (const s of summaries) {
    const patientChunks = await Chunk.find({ patient: s.patient }).select('_id').lean();
    const validChunkSet = new Set(patientChunks.map((c) => String(c._id)));
    const c = s.content || {};

    const sections = [
      ...(c.pastHistory || []),
      ...(c.currentMedications || []),
      ...(c.allergies || []),
      ...(c.abnormalFindings || []),
      ...(c.timeline || []),
      ...(c.conflicts || []),
    ];

    for (const item of sections) {
      totalItems += 1;
      const hasValidSource =
        Array.isArray(item.sources) &&
        item.sources.length > 0 &&
        item.sources.every((id) => validChunkSet.has(String(id)));
      if (hasValidSource) validCitations += 1;
    }

    let covered = 0;
    if (c.chiefComplaint?.text) covered += 1;
    if (c.pastHistory?.length) covered += 1;
    if (c.currentMedications?.length) covered += 1;
    if (c.abnormalFindings?.length) covered += 1;
    if (c.timeline?.length) covered += 1;
    totalFieldsCovered += covered;
  }

  const citationValidityRate = totalItems ? (validCitations / totalItems) * 100 : 100;
  const avgFieldCoverage = (totalFieldsCovered / (summaries.length * maxFields)) * 100;

  console.log('=== AI Summary Evaluation Report ===');
  console.log(`Summaries evaluated:    ${summaries.length}`);
  console.log(`Total cited items:      ${totalItems}`);
  console.log(`Valid citations:        ${validCitations}`);
  console.log(`Citation validity rate: ${citationValidityRate.toFixed(2)}%`);
  console.log(`Field coverage rate:    ${avgFieldCoverage.toFixed(2)}%`);

  await disconnectDB();
  if (citationValidityRate < 95) {
    process.exit(1);
  }
}

evaluate().catch((err) => {
  console.error('Evaluation failed:', err);
  process.exit(1);
});
