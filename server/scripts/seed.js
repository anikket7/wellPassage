import bcrypt from 'bcryptjs';
import PDFDocument from 'pdfkit';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { initRedis, closeRedis } from '../src/config/redis.js';
import User from '../src/models/User.js';
import PatientProfile from '../src/models/PatientProfile.js';
import DoctorProfile from '../src/models/DoctorProfile.js';
import MedicalRecord from '../src/models/MedicalRecord.js';
import Chunk from '../src/models/Chunk.js';
import Appointment from '../src/models/Appointment.js';
import Consent from '../src/models/Consent.js';
import Summary from '../src/models/Summary.js';
import Vital from '../src/models/Vital.js';
import Faq from '../src/models/Faq.js';
import { uploadFile } from '../src/services/storage.service.js';
import { processRecordIngestion } from '../src/workers/ingestion.worker.js';
import { generateSummaryForAppointment } from '../src/services/summary.service.js';

function buildSyntheticPdfBuffer(title, lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40 });
    const bufs = [];
    doc.on('data', (d) => bufs.push(d));
    doc.on('end', () => resolve(Buffer.concat(bufs)));
    doc.on('error', reject);
    doc.fontSize(15).text(title);
    doc.moveDown(0.5);
    lines.forEach((line) => doc.fontSize(11).text(line));
    doc.end();
  });
}

