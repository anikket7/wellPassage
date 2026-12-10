import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    forMember: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    type: {
      type: String,
      enum: ['prescription', 'lab_report', 'imaging', 'discharge_summary', 'vaccination', 'other'],
      default: 'other',
      index: true,
    },
    recordDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    filePublicId: {
      type: String,
      default: '',
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSizeBytes: {
      type: Number,
      default: 0,
    },
    pageCount: {
      type: Number,
      default: 1,
    },
    ocrText: {
      type: String,
      default: '',
    },
    ocrConfidence: {
      type: Number,
      default: null,
    },
    extractedData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    processingStatus: {
      type: String,
      enum: ['uploaded', 'processing', 'processed', 'failed'],
      default: 'uploaded',
      index: true,
    },
    processingError: {
      type: String,
      default: '',
    },
    processingTimeMs: {
      type: Number,
      default: null,
    },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

medicalRecordSchema.index({ patient: 1, recordDate: -1 });
medicalRecordSchema.index({ patient: 1, type: 1 });

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);
export default MedicalRecord;
