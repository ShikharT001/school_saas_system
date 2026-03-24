import mongoose from 'mongoose';

const FeeSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    schoolId: { type: String, required: true, index: true },
    academicYear: { type: String, required: true }, // e.g., "2025" for 2025-2026
    month: { type: String, required: true }, // 2-digit: "04" for April, "01" for January
    amount: { type: Number, default: 0 },
    status: { type: String, enum: ['PAID', 'UNPAID'], default: 'UNPAID' },
    paidDate: { type: Date }
}, { timestamps: true });

// Unique index: one record per student per month per year
FeeSchema.index({ schoolId: 1, studentId: 1, academicYear: 1, month: 1 }, { unique: true });

export default mongoose.models.Fee || mongoose.model('Fee', FeeSchema);
