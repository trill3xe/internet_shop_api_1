import * as orderService from '../services/order.service.js';

export async function create(req, res, next) {
  try {
    const order = await orderService.createOrder(req.user.id, req.body.items);
    return res.status(201).json({ order });
  } catch (err) {
    return next(err);
  }
}

export async function myOrders(req, res, next) {
  try {
    const orders = await orderService.getUserOrders(req.user.id);
    return res.status(200).json({ orders });
  } catch (err) {
    return next(err);
  }
}