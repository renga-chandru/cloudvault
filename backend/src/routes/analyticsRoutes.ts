import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import { getDashboardAnalytics } from '../controllers/analyticsController';

const router = Router();

router.use(protect);

router.get('/dashboard', getDashboardAnalytics);

export default router;
