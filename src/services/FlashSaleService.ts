/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product } from '../models/Product';
import { Order } from '../models/Order';
import { RedisService } from './RedisService';

export class FlashSaleService {
  static async createProduct(data: { name: string; price: number; stock: number; description?: string }) {
    const product = await Product.create({
      name: data.name,
      price: data.price,
      totalStock: data.stock,
      description: data.description
    });
    
    // Initialize Redis stock
    await RedisService.initStock(product._id.toString(), product.totalStock);
    return product;
  }

  static async reserve(productId: string, userId: string, quantity: number) {
    const product = await Product.findById(productId);
    if (!product) throw new Error('Product not found');

    const result = await RedisService.reserve(productId, userId, quantity);
    
    if (result === -1) {
      // Re-initialize if Redis lost state
      await RedisService.initStock(productId, product.totalStock);
      return this.reserve(productId, userId, quantity);
    }
    if (result === 0) throw new Error('Sold out or insufficient stock');
    if (result === -2) throw new Error('You already have a pending reservation for this product');

    return { message: 'Reservation successful', expiresAt: new Date(Date.now() + 600000) };
  }

  static async checkout(productId: string, userId: string) {
    const quantity = await RedisService.getReservation(productId, userId);
    if (!quantity) throw new Error('No active reservation found. It may have expired.');

    const product = await Product.findById(productId);
    if (!product) throw new Error('Product error');

    // Permanent reduction in DB
    product.totalStock -= quantity;
    await product.save();

    // Create persistent order
    const order = await Order.create({
      productId,
      userId,
      quantity,
      totalPrice: product.price * quantity,
      status: 'completed'
    });

    // Cleanup Redis (Remove reservation, available stock already decremented during reservation)
    await RedisService.finalizeReservation(productId, userId);

    return order;
  }

  static async cancel(productId: string, userId: string) {
    const success = await RedisService.cancelReservation(productId, userId);
    if (!success) throw new Error('Reservation not found or already expired');
    return { message: 'Reservation cancelled' };
  }

  static async getStatus(productId: string) {
    const product = await Product.findById(productId);
    if (!product) throw new Error('Product not found');

    const status = await RedisService.getStockStatus(productId, product.totalStock);
    return {
      id: product._id,
      name: product.name,
      ...status
    };
  }

  static async listProducts() {
    const products = await Product.find();
    return Promise.all(products.map(p => this.getStatus(p._id.toString())));
  }
}
