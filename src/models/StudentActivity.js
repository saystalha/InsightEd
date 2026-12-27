import mongoose from 'mongoose';

const StudentActivitySchema = new mongoose.Schema(
  {
    meetingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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

    activePredictions: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    notActivePredictions: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    totalPredictions: {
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

    status: {
      type: String,
      enum: ['active', 'not-active', 'undetermined'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate results for the same student and interval.
StudentActivitySchema.index(
  { meetingId: 1, studentId: 1, intervalIndex: 1 },
  { unique: true }
);

// Support student activity history queries.
StudentActivitySchema.index({
  studentId: 1,
  intervalStart: -1,
});

export default mongoose.models.StudentActivity ||
  mongoose.model('StudentActivity', StudentActivitySchema);
  