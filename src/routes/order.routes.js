import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/', authenticate, orderController.create);
router.get('/my', authenticate, orderController.myOrders);

export default router;