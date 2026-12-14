import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import { authenticate, authorizeAdmin } from '../middleware/auth.js';
import { uploadProductImage } from '../middleware/upload.js';

const router = Router();

router.get('/', productController.list);
router.get('/:id/reviews', productController.listReviews);
router.post('/:id/reviews', authenticate, uploadProductImage.array('reviewImages', 5), productController.createReview);
router.put('/:id/reviews/:reviewId', authenticate, uploadProductImage.array('reviewImages', 5), productController.updateReview);
router.delete('/:id/reviews/:reviewId', authenticate, productController.deleteReview);
router.get('/:id', productController.getById);
router.post('/', authenticate, authorizeAdmin, uploadProductImage.array('images', 10), productController.create);
router.put('/:id', authenticate, authorizeAdmin, uploadProductImage.array('images', 10), productController.update);
router.delete('/:id', authenticate, authorizeAdmin, productController.remove);

export default router;