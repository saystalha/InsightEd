import mongoose from 'mongoose';

const ClassroomActivitySchema = new mongoose.Schema(
    {
        meetingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Meeting',
            required: true,
        },

        intervalIndex: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isInteger,
        },

        intervalStart: {
            type: Date,
            required: true,
        },

        intervalEnd: {
            type: Date,
            required: true,
        },
        // Registered students eligible for this interval.
        eligibleStudentIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
        ],
        // Temporary student votes for classroom calculation.
        snapshots: [
            {
                _id: false,

                studentId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'User',
                    required: true,
                },

                status: {
                    type: String,
                    enum: ['active', 'not-active', 'undetermined'],
                    required: true,
                },

                receivedAt: {
                    type: Date,
                    required: true,
                },
            },
        ],
        // Number of student reports received.
        receivedReports: {
            type: Number,
            default: 0,
            min: 0,
            validate: Number.isInteger,
        },

        // Deadline for receiving interval reports.
        reportingDeadline: {
            type: Date,
            default: null,
        },
        totalStudents: {
            type: Number,
            default: 0,
            min: 0,
            validate: Number.isInteger,
        },

        activeStudents: {
            type: Number,
            default: 0,
            min: 0,
            validate: Number.isInteger,
        },

        notActiveStudents: {
            type: Number,
            default: 0,
            min: 0,
            validate: Number.isInteger,
        },

        undeterminedStudents: {
            type: Number,
            default: 0,
            min: 0,
            validate: Number.isInteger,
        },

        activityPercentage: {
            type: Number,
            min: 0,
            max: 100,
            default: null,
        },

        threshold: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },

        belowThreshold: {
            type: Boolean,
            default: null,
        },

        notificationSentAt: {
            type: Date,
            default: null,
        },

        finalizedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Prevent duplicate classroom results for the same interval.
ClassroomActivitySchema.index(
    { meetingId: 1, intervalIndex: 1 },
    { unique: true }
);

export default mongoose.models.ClassroomActivity ||
    mongoose.model('ClassroomActivity', ClassroomActivitySchema);