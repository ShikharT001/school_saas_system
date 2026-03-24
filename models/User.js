import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true }, // Optional for some roles
    phone: { type: String, unique: true, required: true }, // Primary login
    password: { type: String, required: true, select: false },
    role: {
        type: String,
        enum: ['SUPERADMIN', 'PRINCIPAL', 'TEACHER', 'PARENT'],
        required: true
    },
    schoolId: {
        type: String,
        index: true,
        required: function requiredSchool() {
            return this.role !== 'SUPERADMIN';
        },
    }, // Required for all non-superadmin users
    // Teacher specific fields
    classTeacherOf: { type: String }, // e.g. "10-A"
    subjects: [{ type: String }], // e.g. ["Math", "Physics"]
    status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'], default: 'ACTIVE' },
    mustChangePassword: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', UserSchema);
