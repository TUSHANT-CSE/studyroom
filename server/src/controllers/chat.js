import { Message } from '../models/Message.js';

export async function getRoomMessages(req, res) {
  const messages = await Message.find({ room: req.room._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('user', 'name projectId color currentSubject');
  messages.reverse();
  res.json({ success: true, data: messages.map((message) => message.toJSON()) });
}
