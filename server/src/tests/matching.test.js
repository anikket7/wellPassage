import { suggestSpecializations } from '../services/matching.service.js';

describe('Phase 4/9: Rule-based Specialist Matching', () => {
  const cases = [
    ['severe chest pain and high blood pressure', 'Cardiology'],
    ['palpitations and abnormal ecg', 'Cardiology'],
    ['recurring migraine headache and vertigo', 'Neurology'],
    ['sudden numbness and seizure episodes', 'Neurology'],
    ['high hba1c sugar levels and thyroid tsh', 'Endocrinology'],
    ['elevated creatinine and swelling feet renal issue', 'Nephrology'],
    ['chronic acidity gas and fatty liver sgpt', 'Gastroenterology'],
    ['persistent cough asthma and low spo2', 'Pulmonology'],
    ['severe knee joint pain and back pain', 'Orthopedics'],
    ['biopsy report shows tumor lump oncology opinion', 'Oncology'],
    ['skin rash with severe itching and acne', 'Dermatology'],
    ['high fever in my 2 year old child vaccination', 'Pediatrics'],
    ['irregular menstrual periods and pregnancy ultrasound', 'Gynecology'],
    ['ear pain sinusitis and sore throat', 'ENT'],
    ['blurred vision and cataract in right eye', 'Ophthalmology'],
    ['persistent anxiety panic and insomnia sleep issues', 'Psychiatry'],
    ['burning urination uti and kidney stone pathri', 'Urology'],
    ['dil mein dard aur dhadkan tez hai', 'Cardiology'],
    ['pet dard aur piliya jaundice', 'Gastroenterology'],
    ['bukhar aur kamzori from 3 days', 'General Medicine'],
    ['completely vague unrelated xyz complaint', 'General Medicine'],
  ];

  test.each(cases)('complaint "%s" suggests %s', (complaint, expected) => {
    const suggestions = suggestSpecializations(complaint);
    expect(suggestions.length).toBeGreaterThanOrEqual(1);
    expect(suggestions[0].specialization).toBe(expected);
  });
});
