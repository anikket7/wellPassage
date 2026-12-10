import PDFDocument from 'pdfkit';
import { APP_NAME } from '../config/env.js';

export function generatePrescriptionPdfBuffer({ prescription, doctorProfile }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48 });
    const buffers = [];
    doc.on('data', (d) => buffers.push(d));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // Header
    doc.fontSize(20).fillColor('#0f766e').text(APP_NAME);
    doc.fontSize(10).fillColor('#475569').text('Digital Teleconsultation Prescription');
    doc.moveDown(0.6);
    doc.moveTo(48, doc.y).lineTo(548, doc.y).stroke('#cbd5e1');
    doc.moveDown(0.6);

    // Doctor & Patient Info
    doc.fillColor('#0f172a').fontSize(11);
    doc.text(`Prescribing Specialist: Dr. ${prescription.doctor?.name || 'Doctor'}`);
    if (doctorProfile) {
      doc
        .fontSize(9.5)
        .fillColor('#475569')
        .text(
          `${doctorProfile.specialization || ''} | Reg: ${doctorProfile.licenseNumber || 'Verified'} (${doctorProfile.registrationCouncil || 'Medical Council'})`
        );
      if (doctorProfile.hospitalAffiliation) {
        doc.text(doctorProfile.hospitalAffiliation);
      }
    }

    doc.moveDown(0.6);
    doc.fillColor('#0f172a').fontSize(11);
    doc.text(`Patient: ${prescription.patient?.name || 'Patient'}`);
    doc.text(
      `Issued On: ${new Date(prescription.issuedAt || prescription.createdAt).toLocaleString()}`
    );
    doc.moveDown(0.8);

    // Diagnosis Note
    doc.fontSize(12).text('Clinical Assessment / Diagnosis', { underline: true });
    doc.moveDown(0.25);
    doc.fontSize(10.5).text(prescription.diagnosisNote);
    doc.moveDown(0.8);

    // Medications (Rx)
    doc.fontSize(12).text('Rx (Medications)', { underline: true });
    doc.moveDown(0.3);
    if (!prescription.medications?.length) {
      doc.fontSize(10).text('No medications prescribed.');
    } else {
      prescription.medications.forEach((med, idx) => {
        doc
          .fontSize(10.5)
          .text(
            `${idx + 1}. ${med.name} — ${med.dose} | ${med.frequency} | ${med.duration}${med.instructions ? ` (${med.instructions})` : ''}`
          );
      });
    }
    doc.moveDown(0.8);

    // Tests Advised
    if (prescription.testsAdvised?.length) {
      doc.fontSize(12).text('Tests Advised', { underline: true });
      doc.moveDown(0.25);
      prescription.testsAdvised.forEach((t) => doc.fontSize(10.5).text(`• ${t}`));
      doc.moveDown(0.8);
    }

    // Advice & Follow-up
    if (prescription.advice) {
      doc.fontSize(12).text('Advice & Lifestyle Instructions', { underline: true });
      doc.moveDown(0.25);
      doc.fontSize(10.5).text(prescription.advice);
      doc.moveDown(0.8);
    }

    if (prescription.followUpDate) {
      doc
        .fontSize(10.5)
        .text(`Follow-Up Recommended: ${new Date(prescription.followUpDate).toLocaleDateString()}`);
      doc.moveDown();
    }

    doc.moveDown(1);
    doc
      .fontSize(9)
      .fillColor('#64748b')
      .text(`Doctor-authored digital prescription issued via ${APP_NAME}.`);

    doc.end();
  });
}
