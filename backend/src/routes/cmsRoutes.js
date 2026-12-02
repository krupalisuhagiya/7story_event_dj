import { Router } from 'express';
import * as cmsController from '../controllers/cmsController.js';
import { authenticateAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Public Routes (used by public website gallery & video pages)
router.get('/gallery', cmsController.getGallery);
router.get('/videos', cmsController.getVideos);

// Protected Admin CMS Routes
router.post('/gallery', authenticateAdmin, cmsController.createGallery);
router.put('/gallery/:id', authenticateAdmin, cmsController.updateGallery);
router.delete('/gallery/:id', authenticateAdmin, cmsController.deleteGallery);

router.post('/videos', authenticateAdmin, cmsController.createVideo);
router.put('/videos/:id', authenticateAdmin, cmsController.updateVideo);
router.delete('/videos/:id', authenticateAdmin, cmsController.deleteVideo);

export default router;
