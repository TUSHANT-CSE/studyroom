import { Router } from 'express';
import { env } from '../config/env.js';
import authRoutes from './auth.js';
import roomRoutes from './rooms.js';
import studyRoutes from './study.js';
import chatRoutes from './chat.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      project: env.project,
      projectId: env.projectId,
      uptime: process.uptime()
    }
  });
});

router.use('/auth', authRoutes);
router.use('/rooms', roomRoutes);
router.use('/study', studyRoutes);
router.use(chatRoutes);

export default router;
