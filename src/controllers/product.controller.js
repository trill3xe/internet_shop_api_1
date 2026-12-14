import * as productService from '../services/product.service.js';
import * as reviewService from '../services/review.service.js';

export async function list(req, res, next) {
  try {
    const result = await productService.getAllProducts(req.query);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    return res.status(200).json({ product });
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const filenames = req.files?.map((file) => file.filename) || [];
    const product = await productService.createProduct(req.body, filenames);
    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const filenames = req.files?.map((file) => file.filename) || [];
    const product = await productService.updateProduct(req.params.id, req.body, filenames);
    return res.status(200).json({ product });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await productService.deleteProduct(req.params.id);
    return res.status(200).json({ message: 'Товар удален' });
  } catch (err) {
    return next(err);
  }
}

export async function listReviews(req, res, next) {
  try {
    const reviews = await reviewService.getProductReviews(req.params.id);
    return res.status(200).json({ reviews });
  } catch (err) {
    return next(err);
  }
}

export async function createReview(req, res, next) {
  try {
    const filenames = req.files?.map((file) => file.filename) || [];
    const review = await reviewService.createProductReview(
      req.params.id,
      req.user.id,
      req.body,
      filenames
    );
    return res.status(201).json({ review });
  } catch (err) {
    return next(err);
  }
}

export async function updateReview(req, res, next) {
  try {
    const filenames = req.files?.map((file) => file.filename) || [];
    const review = await reviewService.updateProductReview(
      req.params.id,
      req.params.reviewId,
      req.user.id,
      req.body,
      filenames
    );
    return res.status(200).json({ review });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReview(req, res, next) {
  try {
    await reviewService.deleteProductReview(req.params.id, req.params.reviewId, req.user.id);
    return res.status(200).json({ message: 'Отзыв удален' });
  } catch (err) {
    return next(err);
  }
}