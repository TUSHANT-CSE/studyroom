import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const messageSchema = new Schema({
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true, trim: true, maxlength: 40 },
  senderColor: { type: String, required: true, match: /^#[0-9a-fA-F]{6}$/ },
  text: { type: String, required: true, trim: true, maxlength: 500 },
  clientId: { type: String, trim: true, maxlength: 100 }
}, { timestamps: { createdAt: true, updatedAt: false } });

messageSchema.index({ room: 1, createdAt: 1 });
messageSchema.index({ text: 'text' });
messageSchema.index({ room: 1, clientId: 1 }, {
  unique: true,
  partialFilterExpression: { clientId: { $type: 'string' } }
});

export const Message = model('Message', messageSchema);
