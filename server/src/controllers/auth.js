import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { ApiError } from '../utils/ApiError.js';
import {
  clearRefreshCookie,
  createRefreshToken,
  hashRefreshToken,
  readRefreshCookie,
  setRefreshCookie,
  signAccessToken,
  verifyRefreshToken
} from '../utils/tokens.js';

const avatarPalette = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

async function issueTokenPair(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = createRefreshToken(user);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt
  });
  setRefreshCookie(res, refreshToken);
  return { user: user.toJSON(), accessToken };
}

export async function register(req, res) {
  const { name, projectId, password } = req.body;
  const color = req.body.color || avatarPalette[Number(projectId.slice(-1)) % avatarPalette.length];
  const existing = await User.exists({ projectId });
  if (existing) throw new ApiError(409, 'Project ID is already registered');
  const user = await User.create({ name, projectId, password, color });
  const data = await issueTokenPair(res, user);
  res.status(201).json({ success: true, data });
}

export async function login(req, res) {
  const { projectId, password } = req.body;
  const user = await User.findOne({ projectId }).select('+password');
  if (!user) throw new ApiError(401, 'Invalid project ID or password');
  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) throw new ApiError(401, 'Invalid project ID or password');
  const data = await issueTokenPair(res, user);
  res.json({ success: true, data });
}

export async function refresh(req, res) {
  const token = readRefreshCookie(req);
  if (!token) throw new ApiError(401, 'Refresh token is missing');
  const payload = verifyRefreshToken(token);
  const tokenHash = hashRefreshToken(token);
  const consumed = await RefreshToken.findOneAndDelete({
    tokenHash,
    user: payload.sub,
    expiresAt: { $gt: new Date() }
  });
  if (!consumed) throw new ApiError(401, 'Refresh token is invalid or revoked');
  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'User no longer exists');
  const data = await issueTokenPair(res, user);
  res.json({ success: true, data });
}

export async function logout(req, res) {
  const token = readRefreshCookie(req);
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await RefreshToken.deleteOne({ tokenHash: hashRefreshToken(token), user: payload.sub });
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }
  }
  clearRefreshCookie(res);
  res.json({ success: true, data: { message: 'Logged out' } });
}

export async function me(req, res) {
  res.json({ success: true, data: { user: req.user.toJSON() } });
}

export async function updateProfile(req, res) {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.color !== undefined) updates.color = req.body.color;
  if (req.body.currentSubject !== undefined) updates.currentSubject = req.body.currentSubject;
  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, {
    new: true,
    runValidators: true
  });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: { user: user.toJSON() } });
}
