const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_saas_system';

const userSchema = new mongoose.Schema(
    {
        name: String,
        phone: { type: String, unique: true },
        email: { type: String, unique: true, sparse: true },
        password: { type: String, select: false },
        role: String,
        schoolId: String,
        classTeacherOf: String,
        status: String,
        mustChangePassword: Boolean,
    },
    { timestamps: true }
);

const schoolSchema = new mongoose.Schema(
    {
        schoolId: { type: String, unique: true },
        name: String,
        email: String,
        phone: String,
        address: String,
        principalId: mongoose.Schema.Types.ObjectId,
        status: String,
        subscriptionPlan: String,
        maxStudents: Number,
        createdBy: mongoose.Schema.Types.ObjectId,
    },
    { timestamps: true }
);

const studentSchema = new mongoose.Schema(
    {
        name: String,
        rollNo: String,
        class: String,
        section: String,
        parentId: mongoose.Schema.Types.ObjectId,
        schoolId: String,
        isActive: Boolean,
    },
    { timestamps: true }
);

const subjectSchema = new mongoose.Schema(
    {
        name: String,
        code: String,
        schoolId: String,
        class: String,
        section: String,
        teacherId: mongoose.Schema.Types.ObjectId,
    },
    { timestamps: true }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);
const School = mongoose.models.School || mongoose.model('School', schoolSchema);
const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);
const Subject = mongoose.models.Subject || mongoose.model('Subject', subjectSchema);

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        await Promise.all([User.deleteMany({}), School.deleteMany({}), Student.deleteMany({}), Subject.deleteMany({})]);
        console.log('Cleared existing data');

        const hashed = await bcrypt.hash('123456', 12);

        const superadmin = await User.create({
            name: 'Platform Owner',
            phone: '9000000000',
            email: 'superadmin@saas.com',
            password: hashed,
            role: 'SUPERADMIN',
            status: 'ACTIVE',
            mustChangePassword: false,
        });

        const schoolId = 'SCH-DEMO-001';
        const principal = await User.create({
            name: 'Demo Principal',
            phone: '9000000001',
            email: 'principal@demo-school.com',
            password: hashed,
            role: 'PRINCIPAL',
            schoolId,
            status: 'ACTIVE',
            mustChangePassword: true,
        });

        const school = await School.create({
            schoolId,
            name: 'Demo Public School',
            email: 'info@demo-school.com',
            phone: '9000001000',
            address: 'Demo City',
            principalId: principal._id,
            status: 'ACTIVE',
            subscriptionPlan: 'TRIAL',
            maxStudents: 1000,
            createdBy: superadmin._id,
        });

        const teacher = await User.create({
            name: 'Demo Teacher',
            phone: '9000000002',
            email: 'teacher@demo-school.com',
            password: hashed,
            role: 'TEACHER',
            schoolId,
            classTeacherOf: '10-A',
            status: 'ACTIVE',
            mustChangePassword: false,
        });

        const parent = await User.create({
            name: 'Demo Parent',
            phone: '9000000003',
            email: 'parent@demo-school.com',
            password: hashed,
            role: 'PARENT',
            schoolId,
            status: 'ACTIVE',
            mustChangePassword: false,
        });

        const student = await Student.create({
            name: 'Demo Student',
            rollNo: '10A-01',
            class: '10',
            section: 'A',
            schoolId,
            parentId: parent._id,
            isActive: true,
        });

        await Subject.create({
            name: 'Mathematics',
            code: 'MATH10A',
            schoolId,
            class: '10',
            section: 'A',
            teacherId: teacher._id,
        });

        console.log('Seed complete');
        console.log('Superadmin: 9000000000 / 123456');
        console.log('Principal: 9000000001 / 123456');
        console.log('Teacher: 9000000002 / 123456');
        console.log('Parent: 9000000003 / 123456');
        console.log(`School created: ${school.name} (${school.schoolId})`);
        console.log(`Student created: ${student.name}`);

        process.exit(0);
    } catch (error) {
        console.error('Seed failed:', error);
        process.exit(1);
    }
}

seed();
