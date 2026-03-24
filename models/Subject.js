import mongoose from 'mongoose';

const SubjectSchema = new mongoose.Schema({
    name: { type: String, required: true }, // e.g., Mathematics
    code: { type: String, required: true }, // e.g., MATH101
    schoolId: { type: String, required: true, index: true },
    class: { type: String, required: true },
    section: { type: String, required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Assigned Teacher
}, { timestamps: true });

// Ensure unique subject code per class/section
SubjectSchema.index({ schoolId: 1, class: 1, section: 1, code: 1 }, { unique: true });

export default mongoose.models.Subject || mongoose.model('Subject', SubjectSchema);
