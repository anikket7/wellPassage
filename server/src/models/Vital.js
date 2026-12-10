import mongoose from 'mongoose';

const vitalSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['bp', 'sugar', 'weight', 'spo2', 'temperature', 'heart_rate'],
      required: true,
      index: true,
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    measuredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

vitalSchema.index({ patient: 1, type: 1, measuredAt: -1 });

export const Vital = mongoose.model('Vital', vitalSchema);
export default Vital;
