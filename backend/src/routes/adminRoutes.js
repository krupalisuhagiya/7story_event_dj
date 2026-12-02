import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as adminController from '../controllers/adminController.js';
import { authenticateAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Rate limiter for admin login attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public admin route
router.post('/login', loginLimiter, adminController.login);

// Protected admin routes
router.use(authenticateAdmin);

router.get('/me', adminController.getMe);
router.get('/stats', adminController.getStats);
router.patch('/enquiries/:id/status', adminController.updateStatus);
router.delete('/enquiries/:id', adminController.deleteEnquiry);

export default router;
