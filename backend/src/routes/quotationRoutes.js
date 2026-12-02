import { Router } from 'express';
import * as quotationController from '../controllers/quotationController.js';
import { authenticateAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// All quotation routes are protected
router.use(authenticateAdmin);

router.get('/', quotationController.listQuotations);
router.get('/next-number', quotationController.getNextNumber);
router.get('/:id', quotationController.getQuotation);
router.post('/', quotationController.createQuotation);
router.put('/:id', quotationController.updateQuotation);
router.delete('/:id', quotationController.deleteQuotation);

export default router;
