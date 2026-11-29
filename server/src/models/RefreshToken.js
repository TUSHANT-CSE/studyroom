import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const refreshTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

refreshTokenSchema.methods.toJSON = function refreshTokenToJSON() {
  const object = this.toObject();
  delete object.tokenHash;
  delete object.__v;
  return object;
};

export const RefreshToken = model('RefreshToken', refreshTokenSchema);
