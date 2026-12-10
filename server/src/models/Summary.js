import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    itemPath: { type: String, required: true },
    reason: { type: String, trim: true, maxlength: 500, default: 'Marked inaccurate' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const summarySchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true,
      index: true,
    },
    generatedAt: {
      type: Date,
      default: null,
    },
    modelVersion: {
      type: String,
      default: '',
    },
    sourceRecordIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MedicalRecord',
      },
    ],
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    status: {
      type: String,
      enum: ['generating', 'ready', 'stale', 'failed'],
      default: 'generating',
      index: true,
    },
    errorMessage: {
      type: String,
      default: '',
    },
    validationReport: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    feedback: [feedbackSchema],
  },
  { timestamps: true }
);

export const Summary = mongoose.model('Summary', summarySchema);
export default Summary;
