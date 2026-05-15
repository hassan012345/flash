/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { FlashSaleService } from '../services/FlashSaleService';

export class FlashSaleController {
  static async createProduct(req: Request, res: Response) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const product = await FlashSaleService.createProduct(req.body);
      res.status(201).json(product);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  static async reserve(req: Request, res: Response) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { productId, userId, quantity } = req.body;
      const result = await FlashSaleService.reserve(productId, userId, quantity);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async checkout(req: Request, res: Response) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { productId, userId } = req.body;
      const order = await FlashSaleService.checkout(productId, userId);
      res.json(order);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async cancel(req: Request, res: Response) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { productId, userId } = req.body;
      const result = await FlashSaleService.cancel(productId, userId);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async getStatus(req: Request, res: Response) {
    try {
      const status = await FlashSaleService.getStatus(req.params.id);
      res.json(status);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  }

  static async listProducts(req: Request, res: Response) {
    try {
      const products = await FlashSaleService.listProducts();
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
