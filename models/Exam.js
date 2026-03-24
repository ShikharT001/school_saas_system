import mongoose from 'mongoose';

const ExamSchema = new mongoose.Schema({
    name: { type: String, required: true }, // e.g., "Mid-Term 2024"
    schoolId: { type: String, required: true, index: true },
    class: { type: String, required: true },
    startDate: { type: Date },
    endDate: { type: Date },
    subjects: [{ type: String }] // List of subjects in this exam
}, { timestamps: true });

// Marks stored separately to allow independent updates
const MarkSchema = new mongoose.Schema({
    examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    schoolId: { type: String, required: true },
    subject: { type: String, required: true },
    marksObtained: { type: Number, required: true },
    maxMarks: { type: Number, required: true },
    grade: { type: String }
}, { timestamps: true });

MarkSchema.index({ examId: 1, studentId: 1, subject: 1 }, { unique: true });

export const Exam = mongoose.models.Exam || mongoose.model('Exam', ExamSchema);
export const Mark = mongoose.models.Mark || mongoose.model('Mark', MarkSchema);
