import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as enquiryController from '../controllers/enquiryController.js';
import { validateEnquiry } from '../middleware/validator.js';

const router = Router();

// Rate limiter for public enquiry submissions to prevent bot spam
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 submissions per 15 min
  message: {
    success: false,
    message: 'Too many enquiry requests from this IP. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Routes
router.post('/', submitLimiter, validateEnquiry, enquiryController.submitEnquiry);
router.get('/', enquiryController.listEnquiries);
router.get('/:id', enquiryController.getEnquiry);

export default router;
