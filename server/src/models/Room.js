import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const timerSchema = new Schema({
  mode: { type: String, enum: ['focus', 'break', 'idle'], default: 'idle' },
  active: { type: Boolean, default: false },
  durationMinutes: { type: Number, default: 0, min: 0, max: 120 },
  endsAt: { type: Date, default: null },
  startedAt: { type: Date, default: null },
  startedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  sessionIds: [{ type: Schema.Types.ObjectId, ref: 'StudySession' }]
}, { _id: false });

const roomSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  description: { type: String, default: '', trim: true, maxlength: 500 },
  code: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    minlength: 6,
    maxlength: 6,
    match: /^[A-Z0-9]{6}$/
  },
  focusMinutes: { type: Number, default: 25, min: 5, max: 120 },
  breakMinutes: { type: Number, default: 5, min: 5, max: 60 },
  host: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  isPublic: { type: Boolean, default: false },
  timer: { type: timerSchema, default: () => ({}) }
}, { timestamps: true });

roomSchema.index({ code: 1 }, { unique: true });
roomSchema.index({ members: 1 });

export const Room = model('Room', roomSchema);
