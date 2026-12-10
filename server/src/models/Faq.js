import mongoose from 'mongoose';

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    lang: { type: String, enum: ['en', 'hi', 'pa'], default: 'en', index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Faq = mongoose.model('Faq', faqSchema);
export default Faq;
