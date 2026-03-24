import mongoose from 'mongoose';

const StudentSchema = new mongoose.Schema({
    name: { type: String, required: true },
    rollNo: { type: String, required: true },
    class: { type: String, required: true },
    section: { type: String, required: true },
    dob: { type: Date },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },
    address: { type: String },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Parent User ID
    schoolId: { type: String, required: true, index: true },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Ensure rollNo is unique per class per school
StudentSchema.index({ schoolId: 1, class: 1, section: 1, rollNo: 1 }, { unique: true });

export default mongoose.models.Student || mongoose.model('Student', StudentSchema);
