import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { loadUser, protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  login,
  logout,
  me,
  refresh,
  register,
  updateProfile
} from '../controllers/auth.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ success: false, message: 'Too many authentication requests' })
});

const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ success: false, message: 'Too many login or registration attempts' })
});

const projectIdSchema = z.string().trim().regex(/^\d{10}$/, 'Project ID must contain exactly 10 digits');
const passwordSchema = z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password cannot exceed 72 characters');
const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Avatar color must be a six-digit hex color');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(40, 'Name cannot exceed 40 characters'),
  projectId: projectIdSchema,
  password: passwordSchema,
  color: colorSchema.optional()
}).strict();

const loginSchema = z.object({
  projectId: projectIdSchema,
  password: passwordSchema
}).strict();

const profileSchema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  color: colorSchema.optional(),
  currentSubject: z.string().trim().max(60).optional()
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one profile field is required');

const router = Router();
router.use(authLimiter);
router.post('/register', credentialLimiter, validate(registerSchema), asyncHandler(register));
router.post('/login', credentialLimiter, validate(loginSchema), asyncHandler(login));
router.post('/refresh', asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));
router.get('/me', protect, loadUser, asyncHandler(me));
router.patch('/profile', protect, loadUser, validate(profileSchema), asyncHandler(updateProfile));

export default router;
