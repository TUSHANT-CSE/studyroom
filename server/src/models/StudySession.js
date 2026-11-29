import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const studySessionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  subject: { type: String, required: true, trim: true, maxlength: 60, default: 'General' },
  startedAt: { type: Date, required: true, default: Date.now },
  endedAt: { type: Date, default: null },
  durationMinutes: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['active', 'completed', 'stopped'], default: 'active' },
  seedKey: { type: String, trim: true, maxlength: 80, default: null }
}, { timestamps: true });

studySessionSchema.index({ user: 1, startedAt: -1 });
studySessionSchema.index({ room: 1, startedAt: -1 });

export const StudySession = model('StudySession', studySessionSchema);
