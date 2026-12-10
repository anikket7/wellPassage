import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    record: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalRecord',
      required: true,
      index: true,
    },
    docType: {
      type: String,
      default: 'other',
      index: true,
    },
    docDate: {
      type: Date,
      default: null,
    },
    page: {
      type: Number,
      default: 1,
    },
    text: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      default: [],
    },
    ocrConfidence: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

chunkSchema.index({ patient: 1, record: 1 });

export const Chunk = mongoose.model('Chunk', chunkSchema);
export default Chunk;
