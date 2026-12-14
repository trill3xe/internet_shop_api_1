import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { authenticate, authorizeAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/', authenticate, orderController.create);
router.get('/my', authenticate, orderController.myOrders);
router.get('/admin', authenticate, authorizeAdmin, orderController.adminOrders);
router.patch('/:id/status', authenticate, authorizeAdmin, orderController.updateStatus);

export default router;