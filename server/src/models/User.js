import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  projectId: { type: String, required: true, unique: true, trim: true, match: /^\d{10}$/ },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['member', 'host'], default: 'member' },
  color: {
    type: String,
    default: '#6366f1',
    match: /^#[0-9a-fA-F]{6}$/
  },
  currentSubject: { type: String, default: '', trim: true, maxlength: 60 }
}, { timestamps: true });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, env.bcryptRounds);
  next();
});

userSchema.methods.toJSON = function userToJSON() {
  const object = this.toObject({ virtuals: true });
  delete object.password;
  delete object.__v;
  return object;
};

export const User = model('User', userSchema);
