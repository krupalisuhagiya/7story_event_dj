import { Router } from 'express';
import * as bookingController from '../controllers/bookingController.js';
import { authenticateAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// All booking routes are protected
router.use(authenticateAdmin);

router.get('/', bookingController.listBookings);
router.get('/conflicts', bookingController.checkConflicts);
router.post('/', bookingController.createBooking);
router.put('/:id', bookingController.updateBooking);
router.delete('/:id', bookingController.deleteBooking);

export default router;
