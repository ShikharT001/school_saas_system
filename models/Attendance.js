import mongoose from 'mongoose';

const AttendanceSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    date: { type: Date, required: true },
    status: {
        type: String,
        enum: ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY'],
        default: 'PRESENT',
        required: true
    },
    schoolId: { type: String, required: true, index: true },
    class: { type: String, required: true },
    section: { type: String, required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Teacher or Admin who marked it
    remarks: { type: String }
}, { timestamps: true });

// Compound index: One record per student per day per subject
AttendanceSchema.index({ schoolId: 1, studentId: 1, date: 1, subjectId: 1 }, { unique: true });

export default mongoose.models.Attendance || mongoose.model('Attendance', AttendanceSchema);