async function seed() {
  await connectDB();
  await initRedis();

  const passwordHash = await bcrypt.hash('DemoPass123', 12);

  // Clear existing demo/test fixture data safely (never touching real user accounts)
  const demoUsers = await User.find({
    email: { $regex: /(@sehatsetu\.demo|^e2edoc\.\d+@example\.com)$/ },
  })
    .select('_id')
    .lean();
  const demoUserIds = demoUsers.map((u) => u._id);
  const allUserIds = await User.distinct('_id');
  await Promise.all([
    DoctorProfile.deleteMany({ $or: [{ user: { $in: demoUserIds } }, { user: { $nin: allUserIds } }] }),
    PatientProfile.deleteMany({ user: { $in: demoUserIds } }),
    MedicalRecord.deleteMany({ patient: { $in: demoUserIds } }),
    Chunk.deleteMany({ patient: { $in: demoUserIds } }),
    Consent.deleteMany({ patient: { $in: demoUserIds } }),
    Appointment.deleteMany({ $or: [{ patient: { $in: demoUserIds } }, { doctor: { $in: demoUserIds } }] }),
    Summary.deleteMany({ patient: { $in: demoUserIds } }),
    Vital.deleteMany({ patient: { $in: demoUserIds } }),
    User.deleteMany({ _id: { $in: demoUserIds } }),
    Faq.deleteMany({}),
  ]);

  // 1. Admin
  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@sehatsetu.demo',
    passwordHash,
    role: 'admin',
    emailVerified: true,
    language: 'en',
  });

  // 2. 4 Verified Doctors across specializations
  const doctorFixtures = [
    {
      name: 'Meera Nair',
      email: 'meera.cardio@sehatsetu.demo',
      specialization: 'Cardiology',
      fee: 700,
      exp: 14,
      languages: ['English', 'Hindi'],
      qualifications: ['MBBS', 'MD', 'DM (Cardiology)'],
      hospital: 'Care Heart Institute, Pune',
    },
    {
      name: 'Harpreet Singh Gill',
      email: 'harpreet.endo@sehatsetu.demo',
      specialization: 'Endocrinology',
      fee: 550,
      exp: 11,
      languages: ['English', 'Hindi', 'Punjabi'],
      qualifications: ['MBBS', 'MD (Medicine)', 'DM (Endocrinology)'],
      hospital: 'Punjab Diabetes & Thyroid Clinic, Ludhiana',
    },
    {
      name: 'Anjali Deshmukh',
      email: 'anjali.neuro@sehatsetu.demo',
      specialization: 'Neurology',
      fee: 800,
      exp: 12,
      languages: ['English', 'Hindi'],
      qualifications: ['MBBS', 'DM (Neurology)'],
      hospital: 'Apex Neuro Center, Nagpur',
    },
    {
      name: 'Rajeshwar Rao',
      email: 'rajeshwar.gen@sehatsetu.demo',
      specialization: 'General Medicine',
      fee: 350,
      exp: 9,
      languages: ['English', 'Hindi'],
      qualifications: ['MBBS', 'MD (Internal Medicine)'],
      hospital: 'Janata Telehealth Clinic, Bilaspur',
    },
  ];

  const weeklyAvailability = [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    dayOfWeek,
    startTime: '09:00',
    endTime: '18:00',
    slotMinutes: 30,
  }));

  const doctors = [];
  for (let i = 0; i < doctorFixtures.length; i += 1) {
    const f = doctorFixtures[i];
    const user = await User.create({
      name: f.name,
      email: f.email,
      passwordHash,
      role: 'doctor',
      emailVerified: true,
    });
    const profile = await DoctorProfile.create({
      user: user._id,
      specialization: f.specialization,
      licenseNumber: `NMC-2026-00${i + 101}`,
      registrationCouncil: 'National Medical Commission',
      experienceYears: f.exp,
      qualifications: f.qualifications,
      languages: f.languages,
      consultationFee: f.fee,
      hospitalAffiliation: f.hospital,
      bio: `${f.specialization} specialist experienced in remote consultations for Tier-2 and Tier-3 patients.`,
      verificationStatus: 'approved',
      availability: weeklyAvailability,
      ratingAvg: 0,
      ratingCount: 0,
    });
    doctors.push({ user, profile });
  }

  // 3. 3 Patients
  const patientFixtures = [
    { name: 'Rajesh Kumar', email: 'rajesh@sehatsetu.demo', city: 'Bilaspur', state: 'Chhattisgarh' },
    { name: 'Gurpreet Kaur', email: 'gurpreet@sehatsetu.demo', city: 'Bathinda', state: 'Punjab' },
    { name: 'Sunita Devi', email: 'sunita@sehatsetu.demo', city: 'Muzaffarpur', state: 'Bihar' },
  ];

  const patients = [];
  for (const pf of patientFixtures) {
    const u = await User.create({
      name: pf.name,
      email: pf.email,
      passwordHash,
      role: 'patient',
      emailVerified: true,
    });
    await PatientProfile.create({
      user: u._id,
      gender: pf.name === 'Rajesh Kumar' ? 'male' : 'female',
      bloodGroup: 'B+',
      allergies: ['Sulfa drugs'],
      chronicConditions: ['Type 2 Diabetes', 'Hypertension'],
      address: { city: pf.city, state: pf.state },
      familyMembers: [{ name: 'Mohan Lal', relation: 'Father', gender: 'male' }],
    });
    patients.push(u);
  }

  // 4. Synthetic Records & Pipeline Run for Patient 1 (Rajesh)
  const p1 = patients[0];
  await MedicalRecord.deleteMany({ patient: p1._id });
  await Chunk.deleteMany({ patient: p1._id });
  await Appointment.deleteMany({ patient: p1._id });
  await Consent.deleteMany({ patient: p1._id });
  await Summary.deleteMany({ patient: p1._id });
  await Vital.deleteMany({ patient: p1._id });

  const syntheticDocs = [
    {
      title: 'District Lab HbA1c & Lipid Panel',
      type: 'lab_report',
      recordDate: new Date('2026-08-14'),
      lines: [
        'Diagnostics: Bilaspur District Pathology Lab',
        'Document Date: 2026-08-14',
        'Patient Name: Rajesh Kumar  Phone: 9876543210',
        'HbA1c: 8.4 % (HIGH) Reference: 4.0 - 5.6 %',
        'Fasting Glucose: 178 mg/dL (HIGH) Reference: 70 - 100 mg/dL',
        'Total Cholesterol: 238 mg/dL (HIGH) Reference: < 200 mg/dL',
        'Creatinine: 1.1 mg/dL (NORMAL) Reference: 0.7 - 1.3 mg/dL',
      ],
    },
    {
      title: 'City Clinic Diabetes & BP Prescription',
      type: 'prescription',
      recordDate: new Date('2026-08-20'),
      lines: [
        'Clinic: City Heart & Diabetes Clinic',
        'Document Date: 2026-08-20',
        'Diagnoses: Type 2 Diabetes, Hypertension',
        'Allergies: Sulfa drugs',
        'Medications:',
        'Metformin 500mg BD',
        'Telmisartan 40mg OD',
        'Atorvastatin 10mg HS',
      ],
    },
    {
      title: 'Follow-up Discharge Note',
      type: 'discharge_summary',
      recordDate: new Date('2026-09-05'),
      lines: [
        'Hospital: Regional Referral Hospital',
        'Document Date: 2026-09-05',
        'Diagnoses: Type 2 Diabetes',
        'Medications: Metformin 1000mg BD, Telmisartan 40mg OD',
        'HbA1c: 7.9 % (HIGH)',
      ],
    },
  ];

  const createdRecords = [];
  for (const docSpec of syntheticDocs) {
    const buffer = await buildSyntheticPdfBuffer(docSpec.title, docSpec.lines);
    const stored = await uploadFile({
      buffer,
      originalname: `${docSpec.title.replace(/\s+/g, '_')}.pdf`,
      mimeType: 'application/pdf',
      folder: `records/${p1._id}`,
    });
    const rec = await MedicalRecord.create({
      patient: p1._id,
      title: docSpec.title,
      type: docSpec.type,
      recordDate: docSpec.recordDate,
      fileUrl: stored.fileUrl,
      filePublicId: stored.filePublicId,
      mimeType: 'application/pdf',
      fileSizeBytes: buffer.length,
      tags: ['diabetes', 'cardiac'],
    });
    await processRecordIngestion(rec._id);
    createdRecords.push(rec);
  }

  // Vitals for patient 1
  await Vital.insertMany([
    { patient: p1._id, type: 'sugar', value: 185, unit: 'mg/dL', measuredAt: new Date('2026-08-10') },
    { patient: p1._id, type: 'sugar', value: 162, unit: 'mg/dL', measuredAt: new Date('2026-09-01') },
    { patient: p1._id, type: 'sugar', value: 148, unit: 'mg/dL', measuredAt: new Date('2026-09-20') },
  ]);

  // Confirmed Appointment + Consent + AI Summary
  const docCardio = doctors[0].user;
  const slotStart = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const slotEnd = new Date(slotStart.getTime() + 30 * 60 * 1000);
  const appt = await Appointment.create({
    patient: p1._id,
    doctor: docCardio._id,
    slotStart,
    slotEnd,
    mode: 'video',
    reason: 'Elevated HbA1c and occasional chest tightness on exertion',
    symptoms: ['fatigue', 'chest tightness'],
    status: 'confirmed',
    roomId: `sehatsetu-demo-${Date.now()}`,
    fee: 700,
    paymentStatus: 'paid',
  });

  await Consent.create({
    patient: p1._id,
    doctor: docCardio._id,
    scope: 'all',
    recordIds: createdRecords.map((r) => r._id),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });

  await generateSummaryForAppointment({ appointmentId: appt._id, doctorId: docCardio._id });

  // Seed FAQs
  await Faq.insertMany([
    {
      question: 'Does the AI diagnose my condition or suggest medicines?',
      answer:
        'No. WellPassage AI only extracts, organizes, and cites information from your uploaded documents. Only licensed doctors diagnose or prescribe.',
      lang: 'en',
      order: 1,
    },
    {
      question: 'How does doctor consent work?',
      answer:
        'You select which records to share during booking. Consent expires 30 days after the appointment and can be revoked anytime.',
      lang: 'en',
      order: 2,
    },
    {
      question: 'क्या AI मेरी बीमारी का निदान करता है?',
      answer:
        'नहीं। WellPassage AI केवल आपके अपलोड किए गए दस्तावेज़ों से जानकारी निकालकर सारांश तैयार करता है। निदान और दवा केवल डॉक्टर ही लिखते हैं।',
      lang: 'hi',
      order: 3,
    },
    {
      question: 'ਕੀ AI ਮੇਰੀ ਬਿਮਾਰੀ ਦੀ ਪਛਾਣ ਕਰਦਾ ਹੈ?',
      answer:
        'ਨਹੀਂ। WellPassage AI ਸਿਰਫ਼ ਤੁਹਾਡੇ ਅੱਪਲੋਡ ਕੀਤੇ ਰਿਕਾਰਡਾਂ ਦਾ ਸਾਰਾਂਸ਼ ਬਣਾਉਂਦਾ ਹੈ। ਇਲਾਜ ਅਤੇ ਦਵਾਈ ਸਿਰਫ਼ ਡਾਕਟਰ ਹੀ ਦੱਸਦੇ ਹਨ।',
      lang: 'pa',
      order: 4,
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Credentials (Password for all: DemoPass123):');
  console.log(`  Admin:   ${admin.email}`);
  console.log(`  Doctor:  ${docCardio.email} (Cardiology, verified)`);
  console.log(`  Patient: ${p1.email} (has 3 processed records & ready AI brief)`);

  await closeRedis();
  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
